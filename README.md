# CO-IN – Ekip uygulaması

Telefon için hazırlanmış, tarayıcıda çalışan küçük bir ekip uygulaması.

## Giriş
Yalnızca `data.js` içindeki kullanıcılar, kendilerine verilen şifreyle giriş yapabilir. Kullanıcı adı ad soyaddır; büyük/küçük harf ve Türkçe karakter farkı önemsizdir. Şifreler kodda tutulmaz, yalnızca PBKDF2-SHA256 özetleri durur.

> Not: Sunucu olmadığı için giriş tarayıcıda kontrol edilir. Bu, uygulamayı bilmeyenleri dışarıda tutar ama gerçek bir güvenlik katmanı değildir.

## Bölümler
- **Ana Sayfa:** profil (fotoğraf), kısayollar, bugünün nöbeti, haftalık ofis günlerin, sohbetler
- **Games:** Satranç (bilgisayara karşı veya 2 oyunculu)
- **Takvim:** ofis günlerini işaretleme, günlük nöbet listesi, ekip listesi, raporlar
- **Chat:** kanallar, duyurular, görevler, paylaşılan bağlantılar

Ofis günleri, mesajlar, duyurular, görevler ve fotoğraf yalnızca kullanıcının kendi cihazında saklanır.

## Nöbet listesi ve ekipler
`data.js` içinde:
- `duty`: belirli günlerin nöbetçileri (`'2026-12-07': ['Ad Soyad', 'Ad Soyad']`)
- `dutyRotation`: tarihi tanımlı olmayan iş günlerinde sırayla dönen gruplar
- her kullanıcının `team` alanı: `collection`, `dunning`, `invoicing` veya boş

## Yayınlama (Netlify)
Klasörü app.netlify.com'da **Deploy manually** alanına sürükleyin ya da depoyu "Import from Git" ile bağlayın (build komutu yok, yayın klasörü kök dizin).
