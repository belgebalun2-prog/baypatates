# Bay Patates

Kurulum (Cloudflare Pages):
1. Bu klasörün içindekileri GitHub deposuna yükle (`public`, `functions`, `README.md`).
2. Cloudflare > Workers & Pages > Create application > Pages > Connect to Git > depoyu seç.
3. Framework preset: None · Build command: boş · Build output directory: `public`
4. Custom domains > `baypatates.com` ve `www.baypatates.com` ekle.

iyzico (sonradan): Proje > Settings > Variables and Secrets (ikisini de Secret olarak):
`IYZICO_API_KEY`, `IYZICO_SECRET_KEY`
Test için ayrıca `IYZICO_BASE_URL = https://sandbox-api.iyzipay.com` (sandbox anahtarlarıyla).
Sonra Deployments > son dağıtım > Retry deployment. Kart seçeneği kendiliğinden açılır.

Değiştirme:
- Fiyat/ürün: `public/js/urunler.js`
- WhatsApp ve IBAN (sipariş formu): `public/js/ayarlar.js`
- Telefon sayfa başlıklarında da yazılı: değişirse tüm `.html` dosyalarında da değiştir.
- Sarı işaretli `[...]` alanlar: `sozlesme.html`, `iade.html`, `kvkk.html`, `iletisim.html`
