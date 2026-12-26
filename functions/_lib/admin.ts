type AdminEnv = {
	ADMIN_USERNAME?: string;
	ADMIN_PASSWORD?: string;
	ADMIN_SESSION_SECRET?: string;
	GITHUB_TOKEN?: string;
	GITHUB_REPOSITORY?: string;
	GITHUB_BRANCH?: string;
	GITHUB_CONTENT_PATH?: string;
};

type GitHubFile = {
	content: string;
	sha: string;
};

const SESSION_COOKIE = "mizuki_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8;
const textEncoder = new TextEncoder();

function base64UrlEncode(value: string): string {
	return btoa(value)
		.replaceAll("+", "-")
		.replaceAll("/", "_")
		.replaceAll("=", "");
}

function base64UrlDecode(value: string): string {
	const padded = value.replaceAll("-", "+").replaceAll("_", "/");
	return atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
}

function bytesToBase64(bytes: Uint8Array): string {
	let binary = "";
	const chunkSize = 0x8000;
	for (let index = 0; index < bytes.length; index += chunkSize) {
		binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
	}
	return btoa(binary);
}

async function sign(value: string, secret: string): Promise<string> {
	const key = await crypto.subtle.importKey(
		"raw",
		textEncoder.encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	const signature = await crypto.subtle.sign(
		"HMAC",
		key,
		textEncoder.encode(value),
	);
	return base64UrlEncode(String.fromCharCode(...new Uint8Array(signature)));
}

export function json(data: unknown, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: { "Content-Type": "application/json; charset=utf-8" },
	});
}

export function getAdminEnv(env: AdminEnv) {
	const missing = [
		"ADMIN_USERNAME",
		"ADMIN_PASSWORD",
		"ADMIN_SESSION_SECRET",
		"GITHUB_TOKEN",
		"GITHUB_REPOSITORY",
	]
		.filter((key) => !env[key as keyof AdminEnv])
		.join(", ");

	if (missing) {
		throw new Error(`Missing Cloudflare environment variables: ${missing}`);
	}

	return {
		username: env.ADMIN_USERNAME as string,
		password: env.ADMIN_PASSWORD as string,
		secret: env.ADMIN_SESSION_SECRET as string,
		token: env.GITHUB_TOKEN as string,
		repository: env.GITHUB_REPOSITORY as string,
		branch: env.GITHUB_BRANCH || "main",
		contentPath: normalizePath(env.GITHUB_CONTENT_PATH || "src/content/posts"),
	};
}

export function normalizePath(value: string): string {
	return value.replaceAll("\\", "/").replace(/^\/+|\/+$/g, "");
}

export function assertPostPath(path: string, contentPath: string): string {
	const normalized = normalizePath(path);
	const prefix = `${contentPath}/`;
	if (
		!normalized.startsWith(prefix) ||
		normalized.includes("..") ||
		!/\.(md|mdx)$/i.test(normalized)
	) {
		throw new Error("Invalid post path");
	}
	return normalized;
}

export async function createSession(username: string, secret: string) {
	const payload = base64UrlEncode(
		JSON.stringify({
			sub: username,
			exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
		}),
	);
	return `${payload}.${await sign(payload, secret)}`;
}

export async function isAdminRequest(
	request: Request,
	secret: string,
): Promise<boolean> {
	const cookie = request.headers
		.get("Cookie")
		?.split(";")
		.map((part) => part.trim())
		.find((part) => part.startsWith(`${SESSION_COOKIE}=`))
		?.slice(SESSION_COOKIE.length + 1);
	if (!cookie) return false;

	const [payload, signature] = cookie.split(".");
	if (!payload || !signature || (await sign(payload, secret)) !== signature) {
		return false;
	}

	try {
		const data = JSON.parse(base64UrlDecode(payload)) as { exp?: number };
		return typeof data.exp === "number" && data.exp > Date.now() / 1000;
	} catch {
		return false;
	}
}

export function sessionCookie(value: string): string {
	return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}`;
}

export function clearSessionCookie(): string {
	return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

async function githubFetch(
	config: ReturnType<typeof getAdminEnv>,
	path: string,
	init: RequestInit = {},
): Promise<Response> {
	return fetch(`https://api.github.com${path}`, {
		...init,
		headers: {
			Accept: "application/vnd.github+json",
			Authorization: `Bearer ${config.token}`,
			"X-GitHub-Api-Version": "2022-11-28",
			...(init.headers || {}),
		},
	});
}

export async function getGitHubFile(
	config: ReturnType<typeof getAdminEnv>,
	path: string,
): Promise<GitHubFile | null> {
	const response = await githubFetch(
		config,
		`/repos/${config.repository}/contents/${path}?ref=${encodeURIComponent(config.branch)}`,
	);
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`GitHub read failed with ${response.status}`);

	const data = (await response.json()) as { content?: string; sha?: string };
	if (!data.content || !data.sha) throw new Error("GitHub returned an invalid file");

	const binary = atob(data.content.replaceAll("\n", ""));
	const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
	return { content: new TextDecoder().decode(bytes), sha: data.sha };
}

export async function listGitHubPosts(
	config: ReturnType<typeof getAdminEnv>,
) {
	const response = await githubFetch(
		config,
		`/repos/${config.repository}/git/trees/${encodeURIComponent(config.branch)}?recursive=1`,
	);
	if (!response.ok) throw new Error(`GitHub tree request failed with ${response.status}`);

	const data = (await response.json()) as {
		tree?: Array<{ path?: string; type?: string; size?: number }>;
	};
	const prefix = `${config.contentPath}/`;
	const paths = (data.tree || [])
		.filter(
			(item) =>
				item.type === "blob" &&
				typeof item.path === "string" &&
				item.path.startsWith(prefix) &&
				/\.(md|mdx)$/i.test(item.path),
		)
		.map((item) => ({ path: item.path as string, size: item.size || 0 }));

	return Promise.all(
		paths.map(async (item) => {
			const file = await getGitHubFile(config, item.path);
			const title = extractFrontmatterValue(file?.content || "", "title") || item.path;
			const published = extractFrontmatterValue(file?.content || "", "published") || "";
			return { ...item, title, published };
		}),
	);
}

export function extractFrontmatterValue(content: string, key: string): string {
	if (!content.startsWith("---")) return "";
	const end = content.indexOf("---", 3);
	if (end < 0) return "";
	const match = content
		.slice(3, end)
		.match(new RegExp(`^${key}:\\s*(.+)$`, "m"));
	return match?.[1]?.replace(/^['"]|['"]$/g, "").trim() || "";
}

export async function writeGitHubFile(
	config: ReturnType<typeof getAdminEnv>,
	path: string,
	content: string,
	message: string,
	sha?: string,
) {
	const encoded = bytesToBase64(textEncoder.encode(content));
	const response = await githubFetch(
		config,
		`/repos/${config.repository}/contents/${path}`,
		{
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				message,
				content: encoded,
				branch: config.branch,
				...(sha ? { sha } : {}),
			}),
		},
	);
	if (!response.ok) {
		const detail = await response.text();
		throw new Error(`GitHub write failed with ${response.status}: ${detail}`);
	}
	return (await response.json()) as { content?: { sha?: string } };
}

export async function deleteGitHubFile(
	config: ReturnType<typeof getAdminEnv>,
	path: string,
	message: string,
	sha: string,
) {
	const response = await githubFetch(
		config,
		`/repos/${config.repository}/contents/${path}`,
		{
			method: "DELETE",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ message, branch: config.branch, sha }),
		},
	);
	if (!response.ok) {
		const detail = await response.text();
		throw new Error(`GitHub delete failed with ${response.status}: ${detail}`);
	}
}

export { SESSION_COOKIE };
