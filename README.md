# Türkçe Devre Laboratuvarı Alıştırmaları

Mühendislik, fen ve programlama odaklı okullarda temel elektrik devrelerini öğrenen öğrenciler için ücretsiz bir pratik aracı. Ohm yasası, seri ve paralel dirençler, karma devreler, gerilim bölücü, güç, RC, Kirchhoff ve dijital mantık konularında rastgele sorular üretir.

[Tarayıcıda kullan](https://oguzhankaygin.github.io/devre-alistirmalari/)

## Üç kullanım yolu

1. **Çevrimdışı alıştırma.** Türü seçip SVG devresini incele. Yanıtını `4,7 kΩ`, `2,2 mA` veya `1e-3 A` biçiminde girebilirsin; `4.7K`, `4k7`, `5v`, `2,2ma`, `3 amper`, `2 sn` gibi gündelik yazımlar da kabul edilir. Soru bağlantısı aynı tür ve tohumu taşır. On soruluk setin sonunda çözdüğün soru sayısını ve ilk deneme sonucunu görürsün.
2. **Claude’da aç.** Düğme, soru ve yanıt bağlamını içeren Sokratik istemi kopyalar ve Claude’u ayrı sekmede açar. Panoya erişilemiyorsa istemi alandan kopyala. Kendi Claude hesabında yeni bir sohbete yapıştır.
3. **Claude’un yanıtını yapıştır.** JSON yanıtını uygulamaya yapıştır ve incele. Uygulama alanları ve alıntıları doğrular, olası sayısal uyuşmazlığı işaretler.

## Dijital mantık

1. **Alıştırma türü** menüsündeki **Dijital mantık** grubundan seçim yap. Doğruluk tablosunda her satırın Q değerini 0 veya 1 olarak doldur. İfadeden çıkış sorusunda verilen girişler için tek bir bit yaz.
2. **Devreden ifade** sorusunda devrenin Q çıkışını Boole ifadesiyle yaz. Uygulama bütün giriş birleşimlerini karşılaştırır. **Sadeleştirme** sorusu 3 değişkenli bir minterm listesi verir. **Karnaugh haritası** 3 veya 4 değişkenlidir ve eksenleri Gray kodu sırasındadır. Bu iki türde önce çarpım terimi sayısı, eşitlikte toplam değişken kullanımı en aza indirilir. Örneğin `Σm(0, 1, 2, 3)` için `A'` yeterlidir.
3. **Kontrol et** ile yanlış satırları veya eşdeğerliği bozan bir giriş birleşimini gör. **Adım adım çözüm** bölümünde kapıların ara çıkışlarını veya sade ifadenin kapsadığı mintermleri incele. Aynı soruyu paylaşmak için **Soru bağlantısını kopyala** düğmesini kullan.
4. **10 soruluk set başlat** seçili mantık türünden başlar ve beş türün her birini iki kez sorar. **Seti yazdır** açık olan seti kullanır. Set açmadıysan seçili konu grubundan yeni bir çalışma kâğıdı üretir. Cevap anahtarı ayrı bir sayfada başlar.

| İşlem | Kabul edilen yazımlar |
| --- | --- |
| AND | `A·B`, `A*B`, `AB` |
| OR | `A+B` |
| NOT | `A'`, `¬A`, `!A`, `~A` |
| XOR | `A⊕B`, `A^B` |

İşlem önceliği NOT → AND → XOR → OR. Önceliği parantezle değiştirebilirsin. Örneğin `(A·B)' + C` ve `!A + !B + C` eşdeğerdir. Sabit `0` ve `1` kullanılabilir. İfadeler 500 karakter ve en fazla dört değişkenle sınırlıdır. Üretilen kapı devreleri 2–3 girişli ve en fazla üç kapı kademelidir. Minterm ve Karnaugh sorularında önemsiz durum (don't-care) kullanılmaz.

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
- Claude doğrulaması JSON alanlarını, öğrenci alıntılarını ve sonuç uyuşmazlıklarını denetler. Mantık sorularında önerilen bitler veya Boole ifadesi sınanır. Devre hesabı uygulamada yapılır.
- Çevrimdışı kullanım için ilk ziyarette önbelleğin HTTPS veya localhost üzerinden hazırlanması gerekir. Claude kullanımı internet bağlantısı gerektirir.
- Ana ekrana ekleme için PNG ikonları yayın öncesi `docs/ikon.svg` üzerinden 192×192 ve 512×512 olarak üretilir.

## Gerekli bilgiler

Yok.
