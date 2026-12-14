/**
 * Proxy trial: https://aprilivia.iqbalfauzan.my.id/photobooth* -> ORIGIN_URL (path & query utuh).
 * Aplikasi sudah memakai basePath "/photobooth", jadi path TIDAK diubah.
 */
export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);
    if (incoming.pathname !== "/photobooth" && !incoming.pathname.startsWith("/photobooth/")) {
      return new Response("Not found", { status: 404 });
    }
    const origin = new URL(env.ORIGIN_URL);
    const target = new URL(incoming.pathname + incoming.search, origin);

    const headers = new Headers(request.headers);
    headers.set("X-Forwarded-Host", incoming.host);
    headers.set("X-Forwarded-Proto", "https");

    // redirect: "manual" agar Location relatif dari Next (mis. /photobooth) diteruskan ke browser apa adanya.
    return fetch(
      new Request(target.toString(), {
        method: request.method,
        headers,
        body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
        redirect: "manual",
      })
    );
  },
};
