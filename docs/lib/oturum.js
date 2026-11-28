import {soruUret, turler} from './devre.js';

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
  let sonraki = soruUret(tur, tohum);
  for (let tekrar = 1; onceki?.tur === tur &&
    (String(sonraki.tohum) === String(onceki.tohum) || sonraki.metin === onceki.metin); tekrar++) {
    sonraki = soruUret(tur, `${tohum}-${tekrar}`);
  }
  return sonraki;
}
