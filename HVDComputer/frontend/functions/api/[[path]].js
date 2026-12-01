export async function onRequest({ request, env }) {
  if (!env.API_BASE_URL) {
    return new Response(JSON.stringify({
      thanh_cong: false,
      du_lieu: "Chưa cấu hình địa chỉ Worker API.",
      thong_bao: "Chưa cấu hình địa chỉ Worker API."
    }), { status: 503, headers: { "Content-Type": "application/json; charset=utf-8" } });
  }

  const upstreamBase = new URL(env.API_BASE_URL);
  if (upstreamBase.protocol !== "https:") {
    return new Response(JSON.stringify({
      thanh_cong: false,
      du_lieu: "Địa chỉ Worker API phải dùng HTTPS.",
      thong_bao: "Địa chỉ Worker API phải dùng HTTPS."
    }), { status: 500, headers: { "Content-Type": "application/json; charset=utf-8" } });
  }

  const upstreamUrl = new URL(request.url);
  upstreamUrl.protocol = upstreamBase.protocol;
  upstreamUrl.host = upstreamBase.host;
  return fetch(new Request(upstreamUrl, request));
}
