/** Configuration for the browser based Markdown editor. */
export const editorConfig = {
	/** GitHub repository that contains the blog source files. */
	repository:
		import.meta.env.PUBLIC_GITHUB_REPOSITORY || "huanghongjun2022/Mizuki",
	/** Branch used by the GitHub editor link. */
	branch: import.meta.env.PUBLIC_GITHUB_BRANCH || "master",
	/** Directory that contains Markdown posts in the repository. */
	contentPath:
		import.meta.env.PUBLIC_GITHUB_CONTENT_PATH || "src/content/posts",
};

export function getGitHubEditUrl(
	postId: string,
	sourceExtension = ".md",
): string {
	const sourceId = /\.(md|mdx)$/i.test(postId)
		? postId
		: `${postId}${sourceExtension}`;
	const encodedPath = sourceId
		.split("/")
		.map((segment) => encodeURIComponent(segment))
		.join("/");

	return `https://github.com/${editorConfig.repository}/edit/${editorConfig.branch}/${editorConfig.contentPath}/${encodedPath}`;
}
