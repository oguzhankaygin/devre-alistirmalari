import {yaz} from './lib/birim.js';
import {istemUret, yanitAyikla} from './lib/claude.js';
import {soruUret, turler, yanitKontrol} from './lib/devre.js';
import {ilerlemeOku, paylasimOku, paylasimYaz, setOzeti, setSorulari, setUzunlugu, turAdlari, yeniSoruUret} from './lib/oturum.js';
import {ifadeSiniri, kapiAdimlari, mantikTurleri, sadeAdimlari} from './lib/mantik.js';
import {semaUret} from './lib/sema.js';

const al = id => document.getElementById(id);
const yazdir = (id, metin) => { al(id).textContent = metin; };
const anahtar = 'devre-alistirmalari-ilerleme-v1';
let ilerleme = ilerlemeOku();
let soru;
let deneme;
let ipucu;
let cozuldu;
let set;
let claudeBaglami;

function eleman(etiket, metin) {
  const dugum = document.createElement(etiket);
  dugum.textContent = metin;
  return dugum;
}

const mantikGrubu = document.createElement('optgroup');
mantikGrubu.label = 'Dijital mantık';
for (const tur of turAdlari) {
  const secenek = eleman('option', turler[tur][0]);
  secenek.value = tur;
  (Object.hasOwn(mantikTurleri, tur) ? mantikGrubu : al('tur')).append(secenek);
}
al('tur').append(mantikGrubu);

try {
  const kayit = JSON.parse(localStorage.getItem(anahtar));
  if (kayit?.onay === true) {
    al('onay').checked = true;
    ilerleme = ilerlemeOku(kayit.ilerleme);
  }
} catch {
  yazdir('veri-durum', 'Tarayıcı kaydı okunamadı. İlerlemen bu oturumda tutulur.');
}

function ilerlemeGoster() {
  const satirlar = turAdlari.map(tur => {
    const satir = document.createElement('tr');
    const baslik = eleman('th', turler[tur][0]);
    baslik.scope = 'row';
    const {dogru, deneme: toplam} = ilerleme[tur];
    satir.append(baslik, eleman('td', `${dogru} / ${toplam}`));
    return satir;
  });
  al('ilerleme').replaceChildren(...satirlar);
}

function kaydiGuncelle() {
  try {
    if (al('onay').checked) localStorage.setItem(anahtar, JSON.stringify({onay: true, ilerleme}));
    else localStorage.removeItem(anahtar);
    yazdir('veri-durum', al('onay').checked ? 'İlerleme bu tarayıcıya kaydedildi.' : 'Tarayıcı kaydı silindi.');
  } catch {
    yazdir('veri-durum', 'Tarayıcı kaydına erişilemedi.');
  }
}

function svgOlustur(soru) {
  const {genislik, yukseklik, aciklama, dugumler} = semaUret(soru);
  const svgAlani = 'http://www.w3.org/2000/svg';
  function svgDugumu({etiket, nitelikler, metin, cocuklar}) {
    const dugum = document.createElementNS(svgAlani, etiket);
    for (const [ad, deger] of Object.entries(nitelikler)) dugum.setAttribute(ad, deger);
    if (metin !== undefined) dugum.textContent = metin;
    if (cocuklar) dugum.append(...cocuklar.map(svgDugumu));
    return dugum;
  }
  return svgDugumu({etiket: 'svg', nitelikler: {
    viewBox: `0 0 ${genislik} ${yukseklik}`, role: 'img', 'aria-label': aciklama,
    ...(soru.mantik ? {class: 'kapi-semasi', width: genislik, height: yukseklik} : {})
  }, cocuklar: dugumler});
}

function tabloOlustur(baslik, sutunlar, satirlar, satirBasliklari = false) {
  const tablo = eleman('table', '');
  tablo.className = 'mantik-tablosu';
  tablo.createCaption().textContent = baslik;
  const ust = tablo.createTHead().insertRow();
  for (const sutun of sutunlar) {
    const hucre = eleman('th', sutun);
    hucre.scope = 'col';
    ust.append(hucre);
  }
  const govde = tablo.createTBody();
  for (const degerler of satirlar) {
    const satir = govde.insertRow();
    degerler.forEach((deger, i) => {
      const hucre = satirBasliklari && i === 0 ? eleman('th', '') : eleman('td', '');
      if (satirBasliklari && i === 0) hucre.scope = 'row';
      if (typeof deger === 'object') hucre.append(deger);
      else hucre.textContent = deger;
      satir.append(hucre);
    });
  }
  return tablo;
}

function haritaOlustur({harita, degiskenler}) {
  const {satirlar, sutunlar, degerler} = harita;
  const baslik = `${degiskenler.slice(0, -2).join('')} / ${degiskenler.slice(-2).join('')}`;
  return tabloOlustur('Karnaugh haritası', [baslik, ...sutunlar],
    satirlar.map((satir, i) => [satir, ...degerler[i]]), true);
}

const bitAlanlari = () => [...al('bit-yanitlari').querySelectorAll('input')];
const ogrenciYaniti = () => soru.tur === 'dogruluk'
  ? bitAlanlari().map(girdi => girdi.value || '·').join('') : al('yanit').value;

function dogrulukGirdileri(soru) {
  return tabloOlustur('Çıkış sütununu doldur', [...soru.degiskenler, 'Q'], soru.tablo.map(({giris}) => {
    const bit = eleman('input', '');
    bit.type = 'text';
    bit.inputMode = 'numeric';
    bit.maxLength = 1;
    bit.autocomplete = 'off';
    const ad = Object.entries(giris).map(([ad, deger]) => `${ad} = ${deger}`).join(', ');
    bit.setAttribute('aria-label', `${ad} için Q`);
    const hucre = eleman('div', '');
    const durum = eleman('span', '');
    durum.className = 'bit-durum';
    hucre.append(bit, durum);
    return [...Object.values(giris), hucre];
  }));
}

function yanitiKilitle() {
  al('yanit').readOnly = true;
  for (const girdi of bitAlanlari()) girdi.readOnly = true;
  al('yanit-form').querySelector('button').disabled = true;
}

function cozumOlustur(soru) {
  const govde = al('cozum-icerik');
  govde.replaceChildren();
  if (soru.sade) {
    const {ifade, terim, harf} = soru.sade;
    govde.append(eleman('p', `En sade örnek Q = ${ifade}. ${terim} terim, ${harf} değişken kullanımı.`));
    const {gruplar, satirlar} = sadeAdimlari(soru);
    const liste = eleman('ol', '');
    liste.append(...gruplar.map(({metin, mintermler}) => eleman('li', `Σm(${mintermler.join(', ')}) → ${metin}`)));
    govde.append(liste, tabloOlustur('Her grup bir çarpım terimi verir',
      [...soru.degiskenler, ...gruplar.map(({metin}) => metin), 'Q'], satirlar));
    return;
  }
  const adimlar = kapiAdimlari(soru.agac);
  const liste = eleman('ol', '');
  liste.append(...adimlar.map(({ad, aciklama}) => eleman('li', `${ad} = ${aciklama}`)));
  const satirlar = soru.satir === null ? soru.tablo : [soru.tablo[soru.satir]];
  govde.append(liste, tabloOlustur('Kapı çıkışları', [...soru.degiskenler, ...adimlar.map(({ad}) => ad)],
    satirlar.map(({giris, adimlar}) => [...Object.values(giris), ...adimlar])));
}

function mantikBildirim(sonuc, bildirim) {
  const yanlis = new Set(sonuc.yanlis);
  bitAlanlari().forEach((girdi, i) => {
    const hata = !/^[01]$/.test(girdi.value) || yanlis.has(i);
    if (hata) girdi.setAttribute('aria-invalid', 'true');
    else girdi.removeAttribute('aria-invalid');
    girdi.nextElementSibling.textContent = hata ? 'Kontrol et' : '';
  });
  if (sonuc.aciklama) bildirim.textContent = sonuc.aciklama;
  else if (sonuc.durum === 'dogru') bildirim.textContent = 'Doğru.';
  else if (soru.tur === 'cikis') bildirim.textContent = 'Çıkış değeri yanlış. Ara kapıları kontrol et.';
  else if (soru.tur === 'dogruluk') bildirim.textContent = `${yanlis.size} satır yanlış. İşaretli çıkışları kontrol et.`;
  else {
    const {giris} = soru.tablo[sonuc.yanlis[0]];
    bildirim.textContent = `İfade eşdeğer değil. Şu girişlerle tekrar dene: ${Object.entries(giris)
      .map(([ad, deger]) => `${ad} = ${deger}`).join(', ')}.`;
  }
}

function setDurumu() {
  al('set-durum').hidden = !set;
  al('tur').disabled = Boolean(set && !set.bitti);
  yazdir('set', set && !set.bitti ? 'Seti bitir' : '10 soruluk set başlat');
  yazdir('yeni', set && !set.bitti ? cozuldu ? 'Sonraki soru' : 'Soruyu geç' : 'Yeni soru');
  if (!set) return;
  if (!set.bitti) {
    yazdir('set-durum', `Çalışma seti · Soru ${set.sonuclar.length + 1} / ${setUzunlugu}`);
    return;
  }
  yanitiKilitle();
  const ozet = setOzeti(set);
  yazdir('set-durum', `Set sonucu · ${ozet.soru}/${setUzunlugu} soru · ${ozet.dogru} doğru · ${ozet.ilkDogru} ilk denemede doğru`);
}

function goster(yeniSoru, odaklan = true) {
  soru = yeniSoru;
  const {tur} = soru;
  deneme = 0;
  ipucu = 0;
  cozuldu = false;
  claudeBaglami = null;
  history.replaceState(null, '', paylasimYaz(soru));
  al('tur').value = tur;
  yazdir('baslik', turler[tur][0]);
  yazdir('soru', soru.metin);
  yazdir('teori', turler[tur][1]);
  const tabloSorusu = tur === 'dogruluk';
  al('yanit').hidden = al('yanit-etiket').hidden = tabloSorusu;
  al('yanit').required = !tabloSorusu;
  al('yanit').maxLength = soru.mantik ? ifadeSiniri : 160;
  al('yanit').inputMode = tur === 'cikis' ? 'numeric' : 'text';
  al('bit-yanitlari').replaceChildren(...(tabloSorusu ? [dogrulukGirdileri(soru)] : []));
  al('harita').replaceChildren(...(soru.harita ? [haritaOlustur(soru)] : []));
  al('cozum').hidden = true;
  al('cozum').open = false;
  al('cozum-icerik').replaceChildren();
  const ornek = tabloSorusu || tur === 'cikis' ? 'Çıkış için 0 veya 1 yaz.'
    : "Örnek: (A·B)' + C. AND için ·, * veya bitişik harfler, NOT için ', ¬, ! veya ~, XOR için ⊕ veya ^ kullanabilirsin.";
  yazdir('ornek', soru.mantik ? ornek : `Ondalık virgül veya nokta kullanabilirsin. Örnek: 4,7 ${soru.birim}. Birim yazmazsan ${soru.birim} kabul edilir.`);
  for (const id of ['yanit', 'claude-yanit', 'istem', 'baglanti']) al(id).value = '';
  for (const id of ['geri-bildirim', 'ipuclari', 'paylas-durum', 'claude-durum', 'claude-sonuc', 'claude-metin']) yazdir(id, '');
  for (const id of ['istem-alani', 'baglanti-alani']) al(id).hidden = true;
  al('yanit').readOnly = false;
  al('yanit-form').querySelector('button').disabled = false;
  al('ipucu').disabled = false;
  const sekil = !soru.mantik || (soru.agac && tur !== 'cikis');
  al('sema').hidden = !sekil;
  const kapi = Boolean(sekil && soru.mantik);
  al('sema').classList.toggle('kapi-kabi', kapi);
  if (kapi) al('sema').tabIndex = 0;
  else al('sema').removeAttribute('tabindex');
  al('sema').replaceChildren(...(sekil ? [svgOlustur(soru)] : []));
  kaydirmaIpucu();
  setDurumu();
  if (odaklan) al('baslik').focus();
}

// Dar ekranda kapı şeması kendi kabında kayar; kaydırılabileceğini görünür kıl.
function kaydirmaIpucu() {
  const sema = al('sema');
  al('sema-ipucu').hidden = !(sema.classList.contains('kapi-kabi') && !sema.hidden
    && sema.scrollWidth > sema.clientWidth + 1);
}
addEventListener('resize', kaydirmaIpucu);

const rastgeleTohum = () => crypto.getRandomValues(new Uint32Array(2)).join('-');

function yeni() {
  goster(yeniSoruUret(al('tur').value, rastgeleTohum(), soru));
}

function ipucuGoster() {
  if (ipucu >= 3) return;
  const satir = soru.ipuclari[ipucu];
  al('ipuclari').append(eleman('li', satir));
  ipucu++;
  al('ipucu').disabled = ipucu === 3;
}

al('yanit-form').addEventListener('submit', olay => {
  olay.preventDefault();
  if (cozuldu || set?.bitti) return;
  const sonuc = yanitKontrol(soru, ogrenciYaniti());
  const bildirim = al('geri-bildirim');
  bildirim.dataset.durum = sonuc.durum;
  if (soru.mantik) mantikBildirim(sonuc, bildirim);
  if (sonuc.durum === 'biçim' || sonuc.durum === 'boyut') {
    if (soru.mantik) return;
    bildirim.textContent = sonuc.durum === 'boyut' ? `Bu soru ${soru.birim} boyutunda bir yanıt istiyor.`
      : 'Sayıyı ve varsa birimi kontrol et. Örneğin 4,7 veya 1e-3.';
    return;
  }
  deneme++;
  ilerleme[soru.tur].deneme++;
  cozuldu = sonuc.durum === 'dogru';
  if (soru.mantik && al('cozum').hidden) {
    cozumOlustur(soru);
    al('cozum').hidden = false;
  }
  if (cozuldu) {
    ilerleme[soru.tur].dogru++;
    if (!soru.mantik) bildirim.textContent = `Doğru. Hesaplanan yanıt ${yaz(soru.cevap, soru.birim)}.`;
    yanitiKilitle();
    if (soru.mantik) {
      al('cozum').open = true;
      al('cozum').querySelector('summary').focus();
    } else al('yeni').focus();
  } else if (!soru.mantik) {
    bildirim.textContent = ['Yanıt hedef değerden farklı.', sonuc.aciklama].filter(Boolean).join(' ');
    ipucuGoster();
  }
  ilerlemeGoster();
  if (al('onay').checked) kaydiGuncelle();
  setDurumu();
});

function setSorusu() {
  goster(set.sorular[set.sonuclar.length]);
}

function sonucuKaydet() {
  set.sonuclar.push({dogru: cozuldu, ilk: cozuldu && deneme === 1});
}

al('yeni').addEventListener('click', () => {
  if (!set || set.bitti) {
    set = null;
    yeni();
    return;
  }
  sonucuKaydet();
  if (set.sonuclar.length === setUzunlugu) {
    set.bitti = true;
    setDurumu();
  } else setSorusu();
});

al('set').addEventListener('click', () => {
  if (set && !set.bitti) {
    if (deneme) sonucuKaydet();
    set.bitti = true;
    setDurumu();
  } else {
    set = {sonuclar: [], bitti: false, sorular: setSorulari(al('tur').value, rastgeleTohum())};
    setSorusu();
  }
});

al('set-yazdir').addEventListener('click', () => {
  const sorular = set?.sorular ?? setSorulari(al('tur').value, rastgeleTohum());
  const liste = eleman('ol', '');
  const cevaplar = eleman('ol', '');
  for (const soru of sorular) {
    const madde = eleman('li', '');
    madde.append(eleman('h2', turler[soru.tur][0]), eleman('p', soru.metin));
    if (!soru.mantik || (soru.agac && soru.tur !== 'cikis')) madde.append(svgOlustur(soru));
    if (soru.harita) madde.append(haritaOlustur(soru));
    if (soru.tur === 'dogruluk') {
      madde.append(tabloOlustur('Doğruluk tablosu', [...soru.degiskenler, 'Q'],
        soru.tablo.map(({giris}) => [...Object.values(giris), ''])));
      cevaplar.append(eleman('li', `Q (satır sırasıyla) = ${[...soru.cevap].join(', ')}`));
    } else {
      madde.append(eleman('p', 'Yanıt ______________________________'));
      cevaplar.append(eleman('li', soru.mantik ? soru.cevap : yaz(soru.cevap, soru.birim)));
    }
    liste.append(madde);
  }
  const cevapAnahtari = eleman('section', '');
  cevapAnahtari.className = 'cevap-anahtari';
  cevapAnahtari.append(eleman('h1', 'Cevap anahtarı'), cevaplar);
  al('yazdirma').replaceChildren(eleman('h1', 'Devre Laboratuvarı · 10 alıştırma'), liste, cevapAnahtari);
  window.print();
});
window.addEventListener('afterprint', () => al('yazdirma').replaceChildren());

al('tur').addEventListener('change', () => {
  set = null;
  yeni();
});

window.addEventListener('hashchange', () => {
  const paylasim = paylasimOku(location.hash);
  set = null;
  if (paylasim) goster(soruUret(paylasim.tur, paylasim.tohum));
  else yeni();
});

al('ipucu').addEventListener('click', ipucuGoster);
al('onay').addEventListener('change', kaydiGuncelle);
al('sil').addEventListener('click', () => {
  al('onay').checked = false;
  ilerleme = ilerlemeOku();
  ilerlemeGoster();
  kaydiGuncelle();
});

function secilebilirGoster(alan, girdi, deger) {
  al(alan).hidden = false;
  al(girdi).value = deger;
  al(girdi).focus();
  al(girdi).select();
}

al('paylas').addEventListener('click', async () => {
  const baglanti = location.href;
  const mevcut = soru;
  try {
    await navigator.clipboard.writeText(baglanti);
    if (soru === mevcut) yazdir('paylas-durum', 'Soru bağlantısı kopyalandı.');
  } catch {
    if (soru !== mevcut) return;
    secilebilirGoster('baglanti-alani', 'baglanti', baglanti);
    yazdir('paylas-durum', 'Soru bağlantısını seçip kopyalayabilirsin.');
  }
});

function istemiGoster(istem) {
  secilebilirGoster('istem-alani', 'istem', istem);
  yazdir('claude-durum', 'İstemi seçip kopyala ve Claude’da yeni bir sohbete yapıştır.');
}

al('claude').addEventListener('click', async () => {
  const baglam = {soru, yanit: ogrenciYaniti()};
  claudeBaglami = baglam;
  const istem = istemUret(soru, baglam.yanit, ipucu);
  try {
    // Yeni sekmeyi tıklama sırasında açmak, tarayıcının açılır pencere engelini önler.
    const kopyalama = navigator.clipboard?.writeText(istem);
    window.open('https://claude.ai/new', '_blank', 'noopener');
    if (!kopyalama) throw new Error('Pano kullanılamıyor.');
    await kopyalama;
    if (claudeBaglami === baglam) yazdir('claude-durum', 'İstem kopyalandı. Claude’a yapıştırabilirsin.');
  } catch {
    if (claudeBaglami === baglam) istemiGoster(istem);
  }
});

al('claude-form').addEventListener('submit', olay => {
  olay.preventDefault();
  const baglam = claudeBaglami ?? {soru, yanit: ogrenciYaniti()};
  const sonuc = yanitAyikla(al('claude-yanit').value, baglam.yanit, baglam.soru);
  const govde = al('claude-metin');
  govde.replaceChildren();
  if (sonuc.hata) {
    yazdir('claude-sonuc', sonuc.hata);
    return;
  }
  const bildirim = [sonuc.atilan ? `${sonuc.atilan} geçersiz öğe çıkarıldı.` : 'JSON yanıtı doğrulandı.'];
  if (sonuc.uyari) bildirim.push(baglam.soru.mantik
    ? 'Claude’un önerdiği yanıt devrenin çıkışıyla uyuşmuyor.' : 'Sayfadaki hesaplama esastır.');
  yazdir('claude-sonuc', bildirim.join(' '));
  if (sonuc.aciklama) govde.append(eleman('p', sonuc.aciklama));
  if (sonuc.sorular.length) {
    const liste = document.createElement('ol');
    liste.append(...sonuc.sorular.map(metin => eleman('li', metin)));
    govde.append(liste);
  }
  if (sonuc.kavram) govde.append(eleman('p', sonuc.kavram));
  if (sonuc.oneri !== undefined) govde.append(eleman('p', `Claude’un önerisi: ${sonuc.oneri}`));
});

ilerlemeGoster();
const paylasim = paylasimOku(location.hash);
const ilkTohum = paylasim?.tohum ?? rastgeleTohum();
goster(soruUret(paylasim?.tur ?? 'ohm', ilkTohum), false);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    yazdir('cevrimdisi', 'Çevrimdışı önbellek bu tarayıcıda hazırlanamadı.');
  });
}
