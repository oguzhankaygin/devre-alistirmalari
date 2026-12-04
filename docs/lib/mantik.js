export const mantikTurleri = {
  dogruluk: ['Doğruluk tablosu', 'Her giriş birleşimi için kapıları girişten çıkışa doğru değerlendir.'],
  cikis: ['İfadeden çıkış', 'Öncelik sırası NOT, AND, XOR, OR. Parantezler önce hesaplanır.'],
  ifade: ['Devreden ifade', 'Her kapının çıkışını Boole ifadesiyle yaz ve bu ifadeleri çıkışa doğru birleştir.'],
  sadelestirme: ['Sadeleştirme', 'Bir bitte ayrılan mintermleri birleştir. Önce terim, sonra değişken kullanımı sayısını en aza indir.'],
  karnaugh: ['Karnaugh haritası', '1 hücrelerini 1, 2, 4, 8 veya 16 hücreli dikdörtgenler halinde grupla. Karşı kenarlar komşudur.']
};

export const ifadeSiniri = 500;
const dugum = (islem, ...dallar) => ({islem, dallar});

export function ifadeAyristir(metin, degiskenler) {
  if (metin.length > ifadeSiniri) return {hata: 'İfade en fazla 500 karakter olabilir.'};
  let konum = 0;
  const bulunan = new Set();
  const bak = () => {
    while (konum < metin.length && /\s/u.test(metin[konum])) konum++;
    return metin[konum] ?? '';
  };
  const hata = (mesaj, yer = konum) => {
    throw new SyntaxError(`${yer + 1}. karakterde ${mesaj}.`);
  };

  function toplam() {
    let sol = xor();
    while (bak() === '+') {
      konum++;
      sol = dugum('OR', sol, xor());
    }
    return sol;
  }

  function xor() {
    let sol = carpim();
    while (['⊕', '^'].includes(bak())) {
      konum++;
      sol = dugum('XOR', sol, carpim());
    }
    return sol;
  }

  function carpim() {
    let sol = terim();
    for (let simge = bak(); simge; simge = bak()) {
      if (['·', '*'].includes(simge)) konum++;
      else if (!/[a-zA-Z01(¬!~]/u.test(simge)) break;
      sol = dugum('AND', sol, terim());
    }
    return sol;
  }

  function terim() {
    const simge = bak();
    if (['¬', '!', '~'].includes(simge)) {
      konum++;
      return dugum('NOT', terim());
    }
    let sonuc;
    if (simge === '(') {
      const baslangic = konum++;
      sonuc = toplam();
      if (bak() !== ')') hata('kapanmamış parantez', baslangic);
    } else if (/[a-zA-Z]/u.test(simge)) {
      const ad = simge.toUpperCase();
      if (degiskenler && !degiskenler.includes(ad)) hata(`bilinmeyen değişken (${ad})`);
      bulunan.add(ad);
      if (bulunan.size > 4) hata('dörtten fazla değişken');
      sonuc = ad;
    } else if (simge === '0' || simge === '1') sonuc = Number(simge);
    else hata('değişken, 0, 1 veya parantezli ifade bekleniyor');
    konum++;
    while (bak() === "'") {
      konum++;
      sonuc = dugum('NOT', sonuc);
    }
    return sonuc;
  }

  try {
    const agac = toplam();
    if (bak()) hata('beklenmeyen işaret');
    return {agac, degiskenler: degiskenler ?? [...bulunan].sort()};
  } catch (sorun) {
    if (!(sorun instanceof SyntaxError)) throw sorun;
    return {hata: sorun.message};
  }
}

const kapilar = {
  AND: (a, b) => a & b, OR: (a, b) => a | b, NOT: a => 1 - a,
  NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b),
  XOR: (a, b) => a ^ b, XNOR: (a, b) => 1 - (a ^ b)
};

export function degerlendir(agac, giris, adimlar) {
  if (typeof agac === 'string') return giris[agac];
  if (typeof agac === 'number') return agac;
  const deger = kapilar[agac.islem](...agac.dallar.map(dal => degerlendir(dal, giris, adimlar)));
  adimlar?.push(deger);
  return deger;
}

export function dogrulukTablosu(agac, degiskenler) {
  return Array.from({length: 2 ** degiskenler.length}, (_, i) => {
    const giris = Object.fromEntries(degiskenler.map((ad, j) => [ad, (i >> (degiskenler.length - 1 - j)) & 1]));
    const adimlar = [];
    const cikis = degerlendir(agac, giris, adimlar);
    return {giris, cikis, adimlar};
  });
}

export function esdegerIfade(metin, soru) {
  const {agac, hata} = ifadeAyristir(metin, soru.degiskenler);
  if (hata) return {hata};
  const yanlis = soru.tablo.flatMap(({giris, cikis}, i) => degerlendir(agac, giris) === cikis ? [] : [i]);
  return {agac, yanlis};
}

const bitSay = sayi => {
  let toplam = 0;
  for (; sayi; sayi &= sayi - 1) toplam++;
  return toplam;
};

const dahaIyi = (a, b) => !b || a.terim < b.terim || (a.terim === b.terim && a.harf < b.harf);

export function enSade(mintermler, degiskenler) {
  if (!mintermler.length) return {ifade: '0', terim: 0, harf: 0};
  let tur = mintermler.map(bit => ({bit, maske: 0}));
  const asal = [];
  while (tur.length) {
    const birlesen = new Set();
    const sonraki = new Map();
    for (const [i, a] of tur.entries()) {
      for (const b of tur.slice(i + 1)) {
        const fark = a.bit ^ b.bit;
        if (a.maske !== b.maske || bitSay(fark) !== 1) continue;
        birlesen.add(a);
        birlesen.add(b);
        const bit = a.bit & ~fark;
        const maske = a.maske | fark;
        sonraki.set(`${bit}/${maske}`, {bit, maske});
      }
    }
    asal.push(...tur.filter(a => !birlesen.has(a)));
    tur = [...sonraki.values()];
  }

  const adaylar = asal.map(({bit, maske}) => ({
    kapsama: mintermler.reduce((kapsam, m) => kapsam | ((m & ~maske) === bit ? 1 << m : 0), 0),
    carpanlar: degiskenler.flatMap((ad, i) => {
      const konum = 1 << (degiskenler.length - i - 1);
      return maske & konum ? [] : [bit & konum ? ad : ad + "'"];
    })
  }));
  const kayit = new Map([[0, {terim: 0, harf: 0, secilen: []}]]);
  function ort(kalan) {
    if (kayit.has(kalan)) return kayit.get(kalan);
    const ilk = kalan & -kalan;
    let enIyi;
    for (const aday of adaylar) {
      if (!(aday.kapsama & ilk)) continue;
      const alt = ort(kalan & ~aday.kapsama);
      const sonuc = {terim: alt.terim + 1, harf: alt.harf + aday.carpanlar.length,
        secilen: [aday, ...alt.secilen]};
      if (dahaIyi(sonuc, enIyi)) enIyi = sonuc;
    }
    kayit.set(kalan, enIyi);
    return enIyi;
  }
  const {terim, harf, secilen} = ort(mintermler.reduce((maske, m) => maske | (1 << m), 0));
  return {terim, harf, ifade: secilen.map(({carpanlar}) => carpanlar.join('·') || '1').join(' + ')};
}

const parcalar = (agac, islem) => agac?.islem === islem ? agac.dallar.flatMap(dal => parcalar(dal, islem)) : [agac];
const literal = agac => typeof agac === 'string' || (agac?.islem === 'NOT' && typeof agac.dallar[0] === 'string');

function sopMaliyeti(agac) {
  if (agac === 0 || agac === 1) return {terim: agac, harf: 0};
  const terimler = parcalar(agac, 'OR');
  const harfler = terimler.flatMap(dal => parcalar(dal, 'AND'));
  return harfler.every(literal) ? {terim: terimler.length, harf: harfler.length} : null;
}

export function sadeAdimlari({sade, degiskenler, tablo}) {
  const gruplar = sade.ifade === '0' ? [] : sade.ifade.split(' + ').map(metin => {
    const {agac} = ifadeAyristir(metin, degiskenler);
    const degerler = tablo.map(({giris}) => degerlendir(agac, giris));
    const mintermler = degerler.flatMap((deger, i) => deger ? [i] : []);
    return {metin, degerler, mintermler};
  });
  const satirlar = tablo.map(({giris, cikis}, i) => [...Object.values(giris),
    ...gruplar.map(({degerler}) => degerler[i]), cikis]);
  return {gruplar, satirlar};
}

export function karnaughHaritasi(tablo, adet) {
  const sutunlar = ['00', '01', '11', '10'];
  const satirlar = adet === 4 ? sutunlar : ['0', '1'];
  return {
    sutunlar, satirlar,
    degerler: satirlar.map(satir => sutunlar.map(sutun => tablo[parseInt(satir + sutun, 2)].cikis))
  };
}

export function kapiAciklamasi(agac) {
  return typeof agac === 'object' ? `${agac.islem}(${agac.dallar.map(kapiAciklamasi).join(', ')})` : String(agac);
}

export function kapiAdimlari(agac) {
  const kapilar = [];
  function gez(dal) {
    if (typeof dal !== 'object') return dal;
    const girisler = dal.dallar.map(gez);
    const ad = dal === agac ? 'Q' : `K${kapilar.length + 1}`;
    kapilar.push({ad, aciklama: `${dal.islem}(${girisler.join(', ')})`, dugum: dal});
    return ad;
  }
  gez(agac);
  return kapilar;
}

function booleYaz(agac) {
  if (typeof agac !== 'object') return agac;
  const [a, b] = agac.dallar.map(booleYaz);
  const simge = {AND: '·', OR: '+', XOR: '⊕', NAND: '·', NOR: '+', XNOR: '⊕'};
  if (agac.islem === 'NOT') return `${a}'`;
  return `(${a} ${simge[agac.islem]} ${b})${['NAND', 'NOR', 'XNOR'].includes(agac.islem) ? "'" : ''}`;
}

export function mantikSorusu(tur, tohum, rastgele) {
  const tam = n => Math.floor(rastgele() * n);
  const minimum = tur === 'sadelestirme' || tur === 'karnaugh';
  const adet = tur === 'karnaugh' ? 3 + tam(2) : tur === 'sadelestirme' ? 3 : 2 + tam(2);
  const degiskenler = [...'ABCD'].slice(0, adet);
  const ikili = ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
  function uret(girisler, kalan) {
    if (kalan >= girisler.length && tam(3) === 0) return dugum('NOT', uret(girisler, kalan - 1));
    if (girisler.length === 1) return girisler[0];
    const ayrim = 1 + tam(girisler.length - 1);
    return dugum(ikili[tam(ikili.length)], uret(girisler.slice(0, ayrim), kalan - 1),
      uret(girisler.slice(ayrim), kalan - 1));
  }
  if (minimum) {
    // En az bir komşu minterm çifti ekleyerek her soruda bir gruplama olanağı ver.
    const ilk = tam(2 ** adet);
    const komsu = ilk ^ (1 << tam(adet));
    const tablo = dogrulukTablosu(0, degiskenler).map((satir, i) => ({
      ...satir, cikis: Number(i === ilk || i === komsu || tam(3) === 0)
    }));
    const mintermler = tablo.flatMap(({cikis}, i) => cikis ? [i] : []);
    const sade = enSade(mintermler, degiskenler);
    const harita = tur === 'karnaugh' ? karnaughHaritasi(tablo, adet) : null;
    const veri = `Q(${degiskenler.join(', ')}) = Σm(${mintermler.join(', ')})`;
    const metin = `${harita ? `Q(${degiskenler.join(', ')}) için haritayı kullan.` : veri + '.'} En sade çarpımlar toplamını yaz.`;
    return {tur, tohum, mantik: true, metin, veri, harita, degiskenler, tablo, sade, cevap: sade.ifade,
      ipuclari: ['Bir bitte ayrılan 1 değerlerini birleştir.', 'Bir grupta değişen girişleri o grubun teriminden çıkar.',
        'Bütün 1 değerlerini kapsayan en az sayıda grup seç. Eşitlikte daha az değişken kullananı seç.']};
  }
  const agac = uret(degiskenler, 3);
  const tablo = dogrulukTablosu(agac, degiskenler);
  const veri = `Q = ${kapiAciklamasi(agac)}`;
  const ifade = booleYaz(agac);
  const satir = tur === 'cikis' ? tam(tablo.length) : null;
  const giris = satir === null ? '' : Object.entries(tablo[satir].giris).map(([ad, bit]) => `${ad} = ${bit}`).join(', ');
  const metin = tur === 'cikis' ? `Q = ${ifade} ve ${giris} için Q kaçtır?`
    : tur === 'dogruluk' ? `${degiskenler.join(', ')} girişli devrede her satır için Q değerini yaz.`
      : `${degiskenler.join(', ')} girişli devrenin Q çıkışını Boole ifadesiyle yaz.`;
  const cevap = tur === 'dogruluk' ? tablo.map(({cikis}) => cikis).join('') : tur === 'cikis' ? tablo[satir].cikis : ifade;
  return {tur, tohum, mantik: true, metin, veri, agac, degiskenler, tablo, satir, cevap,
    ipuclari: ['Girişe en yakın kapıdan başla.', 'Her kapının ara çıkışını bulup bir sonraki kapıda kullan.',
      'Çıkış kapısının türüne bak. NAND, NOR ve XNOR sonuçları ilgili AND, OR ve XOR sonuçlarının tersidir.']};
}

export function mantikYanitKontrol(soru, metin) {
  if (metin.length > ifadeSiniri) return {durum: 'biçim', aciklama: 'Yanıt en fazla 500 karakter olabilir.'};
  if (soru.tur === 'cikis' || soru.tur === 'dogruluk') {
    const bitler = metin.trim();
    const adet = soru.tur === 'cikis' ? 1 : soru.tablo.length;
    if (bitler.length !== adet || /[^01]/u.test(bitler)) {
      return {durum: 'biçim', aciklama: 'Her çıkış için 0 veya 1 yaz.'};
    }
    const yanlis = [...String(soru.cevap)].flatMap((bit, i) => bit === bitler[i] ? [] : [soru.satir ?? i]);
    return {durum: yanlis.length ? 'yanlis' : 'dogru', yanlis};
  }
  const {agac, yanlis, hata} = esdegerIfade(metin, soru);
  if (hata) return {durum: 'biçim', aciklama: hata};
  if (yanlis.length) return {durum: 'yanlis', yanlis};
  if (soru.sade) {
    const maliyet = sopMaliyeti(agac);
    if (!maliyet) return {durum: 'sade', aciklama: 'İfade eşdeğer. Yanıtını çarpımlar toplamı biçiminde yaz.', yanlis};
    if (dahaIyi(soru.sade, maliyet)) {
      return {durum: 'sade', aciklama: 'Doğru ama sadeleşebilir.', yanlis};
    }
  }
  return {durum: 'dogru', yanlis};
}
