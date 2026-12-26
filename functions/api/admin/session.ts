import { getAdminEnv, isAdminRequest, json } from "../../_lib/admin";

export async function onRequestGet({ request, env }: { request: Request; env: Record<string, string | undefined> }) {
	try {
		const config = getAdminEnv(env);
		return json({ authenticated: await isAdminRequest(request, config.secret) });
	} catch (error) {
		return json({ error: error instanceof Error ? error.message : "会话检查失败" }, 500);
	}
}
