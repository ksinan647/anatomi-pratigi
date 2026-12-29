import test from 'node:test';
import assert from 'node:assert/strict';
import { denetle, turNotu, sadelestir, karistir, soruSec, puan, yanlisSatirlari } from '../sinav.js';

const Y = (latince, es = []) => ({ latince, es });
const havuz = [
  Y('cortex renalis', ['cortex']), Y('medulla renalis'), Y('columnae renales'), Y('pyramis renalis'), Y('papilla renalis'),
  Y('calix renalis minor'), Y('calix renalis major'), Y('pelvis renalis'), Y('ureter'), Y('a. renalis'), Y('v. renalis'),
  Y('capsula fibrosa'), Y('splen (lien)', ['lien', 'splen']), Y('vesica biliaris (fellea)', ['vesica fellea']),
  Y('ductus pancreaticus (major)'), Y('ductus pancreaticus accessorius'), Y('ductus choledochus'), Y('ductus cysticus'),
  Y('concha nasalis superior'), Y('concha nasalis media'), Y('concha nasalis inferior'), Y('cartilago thyroidea'),
  Y('cartilago cricoidea'), Y('plica vocalis'), Y('plica vestibularis'), Y('bronchus principalis dexter'),
  Y('bronchus principalis sinister'), Y('m. obliquus externus abdominis'), Y('m. obliquus internus abdominis'),
  Y('m. pectoralis major'), Y('m. pectoralis minor'), Y('m. sphincter ani externus'), Y('a. iliaca interna'),
  Y('a. iliaca externa'), Y('lig. teres uteri'), Y('gl. seminalis', ['vesicula seminalis']), Y('os temporale'),
  Y('os sphenoidale'), Y('v. cava superior'), Y('v. cava inferior'), Y('jejunum'), Y('cor'), Y('diaphragma'),
];
const bul = (ad) => havuz.find((y) => y.latince === ad);

const ORNEKLER = [
  // doğru: büyük/küçük, ı/i, aksan, nokta, kısaltma, eş ad, parantez
  ['Cortex Renalis', 'cortex renalis', 'dogru'],
  ['CORTEX RENALİS', 'cortex renalis', 'dogru'],
  ['cortex renalıs', 'cortex renalis', 'dogru'],
  ['  córtex   renalis. ', 'cortex renalis', 'dogru'],
  ['cortex', 'cortex renalis', 'dogru'],
  ['arteria renalis', 'a. renalis', 'dogru'],
  ['a renalis', 'a. renalis', 'dogru'],
  ['vena renalis', 'v. renalis', 'dogru'],
  ['musculus pectoralis major', 'm. pectoralis major', 'dogru'],
  ['m pectoralis maior', 'm. pectoralis major', 'dogru'],
  ['ligamentum teres uteri', 'lig. teres uteri', 'dogru'],
  ['glandula seminalis', 'gl. seminalis', 'dogru'],
  ['vesicula seminalis', 'gl. seminalis', 'dogru'],
  ['lien', 'splen (lien)', 'dogru'],
  ['splen', 'splen (lien)', 'dogru'],
  ['vesica fellea', 'vesica biliaris (fellea)', 'dogru'],
  ['vesica biliaris', 'vesica biliaris (fellea)', 'dogru'],
  ['ductus pancreaticus', 'ductus pancreaticus (major)', 'dogru'],
  ['ieiunum', 'jejunum', 'dogru'],
  // tür kısaltmasını atlamak ve tekil/çoğul farkı doğrudur
  ['pectoralis major', 'm. pectoralis major', 'dogru'],
  ['columna renalis', 'columnae renales', 'dogru'],
  ['columnae renalis', 'columnae renales', 'dogru'],
  ['pyramides renales', 'pyramis renalis', 'dogru'],
  ['musculi obliquus externus abdominis', 'm. obliquus externus abdominis', 'dogru'],
  // Latince yazım hataları ve Türkçe okunuşlar
  ['cortex renails', 'cortex renalis', 'dogru'],
  ['cartilago tyroidea', 'cartilago thyroidea', 'yanlis'],
  ['ductus coledochus', 'ductus choledochus', 'yanlis'],
  ['diafragma', 'diaphragma', 'yanlis'],
  ['concha nasalis superor', 'concha nasalis superior', 'dogru'],
  ['musculus pektoralis minor', 'm. pectoralis minor', 'yanlis'],
  ['os sfenoidale', 'os sphenoidale', 'yanlis'],
  ['ureterr', 'ureter', 'dogru'],
  // yanlış: karıştırılması yasak nitelemeler
  ['bronchus principalis sinister', 'bronchus principalis dexter', 'yanlis'],
  ['concha nasalis inferior', 'concha nasalis superior', 'yanlis'],
  ['concha nasalis inferor', 'concha nasalis superior', 'yanlis'],
  ['calix renalis minor', 'calix renalis major', 'yanlis'],
  ['m. pectoralis minor', 'm. pectoralis major', 'yanlis'],
  ['m. obliquus internus abdominis', 'm. obliquus externus abdominis', 'yanlis'],
  ['a. iliaca externa', 'a. iliaca interna', 'yanlis'],
  ['v. cava inferior', 'v. cava superior', 'yanlis'],
  ['bronchus principalis', 'bronchus principalis dexter', 'yanlis'],
  // yanlış: başka yapı, başka tür, eksik, boş
  ['v. renalis', 'a. renalis', 'yanlis'],
  ['renalis', 'a. renalis', 'yanlis'],
  ['plica vestibularis', 'plica vocalis', 'yanlis'],
  ['cartilago cricoidea', 'cartilago thyroidea', 'yanlis'],
  ['medulla renalis', 'papilla renalis', 'yanlis'],
  ['os sphenoidale', 'os temporale', 'yanlis'],
  ['col', 'cor', 'yanlis'],
  ['', 'ureter', 'yanlis'],
  ['böbrek kabuğu', 'cortex renalis', 'yanlis'],
];

for (const [cevap, beklenen, sonuc] of ORNEKLER) {
  test(`"${cevap}" (${beklenen}) -> ${sonuc}`, () => assert.equal(denetle(cevap, bul(beklenen), havuz), sonuc));
}

test('sadeleştirme kısaltmaları açar', () => assert.equal(sadelestir('M. Sphincter ani ext.'), 'musculus sphincter ani ext'));

test('tohumlu karıştırma tekrarlanır ve eleman kaybetmez', () => {
  const d = Array.from({ length: 30 }, (_, i) => i);
  assert.deepEqual(karistir(d, 7), karistir(d, 7));
  assert.notDeepEqual(karistir(d, 7), karistir(d, 8));
  assert.deepEqual([...karistir(d, 7)].sort((a, b) => a - b), d);
  assert.equal(soruSec(d, 10, 3).length, 10);
  assert.equal(soruSec(d, 'hepsi', 3).length, 30);
});

test('puan ve yanlış satırları', () => {
  const c = [
    { sonuc: 'dogru', model: 'bobrek', latince: 'ureter', cevap: 'ureter' },
    { sonuc: 'yazim', model: 'bobrek', latince: 'cortex renalis', cevap: 'cortex renails' },
    { sonuc: 'yanlis', model: 'kalp', latince: 'cor', cevap: '  ' },
  ];
  assert.deepEqual(puan(c), { dogru: 1, yazim: 1, yanlis: 1, toplam: 3, yuzde: 50 });
  assert.equal(yanlisSatirlari('2026-12-21', c),
    '- 2026-12-21 · bobrek · cortex renalis (ne yazdım: cortex renails)\n- 2026-12-21 · kalp · cor (ne yazdım: boş)');
});

test('tür kısaltması atlanınca not düşülür, puan tam', () => {
  assert.equal(turNotu('pectoralis major', bul('m. pectoralis major')), 'm.');
  assert.equal(turNotu('renalis', bul('a. renalis')), 'a.');
  assert.equal(turNotu('m. pectoralis major', bul('m. pectoralis major')), null);
  assert.equal(turNotu('ureter', bul('ureter')), null);
});

for (const [ad, cevap] of [
  ['atrium dextrum', 'atrium dexrti'], ['atrium dextrum', 'atrium dexturum'],
  ['oesophagus', 'osephagus'], ['oesophagus', 'oesphagus'],
  ['ventriculus dexter','ventriculs dexter'], ['cortex renalis','cortxe renalis'],
  ['trachea','trcahea'], ['mandibula','mandibla'],
]) test('Latince yazım toleransı: ' + cevap, () => {
  const y = Y(ad);
  assert.equal(denetle(cevap, y, [...havuz,y]), 'dogru');
});
for (const [ad, cevap] of [
  ['oesophagus','yemek borusu'], ['oesophagus','ozofagus'], ['cor','kalp'],
  ['vagina','vajina'], ['ureter','üreter'], ['prostata','prostat'],
  ['ren dexter', 'ren deksturum'], ['ventriculus dexter', 'ventrikülüs dexrti'],
  ['a. iliaca externa', 'arterya iliyaka eksterna'], ['cortex renalis', 'korteks renalis'],
  ['trachea', 'trakea'], ['oesophagus', 'özofagus'], ['cartilago thyroidea', 'kartilago tiroidea'],
  ['vesica biliaris', 'vezika bilyaris'], ['m. pectoralis major', 'muskulus pektoralis mayör'],
]) test('Türkçe yazım reddedilir: ' + cevap, () => {
  const y = Y(ad, ad === 'cor' ? ['kalp'] : ad === 'vagina' ? ['vajina'] : []);
  assert.equal(denetle(cevap, y, [...havuz,y]), 'yanlis');
});
for (const [ad, cevap] of [
  ['atrium sinistrum','atrium dexrti'], ['ren sinister','ren dexturum'],
  ['atrium dextrum','dexrti'], ['atrium dextrum','ventrikulus dexturum'],
  ['a. iliaca externa','vena iliyaka eksterna'], ['a. iliaca externa','arterya iliyaka interna'],
  ['m. pectoralis minor','pektoralis mayör'], ['v. cava inferior','vena kava süperiyor'],
]) test('anlam değişirse reddet: ' + cevap, () => {
  assert.equal(denetle(cevap, Y(ad), havuz), 'yanlis');
});
