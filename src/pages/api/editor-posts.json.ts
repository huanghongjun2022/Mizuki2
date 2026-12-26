import { readFile } from "node:fs/promises";
import { getCollection } from "astro:content";

import { getGitHubEditUrl } from "../../config/editorConfig";
import { getPostPublicDescription } from "../../utils/post-card-content";
import { getPostUrl } from "../../utils/url-utils";

export const prerender = true;

export async function GET() {
	const posts = await getCollection("posts", ({ data }) => {
		// Drafts and encrypted posts are intentionally omitted from the public
		// editor feed. Encrypted frontmatter may contain credentials.
		return data.draft !== true && data.encrypted !== true;
	});

	const editorPosts = await Promise.all(
		posts.map(async (post) => {
			const normalizedPath = post.filePath?.replace(/\\/g, "/");
			const sourcePath = normalizedPath?.match(
				/(?:^|\/)src\/content\/posts\/(.+)$/,
			)?.[1];
			const sourceExtension =
				post.filePath?.match(/\.(md|mdx)$/i)?.[0] || ".md";

			return {
				id: post.id,
				title: post.data.title,
				description: getPostPublicDescription(post.data),
				published: post.data.published.toISOString(),
				content: post.filePath ? await readFile(post.filePath, "utf8") : "",
				url: getPostUrl(post),
				githubEditUrl: getGitHubEditUrl(
					sourcePath || post.id,
					sourceExtension,
				),
			};
		}),
	);

	editorPosts.sort((a, b) => {
		const publishedDifference =
			new Date(b.published).getTime() - new Date(a.published).getTime();
		return publishedDifference || a.id.localeCompare(b.id);
	});

	return new Response(JSON.stringify(editorPosts), {
		headers: {
			"Content-Type": "application/json; charset=utf-8",
		},
	});
}
