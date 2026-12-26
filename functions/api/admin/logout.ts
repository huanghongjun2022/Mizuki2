import { clearSessionCookie } from "../../_lib/admin";

export function onRequestPost() {
	return new Response(JSON.stringify({ ok: true }), {
		headers: {
			"Content-Type": "application/json; charset=utf-8",
			"Set-Cookie": clearSessionCookie(),
		},
	});
}
