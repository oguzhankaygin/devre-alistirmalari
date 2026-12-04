import {ayristir, yakin, yaz} from './birim.js';

import {mantikSorusu, mantikTurleri, mantikYanitKontrol} from './mantik.js';

export const elektrikTurleri = {
  ohm: ['Ohm yasası', 'V = IR. Volt (V), amper (A) ve ohm (Ω) kullanılır. 6 V / 2 kΩ = 3 mA.'],
  seri: ['Seri dirençler', 'Rₑ = R₁ + R₂. Akım ortaktır, Vᵢ = IRᵢ. 6 V altında 1 kΩ ve 2 kΩ seri ise I = 2 mA, V₂ = 4 V.'],
  paralel: ['Paralel dirençler', '1/Rₑ = 1/R₁ + 1/R₂. Gerilim ortaktır, Iᵢ = V/Rᵢ. 6 V altında 1 kΩ ve 2 kΩ paralel ise Rₑ ≈ 667 Ω ve I₂ = 3 mA.'],
  karma: ['Seri-paralel devre', 'Alt grupları Ω cinsinden içeriden dışarıya indirgeme yaparak çöz. 1 kΩ seri (2 kΩ paralel 2 kΩ) = 2 kΩ.'],
  bolucu: ['Gerilim bölücü', 'Yüksüz çıkış Vₒ = V·R₂/(R₁+R₂). 9 V, 1 kΩ üst ve 2 kΩ alt direnç ile çıkış 6 V olur.'],
  guc: ['Elektriksel güç', 'P = VI = I²R = V²/R. Güç watt (W) cinsindendir. 6 V altında 2 kΩ, 18 mW harcar.'],
  rc: ['RC devresi', 'τ = RC, zaman saniye (s), kapasite farad (F). Şarjda Vc = V(1 − e⁻ᵗ⁄ᵗᵃᵘ), deşarjda Vc = V·e⁻ᵗ⁄ᵗᵃᵘ. 1 kΩ ve 1 µF için τ = 1 ms.'],
  kirchhoff: ['Kirchhoff çevre akımı', 'Bir çevrede gerilim değişimleri toplamı sıfırdır. Saat yönünde 9 V yükseliş ve 3 V düşüş varsa 2 kΩ üzerinden I = 3 mA akar. Negatif akım ters yöndedir.']
};

export const turler = {...elektrikTurleri, ...mantikTurleri};

export function prng(tohum) {
  let durum = 2166136261;
  for (const karakter of String(tohum)) durum = Math.imul(durum ^ karakter.codePointAt(0), 16777619);
  return () => {
    durum = (durum + 0x6D2B79F5) | 0;
    let sayi = Math.imul(durum ^ (durum >>> 15), durum | 1);
    sayi ^= sayi + Math.imul(sayi ^ (sayi >>> 7), sayi | 61);
    return ((sayi ^ (sayi >>> 14)) >>> 0) / 4294967296;
  };
}

export const direnc = (deger, ad) => ({tip: 'direnc', deger, ad});
export const grup = (tip, ...dallar) => ({tip, dallar});
export function esdeger(agac) {
  if (agac.tip === 'direnc') return agac.deger;
  const degerler = agac.dallar.map(esdeger);
  return agac.tip === 'seri' ? degerler.reduce((a, b) => a + b, 0)
    : 1 / degerler.reduce((a, b) => a + 1 / b, 0);
}

export function cramer(a, b, c, d, e, f) {
  const det = a * d - b * c;
  if (Math.abs(det) <= Number.EPSILON * Math.max(Math.abs(a * d), Math.abs(b * c))) return null;
  return {det, i1: (e * d - b * f) / det, i2: (a * f - e * c) / det};
}

export function soruUret(tur, tohum) {
  const rastgele = prng(tohum);
  if (Object.hasOwn(mantikTurleri, tur)) return mantikSorusu(tur, tohum, rastgele);
  const tam = (min, max) => min + Math.floor(rastgele() * (max - min + 1));
  const sec = liste => liste[tam(0, liste.length - 1)];
  const dekad = tam(0, 4);
  const e12 = () => sec([10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82]) * 10 ** (dekad + tam(0, 1));
  const v = tam(1, 24);
  const r = Array.from({length: 4}, e12);
  const [r1, r2, r3] = r;
  const [a, b, c, d] = r.map((deger, i) => direnc(deger, `R${i + 1}`));
  const temel = {tur, tohum, v, r, agac: a, hatalar: [], tolerans: tur === 'rc' ? 0.02 : 0.01};
  const ohm = n => yaz(n, 'Ω');
  const volt = n => yaz(n, 'V');
  const amper = n => yaz(n, 'A');
  const saniye = n => yaz(n, 's');
  const bitir = (metin, cevap, birim, formul, ara, adimlar, ek = {}) =>
    ({...temel, ...ek, metin, cevap, birim, ipuclari: [formul, ara, adimlar.join(' ')], adimlar});
  const i = v / r1;
  if (tur === 'ohm') {
    switch (tam(0, 2)) {
      case 0: return bitir(`R = ${ohm(r1)} ve I ≈ ${amper(i)}. Kaynak gerilimi nedir?`, v, 'V',
        'V = I·R.', `I ≈ ${amper(i)}.`, [`V = ${amper(i)} × ${ohm(r1)} ≈ ${volt(v)}.`], {gizle: 'V'});
      case 1: return bitir(`V = ${volt(v)} ve R = ${ohm(r1)}. Akım nedir?`, i, 'A',
        'I = V/R.', `R = ${ohm(r1)}.`, [`I = ${volt(v)} / ${ohm(r1)} ≈ ${amper(i)}.`]);
      default: return bitir(`V = ${volt(v)} ve I ≈ ${amper(i)}. Direnç nedir?`, r1, 'Ω',
        'R = V/I.', `I ≈ ${amper(i)}.`, [`R = ${volt(v)} / ${amper(i)} ≈ ${ohm(r1)}.`], {gizle: 'R'});
    }
  }
  if (tur === 'seri' || tur === 'paralel') {
    const agac = grup(tur, a, b);
    const re = esdeger(agac);
    const akim = v / re;
    const paralel = tur === 'paralel';
    const hatalar = paralel ? [[r1 + r2, 'Paralelde dirençleri toplamak yerine terslerini topla ve toplamın tersini al.']] : [];
    const secim = tam(0, 2);
    const giris = `${volt(v)} kaynağa ${ohm(r1)} (R1) ve ${ohm(r2)} (R2) ${tur} bağlı.`;
    const hesap = paralel ? 'Rₑ = 1/(1/R₁ + 1/R₂)' : 'Rₑ = R₁ + R₂';
    const toplam = `${hesap} ≈ ${ohm(re)}.`;
    if (!secim) return bitir(`${giris} Eşdeğer direnç nedir?`, re, 'Ω', hesap,
      paralel ? `İletkenliklerin toplamı ≈ ${yaz(1 / re, 'S')}.` : `R₁ = ${ohm(r1)}, R₂ = ${ohm(r2)}.`, [toplam], {agac, hatalar});
    if (paralel && secim === 2) return bitir(`${giris} R2 kolundaki akım nedir?`, v / r2, 'A',
      'Her kola kaynak gerilimi uygulanır, I₂ = V/R₂.', `R₂ = ${ohm(r2)}.`, [`I₂ = ${volt(v)} / ${ohm(r2)} ≈ ${amper(v / r2)}.`], {agac});
    if (!paralel && secim === 2) return bitir(`${giris} R2 üzerindeki gerilim nedir?`, akim * r2, 'V',
      'I = V/Rₑ, ardından V₂ = I·R₂.', `I ≈ ${amper(akim)}.`, [toplam, `I ≈ ${amper(akim)}.`, `V₂ ≈ ${volt(akim * r2)}.`], {agac});
    return bitir(`${giris} Toplam akım nedir?`, akim, 'A', `${hesap}, ardından I = V/Rₑ.`,
      `Rₑ ≈ ${ohm(re)}.`, [toplam, `I = V/Rₑ ≈ ${amper(akim)}.`],
      {agac, hatalar: hatalar.map(([yanlis, mesaj]) => [v / yanlis, mesaj])});
  }
  if (tur === 'karma') {
    const ic = sec([grup('paralel', a, b), grup('seri', a, b)]);
    const dis = ic.tip === 'seri' ? 'paralel' : 'seri';
    const agac = sec([grup(dis, ic, c), grup(dis, ic, grup(ic.tip, c, d))]);
    const adimlar = [];
    function indirgeme(dugum) {
      if (dugum.tip === 'direnc') return dugum.ad;
      const ifade = `(${dugum.dallar.map(indirgeme).join(` ${dugum.tip} `)})`;
      adimlar.push(`${ifade} ≈ ${ohm(esdeger(dugum))}.`);
      return ifade;
    }
    indirgeme(agac);
    const tumunuTopla = dugum => dugum.tip === 'direnc' ? dugum.deger
      : dugum.dallar.reduce((toplam, dal) => toplam + tumunuTopla(dal), 0);
    const toplam = tumunuTopla(agac);
    const hatalar = toplam !== esdeger(agac)
      ? [[toplam,
        'Paralel grupları ters dirençlerin toplamıyla indirgeme yaparak çöz.']] : [];
    return bitir(`${agacMetni(agac)}. Uçlar arasındaki eşdeğer direnç nedir?`, esdeger(agac), 'Ω',
      'Seride Rₑ = ΣR, paralelde 1/Rₑ = Σ(1/R).', adimlar[0], adimlar, {agac, hatalar, kaynakYok: true});
  }
  if (tur === 'bolucu') {
    const oran = r2 / (r1 + r2);
    return bitir(`${volt(v)} kaynağa ${ohm(r1)} üst direnç ve ${ohm(r2)} alt direnç seri bağlı. Yüksüz Vçıkış nedir (orta düğümden alt uca)?`,
      v * oran, 'V', 'Vçıkış = V · R₂/(R₁ + R₂).', `R₁ + R₂ = ${ohm(r1 + r2)}.`,
      [`R₂/(R₁ + R₂) ≈ ${yaz(oran)}.`, `Vçıkış ≈ ${volt(v * oran)}.`], {agac: grup('seri', a, b)});
  }
  if (tur === 'guc') {
    const [veri, formul, ara, islem] = sec([
      [`V = ${volt(v)} ve I ≈ ${amper(i)}`, 'P = V·I.', `I ≈ ${amper(i)}.`, `${volt(v)} × ${amper(i)}`],
      [`I ≈ ${amper(i)} ve R = ${ohm(r1)}`, 'P = I²·R.', `I² ≈ (${amper(i)})².`, `(${amper(i)})² × ${ohm(r1)}`],
      [`V = ${volt(v)} ve R = ${ohm(r1)}`, 'P = V²/R.', `V² = ${yaz(v * v)} V².`, `(${volt(v)})² / ${ohm(r1)}`]
    ]);
    return bitir(`${veri}. Direncin harcadığı güç nedir?`, v * i, 'W', formul, ara,
      [`P = ${islem} ≈ ${yaz(v * i, 'W')}.`], {gizle: veri.includes('R =') ? veri.startsWith('I') ? 'V' : '' : 'R'});
  }
  if (tur === 'rc') {
    const kapasite = sec([10e-9, 47e-9, 100e-9, 220e-9, 470e-9, 1e-6, 4.7e-6, 10e-6, 47e-6]);
    const tau = r1 * kapasite;
    const oran = sec([0.3, 0.5, 0.8, 1.2, 2, 3]);
    const t = tau * oran;
    const kip = sec(['tau', 'sarj', 'desarj']);
    const sarj = kip === 'sarj';
    const veri = `R = ${ohm(r1)}, C = ${yaz(kapasite, 'F')}.`;
    const ara = `Kapasiteyi farada çevir: C = ${yaz(kapasite)} F.`;
    const adim = `τ = ${ohm(r1)} × ${yaz(kapasite, 'F')} ≈ ${saniye(tau)}.`;
    const ek = {kapasite, tau, t, kip, gizle: kip === 'tau' ? 'V' : ''};
    const besTau = '5τ yaklaşık yerleşme süresidir. Zaman sabiti τ = RC değeridir.';
    if (kip === 'tau') return bitir(`${veri} Zaman sabiti τ nedir?`, tau, 's', 'τ = R·C.', ara, [adim],
      {...ek, hatalar: [[5 * tau, besTau]]});
    const gerilim = x => v * (sarj ? -Math.expm1(-x) : Math.exp(-x));
    const formul = sarj ? 'Vc = V(1 − e^(−t/τ)).' : 'Vc = V·e^(−t/τ).';
    return bitir(`${veri} ${sarj ? `Kondansatör boş ve ${volt(v)} kaynakla şarj oluyor.`
      : `Kondansatör ${volt(v)} başlangıç gerilimiyle direnç üzerinden deşarj oluyor.`} t ≈ ${saniye(t)} anındaki Vc nedir?`,
      gerilim(oran), 'V', formul, `τ ≈ ${saniye(tau)}.`,
      [adim, `t/τ = ${yaz(oran)}.`, `${formul} Vc ≈ ${volt(gerilim(oran))}.`],
      {...ek, hatalar: [[gerilim(1 / oran), 'Üste −t/τ yazılır. Payda zaman sabitidir.'], [gerilim(oran / 5), besTau]]});
  }
  if (tur === 'kirchhoff') {
    const v2 = (v - 1 + tam(1, 23)) % 24 + 1;
    const hedef = sec([1, 2]);
    const yon = 'Saat yönünü pozitif al.';
    if (tam(0, 1) === 0) {
      const akim = (v - v2) / (r1 + r2);
      return bitir(`Tek çevrede ${volt(v)} kaynak saat yönünde yükseliş, ${volt(v2)} kaynak düşüş oluşturuyor. ${ohm(r1)} ve ${ohm(r2)} seri. Çevre akımı nedir? ${yon}`,
        akim, 'A', 'V₁ − V₂ − I(R₁ + R₂) = 0.', `Net gerilim ${volt(v - v2)}.`,
        [`R₁ + R₂ = ${ohm(r1 + r2)}.`, `I = (V₁ − V₂)/(R₁ + R₂) ≈ ${amper(akim)}.`], {v2, agac: grup('seri', a, b)});
    }
    const matris = [r1 + r3, -r3, -r3, r2 + r3, v, v2];
    const {det, i1, i2} = cramer(...matris);
    return bitir(`Sol çevre: ${volt(v)} kaynak ve R1 = ${ohm(r1)}. Sağ çevre: ${volt(v2)} kaynak ve R2 = ${ohm(r2)}. Ortak R3 = ${ohm(r3)}. Her kaynak kendi çevresinde saat yönünde yükseliş oluşturuyor. I${hedef} nedir? ${yon}`,
      hedef === 1 ? i1 : i2, 'A', '(R₁+R₃)I₁ − R₃I₂ = V₁ ve −R₃I₁ + (R₂+R₃)I₂ = V₂.',
      `Cramer determinantı ≈ ${yaz(det)} Ω².`, [
        `${yaz(matris[0])}·I₁ − ${yaz(r3)}·I₂ = ${yaz(v)}; −${yaz(r3)}·I₁ + ${yaz(matris[3])}·I₂ = ${yaz(v2)} (Ω ve V).`,
        `Δ = (R₁+R₃)(R₂+R₃) − R₃² ≈ ${yaz(det)} Ω².`,
        `I₁ = [V₁(R₂+R₃) + R₃V₂]/Δ ≈ ${amper(i1)}.`,
        `I₂ = [(R₁+R₃)V₂ + R₃V₁]/Δ ≈ ${amper(i2)}.`
      ], {v2, matris, hedef});
  }
  throw new RangeError('Bilinmeyen alıştırma türü.');
}

export function agacMetni(agac, gizle) {
  return agac.tip === 'direnc' ? `${agac.ad} = ${gizle === 'R' ? '? Ω' : yaz(agac.deger, 'Ω')}`
    : `(${agac.dallar.map(dal => agacMetni(dal, gizle)).join(` ${agac.tip} `)})`;
}

export function yanitKontrol(soru, metin) {
  if (soru.mantik) return mantikYanitKontrol(soru, metin);
  const {deger, hata} = ayristir(metin, soru.birim);
  if (hata) return {durum: hata};
  if (yakin(deger, soru.cevap, soru.tolerans)) return {durum: 'dogru'};
  const eslesme = soru.hatalar.find(([yanlis]) => yakin(deger, yanlis, soru.tolerans));
  const olcekHatasi = soru.birim === 'A' && soru.cevap !== 0 &&
    [1000, 0.001].some(katsayi => yakin(deger, soru.cevap * katsayi));
  return {durum: 'yanlis', aciklama: eslesme?.[1] ||
    (olcekHatasi ? 'mA ile A arasında 1000 kat fark vardır. 1 mA = 0,001 A.' : '')};
}
