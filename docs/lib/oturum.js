import {mantikTurleri} from './mantik.js';
import {elektrikTurleri, soruUret, turler} from './devre.js';

export const setUzunlugu = 10;
export const turAdlari = Object.keys(turler);

export function paylasimOku(hash) {
  const parametre = new URLSearchParams(hash.replace(/^#/, ''));
  const tur = parametre.get('tur');
  const tohum = parametre.get('tohum');
  return turAdlari.includes(tur) && tohum && tohum.length <= 128 ? {tur, tohum} : null;
}

export function paylasimYaz({tur, tohum}) {
  return '#' + new URLSearchParams({tur, tohum});
}

export function ilerlemeOku(kayit) {
  return Object.fromEntries(turAdlari.map(tur => {
    const {dogru, deneme} = kayit?.[tur] ?? {};
    const gecerli = Number.isSafeInteger(dogru) && Number.isSafeInteger(deneme) && dogru >= 0 && deneme >= dogru;
    return [tur, gecerli ? {dogru, deneme} : {dogru: 0, deneme: 0}];
  }));
}

export function setOzeti(set) {
  return {
    soru: set.sonuclar.length,
    ilkDogru: set.sonuclar.filter(({ilk}) => ilk).length,
    dogru: set.sonuclar.filter(({dogru}) => dogru).length
  };
}

export function yeniSoruUret(tur, tohum, onceki) {
  const icerik = soru => soru.mantik ? soru.metin + '\n' + soru.veri : soru.metin;
  let sonraki = soruUret(tur, tohum);
  for (let tekrar = 1; onceki?.tur === tur &&
    (String(sonraki.tohum) === String(onceki.tohum) || icerik(sonraki) === icerik(onceki)); tekrar++) {
    sonraki = soruUret(tur, `${tohum}-${tekrar}`);
  }
  return sonraki;
}

export function setSorulari(tur, tohum) {
  const mantik = Object.hasOwn(mantikTurleri, tur);
  const turler = Object.keys(mantik ? mantikTurleri : elektrikTurleri);
  const baslangic = mantik ? turler.indexOf(tur) : 0;
  const sorular = [];
  for (let i = 0; i < setUzunlugu; i++) {
    const soruTuru = turler[(baslangic + i) % turler.length];
    const onceki = sorular.findLast(soru => soru.tur === soruTuru);
    sorular.push(yeniSoruUret(soruTuru, `${tohum}-${i + 1}`, onceki));
  }
  return sorular;
}
