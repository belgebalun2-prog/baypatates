import { URUNLER, BOYLAR, EN_FAZLA_ADET } from "./urunler.js";
import { AYARLAR } from "./ayarlar.js";

const $ = s => document.querySelector(s);
const tl = n => n.toLocaleString("tr-TR") + " ₺";
const sepet = {}; // "hollanda-10": adet

const cuval = kg => `<svg viewBox="0 0 120 120" aria-hidden="true">
<path d="M32 30h56l10 74q1 9-9 9H31q-10 0-9-9z" fill="#c9a06a"/>
<path d="M38 12l12 8 10-9 10 9 12-8-4 18H42z" fill="#b58a52"/><rect x="40" y="28" width="40" height="6" rx="3" fill="#00582f"/>
<ellipse cx="60" cy="67" rx="26" ry="20" fill="#ffc738" transform="rotate(-18 60 67)"/>
<circle cx="50" cy="71" r="2.5" fill="#00582f"/><circle cx="70" cy="60" r="2.5" fill="#00582f"/>
<text x="60" y="103" text-anchor="middle" font-size="15" font-weight="800" fill="#00582f">${kg} KG</text></svg>`;

$("#urunler").innerHTML = URUNLER.map(u => `
  <article class="kart">
    <h3>${u.ad}</h3>
    <p class="ack">Kızartmalık Agria patates</p>
    <div class="gorsel">${cuval(BOYLAR[0].kg)}</div>
    <div class="boylar" role="radiogroup" aria-label="${u.ad} paket boyu">
      ${BOYLAR.map((b, i) => `<label><input type="radio" name="boy-${u.id}" value="${b.kg}" ${i ? "" : "checked"}>
        <span><b>${b.kg} kg</b>${tl(b.fiyat)}<small>kargo dahil</small></span></label>`).join("")}
    </div>
    <button class="btn ekle" data-id="${u.id}">Sepete ekle</button>
  </article>`).join("");

$("#urunler").addEventListener("change", e => {
  e.target.closest(".kart").querySelector(".gorsel").innerHTML = cuval(e.target.value);
});
$("#urunler").addEventListener("click", e => {
  const b = e.target.closest(".ekle");
  if (!b) return;
  const kg = b.closest(".kart").querySelector("input:checked").value;
  degistir(`${b.dataset.id}-${kg}`, 1);
  $("#siparis").scrollIntoView({ behavior: "smooth" });
});

const kalemler = () => Object.entries(sepet).map(([anahtar, adet]) => {
  const [id, kg] = anahtar.split("-");
  const urun = URUNLER.find(u => u.id === id);
  const boy = BOYLAR.find(b => b.kg === +kg);
  return { anahtar, id, kg: boy.kg, adet, ad: `${urun.ad} ${boy.kg} kg`, tutar: boy.fiyat * adet };
});
const toplam = () => kalemler().reduce((t, k) => t + k.tutar, 0);

function degistir(anahtar, fark) {
  const yeni = Math.min((sepet[anahtar] || 0) + fark, EN_FAZLA_ADET);
  if (yeni > 0) sepet[anahtar] = yeni; else delete sepet[anahtar];
  ciz();
}
function ciz() {
  const k = kalemler();
  $("#sepet").innerHTML = k.length ? k.map(x => `
    <li><span>${x.ad}</span>
      <span class="adet"><button type="button" data-a="${x.anahtar}" data-f="-1" aria-label="Azalt">−</button>${x.adet}<button type="button" data-a="${x.anahtar}" data-f="1" aria-label="Artır">+</button></span>
      <b>${tl(x.tutar)}</b></li>`).join("") : `<li class="bos">Sepetiniz boş. Yukarıdan ürün ekleyin.</li>`;
  $("#toplam").textContent = tl(toplam());
}
$("#sepet").addEventListener("click", e => {
  const b = e.target.closest("button[data-a]");
  if (b) degistir(b.dataset.a, +b.dataset.f);
});

const form = $("#form");
const odeme = () => form.odeme.value;
const dugmeYazi = { whatsapp: "WhatsApp ile sipariş ver", havale: "Siparişi WhatsApp'tan bildir", kart: "Kart ile öde" };
form.addEventListener("change", () => {
  $("#havale").hidden = odeme() !== "havale";
  $("#gonder").textContent = dugmeYazi[odeme()];
  form.eposta.required = odeme() === "kart";
  $("#epostaNot").textContent = odeme() === "kart" ? "" : "(isteğe bağlı)";
});

const siparisNo = "BP" + Date.now().toString(36).toUpperCase().slice(-6);
$("#siparisNo").textContent = siparisNo;
$("#iban").textContent = AYARLAR.iban;
$("#unvan").textContent = AYARLAR.unvan;
$("#kopyala").addEventListener("click", async e => {
  try { await navigator.clipboard.writeText(AYARLAR.iban.replace(/\s/g, "")); e.target.textContent = "Kopyalandı ✓"; }
  catch { e.target.textContent = "Elle kopyalayın"; }
});

const mesaj = () => [
  `Merhaba, sipariş vermek istiyorum. (No: ${siparisNo})`,
  ...kalemler().map(k => `• ${k.adet} × ${k.ad} = ${tl(k.tutar)}`),
  `Toplam: ${tl(toplam())} (kargo dahil)`,
  `Ad Soyad: ${form.adsoyad.value.trim()}`,
  `Telefon: ${form.telefon.value.trim()}`,
  `Adres: ${form.adres.value.trim()} / ${form.ilce.value.trim()} / ${form.il.value.trim()}`,
  odeme() === "havale" ? "Ödeme: Havale/EFT" : "Ödeme: WhatsApp'ta konuşalım"
].join("\n");
const waLink = m => `https://wa.me/${AYARLAR.whatsapp}?text=${encodeURIComponent(m)}`;

form.addEventListener("submit", async e => {
  e.preventDefault();
  const hata = $("#hata");
  hata.textContent = "";
  if (!kalemler().length) { hata.textContent = "Önce sepete ürün ekleyin."; return; }
  if (odeme() !== "kart") { location.href = waLink(mesaj()); return; }

  const dugme = $("#gonder");
  dugme.disabled = true;
  try {
    const r = await fetch("/api/iyzico/baslat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        siparisNo,
        kalemler: kalemler().map(({ id, kg, adet }) => ({ id, kg, adet })),
        musteri: Object.fromEntries(["adsoyad", "telefon", "eposta", "adres", "ilce", "il"].map(a => [a, form[a].value.trim()]))
      })
    });
    const c = await r.json();
    if (!r.ok || !c.url) throw new Error(c.hata || "Ödeme başlatılamadı.");
    try { localStorage.setItem("bp-siparis", mesaj().replace("Ödeme: WhatsApp'ta konuşalım", "Ödeme: Kart (iyzico)")); } catch {}
    location.href = c.url;
  } catch (err) {
    hata.textContent = err.message + " WhatsApp ile sipariş verebilirsiniz.";
    dugme.disabled = false;
  }
});

document.querySelectorAll("[data-wa]").forEach(a => a.href = waLink("Merhaba, patates siparişi hakkında bilgi almak istiyorum."));

// iyzico anahtarları Cloudflare'e eklenince kart seçeneği kendiliğinden açılır.
fetch("/api/iyzico/durum").then(r => r.json()).then(d => { if (d.aktif) $("#kartSecenek").hidden = false; }).catch(() => {});

ciz();
