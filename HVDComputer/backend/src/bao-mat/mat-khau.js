const encoder = new TextEncoder();

export function bytesToHex(bytes) {
  return [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function bamMatKhau(matKhau, muoi) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(matKhau), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: encoder.encode(muoi),
    iterations: 100000,
    hash: "SHA-256"
  }, key, 256);
  return bytesToHex(new Uint8Array(bits));
}

export async function taoMuoi() {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
}
