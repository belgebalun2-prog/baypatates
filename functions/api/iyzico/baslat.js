import { URUNLER, BOYLAR, EN_FAZLA_ADET } from "../../../public/js/urunler.js";
import { aktif, iyzico } from "./_ortak.js";

const hata = (mesaj, kod = 400) => Response.json({ hata: mesaj }, { status: kod });

export async function onRequestPost({ request, env }) {
  if (!aktif(env)) return hata("Kart ile ödeme henüz açık değil.", 503);
  let v;
  try { v = await request.json(); } catch { return hata("Geçersiz istek."); }

  // Fiyat tarayıcıdan alınmaz, sunucuda yeniden hesaplanır.
  const sepet = [];
  for (const k of Array.isArray(v.kalemler) ? v.kalemler.slice(0, 10) : []) {
    const urun = URUNLER.find(u => u.id === k.id);
    const boy = BOYLAR.find(b => b.kg === k.kg);
    if (!urun || !boy || !Number.isInteger(k.adet) || k.adet < 1 || k.adet > EN_FAZLA_ADET) return hata("Sepet hatalı.");
    sepet.push({ id: `${urun.id}-${boy.kg}`, name: `${k.adet} x ${urun.ad} ${boy.kg} kg`, category1: "Patates", itemType: "PHYSICAL", price: (boy.fiyat * k.adet).toFixed(2) });
  }
  if (!sepet.length) return hata("Sepet boş.");

  const m = v.musteri || {};
  const al = a => String(m[a] || "").trim().slice(0, 300);
  if (["adsoyad", "telefon", "eposta", "adres", "ilce", "il"].some(a => !al(a))) return hata("Lütfen tüm alanları doldurun.");

  const parcalar = al("adsoyad").split(/\s+/);
  const soyad = parcalar.length > 1 ? parcalar.pop() : "-";
  const adresTam = `${al("adres")} ${al("ilce")}/${al("il")}`;
  const adres = { contactName: al("adsoyad"), address: adresTam, city: al("il"), country: "Turkey" };
  const toplam = sepet.reduce((t, s) => t + Number(s.price), 0).toFixed(2);
  const no = String(v.siparisNo || "BP").replace(/[^A-Z0-9]/gi, "").slice(0, 20);
  const tel = "+90" + al("telefon").replace(/\D/g, "").replace(/^(90|0)/, "");

  const sonuc = await iyzico(env, "/payment/iyzipos/checkoutform/initialize/auth/ecom", {
    locale: "tr", conversationId: no, basketId: no, currency: "TRY", paymentGroup: "PRODUCT",
    price: toplam, paidPrice: toplam,
    callbackUrl: new URL("/api/iyzico/callback", request.url).toString(),
    buyer: {
      id: no, name: parcalar.join(" "), surname: soyad, email: al("eposta"), gsmNumber: tel,
      // iyzico bu alanı zorunlu tutuyor; TC kimlik no toplanmadığı için yer tutucu gönderilir.
      identityNumber: "11111111111",
      registrationAddress: adresTam, city: al("il"), country: "Turkey",
      ip: request.headers.get("CF-Connecting-IP") || "0.0.0.0"
    },
    shippingAddress: adres, billingAddress: adres, basketItems: sepet
  });

  if (sonuc.status !== "success" || !sonuc.paymentPageUrl) return hata(sonuc.errorMessage || "Ödeme başlatılamadı.", 502);
  return Response.json({ url: sonuc.paymentPageUrl });
}
