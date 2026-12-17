import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ayristir, yakin, yaz} from '../docs/lib/birim.js';

test('Virgül/nokta, bilimsel gösterim, SI ön ekleri ve örtük birim', () => {
  for (const [metin, birim, beklenen] of [
    ['4,7 k', 'Ω', 4700], ['4.7kΩ', 'Ω', 4700], ['0,0047 MΩ', 'Ω', 4700],
    ['2,2 mA', 'A', 0.0022], ['1e-3 A', 'A', 0.001], ['-2E+1 V', 'V', -20],
    ['4,7 µF', 'F', 4.7e-6], ['4,7 uF', 'F', 4.7e-6], ['4,7 μF', 'F', 4.7e-6],
    ['0,5 nF', 'F', 5e-10], ['50 pF', 'F', 5e-11], ['.5', 'A', 0.5],
    ['1kΩ', 'Ω', 1000], ['12 ohm', 'Ω', 12], ['15 mΩ', 'Ω', 0.015]
  ]) assert.ok(yakin(ayristir(metin, birim).deger, beklenen, 1e-12), metin);
});

test('Biçim hatası ve yanlış boyut ayrı sonuç verir', () => {
  for (const metin of ['', '4,7.1 V', '1e400 A', 'NaN', '4 kkΩ', '2 A + 1', '0x20', '4.7 kilo ohm', '4k7k', '1 000 Ω', '2 Ah'])
    assert.deepEqual(ayristir(metin, 'Ω'), {hata: 'biçim'}, metin);
  assert.deepEqual(ayristir('2,2 mA', 'V'), {hata: 'boyut'});
  assert.deepEqual(ayristir('4 MΩ', 'A'), {hata: 'boyut'});
});

test('Öğrencinin gündelik yazımları: K, 4k7, küçük harf birim, birim adı, eksi işareti, son nokta', () => {
  for (const [metin, birim, beklenen] of [
    ['4.7K', 'Ω', 4700], ['1KΩ', 'Ω', 1000], ['4k7', 'Ω', 4700], ['2R2', 'Ω', 2.2], ['1M5 Ω', 'Ω', 1.5e6],
    ['4,7 kOhm', 'Ω', 4700], ['2,2ma', 'A', 0.0022], ['5v', 'V', 5], ['5 Volt', 'V', 5], ['3 amper', 'A', 3],
    ['0,5 watt', 'W', 0.5], ['10 nf', 'F', 1e-8], ['2 sn', 's', 2], ['3 SANİYE', 's', 3], ['−2 V', 'V', -2], ['2,5 Ω.', 'Ω', 2.5]
  ]) assert.ok(yakin(ayristir(metin, birim).deger, beklenen, 1e-12), metin);
  assert.deepEqual(ayristir('5 volt', 'A'), {hata: 'boyut'});
});

test('Göreli tolerans, sıfır ve işaret', () => {
  assert.ok(yakin(101, 100));
  assert.ok(yakin(-99, -100));
  assert.ok(yakin(102, 100, 0.02));
  assert.ok(!yakin(102, 100));
  assert.ok(!yakin(99, -100));
  assert.ok(yakin(0, 0));
  assert.ok(!yakin(1e-12, 0));
  assert.equal(yaz(4700, 'Ω'), '4,7 kΩ');
});

test('NFKC tam genişlikli rakamları ve eşdeğer birim işaretlerini ayrıştırır', () => {
  for (const birim of ['µＦ', 'μＦ']) {
    assert.ok(yakin(ayristir(`４，７ ${birim}`, 'F').deger, 4.7e-6, 1e-12));
  }
  for (const ohm of ['Ω', 'Ω']) {
    assert.deepEqual(ayristir(`１．２ｋ${ohm}`, 'Ω'), {deger: 1200});
  }
});

test('Birimsiz sayılar SI ön eki olmadan biçimlenir', () => {
  assert.equal(yaz(0.065), '0,065');
  assert.equal(yaz(12000), '12000');
});
