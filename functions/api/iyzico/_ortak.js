export const aktif = env => Boolean(env.IYZICO_API_KEY && env.IYZICO_SECRET_KEY);

export async function iyzico(env, yol, govde) {
  const taban = env.IYZICO_BASE_URL || "https://api.iyzipay.com";
  const body = JSON.stringify(govde);
  const rnd = Date.now() + crypto.randomUUID().replace(/-/g, "").slice(0, 10);
  const kodla = new TextEncoder();
  const anahtar = await crypto.subtle.importKey("raw", kodla.encode(env.IYZICO_SECRET_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const imza = [...new Uint8Array(await crypto.subtle.sign("HMAC", anahtar, kodla.encode(rnd + yol + body)))]
    .map(b => b.toString(16).padStart(2, "0")).join("");
  const yetki = btoa(`apiKey:${env.IYZICO_API_KEY}&randomKey:${rnd}&signature:${imza}`);
  const r = await fetch(taban + yol, {
    method: "POST",
    headers: { Authorization: "IYZWSv2 " + yetki, "x-iyzi-rnd": rnd, "Content-Type": "application/json" },
    body
  });
  return r.json();
}
