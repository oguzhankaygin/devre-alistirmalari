# Türkçe Devre Laboratuvarı Alıştırmaları

Mühendislik, fen ve programlama odaklı okullarda temel elektrik devrelerini öğrenen öğrenciler için ücretsiz bir pratik aracı. Ohm yasası, seri ve paralel dirençler, karma devreler, gerilim bölücü, güç, RC ve Kirchhoff konularında rastgele sorular üretir.

[Tarayıcıda kullan](https://oguzhankaygin.github.io/devre-alistirmalari/)

## Üç kullanım yolu

1. **Çevrimdışı alıştırma.** Türü seçip SVG devresini incele. Yanıtını `4,7 kΩ`, `2,2 mA` veya `1e-3 A` biçiminde girebilirsin. Soru bağlantısı aynı tür ve tohumu taşır. On soruluk setin sonunda çözdüğün soru sayısını ve ilk deneme sonucunu görürsün.
2. **Claude’da aç.** Düğme, soru ve yanıt bağlamını içeren Sokratik istemi kopyalar ve Claude’u ayrı sekmede açar. Panoya erişilemiyorsa istemi alandan kopyala. Kendi Claude hesabında yeni bir sohbete yapıştır.
3. **Claude’un yanıtını yapıştır.** JSON yanıtını uygulamaya yapıştır ve incele. Uygulama alanları ve alıntıları doğrular, olası sayısal uyuşmazlığı işaretler.

## Gizlilik

Alıştırmalar tarayıcıda hesaplanır. İlerleme kutusunu işaretlersen doğru ve deneme sayıları bu tarayıcıda saklanır. **Verilerimi sil** düğmesi sayaçları ve tarayıcı kaydını siler. Claude, kendi sohbetine yapıştırdığın istemi alır.

## Yerel çalıştırma

```sh
python3 -m http.server -d docs
```

Tarayıcıda `http://localhost:8000` adresini aç. GitHub Pages için yayın kaynağı `docs/` klasörüdür.

## Testler

Node.js 22 ile:

```sh
npm test
for dosya in docs/*.js docs/lib/*.js; do node --check "$dosya" || exit; done
```

## Sınırlamalar

- Devreler ideal bileşen ve kaynak kullanır. Gerilim bölücü yüksüzdür.
- Claude doğrulaması şema, alıntı ve basit birim/sayı eşleşmesiyle sınırlıdır. Devre hesabı uygulamada yapılır.
- Çevrimdışı kullanım için ilk ziyarette önbelleğin HTTPS veya localhost üzerinden hazırlanması gerekir. Claude kullanımı internet bağlantısı gerektirir.
- Ana ekrana ekleme için PNG ikonları yayın öncesi `docs/ikon.svg` üzerinden 192×192 ve 512×512 olarak üretilir.

## Gerekli bilgiler

Yok.
