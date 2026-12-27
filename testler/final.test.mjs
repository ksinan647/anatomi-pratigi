import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { planKur, durumAl } from '../film.js';

const oku = yol => fs.readFileSync(new URL('../' + yol, import.meta.url), 'utf8');
const model = ad => JSON.parse(oku('veri/' + ad + '.json'));
const gizli = {
  pankreas: ['ampulla-hepatopancreatica'],
  bobrek: ['medulla-renalis', 'papilla-renalis', 'foramina-papillaria'],
  kadinpelvis: ['cervix-vesicae', 'os-pubis', 'ampulla-recti', 'cutis'],
  erkekpelvis: ['vesicula-seminalis', 'os-pubis', 'funiculus-spermaticus', 'm-cremaster'],
  perine: ['arcus-pubicus'],
  bas: ['regio-olfactoria', 'pars-laryngea-pharyngis', 'ventriculus-laryngis', 'larynx', 'labium-superius', 'labium-inferius']
};
// 19. fotoğrafın F1 listesi. Açık sürümde kaynak fotoğraf numaraları yer almıyor.
const pankreas = `caput-pancreatis collum-pancreatis corpus-pancreatis cauda-pancreatis
ductus-pancreaticus ductus-pancreaticus-accessorius pars-superior-duodeni pars-descendens-duodeni
vesica-biliaris fundus-vesicae-biliaris collum-vesicae-biliaris ductus-cysticus ductus-hepaticus-communis
ductus-choledochus a-gastroduodenalis a-pancreaticoduodenalis-inferior a-mesenterica-superior
v-mesenterica-superior a-splenica splen facies-diaphragmatica ampulla-hepatopancreatica
papilla-duodeni-major papilla-duodeni-minor`.split(/\s+/);

test('tam kapsamda 19 gizli yapı öğrenilir, denetimsiz yıldızlar sınava karışmaz', async () => {
  const { listelenebilir } = await import('../kapsam.js');
  for (const [ad, ids] of Object.entries(gizli)) {
    const veri = model(ad);
    for (const id of ids) {
      const y = veri.yapilar.find(y => y.id === id);
      assert.ok(y, ad + '/' + id);
      assert.ok(listelenebilir(y, true), ad + '/' + id);
      assert.equal(y.soru, false, ad + '/' + id);
    }
  }
});

test('pankreas tam filminde 24 hedefe ayrı ve okunabilir sürede ulaşılır', () => {
  const p = planKur(model('pankreas'), undefined, true);
  const mevcut = new Set(p.duraklar.map(d => d.id));
  assert.deepEqual(pankreas.filter(id => !mevcut.has(id)), []);
  for (const d of p.duraklar) {
    assert.ok(d.son > d.bas && d.son <= p.sure && d.ipucu?.length, d.id);
    assert.equal(durumAl(p, (d.son + d.bas) / 2).yazi.baslik, d.latince);
  }
});

test('dosya adları 18 ayrı kareye çözülür, yinelenen kareler tek hedefe yönlenir', async () => {
  const { KARELER, kareNo } = await import('../hoca-veri.js');
  const beklenen = Array.from({length: 20}, (_, i) => i + 1).filter(i => i !== 11 && i !== 12);
  assert.deepEqual(KARELER.map(k => k.no).sort((a,b) => a-b), beklenen);
  for (let no = 1; no <= 20; no++) {
    const hedef = ({11: 9, 12: 10})[no] ?? no;
    for (const ad of [`Photo ${no}.jpg`, `${no}-Photo-${no}.jpg`]) assert.equal(kareNo(ad), hedef, ad);
  }
  assert.equal(kareNo('Photo 21.jpg'), null);
});

test('Hoca modu her kareyi etiketler, işaretli konumlar görsel sınırları içindedir', async () => {
  const { KARELER } = await import('../hoca-veri.js');
  for (const k of KARELER) {
    assert.ok(k.etiketler.length && k.en > 0 && k.boy > 0, String(k.no));
    for (const e of k.etiketler) {
      assert.ok(e.latince?.trim() && e.model && e.id, String(k.no));
      if (!e.nokta) continue;
      const [x, y] = e.nokta;
      assert.ok(Number.isFinite(x) && x >= 0 && x <= k.en && Number.isFinite(y) && y >= 0 && y <= k.boy, e.latince);
    }
  }
  const k = KARELER.find(k => k.no === 19);
  const hedefler = k.etiketler.filter(e => e.model === 'pankreas').map(e => e.id);
  assert.deepEqual(pankreas.filter(id => !hedefler.includes(id)), []);
});

test('Eksiklerim aynı gün doğruyu iki kez saymaz, iki farklı günde kapanır', async () => {
  const { eksikIsle } = await import('../hoca.js');
  const cevap = { model: 'pankreas', id: 'caput-pancreatis', latince: 'caput pancreatis' };
  const isle = (liste, sonuc, tarih) => eksikIsle(liste, {...cevap, sonuc, cevap: sonuc === 'dogru' ? cevap.latince : 'cauda pancreatis'}, tarih);
  let liste = isle([], 'yanlis', '2026-12-26');
  liste = isle(liste, 'yanlis', '2026-12-26');
  assert.equal(liste.length, 1);
  liste = isle(isle(liste, 'dogru', '2026-12-27'), 'dogru', '2026-12-27');
  assert.equal(liste.length, 1);
  assert.equal(isle(liste, 'dogru', '2026-12-28').length, 0);
});

test('Eksiklerim iki modeldeki aynı adlı yapıyı ayırır ve yanlışta ilerlemeyi sıfırlar', async () => {
  const { eksikIsle } = await import('../hoca.js');
  const yaz = (a, model, sonuc, gun) => eksikIsle(a, {model, id: 'os-pubis', latince: 'os pubis', sonuc, cevap: sonuc === 'dogru' ? 'os pubis' : ''}, '2026-12-' + gun);
  let a = yaz([], 'erkekpelvis', 'yanlis', 24);
  a = yaz(a, 'kadinpelvis', 'yanlis', 24);
  assert.equal(a.length, 2);
  a = yaz(a, 'kadinpelvis', 'dogru', 25);
  a = yaz(a, 'kadinpelvis', 'yanlis', 26);
  a = yaz(a, 'kadinpelvis', 'dogru', 27);
  assert.equal(a.length, 2);
  assert.equal(yaz(a, 'kadinpelvis', 'dogru', 28).length, 1);
});

test('karşılaştırma, detay ve yanıt akışları iki yönlü olaylarla bağlanır', () => {
  const ana = oku('ana.js'), hoca = oku('hoca.js');
  for (const olay of ['anatomi:secim', 'anatomi:odak', 'anatomi:cevap']) {
    assert.ok(ana.includes(olay) && hoca.includes(olay), olay);
  }
  const sayfa = oku('index.html') + ana + hoca + oku('arayuz.js');
  for (const kimlik of ['tamKapsam', 'detay', 'hocaAc', 'hocaDosya']) assert.ok(sayfa.includes(kimlik), kimlik);
});

test('açık sürüm fotoğrafları cihazda saklar, dışa aktarma servisi kullanmaz', () => {
  const js = oku('hoca.js');
  assert.match(js, /indexedDB/);
  assert.doesNotMatch(js + oku('hoca-veri.js'), /codex-remote-attachments|XMLHttpRequest|sendBeacon\s*\(|new WebSocket|fetch\s*\(\s*['"]https?:/);
});
