import { aktif, iyzico } from "./_ortak.js";

export async function onRequestPost({ request, env }) {
  const git = sorgu => Response.redirect(new URL("/sonuc?" + sorgu, request.url).toString(), 303);
  try {
    const token = (await request.formData()).get("token");
    if (!aktif(env) || !token) return git("durum=hata");
    // Sonuç iyzico'dan ayrıca sorgulanır; gelen POST'a güvenilmez.
    const s = await iyzico(env, "/payment/iyzipos/checkoutform/auth/ecom/detail", { locale: "tr", token });
    if (s.status === "success" && s.paymentStatus === "SUCCESS")
      return git(new URLSearchParams({ durum: "basarili", odeme: s.paymentId }).toString());
  } catch {}
  return git("durum=hata");
}
