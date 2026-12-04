import assert from 'node:assert/strict';
import {test} from 'node:test';
import {soruUret, yanitKontrol} from '../docs/lib/devre.js';
import {degerlendir, dogrulukTablosu, enSade, ifadeAyristir, kapiAdimlari, karnaughHaritasi, mantikTurleri} from '../docs/lib/mantik.js';
import {semaUret} from '../docs/lib/sema.js';
import {ilerlemeOku, paylasimOku, paylasimYaz, setSorulari, setOzeti} from '../docs/lib/oturum.js';

const dizi = (ifade, degiskenler = [...'ABC']) => {
  const sonuc = ifadeAyristir(ifade, degiskenler);
  assert.equal(sonuc.hata, undefined, ifade);
  return dogrulukTablosu(sonuc.agac, degiskenler).map(satir => satir.cikis).join('');
};

test('Boole yazımları, sabitler ve NOT > AND > XOR > OR önceliği', () => {
  for (const ifade of ['A·B', 'A*B', 'AB', 'a b', 'A(B)', 'A1']) {
    assert.equal(dizi(ifade === 'A1' ? ifade + 'B' : ifade), '00000011');
  }
  for (const ifade of ["A'", '¬A', '!A', '~a']) assert.equal(dizi(ifade), '11110000');
  for (const ifade of ['A⊕B', 'A^B']) assert.equal(dizi(ifade), '00111100');
  assert.equal(dizi("A + B ^ !A·C"), dizi("A+(B^((!A)·C))"));
  assert.notEqual(dizi("A+B^C"), dizi("(A+B)^C"));
  assert.notEqual(dizi("A^BC"), dizi("(A^B)C"));
  assert.notEqual(dizi("!AB"), dizi("!(AB)"));
  assert.equal(dizi("(A·B)' + C"), '11111101');
  assert.equal(dizi("A''"), dizi('A'));
  assert.equal(dizi('0 + 1'), '11111111');
});

test('Ayrıştırıcı hatanın konumunu, değişken ve ifade sınırlarını bildirir', () => {
  assert.match(ifadeAyristir('A+ (B').hata, /^4\. karakterde kapanmamış parantez/);
  for (const ifade of ['', '()', 'A+', 'A**B', 'A/B', 'A)', '2', 'A∧B', '¬']) {
    assert.match(ifadeAyristir(ifade).hata, /karakterde/, ifade);
  }
  assert.match(ifadeAyristir('ABCDX').hata, /dörtten fazla/);
  assert.match(ifadeAyristir('A+D', [...'ABC']).hata, /3\. karakterde bilinmeyen değişken/);
  assert.ok(ifadeAyristir('A'.padEnd(500)).agac);
  const buyuk = 'A'.repeat(100000);
  ifadeAyristir(buyuk);
  const bas = performance.now();
  assert.match(ifadeAyristir(buyuk).hata, /500/);
  assert.ok(performance.now() - bas < 200);
});

test('Doğruluk tablosu tüm girişleri ve ara kapıları işlem sırasında verir', () => {
  const nand = {islem: 'NAND', dallar: ['A', {islem: 'OR', dallar: ['B', 'C']}]};
  const tablo = dogrulukTablosu(nand, [...'ABC']);
  assert.equal(tablo.map(satir => satir.cikis).join(''), '11111000');
  assert.deepEqual(tablo[5], {giris: {A: 1, B: 0, C: 1}, cikis: 0, adimlar: [1, 0]});
  assert.deepEqual(kapiAdimlari(nand).map(adim => adim.aciklama), ['OR(B, C)', 'NAND(A, K1)']);
  for (const [islem, beklenen] of [['AND', '0001'], ['OR', '0111'], ['NAND', '1110'],
    ['NOR', '1000'], ['XOR', '0110'], ['XNOR', '1001']]) {
    assert.equal(dogrulukTablosu({islem, dallar: ['A', 'B']}, [...'AB']).map(s => s.cikis).join(''), beklenen);
  }
  assert.equal(degerlendir({islem: 'NOT', dallar: ['A']}, {A: 0}), 1);
});

test('Eşdeğerlik yazımdan bağımsızdır ve yanlış satır indekslerini gösterir', () => {
  const agac = ifadeAyristir("(A·B)'", [...'AB']).agac;
  const soru = {tur: 'ifade', mantik: true, degiskenler: [...'AB'], tablo: dogrulukTablosu(agac, [...'AB'])};
  assert.equal(yanitKontrol(soru, '!A + ~B').durum, 'dogru');
  assert.deepEqual(yanitKontrol(soru, 'A^B'), {durum: 'yanlis', yanlis: [0]});
  const ikili = {...soru, tur: 'dogruluk', cevap: '1110'};
  assert.deepEqual(yanitKontrol(ikili, '1011'), {durum: 'yanlis', yanlis: [1, 3]});
  assert.equal(yanitKontrol(ikili, '10').durum, 'biçim');
});

test('Quine–McCluskey 3 ve 4 değişkenli örtüleri ve sabit fonksiyonları bulur', () => {
  for (const [adet, mintermler, terim, harf] of [
    [3, [], 0, 0], [3, [0, 1, 2, 3, 4, 5, 6, 7], 1, 0],
    [3, [0, 1, 2, 3, 5, 7], 2, 2], [3, [0, 1, 2, 5, 6, 7], 3, 6],
    [4, [0, 2, 5, 7, 8, 10, 13, 15], 2, 4], [4, [0, 15], 2, 8]
  ]) {
    const degiskenler = [...'ABCD'].slice(0, adet);
    const sonuc = enSade(mintermler, degiskenler);
    assert.deepEqual([sonuc.terim, sonuc.harf], [terim, harf]);
    assert.equal(dizi(sonuc.ifade, degiskenler),
      Array.from({length: 2 ** adet}, (_, i) => Number(mintermler.includes(i))).join(''));
  }
});

test('Sadeleştirme alternatif minimum örtüleri kabul eder, gereksiz terim ve harfleri bildirir', () => {
  const degiskenler = [...'ABC'];
  const mintermler = [0, 1, 2, 5, 6, 7];
  const sade = enSade(mintermler, degiskenler);
  const tablo = [...dizi(sade.ifade)].map((bit, i) => ({cikis: Number(bit),
    giris: {A: i >> 2, B: (i >> 1) & 1, C: i & 1}}));
  const soru = {tur: 'sadelestirme', mantik: true, degiskenler, sade, tablo};
  for (const aday of ["A'B'+BC'+AC", "A'C'+B'C+AB"]) assert.equal(yanitKontrol(soru, aday).durum, 'dogru');
  for (const aday of ["A'B'+BC'+AC+ABC", "A'B'B'+BC'+AC"])
    assert.equal(yanitKontrol(soru, aday).aciklama, 'Doğru ama sadeleşebilir.');
  assert.equal(yanitKontrol(soru, "!!(A'B'+BC'+AC)").durum, 'sade');
  assert.equal(yanitKontrol(soru, '0').durum, 'yanlis');
});

test('Karnaugh sırası iki eksende Gray kodudur ve hücreler doğru mintermden gelir', () => {
  const tablo = Array.from({length: 16}, (_, i) => ({cikis: i}));
  assert.deepEqual(karnaughHaritasi(tablo, 3), {
    sutunlar: ['00', '01', '11', '10'], satirlar: ['0', '1'], degerler: [[0, 1, 3, 2], [4, 5, 7, 6]]
  });
  assert.deepEqual(karnaughHaritasi(tablo, 4), {
    sutunlar: ['00', '01', '11', '10'], satirlar: ['00', '01', '11', '10'],
    degerler: [[0, 1, 3, 2], [4, 5, 7, 6], [12, 13, 15, 14], [8, 9, 11, 10]]
  });
});

test('ANSI şeması metin açıklaması ve her kapı için title içerir', () => {
  const agac = {islem: 'NAND', dallar: ['A', {islem: 'OR', dallar: ['B', 'C']}]};
  const svg = semaUret({mantik: true, agac});
  assert.equal(svg.aciklama, 'Q = NAND(A, OR(B, C))');
  const gruplar = svg.dugumler.filter(d => d.etiket === 'g');
  assert.deepEqual(gruplar.map(g => g.cocuklar.find(c => c.etiket === 'title').metin),
    ['K1 = OR(B, C)', 'Q = NAND(A, K1)']);
  assert.ok(gruplar[1].cocuklar.some(c => c.etiket === 'circle'));
});

test('Mantık soruları, bağlantılar ve on soruluk set tekrar üretilebilir', () => {
  const turler = Object.keys(mantikTurleri);
  const derinlik = d => typeof d === 'string' ? 0 : 1 + Math.max(...d.dallar.map(derinlik));
  for (const tur of turler) {
    for (let i = 0; i < 100; i++) {
      const once = soruUret(tur, `tohum-${i}`);
      const {tur: t, tohum} = paylasimOku(paylasimYaz(once));
      assert.deepEqual(once, soruUret(t, tohum));
      assert.equal(yanitKontrol(once, String(once.cevap)).durum, 'dogru');
      assert.equal(once.ipuclari.length, 3);
      if (once.agac) {
        assert.ok(derinlik(once.agac) <= 3);
        assert.ok([2, 3].includes(once.degiskenler.length));
      }
    }
    assert.deepEqual(ilerlemeOku({[tur]: {dogru: 2, deneme: 3}})[tur], {dogru: 2, deneme: 3});
  }
  const set = setSorulari('dogruluk', '42');
  assert.deepEqual(set, setSorulari('dogruluk', '42'));
  assert.deepEqual(set.map(s => s.tur), [...turler, ...turler]);
  assert.deepEqual(setOzeti({sonuclar: set.map((_, i) => ({dogru: i < 8, ilk: i < 7}))}),
    {soru: 10, dogru: 8, ilkDogru: 7});
});
