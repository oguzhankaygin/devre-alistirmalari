import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {test} from 'node:test';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import {soruUret, turler} from '../docs/lib/devre.js';
import {ilerlemeOku, paylasimOku, paylasimYaz, setOzeti, yeniSoruUret} from '../docs/lib/oturum.js';

const docs = new URL('../docs/', import.meta.url);
const kaynak = readFileSync(new URL('sw.js', docs), 'utf8');

test('Paylaşım ve ilerleme verisi sınırları', () => {
  const soru = {tur: 'rc', tohum: 'özel &=42'};
  assert.deepEqual(paylasimOku(paylasimYaz(soru)), soru);
  assert.equal(paylasimOku('#tur=constructor&tohum=1'), null);
  assert.equal(paylasimOku('#tur=ohm'), null);
  assert.equal(paylasimOku('#tur=ohm&tohum=' + 'a'.repeat(129)), null);
  const veri = ilerlemeOku({rc: {dogru: 2, deneme: 4}, seri: {dogru: 5, deneme: 4}});
  assert.deepEqual(veri.rc, {dogru: 2, deneme: 4});
  assert.deepEqual(veri.seri, {dogru: 0, deneme: 0});
  assert.deepEqual(setOzeti({sonuclar: [{dogru: true, ilk: true}, {dogru: true, ilk: false}, {dogru: false}]}),
    {soru: 3, ilkDogru: 1, dogru: 2});
});

function sw(ek = {}) {
  const dinleyiciler = {};
  const baglam = {
    self: {location: {origin: 'https://ornek.test'}, addEventListener: (ad, fn) => { dinleyiciler[ad] = fn; },
      skipWaiting: async () => {}, clients: {claim: async () => {}}},
    URL, Response, ...ek
  };
  const dosyalar = runInNewContext(kaynak + '\nDOSYALAR', baglam);
  return {dosyalar: [...dosyalar], dinleyiciler};
}

test('Service worker listesi tüm site dosyalarını kapsar ve PNG ikonları isteğe bağlıdır', () => {
  const {dosyalar} = sw();
  const png = ['./ikon-192.png', './ikon-512.png'];
  const gercek = readdirSync(docs, {recursive: true, withFileTypes: true})
    .filter(dosya => dosya.isFile())
    .map(dosya => './' + relative(fileURLToPath(docs), join(dosya.parentPath, dosya.name)).replaceAll('\\', '/'));
  assert.deepEqual(dosyalar.filter(yol => yol !== './' && !png.includes(yol)).sort(),
    gercek.filter(yol => !png.includes(yol)).sort());
  for (const yol of png) assert.ok(dosyalar.includes(yol));
  for (const yol of dosyalar) {
    const url = new URL(yol, docs);
    if (png.includes(yol) && !existsSync(url)) continue;
    assert.ok(existsSync(url), yol);
    if (png.includes(yol)) {
      const veri = readFileSync(url);
      const olcu = Number(yol.match(/\d+/)[0]);
      assert.equal(veri.toString('ascii', 12, 16), 'IHDR');
      assert.equal(veri.readUInt32BE(16), olcu);
      assert.equal(veri.readUInt32BE(20), olcu);
    }
  }
  const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', docs), 'utf8'));
  assert.ok(manifest.short_name.length <= 15);
  for (const {src} of manifest.icons) assert.ok(dosyalar.includes('./' + src));
  assert.ok(manifest.icons.some(ikon => ikon.src === 'ikon-512.png' && ikon.purpose === 'maskable'));
});

test('Service worker PNG dosyaları yokken kurulur ve eski kendi önbelleğini siler', async () => {
  let kurulan;
  const silinen = [];
  const {dinleyiciler} = sw({
    fetch: async () => new Response(null, {status: 404}),
    caches: {
      open: async () => ({addAll: async dosyalar => { kurulan = [...dosyalar]; }}),
      keys: async () => ['baska-v1', 'devre-alistirmalari-v0', 'devre-alistirmalari-v1', 'devre-alistirmalari-v2', 'devre-alistirmalari-v3', 'devre-alistirmalari-v4', 'devre-alistirmalari-v5'],
      delete: async anahtar => silinen.push(anahtar)
    }
  });
  await new Promise(resolve => dinleyiciler.install({waitUntil: resolve}));
  await new Promise(resolve => dinleyiciler.activate({waitUntil: resolve}));
  assert.ok(kurulan.includes('./lib/devre.js'));
  assert.deepEqual(silinen, ['devre-alistirmalari-v0', 'devre-alistirmalari-v1', 'devre-alistirmalari-v2', 'devre-alistirmalari-v3', 'devre-alistirmalari-v4']);
});

test('Service worker ağ önceliği, çevrimdışı geri dönüş ve istek kapsamı', async () => {
  const kayitlar = [];
  let cevrimdisi = false;
  const {dinleyiciler} = sw({
    fetch: async () => {
      if (cevrimdisi) throw new Error('çevrimdışı');
      return new Response('ağ');
    },
    caches: {open: async () => ({
      put: async (_istek, yanit) => kayitlar.push(await yanit.text()),
      match: async (_istek, ayar) => ayar.ignoreSearch && new Response('önbellek')
    })}
  });
  const iste = (url, method = 'GET') => {
    let sonuc;
    dinleyiciler.fetch({request: {url, method}, respondWith: yanit => { sonuc = yanit; }});
    return sonuc;
  };
  assert.equal(await (await iste('https://ornek.test/app.js')).text(), 'ağ');
  assert.deepEqual(kayitlar, ['ağ']);
  cevrimdisi = true;
  assert.equal(await (await iste('https://ornek.test/app.js?v=1')).text(), 'önbellek');
  assert.equal(iste('https://baska.test/app.js'), undefined);
  assert.equal(iste('https://ornek.test/app.js', 'POST'), undefined);
});

test('Yeni soru aynı türde yinelenen tohumu ve yinelenen metni atlar', () => {
  for (const tur of Object.keys(turler)) {
    const onceki = soruUret(tur, '1');
    const yeni = yeniSoruUret(tur, '1', onceki);
    assert.notEqual(yeni.tohum, onceki.tohum);
    assert.notEqual(yeni.metin + (yeni.veri ?? ''), onceki.metin + (onceki.veri ?? ''));
    assert.deepEqual(soruUret(tur, yeni.tohum), yeni);
  }

  const onceki = soruUret('karma', '125');
  assert.equal(soruUret('karma', '780').metin, onceki.metin);
  const yeni = yeniSoruUret('karma', '780', onceki);
  assert.notEqual(yeni.tohum, '780');
  assert.notEqual(yeni.metin + (yeni.veri ?? ''), onceki.metin + (onceki.veri ?? ''));
});
