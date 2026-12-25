// canli.js: organ hareketinin matematiği. three'siz ve saf: aynı t her zaman aynı durum (test/model-sinavi-film.test.mjs).
// t saniyedir. Süreler ders düzeyinde yaklaşıktır; sadeleştirmeler NOTLAR.md'de.

export const kirp = (x) => Math.min(1, Math.max(0, x));
export const gecis = (a, b, x) => { const k = kirp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const kesir = (x) => x - Math.floor(x);
const tepe = (a, b, x) => (x <= a || x >= b ? 0 : Math.sin((Math.PI * (x - a)) / (b - a)) ** 2);

// ---------- kalp: 72/dk ----------
export const KALP_ATIM = 60 / 72;
/** faz 0: atrium sistolü başlar. av = mitral ve triküspit açıklığı, ya = aort ve pulmoner açıklığı. */
export function kalp(t) {
  const faz = kesir(t / KALP_ATIM);
  const atrium = tepe(0, 0.16, faz);
  const ventrikul = gecis(0.16, 0.42, faz) * (1 - gecis(0.46, 0.66, faz));
  const av = faz < 0.3 ? 1 - gecis(0.12, 0.17, faz) : gecis(0.53, 0.59, faz);   // kapanır, sistol boyunca kapalı, sonra açılır
  const ya = gecis(0.20, 0.25, faz) * (1 - gecis(0.44, 0.49, faz));
  return { faz, atrium, ventrikul, av, ya };
}
// Kan tanesi yolu s: 0 toplardamar, 1/3 atrium, 0,47 atrioventriküler kapak, 0,62 ventrikül, 0,72 yarım ay kapağı, 1 atardamar.
export const YOL = { atrium: 0.34, avKapak: 0.48, ventrikul: 0.62, yaKapak: 0.74 };
/** Bir tane iki atımda bir tur döner. kaydir 0..1 (tane sırası); küme içinde her tane biraz sonra yola çıkar: akış görünür. */
export function kanTanesi(t, kaydir) {
  const iki = kesir(t / (2 * KALP_ATIM) + Math.floor(kaydir * 2) / 2) * 2;        // 0..2 atım
  const j = kesir(kaydir * 2);                                                    // küme içindeki sıra
  const a = gecis(0.05 + 0.3 * j, 0.30 + 0.3 * j, iki);                           // toplardamar -> atrium
  const b = gecis(0.59 + 0.22 * j, 0.89 + 0.22 * j, iki);                         // atrium -> ventrikül (av açık: 0,59-1,12)
  const c = gecis(1.23 + 0.09 * j, 1.36 + 0.09 * j, iki);                         // ventrikül -> atardamar (yarım ay açık: 1,25-1,44)
  const s = YOL.atrium * a + (YOL.ventrikul - YOL.atrium) * b + (1 - YOL.ventrikul) * c;
  const gorunur = gecis(0.02, 0.2, iki) * (1 - gecis(1.55, 1.95, iki));
  return { s, gorunur };
}

// ---------- solunum: 15/dk ----------
export const SOLUK = 4;
export const DIYAFRAM_CM = 2.4;
/** hacim 0 soluk sonu, 1 alış sonu. diyaframY negatif = aşağı. */
export function soluk(t) {
  const faz = kesir(t / SOLUK);
  const hacim = faz < 0.42 ? gecis(0, 0.42, faz) : 1 - gecis(0.45, 0.95, faz);
  return { faz, hacim, diyaframY: -DIYAFRAM_CM * hacim, evre: faz < 0.435 ? 'alis' : 'veris' };
}
/** Havanın yol üstündeki yeri: alışta içeri (s artar), verişte geri. */
export const havaTanesi = (t, kaydir) => ({ s: kesir(kaydir + 0.55 * soluk(t).hacim) });

// ---------- gırtlak: soluk, ses, yutma ----------
export const GIRTLAK_TUR = 9;
export function girtlak(t) {
  const u = kesir(t / GIRTLAK_TUR) * GIRTLAK_TUR;
  const ses = gecis(3.8, 4.2, u) * (1 - gecis(5.9, 6.2, u));
  const yutma = gecis(6.4, 7.2, u) * (1 - gecis(8.0, 8.8, u));
  const aciklik = kirp(1 - gecis(3.8, 4.2, u) + gecis(8.5, 9.0, u));             // 1 açık, 0 kapalı
  const titresim = ses * Math.sin(u * Math.PI * 2 * 7);
  return { evre: yutma > 0.02 ? 'yutma' : ses > 0.02 ? 'ses' : 'soluk', aciklik, ses, titresim, yutma, epiglot: yutma, yukselme: yutma };
}

/**
 * Ses teli açılışı tek bir yumuşak alan: merkez lig. vocale'dir, komşu mukoza da aynı alanla taşınır. Öteleme yalnız yere bağlı
 * olduğundan ortak kenardaki noktalar birlikte gider, yüzey yırtılmaz.
 */
export const SES_YARICAP = 0.6;
export function sesBolgesi(merkez, t, genlik = 1) {
  const h = girtlak(t);
  return { c: merkez, r: SES_YARICAP, t: [-(0.45 * h.aciklik - 0.05 + 0.07 * h.titresim) * genlik, 0, 0] };
}
/** Gölgelendiricideki bölge ötelemesinin aynısı (malzeme.js): w = exp(-d² / r²). */
export function alanOtelemesi(b, p) {
  const c = Array.isArray(b.c) ? b.c : [b.c.x, b.c.y, b.c.z];
  const w = Math.exp(-((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2) / (b.r * b.r));
  return [w * b.t[0], w * b.t[1], w * b.t[2]];
}

// ---------- baş: soluk yolu ve lokma yolu ----------
export const BAS_TUR = 8;
export function bas(t) {
  const u = kesir(t / BAS_TUR) * BAS_TUR;
  const lokma = kirp((u - 3.6) / 3.8);                       // 0 dudak, 1 yemek borusu
  const lokmaVar = gecis(3.4, 3.8, u) * (1 - gecis(7.2, 7.6, u));
  // lokma yolunun 0,35-0,8 arası yutağın gırtlak ağzıyla kesiştiği bölüm: önce kapanır, sonra açılır
  const epiglot = gecis(4.3, 4.9, u) * (1 - gecis(6.7, 7.3, u));
  const damak = gecis(4.0, 4.6, u) * (1 - gecis(6.5, 7.1, u));
  const hava = 1 - gecis(3.5, 4.1, u) + gecis(7.4, 8.0, u);
  return { u, lokma, lokmaVar, epiglot, damak, yukselme: epiglot, hava: kirp(hava) };
}

// ---------- sürekli akış, mesane, pelvis tabanı, kas ----------
export const akis = (t, kaydir, sure = 6) => kesir(kaydir + t / sure);
/** Yavaş dolum ve boşalmaya dönüş: 0..1 */
export const mesane = (t) => 0.5 - 0.5 * Math.cos((Math.PI * 2 * t) / 14);
export const perine = (t) => gecis(0.5, 1.7, kesir(t / 5) * 5) * (1 - gecis(2.8, 4.2, kesir(t / 5) * 5));
/** Sırayla kasılma: sira 0,1,2... */
export const kasilma = (t, sira, adet = 4) => tepe(0, 0.45, kesir(t / 4 - sira / adet));

// ---------- film yardımcıları ----------
/** Film başında ve sonunda hareket sıfır: döngü kusursuz bağlanır. */
export const zarf = (T, sure) => gecis(0, 1.5, T) * (1 - gecis(sure - 2, sure - 0.2, T));
/** Açılma: [t0,t1] ayrılır, [t1,t2] durur, [t2,t3] yerine oturur. Dışında tam 0. */
export const acilma = (T, t0, t1, t2, t3) => (T <= t0 || T >= t3 ? 0 : gecis(t0, t1, T) * (1 - gecis(t2, t3, T)));
