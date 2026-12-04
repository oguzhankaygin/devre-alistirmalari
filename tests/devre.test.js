import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ayristir, yakin, yaz} from '../docs/lib/birim.js';
import {cramer, direnc, esdeger, grup, prng, soruUret, elektrikTurleri as turler, yanitKontrol} from '../docs/lib/devre.js';
import {semaUret} from '../docs/lib/sema.js';

test('Tohum aynı diziyi ve soruyu üretir', () => {
  const dizi = tohum => Array.from({length: 12}, prng(tohum));
  assert.deepEqual(dizi('Türkçe'), dizi('Türkçe'));
  assert.notDeepEqual(dizi('Türkçe'), dizi('türkçe'));
  assert.ok(dizi(42).every(x => x >= 0 && x < 1));
  for (const tur of Object.keys(turler)) assert.deepEqual(soruUret(tur, '42'), soruUret(tur, '42'));
});

test('İç içe direnç ağacı elle hesaplanan değerleri verir', () => {
  const [a, b, c, d] = [120, 180, 120, 80].map(direnc);
  assert.equal(esdeger(grup('seri', a, b)), 300);
  assert.ok(yakin(esdeger(grup('paralel', a, b)), 72, 1e-12));
  assert.ok(yakin(esdeger(grup('seri', grup('paralel', a, b), c)), 192, 1e-12));
  assert.ok(yakin(esdeger(grup('paralel', grup('seri', a, b), grup('seri', c, d))), 120, 1e-12));
});

const elleEsdeger = agac => {
  if (agac.tip === 'direnc') return agac.deger;
  const [a, b] = agac.dallar.map(elleEsdeger);
  return agac.tip === 'seri' ? a + b : (a * b) / (a + b);
};

function beklenen(s) {
  const [a, b, c] = s.r;
  switch (s.tur) {
    case 'ohm': {
      const i = /I ≈?=? ?([\d,]+ [pnuµmkM]?A)/.exec(s.metin)?.[1];
      if (s.birim === 'V') return ayristir(i, 'A').deger * a;
      if (s.birim === 'Ω') return s.v / ayristir(i, 'A').deger;
      return s.v / a;
    }
    case 'seri': return s.birim === 'Ω' ? a + b : s.v / (a + b) * (s.birim === 'V' ? b : 1);
    case 'paralel': return s.birim === 'Ω' ? a * b / (a + b) : s.metin.includes('R2 kolu') ? s.v / b : s.v / a + s.v / b;
    case 'karma': return elleEsdeger(s.agac);
    case 'bolucu': return s.v / (1 + a / b);
    case 'guc': return s.v ** 2 / a;
    case 'rc': {
      const tau = a * s.kapasite;
      const kalan = Math.E ** (-s.t / tau);
      return s.kip === 'tau' ? tau : s.v * (s.kip === 'sarj' ? 1 - kalan : kalan);
    }
    case 'kirchhoff': {
      if (!s.matris) return (s.v - s.v2) / (a + b);
      const i2 = (s.v2 + c * s.v / (a + c)) / (b + c * a / (a + c));
      return s.hedef === 2 ? i2 : (s.v + c * i2) / (a + c);
    }
  }
}

for (const tur of Object.keys(turler)) {
  test(`${tur}: bağımsız hesap, yanıt toleransı ve SVG düğümleri`, () => {
    for (let tohum = 0; tohum < 160; tohum++) {
      const s = soruUret(tur, tohum);
      assert.ok(yakin(s.cevap, beklenen(s), 0.00001), s.metin);
      assert.ok(s.v >= 1 && s.v <= 24);
      assert.equal(s.ipuclari.length, 3);
      assert.equal(yanitKontrol(s, yaz(s.cevap, s.birim)).durum, 'dogru');
      assert.equal(yanitKontrol(s, yaz(s.cevap * 1.03, s.birim)).durum, 'yanlis');
      const sema = semaUret(s);
      assert.equal(sema.aciklama, s.metin);
      assert.ok(sema.genislik > 0 && sema.yukseklik > 0);
      assert.ok(sema.dugumler.some(dugum => dugum.etiket === 'polyline'));
      assert.ok(sema.dugumler.every(({etiket, nitelikler}) =>
        ['line', 'polyline', 'circle', 'text'].includes(etiket) && !JSON.stringify(nitelikler).includes('null')));
      if (s.gizle) assert.ok(sema.dugumler.some(({metin}) => metin?.includes('?')));
      if (s.kip === 'desarj') assert.ok(!sema.dugumler.some(({nitelikler}) => nitelikler.class === 'kaynak'));
    }
  });
}

test('Cramer tekil sistemi reddeder ve üretilen sistemler iyi koşulludur', () => {
  assert.deepEqual(cramer(2, 1, 1, 2, 5, 4), {det: 3, i1: 2, i2: 1});
  assert.equal(cramer(1, 2, 2, 4, 3, 6), null);
  for (let tohum = 0; tohum < 1000; tohum++) {
    const {matris} = soruUret('kirchhoff', tohum);
    if (!matris) continue;
    const [a, b, c, d, e, f] = matris;
    const {det, i1, i2} = cramer(...matris);
    assert.ok(det / (a * d) > 1e-6);
    assert.ok(yakin(a * i1 + b * i2, e, 1e-9));
    assert.ok(yakin(c * i1 + d * i2, f, 1e-9));
  }
});

test('Bilinen sayısal yanlışlar açıklanır ve ilgisiz yanıt tetiklemez', () => {
  const sorular = Object.keys(turler).flatMap(tur => Array.from({length: 100}, (_, t) => soruUret(tur, t)));
  const paralel = sorular.find(s => s.tur === 'paralel' && s.birim === 'Ω');
  const akim = sorular.find(s => s.tur === 'ohm' && s.birim === 'A');
  const tau = sorular.find(s => s.kip === 'tau');
  const sarj = sorular.find(s => s.kip === 'sarj');
  const isaretler = [
    [paralel, paralel.r[0] + paralel.r[1], /Paralelde/],
    [akim, akim.cevap * 1000, /1000 kat/],
    [akim, akim.cevap / 1000, /1000 kat/],
    [tau, 5 * tau.tau, /5τ/],
    [sarj, sarj.v * (1 - Math.exp(-sarj.tau / sarj.t)), /Payda/]
  ];
  for (const [s, deger, desen] of isaretler) {
    const sonuc = yanitKontrol(s, yaz(deger, s.birim));
    assert.equal(sonuc.durum, 'yanlis');
    assert.match(sonuc.aciklama, desen);
    assert.deepEqual(yanitKontrol(s, '-0,123456789'), {durum: 'yanlis', aciklama: ''});
  }
  assert.equal(yanitKontrol(akim, '4 V').durum, 'boyut');
});

test('Karma sorularda 3–4 direnç ile seri ve paralel düğümler bulunur', () => {
  const tipler = dugum => [dugum.tip, ...(dugum.dallar ?? []).flatMap(tipler)];
  for (let tohum = 0; tohum < 200; tohum++) {
    const soru = soruUret('karma', tohum);
    const liste = tipler(soru.agac);
    assert.ok(liste.includes('seri') && liste.includes('paralel'), soru.metin);
    assert.ok([3, 4].includes(liste.filter(tip => tip === 'direnc').length), soru.metin);
  }
});

test('Dirençler E12 dizisinden ve en çok iki komşu dekaddan seçilir', () => {
  const e12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
  const dekad = deger => Math.floor(Math.log10(deger));
  for (const tur of Object.keys(turler)) {
    for (let tohum = 0; tohum < 200; tohum++) {
      const {r} = soruUret(tur, tohum);
      const min = Math.min(...r);
      const max = Math.max(...r);
      assert.ok(max / min <= 100 && dekad(max) - dekad(min) <= 1, `${tur}/${tohum}: ${r}`);
      assert.ok(r.every(deger => e12.includes(deger / 10 ** (dekad(deger) - 1))), `${tur}/${tohum}: ${r}`);
    }
  }
});

test('Soru, ipucu ve adımlardaki sayılar Türkçe biçimlenir', () => {
  for (const tur of Object.keys(turler)) {
    for (let tohum = 0; tohum < 50; tohum++) {
      const {metin, ipuclari, adimlar} = soruUret(tur, tohum);
      for (const satir of [metin, ...ipuclari, ...adimlar]) {
        assert.doesNotMatch(satir, /\de[+-]?\d|\d\.\d/i, `${tur}/${tohum}: ${satir}`);
      }
    }
  }
});
