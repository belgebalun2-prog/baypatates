import { URUNLER, BOYLAR, EN_FAZLA_ADET } from "./urunler.js?v=4";
import { AYARLAR } from "./ayarlar.js?v=4";

const $ = s => document.querySelector(s);
const tl = n => n.toLocaleString("tr-TR") + " ₺";
const sepet = {}; // "hollanda-10": adet

const cizim = $("#cizim").innerHTML;
const sec = {}; // ürün başına seçili adet

$("#urunler").innerHTML = URUNLER.map(u => `
  <article class="urun" data-id="${u.id}">
    <div class="gorsel">${cizim}</div>
    <div class="bilgi">
      <h3>${u.ad}</h3>
      <p class="alt-baslik">Kızartmalık Agria patates</p>
      <div class="boylar" role="radiogroup" aria-label="${u.ad} paket boyu">
        ${BOYLAR.map((b, i) => `<label><input type="radio" name="boy-${u.id}" value="${b.kg}" ${i ? "" : "checked"}><span><em>${b.kg} kg</em><strong>${tl(b.fiyat)}</strong><small>Kargo dahil</small></span></label>`).join("")}
      </div>
      <div class="fiyat"><span>Toplam</span><strong>${tl(BOYLAR[0].fiyat)}</strong></div>
      <div class="satir">
        <div class="adet"><button type="button" data-s="-1" aria-label="Azalt">−</button><output>1</output><button type="button" data-s="1" aria-label="Artır">+</button></div>
        <button type="button" class="btn ekle">Sepete ekle</button>
      </div>
    </div>
  </article>`).join("");

const secili = kart => BOYLAR.find(b => b.kg === +kart.querySelector("input:checked").value);
function fiyatYaz(kart) {
  const id = kart.dataset.id, boy = secili(kart);
  kart.querySelector("output").textContent = sec[id] || 1;
  kart.querySelector(".fiyat strong").textContent = tl(boy.fiyat * (sec[id] || 1));
  kart.querySelector(".kg").textContent = boy.kg;
}
$("#urunler").addEventListener("change", e => fiyatYaz(e.target.closest(".urun")));
$("#urunler").addEventListener("click", e => {
  const kart = e.target.closest(".urun"), b = e.target.closest("button");
  if (!b) return;
  const id = kart.dataset.id;
  if (b.dataset.s) { sec[id] = Math.min(Math.max((sec[id] || 1) + +b.dataset.s, 1), EN_FAZLA_ADET); fiyatYaz(kart); return; }
  degistir(`${id}-${secili(kart).kg}`, sec[id] || 1);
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
  const n = k.reduce((t, x) => t + x.adet, 0);
  $("#sayac").textContent = n;
  document.body.classList.toggle("sepetli", n > 0);
  $(".alt-sepet").hidden = !n;
  $("#altAdet").textContent = `${n} paket · ${tl(toplam())}`;
}
$("#sepet").addEventListener("click", e => {
  const b = e.target.closest("button[data-a]");
  if (b) degistir(b.dataset.a, +b.dataset.f);
});

const form = $("#form");
const odeme = () => form.odeme.value;
const dugmeYazi = { havale: "Siparişi WhatsApp'tan gönder", kart: "Kart ile öde" };
form.addEventListener("change", () => {
  $("#havale").hidden = odeme() !== "havale";
  $("#gonder").textContent = dugmeYazi[odeme()];
  form.eposta.required = odeme() === "kart";
  $("#epostaNot").textContent = odeme() === "kart" ? "" : "(isteğe bağlı)";
});

const siparisNo = "BP" + Date.now().toString(36).toUpperCase().slice(-6);
$("#siparisNo").textContent = siparisNo;
document.querySelectorAll(".kopyala").forEach(d => d.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(AYARLAR.iban.replace(/\s/g, "")); d.textContent = "Kopyalandı ✓"; }
  catch { d.textContent = "Elle kopyalayın"; }
}));

const mesaj = () => [
  `Merhaba, sipariş vermek istiyorum. (No: ${siparisNo})`,
  ...kalemler().map(k => `• ${k.adet} × ${k.ad} = ${tl(k.tutar)}`),
  `Toplam: ${tl(toplam())} (kargo dahil)`,
  `Ad Soyad: ${form.adsoyad.value.trim()}`,
  `Telefon: ${form.telefon.value.trim()}`,
  `Adres: ${form.adres.value.trim()} / ${form.ilce.value.trim()} / ${form.il.value.trim()}`,
  odeme() === "havale" ? `Ödeme: Havale/EFT\n${AYARLAR.unvan}\nIBAN: ${AYARLAR.iban}` : odeme() === "kart" ? "Ödeme: Kart (iyzico)" : ""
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
    try { localStorage.setItem("bp-siparis", mesaj()); } catch {}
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
