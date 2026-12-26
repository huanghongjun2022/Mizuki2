import {
	getAdminEnv,
	isAdminRequest,
	json,
	listGitHubPosts,
} from "../../_lib/admin";

export async function onRequestGet({ request, env }: { request: Request; env: Record<string, string | undefined> }) {
	try {
		const config = getAdminEnv(env);
		if (!(await isAdminRequest(request, config.secret))) {
			return json({ error: "未登录" }, 401);
		}
		return json({ posts: await listGitHubPosts(config) });
	} catch (error) {
		return json({ error: error instanceof Error ? error.message : "文章列表读取失败" }, 500);
	}
}
