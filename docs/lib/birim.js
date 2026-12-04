export const onEkler = {'': 1, p: 1e-12, n: 1e-9, 'µ': 1e-6, 'μ': 1e-6, u: 1e-6, m: 1e-3, k: 1e3, M: 1e6};
export const sayiDeseni = '[+-]?(?:[0-9]+(?:[.,][0-9]*)?|[.,][0-9]+)(?:[eE][+-]?[0-9]+)?';
export const birimDeseni = '(?:[pnuµμmkM]?[ΩΩAVWFs]|[pnuµμmkM]?ohm)';
const desen = new RegExp(`^(${sayiDeseni})\\s*([pnuµμmkM]?)\\s*(Ω|Ω|A|V|W|F|s|ohm)?$`);

export function ayristir(metin, beklenen) {
  if (metin.length > 160) return {hata: 'biçim'};
  const eslesme = desen.exec(metin.normalize('NFKC').trim());
  if (!eslesme) return {hata: 'biçim'};
  const [, sayi, onEk, ek] = eslesme;
  const birim = ek === 'ohm' || ek === 'Ω' ? 'Ω' : ek || beklenen;
  const deger = Number(sayi.replace(',', '.')) * onEkler[onEk];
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
