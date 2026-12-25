// Koyu görünüm: değişkenler eksiksiz, yazı karşıtlığı yeterli, film kaydı renkleri stil.css ile aynı
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { KAYIT } from '../tema.js';
const css = fs.readFileSync(new URL('../stil.css', import.meta.url), 'utf8');
const oku = (bas) => Object.fromEntries([...css.slice(css.indexOf(bas), css.indexOf('}', css.indexOf(bas))).matchAll(/--(\w+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const T = { acik: oku(':root {'), koyu: oku('[data-tema="koyu"] {') };
const parlak = (h) => { const k = h.length === 4 ? [...h.slice(1)].map((x) => x + x) : h.slice(1).match(/../g); const [r, g, b] = k.map((x) => { const v = parseInt(x, 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const karsitlik = (a, b) => { const [x, y] = [parlak(a), parlak(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
test('koyuda her renk değişkeninin karşılığı var', () => {
  for (const ad of Object.keys(T.acik)) if (!['panel', 'klavye'].includes(ad)) assert.ok(T.koyu[ad], ad);
});
test('yazı karşıtlığı en az 4,5', () => {
  const ciftler = [['yazi', 'yuzey'], ['soluk', 'yuzey'], ['yazi', 'girdi'], ['yazi', 'ustunde'], ['yazi', 'secili'], ['basiliYazi', 'yazi'], ['yazi', 'zemin3']];
  for (const [ad, t] of Object.entries(T)) { for (const [y, z] of ciftler) assert.ok(karsitlik(t[y], t[z]) >= 4.5, `${ad} ${y}/${z} ${karsitlik(t[y], t[z]).toFixed(2)}`); assert.ok(karsitlik('#ffffff', t.vurgu) >= 4.5, `${ad} vurgu`); }
});
test('film kaydı sayfayla aynı renkleri kullanır', () => {
  for (const ad of ['acik', 'koyu']) { assert.equal(KAYIT[ad].yazi, T[ad].yazi); assert.equal(KAYIT[ad].soluk, T[ad].soluk); KAYIT[ad].zemin.forEach((z, i) => assert.equal(z, T[ad][`zemin${i + 1}`])); KAYIT[ad].perde.forEach((p, i) => assert.ok(p.startsWith(`rgba(${T[ad][`perde${i + 1}`]},`), `${ad} perde${i + 1}`)); }
});
test('stil.css içinde temadan bağımsız sabit zemin rengi kalmadı', () => {
  const govde = css.slice(css.indexOf('* { box-sizing')); const izinli = /ffd400|1b1917|color: #fff|rgba\(30, 26, 22/;
  for (const s of govde.split('\n')) if (/#[0-9a-f]{3,6}\b|rgba?\(\d/i.test(s.replace(/#[a-z]+[A-Z]\w*|#(?:tuval|sinav|model|cevap|canli|tema|bolumler)\w*/g, ''))) assert.match(s, izinli, s.trim());
});
