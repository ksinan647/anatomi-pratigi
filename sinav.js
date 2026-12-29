// sinav.js: cevap denetimi ve sınav sırası. three'siz ve saf; node ile sınanır (test/model-sinavi.test.mjs).

const KISALTMA = {
  m: 'musculus', mm: 'musculi', a: 'arteria', aa: 'arteriae', v: 'vena', vv: 'venae',
  lig: 'ligamentum', ligg: 'ligamenta', gl: 'glandula', gll: 'glandulae', n: 'nervus', r: 'ramus', proc: 'processus',
};
// Yapının türünü söyleyen sözcük: eksikse yazım hatası, başkasıysa yanlış.
const TURLER = new Map(Object.entries({
  musculus: 'musculus', musculi: 'musculus', arteria: 'arteria', arteriae: 'arteria', vena: 'vena', venae: 'vena',
  ligamentum: 'ligamentum', ligamenta: 'ligamentum', glandula: 'glandula', glandulae: 'glandula', nervus: 'nervus',
}));
// Karıştırılması her zaman yanlış olan nitelemeler: [eksen, taraf, biçimler]. j -> i yapılmış hâlleriyle.
// Maketteki etiketler tekil, listemizde çoğul olabilir: ikisi aynı sayılır.
const TEKIL = new Map(Object.entries({
  columnae: 'columna', renales: 'renalis', papillae: 'papilla', calices: 'calix', calyces: 'calix', pyramides: 'pyramis', musculi: 'musculus', arteriae: 'arteria', venae: 'vena',
  ligamenta: 'ligamentum', glandulae: 'glandula', pulmones: 'pulmo', foramina: 'foramen', plicae: 'plica', conchae: 'concha', labia: 'labium', vertebrae: 'vertebra',
  disci: 'discus', costae: 'costa', cartilagines: 'cartilago', costales: 'costalis', intercostales: 'intercostalis', pulmonales: 'pulmonalis', cervicales: 'cervicalis',
  intervertebrales: 'intervertebralis', papillaria: 'papillare', dentes: 'dens', interni: 'internus', externi: 'externus', intersectiones: 'intersectio', tendineae: 'tendinea',
}));
const tekil = (s) => s.map((x) => TEKIL.get(x) ?? x);
const TUR_KISA = { musculus: 'm.', arteria: 'a.', vena: 'v.', ligamentum: 'lig.', glandula: 'gl.', nervus: 'n.' };

const NITELEME = [
  ['yan', 'sag', ['dexter', 'dextra', 'dextrum', 'dextri', 'dextrae']],
  ['yan', 'sol', ['sinister', 'sinistra', 'sinistrum', 'sinistri', 'sinistrae']],
  ['dikey', 'ust', ['superior', 'superius', 'superiores', 'superioris']],
  ['dikey', 'alt', ['inferior', 'inferius', 'inferiores', 'inferioris']],
  ['boy', 'buyuk', ['maior', 'maius', 'maiores', 'maioris']],
  ['boy', 'kucuk', ['minor', 'minus', 'minores', 'minoris']],
  ['kat', 'dis', ['externus', 'externa', 'externum', 'externi', 'externae']],
  ['kat', 'ic', ['internus', 'interna', 'internum', 'interni', 'internae']],
  ['on', 'on', ['anterior', 'anterius', 'anteriores', 'anterioris']],
  ['on', 'arka', ['posterior', 'posterius', 'posteriores', 'posterioris']],
  ['derinlik', 'yuzey', ['superficialis', 'superficiale', 'superficiales']],
  ['derinlik', 'derin', ['profundus', 'profunda', 'profundum', 'profundi']],
];

export function sozcukler(metin) {
  const sade = String(metin ?? '')
    .replace(/[İIı]/g, 'i').toLowerCase()
    .replace(/æ/g, 'ae').replace(/œ/g, 'oe')
    .normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/j/g, 'i')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  return sade ? tekil(sade.split(' ').map((s) => KISALTMA[s] ?? s)) : [];
}
export const sadelestir = (metin) => sozcukler(metin).join(' ');

// Damerau-Levenshtein (komşu harf yer değiştirmesi tek hata).
export function uzaklik(a, b) {
  const n = a.length, m = b.length;
  let onceki2 = null, onceki = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const satir = [i];
    for (let j = 1; j <= m; j++) {
      let d = Math.min(onceki[j] + 1, satir[j - 1] + 1, onceki[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, onceki2[j - 2] + 1);
      satir.push(d);
    }
    onceki2 = onceki; onceki = satir;
  }
  return onceki[m];
}
const esik = (uzunluk) => (uzunluk <= 4 ? 0 : uzunluk <= 8 ? 1 : uzunluk <= 15 ? 2 : 3);

// Bir sözcüğün hangi nitelemeye benzediği (tek taraf en yakınsa).
function niteleme(sozcuk) {
  let enIyi = 3, bulunan = null, cakisma = false;
  for (const [eksen, taraf, bicimler] of NITELEME) {
    for (const b of bicimler) {
      const d = uzaklik(sozcuk, b);
      if (d < enIyi) { enIyi = d; bulunan = [eksen, taraf]; cakisma = false; }
      else if (d === enIyi && bulunan && (bulunan[0] !== eksen || bulunan[1] !== taraf)) cakisma = true;
    }
  }
  return enIyi <= 2 && !cakisma ? bulunan : null;
}
const nitelemeler = (s) => s.map(niteleme).filter(Boolean).map((x) => x.join(':')).sort().join(' ');
const turu = (s) => s.map((x) => TURLER.get(x)).find(Boolean) ?? null;

// Bir yapının kabul edilen bütün yazılışları: latince, eş adlar; parantez içi isteğe bağlı.
export function bicimler(yapi) {
  const cikti = new Map();
  for (const ad of [yapi.latince, ...(yapi.es ?? [])]) {
    if (!ad || turkce(ad)) continue;
    for (const v of [ad, ad.replace(/\([^)]*\)/g, ' ')]) {
      const s = sozcukler(v);
      if (s.length) cikti.set(s.join(' '), s);
    }
  }
  return [...cikti.values()];
}

// Türkçe eş adlar öğrenme kartında kalır. Kontrolü aksanları silmeden yap.
function turkce(ad) {
  return /[öüçşğ]/iu.test(ad) ||
    /^(kalp|vajina|prostat|diyafram|pankreas|klitoris|özofagus|ozofagus|yemek borusu|soluk borusu|wirsung kanalı|santorini kanalı)$/i.test(ad.trim());
}

// Ses benzerliği tek başına puan kazandırmaz.
function ses(s) {
  const k = s.replace(/ae/g, 'e').replace(/oe/g, 'o')
    .replace(/ph/g, 'f').replace(/th/g, 't').replace(/rh/g, 'r').replace(/ch/g, 'k')
    .replace(/x/g, 'ks').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k')
    .replace(/iy(?=[aeou])/g, 'i').replace(/y/g, 'i')
    .replace(/([aeiou])z(?=[aeiou])/g, '$1s');
  return k;
}

function taraf(s) {
  if (/^dex(?:ter|trae?|tri|trum|rti|turum|tirum|tir|tur)$/.test(s)) return 'dexter';
  if (/^sinis(?:ter|trae?|tri|trum|turum|tirum)$/.test(s)) return 'sinister';
  return s;
}

// Cevabın tek bir yazılışa uzaklığı: null = bu yazılışla eşleşemez.
function yakinlik(verilen, hedef) {
  if (verilen.join(' ') === hedef.join(' ')) return { d: 0, tam: true };
  verilen = verilen.map(taraf);
  hedef = hedef.map(taraf);
  const tv = turu(verilen), th = turu(hedef);
  if (tv && th && tv !== th) return null;
  if (nitelemeler(verilen) !== nitelemeler(hedef)) return null;
  let a = verilen, b = hedef, eksikTur = 0;
  if (!tv !== !th) { a = a.filter((x) => !TURLER.has(x)); b = b.filter((x) => !TURLER.has(x)); eksikTur = 1; }
  const va = a.join(' '), vb = b.join(' ');
  // Örneğin 'trakea' ve 'trachea' aynı duyulsa da Latince yazım aranır.
  if (a.length === b.length && a.some((x,i) => x !== b[i] && ses(x) === ses(b[i]))) return null;
  // tür sözcüğünü atlamak doğrudur (not düşülür); yapının türü yokken tür eklemek yazım hatasıdır
  if (va === vb) return eksikTur && tv ? { d: 1, tam: false } : { d: 0, tam: true, tursuz: !!eksikTur };
  // sözcükleri bitişik ya da ayrı yazmak tek hata sayılır
  const d = va.replace(/ /g, '') === vb.replace(/ /g, '') ? 1 : uzaklik(va, vb);
  if (d > esik(vb.length)) return null;
  // Her kelime kendi uzunluğuna göre sınanır. Kısa kelimeyi uzun komşusu kurtarmasın.
  const yakin = a.length === b.length && (!eksikTur || !tv) &&
    a.every((x,i) => uzaklik(x,b[i]) <= Math.min(2,esik(b[i].length)));
  return { d, tam: false, yakin };
}
const enYakin = (verilen, yapi) => bicimler(yapi)
  .map((h) => yakinlik(verilen, h)).filter(Boolean)
  .sort((x, y) => (y.tam - x.tam) || (x.d - y.d))[0] ?? null;

/**
 * @param {string} cevap      öğrencinin yazdığı
 * @param {{latince:string, es?:string[]}} yapi   sorulan yapı
 * @param {Array} havuz       karıştırılabilecek bütün yapılar (sorulan da içinde olabilir)
 * @returns {'dogru'|'yazim'|'yanlis'}
 */
export function denetle(cevap, yapi, havuz = []) {
  const verilen = sozcukler(cevap);
  if (!verilen.length || turkce(String(cevap))) return 'yanlis';
  if (yapi.turkce && sadelestir(yapi.turkce) === verilen.join(' ') &&
      sadelestir(yapi.latince) !== verilen.join(' ')) return 'yanlis';
  const hedef = enYakin(verilen, yapi);
  if (!hedef) return 'yanlis';
  if (hedef.tam && !hedef.tursuz) return 'dogru';
  const kendi = new Set(bicimler(yapi).map((s) => s.join(' ')));
  for (const baska of havuz) {
    if (baska === yapi || bicimler(baska).some((s) => kendi.has(s.join(' ')))) continue;
    const y = enYakin(verilen, baska);
    // tür sözcüğü atlanınca iki yapıya birden uyuyorsa (renalis: a. mı v. mi) yanlıştır
    if (y && (y.tam || (!hedef.tam && y.d <= hedef.d))) return 'yanlis';
  }
  return hedef.tam || hedef.yakin ? 'dogru' : 'yazim';
}

export function okunusNotu(cevap, yapi) {
  const verilen = sozcukler(cevap);
  return !bicimler(yapi).some(h => h.join(' ') === verilen.join(' ')) &&
    !!enYakin(verilen, yapi);
}

/** Doğru ama tür kısaltması atlanmışsa ("m.", "a.") o kısaltma, değilse null. */
export function turNotu(cevap, yapi) {
  const tur = turu(sozcukler(yapi.latince));
  return tur && !turu(sozcukler(cevap)) ? TUR_KISA[tur] : null;
}

export function tohumluSayi(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function karistir(dizi, tohum) {
  const r = tohumluSayi(tohum), d = [...dizi];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}
/** adet: sayı ya da 'hepsi' */
export const soruSec = (adaylar, adet, tohum) => {
  const d = karistir(adaylar, tohum);
  return adet === 'hepsi' ? d : d.slice(0, Number(adet));
};

export function puan(cevaplar) {
  const say = { dogru: 0, yazim: 0, yanlis: 0 };
  for (const c of cevaplar) say[c.sonuc]++;
  const toplam = cevaplar.length;
  return { ...say, toplam, yuzde: toplam ? Math.round(((say.dogru + say.yazim * 0.5) / toplam) * 100) : 0 };
}

export function yanlisSatirlari(tarih, cevaplar) {
  return cevaplar.filter((c) => c.sonuc !== 'dogru')
    .map((c) => `- ${tarih} · ${c.model} · ${c.latince} (ne yazdım: ${String(c.cevap).replace(/\s+/g, ' ').trim() || 'boş'})`)
    .join('\n');
}
