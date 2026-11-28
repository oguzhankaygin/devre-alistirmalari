import {yaz} from './lib/birim.js';
import {istemUret, yanitAyikla} from './lib/claude.js';
import {soruUret, turler, yanitKontrol} from './lib/devre.js';
import {ilerlemeOku, paylasimOku, paylasimYaz, setOzeti, setUzunlugu, turAdlari, yeniSoruUret} from './lib/oturum.js';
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

for (const tur of turAdlari) {
  const secenek = eleman('option', turler[tur][0]);
  secenek.value = tur;
  al('tur').append(secenek);
}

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

function ciz() {
  const {genislik, yukseklik, aciklama, dugumler} = semaUret(soru);
  const svgAlani = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgAlani, 'svg');
  svg.setAttribute('viewBox', `0 0 ${genislik} ${yukseklik}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', aciklama);
  for (const {etiket, nitelikler, metin} of dugumler) {
    const dugum = document.createElementNS(svgAlani, etiket);
    for (const [ad, deger] of Object.entries(nitelikler)) dugum.setAttribute(ad, deger);
    if (metin !== undefined) dugum.textContent = metin;
    svg.append(dugum);
  }
  al('sema').replaceChildren(svg);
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
  al('yanit').readOnly = true;
  al('yanit-form').querySelector('button').disabled = true;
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
  yazdir('ornek', `Ondalık virgül veya nokta kullanabilirsin. Örnek: 4,7 ${soru.birim}. Birim yazmazsan ${soru.birim} kabul edilir.`);
  for (const id of ['yanit', 'claude-yanit', 'istem', 'baglanti']) al(id).value = '';
  for (const id of ['geri-bildirim', 'ipuclari', 'paylas-durum', 'claude-durum', 'claude-sonuc', 'claude-metin']) yazdir(id, '');
  for (const id of ['istem-alani', 'baglanti-alani']) al(id).hidden = true;
  al('yanit').readOnly = false;
  al('yanit-form').querySelector('button').disabled = false;
  al('ipucu').disabled = false;
  ciz();
  setDurumu();
  if (odaklan) al('baslik').focus();
}

function yeni(tur = al('tur').value) {
  const tohum = crypto.getRandomValues(new Uint32Array(2)).join('-');
  goster(yeniSoruUret(tur, tohum, soru));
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
  const sonuc = yanitKontrol(soru, al('yanit').value);
  const bildirim = al('geri-bildirim');
  bildirim.dataset.durum = sonuc.durum;
  if (sonuc.durum === 'biçim' || sonuc.durum === 'boyut') {
    bildirim.textContent = sonuc.durum === 'boyut' ? `Bu soru ${soru.birim} boyutunda bir yanıt istiyor.`
      : 'Sayıyı ve varsa birimi kontrol et. Örneğin 4,7 veya 1e-3.';
    return;
  }
  deneme++;
  ilerleme[soru.tur].deneme++;
  cozuldu = sonuc.durum === 'dogru';
  if (cozuldu) {
    ilerleme[soru.tur].dogru++;
    bildirim.textContent = `Doğru. Hesaplanan yanıt ${yaz(soru.cevap, soru.birim)}.`;
    al('yanit').readOnly = true;
    al('yanit-form').querySelector('button').disabled = true;
    al('yeni').focus();
  } else {
    bildirim.textContent = ['Yanıt hedef değerden farklı.', sonuc.aciklama].filter(Boolean).join(' ');
    ipucuGoster();
  }
  ilerlemeGoster();
  if (al('onay').checked) kaydiGuncelle();
  setDurumu();
});

function setSorusu() {
  yeni(turAdlari[set.sonuclar.length % turAdlari.length]);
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
    set = {sonuclar: [], bitti: false};
    setSorusu();
  }
});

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
  const baglam = {soru, yanit: al('yanit').value};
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
  const baglam = claudeBaglami ?? {soru, yanit: al('yanit').value};
  const sonuc = yanitAyikla(al('claude-yanit').value, baglam.yanit, baglam.soru);
  const govde = al('claude-metin');
  govde.replaceChildren();
  if (sonuc.hata) {
    yazdir('claude-sonuc', sonuc.hata);
    return;
  }
  const bildirim = [sonuc.atilan ? `${sonuc.atilan} alan, özgün metinde bulunmayan alıntı içerdiği için çıkarıldı.` : 'JSON yanıtı doğrulandı.'];
  if (sonuc.uyari) bildirim.push('Sayfadaki hesaplama esastır.');
  yazdir('claude-sonuc', bildirim.join(' '));
  if (sonuc.aciklama) govde.append(eleman('p', sonuc.aciklama));
  if (sonuc.sorular.length) {
    const liste = document.createElement('ol');
    liste.append(...sonuc.sorular.map(metin => eleman('li', metin)));
    govde.append(liste);
  }
  if (sonuc.kavram) govde.append(eleman('p', sonuc.kavram));
});

ilerlemeGoster();
const paylasim = paylasimOku(location.hash);
const ilkTohum = paylasim?.tohum ?? crypto.getRandomValues(new Uint32Array(2)).join('-');
goster(soruUret(paylasim?.tur ?? 'ohm', ilkTohum), false);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    yazdir('cevrimdisi', 'Çevrimdışı önbellek bu tarayıcıda hazırlanamadı.');
  });
}
