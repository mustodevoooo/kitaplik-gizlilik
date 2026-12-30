# kitaplikapp.com

Kitaplık uygulamasının tanıtım ve hukuki metin sitesi. GitHub Pages'te
barındırılıyor, ücretsiz.

## Sayfalar

| Adres | Dosya | Ne için |
|---|---|---|
| `/` | `index.html` | Tanıtım |
| `/gizlilik/` | `gizlilik/index.html` | Gizlilik Politikası — App Store ve Play Store zorunlu tutuyor |
| `/kosullar/` | `kosullar/index.html` | Kullanım Koşulları |
| `/destek/` | `destek/index.html` | Destek, SSS, iletişim |
| `/kitaplar/`, `/kitap/…/` | `kitaplar/`, `kitap/` | Katalog sayfaları. **Elle düzenlemeyin**, betik üretiyor |

Kitap sayfaları `kitap_uygulama` deposundan üretiliyor:
`python3 tools/kitap_sayfalari.py <bu klasör>`. Site haritasını da yeniliyor.
`kitap/adresler.json` silinmemeli: adreslerin aynı kalmasını sağlıyor.
`stil.css` veya `site.js` değişince betik yeniden çalıştırılmalı.

Ortak stil `stil.css` dosyasında; dört sayfa da onu kullanıyor.

`site.js` sayfayı cihaza göre uyarlıyor (iPhone, Android, bilgisayar).
**Uygulama Play Store'a çıkınca** bu dosyadaki `PLAY_YAYINDA` değerini
`true` yapın: "Google Play'de yakında" yazısı çalışan düğmeye döner.

`stil.css` veya `site.js` değişince sayfalardaki `?v=` değeri dosyanın
sha256 özetinin ilk 8 hanesiyle yenilenmeli; yoksa tarayıcı eskisini
kullanıyor.

## Yollar GÖRELİ olmalı

Bağlantılar `/gizlilik/` değil `../gizlilik/` biçiminde yazıldı. Sebep:
özel alan adı bağlanmadan önce site
`mustodevoooo.github.io/kitaplik-gizlilik/` **alt yolunda** duruyor ve
orada mutlak yollar kökü (`mustodevoooo.github.io/`) gösterip 404 veriyor.
Göreli yollar her iki adreste de çalışıyor.

## Metnin kaynağı nerede

Gizlilik ve koşullar metinlerinin kaynağı uygulamanın kendi deposunda:
`mustodevoooo/kitap_uygulama` içinde `docs/gizlilik/` ve `docs/kosullar/`.
**Önce orada değiştirin**, sonra buraya kopyalayın; yoksa iki kopya
ayrışıyor — nitekim ayrışmıştı: yayındaki sayfa, çökme raporu bölümü
eklenmeden önceki sürümde kalmıştı.

## Özel alan adı

`kitaplikapp.com` Hostinger'da kayıtlı; site GitHub Pages'te duruyor.
Alan adını bağlamak için depoya `CNAME` dosyası eklenir ve Hostinger'ın
DNS panelinde GitHub'ın A kayıtları tanımlanır.

**DNS hazır olmadan `CNAME` dosyasını eklemeyin:** GitHub Pages o anda
özel alan adına geçer ve `github.io` adresi yönlenir; DNS daha yayılmadıysa
site — ve App Store'da kayıtlı gizlilik politikası adresi — bir süre
erişilemez olur.

E-posta Hostinger'da kalıyor: MX kayıtlarına dokunulmuyor, bu yüzden
`info@kitaplikapp.com` etkilenmiyor.
