import {
	assertPostPath,
	deleteGitHubFile,
	getAdminEnv,
	getGitHubFile,
	isAdminRequest,
	json,
	writeGitHubFile,
} from "../../_lib/admin";

type Context = { request: Request; env: Record<string, string | undefined> };

export async function onRequestGet({ request, env }: Context) {
	try {
		const config = getAdminEnv(env);
		if (!(await isAdminRequest(request, config.secret))) {
			return json({ error: "未登录" }, 401);
		}
		const rawPath = new URL(request.url).searchParams.get("path") || "";
		const path = assertPostPath(rawPath, config.contentPath);
		const file = await getGitHubFile(config, path);
		if (!file) return json({ error: "文章不存在" }, 404);
		return json({ path, content: file.content, sha: file.sha });
	} catch (error) {
		return json({ error: error instanceof Error ? error.message : "文章读取失败" }, 500);
	}
}

export async function onRequestPut({ request, env }: Context) {
	try {
		const config = getAdminEnv(env);
		if (!(await isAdminRequest(request, config.secret))) {
			return json({ error: "未登录" }, 401);
		}
		const body = (await request.json()) as {
			path?: string;
			content?: string;
			message?: string;
			sha?: string;
		};
		const path = assertPostPath(body.path || "", config.contentPath);
		if (typeof body.content !== "string") return json({ error: "文章内容无效" }, 400);
		const current = body.sha ? null : await getGitHubFile(config, path);
		const result = await writeGitHubFile(
			config,
			path,
			body.content,
			body.message || `Update ${path}`,
			body.sha || current?.sha,
		);
		return json({ ok: true, path, sha: result.content?.sha || "" });
	} catch (error) {
		return json({ error: error instanceof Error ? error.message : "文章保存失败" }, 500);
	}
}

export async function onRequestDelete({ request, env }: Context) {
	try {
		const config = getAdminEnv(env);
		if (!(await isAdminRequest(request, config.secret))) {
			return json({ error: "未登录" }, 401);
		}
		const body = (await request.json()) as { path?: string; sha?: string };
		const path = assertPostPath(body.path || "", config.contentPath);
		if (!body.sha) return json({ error: "缺少文章版本信息" }, 400);
		await deleteGitHubFile(config, path, `Delete ${path}`, body.sha);
		return json({ ok: true });
	} catch (error) {
		return json({ error: error instanceof Error ? error.message : "文章删除失败" }, 500);
	}
}
