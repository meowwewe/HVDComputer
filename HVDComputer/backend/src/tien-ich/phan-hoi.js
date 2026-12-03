export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify({ thanh_cong: status < 400, du_lieu: data, thong_bao: status >= 400 ? data : null }), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers }
  });
}

export function loi(message, status = 400) {
  return json(message, status);
}

export function laySo(value, macDinh = 0) {
  if (value == null || value === "") return macDinh;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : macDinh;
}
