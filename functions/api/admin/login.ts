import {
	createSession,
	getAdminEnv,
	json,
	sessionCookie,
} from "../../_lib/admin";

export async function onRequestPost({ request, env }: { request: Request; env: Record<string, string | undefined> }) {
	try {
		const config = getAdminEnv(env);
		const body = (await request.json()) as {
			username?: string;
			password?: string;
		};
		if (body.username !== config.username || body.password !== config.password) {
			return json({ error: "用户名或密码错误" }, 401);
		}

		const token = await createSession(config.username, config.secret);
		return new Response(JSON.stringify({ ok: true }), {
			headers: {
				"Content-Type": "application/json; charset=utf-8",
				"Set-Cookie": sessionCookie(token),
			},
		});
	} catch (error) {
		return json({ error: error instanceof Error ? error.message : "登录失败" }, 500);
	}
}
