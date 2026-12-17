export const onEkler = {'': 1, p: 1e-12, n: 1e-9, 'µ': 1e-6, 'μ': 1e-6, u: 1e-6, m: 1e-3, k: 1e3, M: 1e6};
export const sayiDeseni = '[+-]?(?:[0-9]+(?:[.,][0-9]*)?|[.,][0-9]+)(?:[eE][+-]?[0-9]+)?';
export const birimDeseni = '(?:[pnuµμmkM]?[ΩΩAVWFs]|[pnuµμmkM]?ohm)';
const desen = new RegExp(`^(${sayiDeseni})\\s*([pnuµμmkKM]?)\\s*([\\p{L}]*)$`, 'u');
// "4k7" / "2R2" yazımı (direnç renk kodu ve şemalarda yaygın): harf ondalık ayracının yerinde.
const rkm = /^([+-]?[0-9]+)([pnuµμmkKMR])([0-9]+)\s*([\p{L}]*)$/u;
const birimAdlari = {
  '': '', 'ω': 'Ω', ohm: 'Ω', v: 'V', volt: 'V', a: 'A', amp: 'A', amper: 'A',
  w: 'W', watt: 'W', f: 'F', farad: 'F', s: 's', sn: 's', saniye: 's'
};

export function ayristir(metin, beklenen) {
  if (metin.length > 160) return {hata: 'biçim'};
  const temiz = metin.normalize('NFKC').trim().replace(/^[−–]/, '-').replace(/\.$/, '');
  const kod = rkm.exec(temiz);
  const eslesme = kod ? [, `${kod[1]}.${kod[3]}`, kod[2] === 'R' ? '' : kod[2], kod[4]] : desen.exec(temiz);
  if (!eslesme) return {hata: 'biçim'};
  const [, sayi, onEk, ek] = eslesme;
  const ad = birimAdlari[ek.toLocaleLowerCase('tr').replace('ı', 'i')] ?? birimAdlari[ek.toLowerCase()];
  if (ad === undefined) return {hata: 'biçim'};
  const birim = ad || beklenen;
  const deger = Number(sayi.replace(',', '.')) * onEkler[onEk === 'K' ? 'k' : onEk];
  if (!Number.isFinite(deger)) return {hata: 'biçim'};
  if (birim !== beklenen) return {hata: 'boyut'};
  return {deger};
}

export function yakin(deger, hedef, tolerans = 0.01) {
  return Number.isFinite(deger) && Math.abs(deger - hedef) <= Math.abs(hedef) * (tolerans + Number.EPSILON);
}

const bicim = new Intl.NumberFormat('tr', {maximumSignificantDigits: 6, useGrouping: false});
export function yaz(deger, birim) {
  if (!birim) return bicim.format(deger);
  const buyukluk = Math.abs(deger);
  const onEk = buyukluk >= 1e6 ? 'M' : buyukluk >= 1000 ? 'k' : buyukluk >= 1 || !buyukluk ? ''
    : buyukluk >= 1e-3 ? 'm' : buyukluk >= 1e-6 ? 'µ' : buyukluk >= 1e-9 ? 'n' : 'p';
  return `${bicim.format(deger / onEkler[onEk])} ${onEk}${birim}`;
}
