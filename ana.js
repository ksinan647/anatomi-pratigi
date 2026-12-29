import { agGorunur, sinavVerisi } from './ek-sorular.js';
// ana.js: sahne, model yükleme, kamera, dokunma, yıldız. Durağan sahnede çizim yapılmaz (kirli bayrağı).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { motorKur, kip as motorKipi, Q } from './motor.js';
import { malzemeKur } from './malzeme.js';
import { isikKur } from './isik.js';
import { organEkle } from './organ-ekleri.js';
import { listelenebilir, odakKatmani, maketDurumu } from './kapsam.js';
import { arayuzKur } from './arayuz.js';
import { fotoKur } from './foto.js';
import { temaKur } from './tema.js';
import { FOTOGRAF, FOTOGRAF_KLASORU, UYARI, UYARI_SINAV, SINAVDISI } from './ayar.js';
import { filmKur, canliHazirla, canliUygula, canliSifirla, parcacikBoyu, butunGorunum } from './film.js';

const $ = (s) => document.querySelector(s);
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches || motorKipi.t !== null;
const V = () => new THREE.Vector3();

const tuval = $('#tuval');
const renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, alpha: true, powerPreference: 'high-performance' });
const sahne = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.2, 600);
const isik = isikKur(renderer, sahne);
const denetim = new OrbitControls(kamera, tuval);
denetim.enableDamping = !azHareket;
denetim.dampingFactor = 0.12;
denetim.rotateSpeed = 0.9;
denetim.zoomToCursor = false;

let kirli = true, cizimSayisi = 0, ucus = null, sonHareket = 0, kapanmaBakilacak = false;
const boya = () => { kirli = true; };
denetim.addEventListener('change', () => { boya(); sonHareket = performance.now(); kapanmaBakilacak = true; });
denetim.addEventListener('start', () => { ucus = null; });

// ---------- veri ----------
const VERI = 'veri';
let dizin = [];
const onbellek = new Map();          // model -> { veri, kok, parcalar: Map(id -> {kesit:[], butun:[], tek:[]}) }
const veriOnbellek = new Map();
const yukleyici = new GLTFLoader();

async function json(yol) {
  const y = await fetch(yol, { cache: 'no-cache' });
  if (!y.ok) throw new Error(`${yol} okunamadı (HTTP ${y.status})`);
  return y.json();
}
async function modelVerisi(ad) {
  if (!veriOnbellek.has(ad)) veriOnbellek.set(ad, await json(`${VERI}/${ad}.json`));
  return veriOnbellek.get(ad);
}
// ---------- maket fotoğrafları: 3B kaynakta olmayan yapılar (ayar.js ile açılır) ----------
let fotoVeri = { resimler: {}, sorular: [] };
const resimAdres = new Map();
const foto = fotoKur({
  kok: $('#foto'),
  async resimAl(dosya) {
    if (!resimAdres.has(dosya)) {
      const y = await fetch(`${FOTOGRAF_KLASORU}/${dosya.split('/').pop()}`);
      if (!y.ok) throw new Error(`${dosya} okunamadı (HTTP ${y.status})`);
      resimAdres.set(dosya, URL.createObjectURL(new Blob([await y.arrayBuffer()], { type: 'image/jpeg' })));
    }
    return resimAdres.get(dosya);
  },
});
const fotoBul = (id) => fotoVeri.sorular.find((y) => y.id === id);
const fotolar = (ad) => fotoVeri.sorular.filter((y) => y.model === ad);
async function fotoAc(yapi) {
  yukleniyor++;
  try {
    if (!(await foto.ac(yapi, fotoVeri.resimler[yapi.fotograf.resim]))) return false;
    $('#model').value = yapi.model;
    durumYaz(null);
    return true;
  } catch (hata) { console.warn(hata); foto.kapat(); durumYaz(`Fotoğraf yüklenemedi: ${hata.message}`, () => fotoAc(yapi)); return false; } finally { yukleniyor--; }
}
function fotoKapat() {
  foto.kapat();
  if (model) $('#model').value = model.veri.model;
}

async function modelYukle(ad) {
  if (onbellek.has(ad)) return onbellek.get(ad);
  // GLB'yi kendimiz okuyoruz: FileLoader'ın akış sarmalayıcısı yük altında "ERR_ABORTED" diye raporlanabiliyor
  const [kaynak, gltf] = await Promise.all([modelVerisi(ad), fetch(`${VERI}/${ad}.glb`, { cache: 'no-cache' }).then(async (y) => {
    if (!y.ok) throw new Error(`${ad}.glb okunamadı (HTTP ${y.status})`);
    return yukleyici.parseAsync(await y.arrayBuffer(), '');
  })]);
  // Öğren eklerini yalnız maket kopyasına uygula.
  const veri = structuredClone(kaynak);
  let perine = null;
  if (ad === 'kemikpelvis') {
    try {
      const yan = await fetch(`${VERI}/perine.glb`, { cache: 'no-cache' });
      if (!yan.ok) throw new Error(String(yan.status));
      perine = (await yukleyici.parseAsync(await yan.arrayBuffer(), '')).scene;
    } catch (e) { console.warn('Pelvis tabanı ek ağı yüklenemedi', e.message); }
  }
  organEkle(THREE, veri, gltf.scene, perine);
  const yapiHari = new Map(veri.yapilar.map((y) => [y.id, y]));
  const parcalar = new Map();
  const kok = new THREE.Group();
  gltf.scene.updateMatrixWorld(true);
  const dugumler = [...gltf.scene.children];
  for (const dugum of dugumler) {
    const [id, gorunum = 'tek'] = (dugum.userData.name ?? dugum.name).split('@');
    const yapi = yapiHari.get(id) ?? { id, latince: id, doku: 'zar', renk: '#bbbbbb', soru: false };
    const aglar = [];
    dugum.traverse((o) => { if (o.isMesh) aglar.push(o); });
    // organın merkezi (ışınsal desenler için)
    const merkez = new THREE.Box3().setFromObject(dugum).getCenter(V());
    for (const ag of aglar) {
      const g = ag.geometry;
      ag.material = malzemeKur(yapiHari.get(ag.userData.dokuKaynak) ?? yapi, { kesit: (g.userData.yuz ?? ag.userData.yuz) === 'kesit', ao: !!g.attributes._ao, kenar: !!g.attributes._kenar, merkez });
      ag.userData.id = id;
      ag.customDepthMaterial = ag.material.userData.derinlik;
      ag.castShadow = (yapi.saydam ?? 1) >= 1;
      ag.receiveShadow = true;
    }
    if (!parcalar.has(id)) parcalar.set(id, { kesit: [], butun: [], tek: [] });
    parcalar.get(id)[gorunum]?.push(...aglar);
    kok.add(dugum);
  }
  // ışınsal desenlerin ortak merkezi: böbrekte pelvis
  const pelvis = veri.yapilar.find((y) => y.doku === 'bobrek-pelvis' && parcalar.has(y.id));
  if (pelvis) {
    const kutu = new THREE.Box3();
    for (const liste of Object.values(parcalar.get(pelvis.id))) for (const a of liste) kutu.expandByObject(a);
    const m = kutu.getCenter(V());
    kok.traverse((o) => { if (o.isMesh && veriDokusu(yapiHari, o).startsWith('bobrek-')) o.material.userData.u.uMerkez.value.copy(m); });
  }
  const asil = new Map();
  for (const [id, p] of parcalar) {
    const gorunumler = Object.entries(p).map(([ad, liste]) => [ad, liste.filter(a => !a.userData.ek)]);
    if (gorunumler.some(([, liste]) => liste.length)) asil.set(id, Object.fromEntries(gorunumler));
  }
  const model = { veri, kok, parcalar, durum: maketDurumu(veri, parcalar), filmModeli: { veri: kaynak, kok, parcalar: asil } };
  onbellek.set(ad, model);
  return model;
}
const veriDokusu = (hari, ag) => hari.get(ag.userData.id)?.doku ?? '';

// ---------- durum ----------
let model = null, gorunum = 'kesit', secili = null, kip = 'ogren', soru = null, yukleniyor = 0, yuklemeNo = 0, gosterNo = 0;
const gizli = new Set();
let secimGizle = [];                  // listeden seçilen yapının önünü açmak için gizlenenler (veri: yildiz.gizle)
let soyulan = 0;

const aglar = (id) => { const p = model?.parcalar.get(id); return p ? [...p.tek, ...p[gorunum]] : []; };
const yapiBul = (id) => model?.veri.yapilar.find((y) => y.id === id) ?? null;
const gorunumde = (y) => (y.tur === 'nokta' ? aglar(y.tasiyici).length > 0 || y.yildiz?.gorunum === gorunum : aglar(y.id).length > 0);
// Pelvis çapları gerçek yapı değil, ölçü çizgisidir: yalnız seçilen ya da sorulan görünür.
const cizgi = (id) => /^(diameter|conjugata)-/.test(id);
let tamKapsam = Q.get('tam') === '1', detay = Q.get('detay') === '1';
const katmanlar = () => [...new Set(model.veri.yapilar.filter((y) => !cizgi(y.id) && y.katman > 0 && aglar(y.id).length).map((y) => y.katman))].sort((a, b) => b - a);

// Öğren'de tek piramidin kesit üçgenleri medulla örneğine ayrıldı.
// Piramit bütünü örneği de içerir. Örneğin kendi vurgusu ise tekildir.
const piramit = 'pyramis-renalis', ornek = 'medulla-renalis';
const ornekMi = id => kip === 'ogren' && id === ornek && model?.veri.model === 'bobrek' && model.parcalar.has(ornek);
const gizliMi = id => gizli.has(id) || (ornekMi(id) && gizli.has(piramit));
function goster(id) {
  gizli.delete(id);
  if (ornekMi(id)) gizli.delete(piramit);
  if (id === piramit && ornekMi(ornek)) gizli.delete(ornek);
}

let odak = null;
function odakKaldir() {
  if (!odak) return;
  sahne.remove(odak);
  for (const ag of odak.children) {
    ag.geometry.dispose();
    ag.material.dispose();
  }
  odak = null;
}
function gorunurlukUygula() {
  odakKaldir();
  if (!model) return;
  if (kip === 'film') {
    model.kok.traverse(a => { if (a.isMesh && a.userData.ek) a.visible = false; });
    return;
  }
  const soyulanlar = new Set(katmanlar().slice(0, soyulan));
  const sinavda = arayuz.sinavda();
  const onAcik = new Set((sinavda ? soru?.yildiz?.gizle : secili ? secimGizle : null) ?? []);
  for (const [id, p] of model.parcalar) {
    const y = yapiBul(id);
    const acik = !onAcik.has(id) && !(ornekMi(id) && onAcik.has(piramit)) && (!cizgi(id) || id === (soru?.id ?? secili)) && (sinavda || (!gizliMi(id) && !soyulanlar.has(y?.katman)));
    for (const [g, liste] of Object.entries(p)) for (const a of liste) a.visible = acik && agGorunur(a, kip === 'ogren' || soru?.ekSoru) && (g === 'tek' || g === gorunum);
  }
  const secilen = !sinavda && secili ? yapiBul(secili) : null;
  // Halka tam konumu, vurgu da üzerinde bulunduğu dokuyu anlatır.
  const secim = secilen?.tur === 'nokta' ? (detay && kip === 'ogren' ? secilen.tasiyici : null) : secilen?.id;
  for (const [id, p] of model.parcalar) {
    for (const liste of Object.values(p)) for (const a of liste) {
      const u = a.material.userData.u;
      const vurgulu = secim === id || (secim === piramit && ornekMi(id));
      u.uVurgu.value = vurgulu ? 1 : 0;
      u.uSolgun.value = secim && !vurgulu ? (detay && kip === 'ogren' ? 0.5 : 0.28) : 0;
    }
  }
  $('#canli').hidden = kip !== 'ogren';
  $('#soy').hidden = sinavda || !katmanlar().length;
  $('#soy').disabled = soyulan >= katmanlar().length;
  $('#geriKoy').hidden = sinavda || !soyulan;
  $('#hepsi').hidden = sinavda || !(gizli.size || soyulan);
  noktaIsaretiKoy();
  if (detay && kip === 'ogren' && !soru && !foto.acik && secilen?.yildiz &&
      aglar(secilen.tasiyici ?? secilen.id).some(a => a.visible)) {
    odak = odakKatmani(THREE, model, secilen, aglar);
    odak.visible = !canliAcik;
    sahne.add(odak);
    if (secilen.id === 'foramina-papillaria') noktaIsareti.visible = false;
  }
  if (denetim.maxDistance < Infinity) denetim.minDistance = denetim.maxDistance / 2.6 *
    ((soru?.ekSoru ? soru : secilen)?.id === 'foramina-papillaria' ? 0.045 : 0.18);
  renderer.shadowMap.needsUpdate = true;
  boya();
}

// ---------- kamera ----------
function alan() {
  // panellerin kapatmadığı bölge (piksel)
  const W = innerWidth, H = innerHeight, ust = document.querySelector('.ust').getBoundingClientRect().bottom + 2;
  if (W > 760) return { W, H, x0: 0, x1: W - ($('#panel').offsetWidth || 340), y0: ust, y1: H - 62 };
  const p = $('#panel').offsetHeight;
  return { W, H, x0: 0, x1: W, y0: ust, y1: Math.max(200, H - p - 56) };
}
function cerceve() {
  const a = alan();
  kamera.setViewOffset(a.W, a.H, a.W / 2 - (a.x0 + a.x1) / 2, a.H / 2 - (a.y0 + a.y1) / 2, a.W, a.H);
  boya();
}

const kutuBul = () => {
  const kutu = new THREE.Box3();
  model.kok.updateMatrixWorld(true);
  model.kok.traverse((o) => { if (o.isMesh && o.visible) kutu.expandByObject(o); });
  return kutu;
};
/** Görünen ağların köşelerinden örnekleyerek verilen yönde tam sığan uzaklığı bulur. */
function sigdirma(yon) {
  const a = alan(), kutu = kutuBul(), hedef = kutu.getCenter(V());
  const ty = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2));
  const tx = ty * ((a.x1 - a.x0) / a.H), tyA = ty * ((a.y1 - a.y0) / a.H);
  const z = yon.clone().normalize();
  const x = V().crossVectors(Math.abs(z.y) > 0.99 ? new THREE.Vector3(0, 0, -Math.sign(z.y)) : new THREE.Vector3(0, 1, 0), z).normalize();
  const y = V().crossVectors(z, x);
  const n = V();
  let uzak = 1;
  model.kok.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const p = o.geometry.attributes.position, adim = Math.max(1, Math.floor(p.count / 300));
    for (let i = 0; i < p.count; i += adim) {
      n.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).sub(hedef);
      uzak = Math.max(uzak, n.dot(z) + Math.abs(n.dot(x)) / tx, n.dot(z) + Math.abs(n.dot(y)) / tyA);
    }
  });
  return { uzak: uzak * 1.04, hedef, kutu };
}

function ucur(yon, uzak, hedef, aninda = false) {
  const y = yon.clone().normalize();
  if (aninda || azHareket) {
    ucus = null;
    denetim.target.copy(hedef);
    kamera.position.copy(hedef).addScaledVector(y, uzak);
    denetim.update(); boya(); kapanmaBakilacak = true; sonHareket = performance.now();
    return;
  }
  const y0 = kamera.position.clone().sub(denetim.target);
  const u0 = y0.length();
  y0.normalize();
  ucus = { bas: performance.now(), y0, u0, h0: denetim.target.clone(), q: new THREE.Quaternion().setFromUnitVectors(y0, y), uzak, hedef: hedef.clone() };
}
function ucusAdimi() {
  if (!ucus) return;
  const s = Math.min(1, (performance.now() - ucus.bas) / 650), k = s * s * (3 - 2 * s);
  const yon = ucus.y0.clone().applyQuaternion(new THREE.Quaternion().slerp(ucus.q, k));
  denetim.target.lerpVectors(ucus.h0, ucus.hedef, k);
  kamera.position.copy(denetim.target).addScaledVector(yon, THREE.MathUtils.lerp(ucus.u0, ucus.uzak, k));
  if (s >= 1) ucus = null;
  kamera.lookAt(denetim.target);
  boya(); kapanmaBakilacak = true; sonHareket = performance.now();
}

const varsayilanYon = () => new THREE.Vector3(...(model.veri.kamera?.[gorunum]?.yon ?? [0, 0, 1]));
let olcekK = 1;                       // veri uzaklıklarını bu ekrana çeviren katsayı
function anaGorunum(aninda = false) {
  if (!model) return;
  const yon = varsayilanYon();
  const s = sigdirma(yon);
  const veriUzak = model.veri.kamera?.[gorunum]?.uzak;
  olcekK = veriUzak ? THREE.MathUtils.clamp(s.uzak / veriUzak, 0.6, 4) : 1;
  denetim.minDistance = s.uzak * 0.18; denetim.maxDistance = s.uzak * 2.6;
  ucur(yon, s.uzak, s.hedef, aninda);
}

// ---------- yıldız ve nokta işareti ----------
function isaretDokusu(yildiz) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.translate(64, 64); x.lineJoin = 'round';
  x.beginPath();
  if (yildiz) for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 25 : 56; x.lineTo(Math.cos(a) * r, Math.sin(a) * r + 3); }
  else x.arc(0, 0, 30, 0, Math.PI * 2);
  x.closePath();
  if (yildiz) { x.strokeStyle = '#1a1408'; x.lineWidth = 11; x.stroke(); x.fillStyle = '#ffd21c'; x.fill(); }
  else { x.strokeStyle = '#111'; x.lineWidth = 20; x.stroke(); x.strokeStyle = '#5fe6ff'; x.lineWidth = 9; x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const isaretYap = (yildiz) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: isaretDokusu(yildiz), depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false, toneMapped: false }));
  s.renderOrder = 20; s.visible = false; sahne.add(s);
  return s;
};
const yildiz = isaretYap(true), noktaIsareti = isaretYap(false);
function isaretBoyu() {
  const px = (n) => (n / innerHeight) * 2 * Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2));
  yildiz.scale.setScalar(px(innerWidth > 760 ? 36 : 32));
  noktaIsareti.scale.setScalar(px(34));
}
// sözleşmede yildiz.bosluk; veri kolu yapının üstüne de yazabiliyor, ikisi de kabul edilir
const boslukta = (y) => !!(y.yildiz?.bosluk || y.bosluk);
function isaretKonumu(s, y) {
  // boşluk yıldızı adı sorulan boşluğun ortasındadır: yüzeyden dışarı itilmez
  s.position.fromArray(y.yildiz.nokta).addScaledVector(V().fromArray(y.yildiz.normal ?? [0, 0, 0]), boslukta(y) ? 0 : 0.12);
  (s.userData.yuzey ??= V()).fromArray(y.yildiz.nokta);     // örtülme yüzey noktasından ölçülür
}
function noktaIsaretiKoy() {
  const y = !arayuz.sinavda() && !soru && secili ? yapiBul(secili) : null;
  noktaIsareti.visible = !!(y && (y.tur === 'nokta' || (detay && kip === 'ogren')) && y.yildiz);
  if (noktaIsareti.visible) isaretKonumu(noktaIsareti, y);
}

// işaret modelin arkasında kaldıysa soluk çiz
const isin = new THREE.Raycaster();
function gorunenAglar() { const d = []; model?.kok.traverse((o) => { if (o.isMesh && o.visible) d.push(o); }); return d; }
/** "goz" noktasından bakınca "nokta"nın önünde başka bir ağ var mı (saydam ve dolgu sayılmaz). */
function ortulu(goz, nokta) {
  const yon = nokta.clone().sub(goz), d = yon.length();
  isin.set(goz, yon.normalize());
  const ilk = isin.intersectObjects(gorunenAglar().filter((a) => !a.material.transparent && !a.material.userData.dolgu), false)[0];
  return !!ilk && ilk.distance < d - 0.35;
}
function kapanmaBak() {
  for (const s of [yildiz, noktaIsareti]) {
    if (!s.visible) continue;
    s.userData.arkada = ortulu(kamera.position, s.userData.yuzey);
    s.material.opacity = s.userData.arkada ? 0.3 : 1;
  }
  boya();
}

// ---------- seçme ----------
function yapiListesi() {
  return model ? model.veri.yapilar.filter((y) => listelenebilir(y, tamKapsam) && (tamKapsam || gorunumde(y))) : [];
}
async function sec(id, ucsun = false) {
  const y = id && yapiBul(id);
  if (id && !y) return;
  if (ucsun && y?.yildiz?.gorunum && !gorunumde(y) && model.veri.gorunumler?.includes(y.yildiz.gorunum)) {
    gorunumSec(y.yildiz.gorunum);
  }
  secili = id;
  secimGizle = (ucsun && y?.yildiz?.gizle) || [];
  if (y && ucsun) {
    goster(id);
    if (y.tasiyici) gizli.delete(y.tasiyici);
    const soyulmus = katmanlar().slice(0, soyulan);
    if (soyulmus.includes(y.katman) || soyulmus.includes(yapiBul(y.tasiyici)?.katman)) soyulan = 0;
  }
  gorunurlukUygula();
  arayuz.ogrenCiz();
  if (y && ucsun && y.yildiz) yapiyaUc(y);
  else if (y && ucsun) {
    // İşareti doğrulanmamış yapılarda yalnızca bölgeyi kadraja getir.
    const kutu = new THREE.Box3();
    for (const a of aglar(y.tasiyici ?? y.id)) kutu.expandByObject(a);
    if (!kutu.isEmpty()) ucur(varsayilanYon(), denetim.minDistance * (detay ? 2 : 3), kutu.getCenter(V()));
  }
  if (ucsun && id) $('#liste button[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
}
function yapiyaUc(y) {
  const n = V().fromArray(y.yildiz.nokta);
  const merkez = kutuBul().getCenter(V());
  const yon = V().fromArray(y.yildiz.kamera ?? [0, 0, 1]).normalize();
  // bakış yönü verinindir: kameralar kör denetimden sonra tek tek ayarlandı, burada değiştirilmez
  const tam = sigdirma(yon).uzak;
  if (y.ekSoru) {
    // Yüzey denetimindeki bakış eksenini koru, küçük hedefleri yakınlaştır.
    const oran = y.id === 'foramina-papillaria' ? 0.072 : y.id === 'glandulae-areolares' ? 0.2 : 0.4;
    ucur(yon, Math.max(denetim.minDistance, tam * oran), n);
    return;
  }
  if ((detay || y.ekAg) && kip === 'ogren' && !arayuz.sinavda()) {
    const olcek = y.id === 'foramina-papillaria' ? 0.072 : detay ? 0.28 : 0.43;
    const uzak = Math.max(denetim.minDistance, tam * olcek);
    const goz = n.clone().addScaledVector(yon, uzak);
    // Yalnızca bakışı kapatan yabancı katmanları bu seçim süresince kaldır.
    isin.set(goz, yon.clone().negate());
    const engeller = isin.intersectObjects(gorunenAglar(), false)
      .filter(v => v.distance < uzak - 0.12 && !v.object.material.transparent)
      .map(v => v.object.userData.id).filter(id => id !== y.id && id !== y.tasiyici &&
        !(ornekMi(id) && y.id === piramit) && !(ornekMi(y.id) && id === piramit));
    if (engeller.length) {
      secimGizle = [...new Set([...secimGizle, ...engeller])];
      gorunurlukUygula();
    }
    ucur(yon, uzak, n);
    return;
  }
  const veriUzak = y.yildiz.uzak ?? model.veri.kamera?.[gorunum]?.uzak ?? 20;
  // yakınlaşır ama bağlam kalır: küçük yapıda en çok 1,6 kat, yoksa yıldız sorulan yapının kendisini örtüyor
  const uzak = THREE.MathUtils.clamp(veriUzak * olcekK, tam * 0.62, tam * 1.1);
  // Model ortada dursun; ama o açıdan yapı örtülüyorsa bakışı verinin yönüyle tam hizala (nokta ortaya gelir).
  const eksen = n.clone().addScaledVector(yon, merkez.clone().sub(n).dot(yon));
  let hedef;
  const b = alan(), dar = Math.min(0.5, ((b.x1 - b.x0) / b.H) * 0.7);   // telefonda ekran dar: yandan taşmasın
  const yariH = uzak * Math.tan(THREE.MathUtils.degToRad(kamera.fov) / 2) * dar;   // yıldız kadrajın orta yarısında kalsın
  for (const k of [0.15, 0.35, 0.55, 0.7, 0.85, 1]) {
    hedef = merkez.clone().lerp(eksen, k);
    if (eksen.distanceTo(hedef) <= yariH && !ortulu(hedef.clone().addScaledVector(yon, uzak), n)) break;
  }
  ucur(yon, uzak, hedef);
}

let basma = null;
tuval.addEventListener('pointerdown', (e) => { basma = basma ? { coklu: true } : { x: e.clientX, y: e.clientY, id: e.pointerId }; });
tuval.addEventListener('pointercancel', () => { basma = null; });
tuval.addEventListener('pointerup', (e) => {
  const b = basma; basma = null;
  if (kip === 'film' || !b || b.coklu || b.id !== e.pointerId || Math.hypot(e.clientX - b.x, e.clientY - b.y) > 7 || !model) return;
  dokun(e.clientX, e.clientY);
});
function dokun(px, py) {
  isin.setFromCamera(new THREE.Vector2((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2), kamera);
  const vuruslar = isin.intersectObjects(gorunenAglar(), false);
  // dolgu dokusu arkalıktır: hemen ardında bir yapı varsa o seçilir
  let hit = vuruslar[0];
  if (hit?.object.material.userData.dolgu) hit = vuruslar.find((v) => !v.object.material.userData.dolgu && v.distance < hit.distance + 2.5) ?? hit;
  let id = hit?.object.userData.id ?? null;
  if (hit && !hit.object.userData.ek) {
    const esik = Math.max(0.45, model.veri.yaricap * 0.06);
    let en = esik;
    for (const y of model.veri.yapilar) {
      if (y.tur !== 'nokta' || !y.yildiz || (!boslukta(y) && y.tasiyici !== hit.object.userData.id)) continue;
      // boşlukta yüzey yok: dokunulan ışının boşluk ortasına uzaklığına bakılır
      const p = V().fromArray(y.yildiz.nokta), d = boslukta(y) ? isin.ray.distanceToPoint(p) : hit.point.distanceTo(p);
      if (d < en) { en = d; id = y.id; }
    }
  }
  if (arayuz.sinavda()) {
    // sınavda yalnız vurgu; ad hiçbir yerde yok
    for (const a of gorunenAglar()) a.material.userData.u.uVurgu.value = a === hit?.object ? 0.6 : 0;
    boya();
    return;
  }
  if (kip === 'ogren') sec(id === secili ? null : id);
  else if (!soru) { secili = null; gorunurlukUygula(); }   // sonuçtan açılan yanlış ekranda kalsın
}

tuval.addEventListener('keydown', (e) => {
  if (kip === 'film') return;
  const d = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
  if (d) { e.preventDefault(); dondur(d[0], d[1]); }
  else if (e.key === '+' || e.key === '=') yaklas(0.85);
  else if (e.key === '-') yaklas(1 / 0.85);
});
function dondur(dAz, dEl) {
  const s = new THREE.Spherical().setFromVector3(kamera.position.clone().sub(denetim.target));
  s.theta += dAz; s.phi = THREE.MathUtils.clamp(s.phi - dEl, 0.02, Math.PI - 0.02);
  kamera.position.setFromSpherical(s).add(denetim.target);
  denetim.update(); boya();
}
function yaklas(k) {
  const v = kamera.position.clone().sub(denetim.target);
  v.setLength(THREE.MathUtils.clamp(v.length() * k, denetim.minDistance, denetim.maxDistance));
  kamera.position.copy(denetim.target).add(v);
  denetim.update(); boya();
}

// ---------- model ve görünüm ----------
function durumYaz(metin, yeniden) {
  const d = $('#durum');
  d.hidden = !metin;
  d.replaceChildren(metin ?? '');
  if (yeniden) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Yeniden dene'; b.onclick = yeniden; d.append(b); }
}

// Görünüm düğmelerinin adı: veride gorunumAd (dizi ya da {kesit, butun}) varsa o, yoksa eşleme, o da yoksa Bütün/Kesit
const GORUNUM_AD = { govdekas: { butun: 'Ön duvar', kesit: 'Arka duvar' } };
function gorunumAdi(ad) {
  const g = model.veri.gorunumAd;
  return (Array.isArray(g) ? g[(model.veri.gorunumler ?? []).indexOf(ad)] : g?.[ad]) ?? GORUNUM_AD[model.veri.model]?.[ad] ?? (ad === 'butun' ? 'Bütün' : 'Kesit');
}
function gorunumDugmeleri() {
  const g = $('#gorunum');
  const liste = model.veri.gorunumler ?? ['kesit'];
  g.hidden = liste.length < 2 || arayuz.sinavda();
  g.replaceChildren(...liste.map((ad) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = gorunumAdi(ad);
    b.setAttribute('aria-pressed', String(ad === gorunum));
    b.onclick = () => gorunumSec(ad);
    return b;
  }));
}
function gorunumSec(ad) {
  gorunum = ad; soyulan = 0;
  if (secili && !gorunumde(yapiBul(secili))) secili = null;
  gorunurlukUygula(); gorunumDugmeleri(); arayuz.ogrenCiz();
  isik.sigdir(kutuBul());
  anaGorunum();
}

async function modelSec(ad, istenen) {
  const no = ++yuklemeNo;
  if (model?.veri.model === ad && (!istenen || istenen === gorunum)) return true;
  yukleniyor++;
  if (!onbellek.has(ad)) durumYaz('Model yükleniyor...');
  try {
    const yeni = await modelYukle(ad);
    if (no !== yuklemeNo) return false;
    canliKapat();
    if (model) sahne.remove(model.kok);
    model = yeni;
    sahne.add(model.kok);
    gizli.clear(); soyulan = 0; secili = null;
    const g = model.veri.gorunumler ?? ['kesit'];
    gorunum = g.includes(istenen) ? istenen : g[0];
    $('#model').value = ad;
    const { kaynak, sematik } = model.durum;
    $('#modelAlt').textContent = [model.veri.alt, kaynak.length && kaynak.length + ' kaynak tabanlı ek',
      sematik.length && sematik.length + ' şematik ek'].filter(Boolean).join(' · ');
    uyariYaz(ad);
    cerceve();
    gorunurlukUygula(); gorunumDugmeleri(); arayuz.ogrenCiz(); kaynakYaz();
    isik.sigdir(kutuBul());
    anaGorunum(true);
    durumYaz(null);
    film.modelDegisti();
    return true;
  } catch (hata) {
    console.warn(hata);
    if (no === yuklemeNo) durumYaz(`Model yüklenemedi: ${hata.message}`, () => modelSec(ad, istenen));
    return false;
  } finally { yukleniyor--; }
}

function uyariYaz(ad = model?.veri.model, sinavda = arayuz.sinavda()) {
  $('#uyari').textContent = UYARI[ad] ? (sinavda ? UYARI_SINAV : UYARI[ad]) : ''; $('#uyari').hidden = !UYARI[ad];
}

function kaynakYaz() {
  const v = model.veri;
  const { kaynak, sematik, eksik } = model.durum;
  const k = $('#kaynakIcerik');
  const bas = (etiket, metin) => { const e = document.createElement(etiket); e.textContent = metin; return e; };
  const liste = (d) => { const u = document.createElement('ul'); u.append(...d.map((m) => bas('li', m))); return u; };
  k.replaceChildren(
    ...(UYARI[v.model] ? [bas('p', UYARI[v.model])] : []),
    bas('h2', v.ad),
    ...(kaynak.length ? [bas('h3', 'Kaynak modelden aktarılan 3B parçalar'), liste(kaynak.map(y => y.latince))] : []),
    ...(sematik.length ? [bas('h3', 'Şematik 3B ekler ve yüzey ayrıntıları'), liste(sematik.map(y => y.latince))] : []),
    ...(eksik.length ? [bas('h3', 'Maket dışında kalanlar'), liste(eksik.map(e => e.latince + ' · ' + e.neden))] : []),
    ...(v.model === 'kafatabani' ? [bas('h3', 'Kafa tabanı geçitleri · Ders notu'), liste([
      'Foramen spinosum · A. meningea media geçer.',
      'Foramen jugulare · V. jugularis interna ile IX, X ve XI. kafa sinirleri bu geçitle ilişkilidir.',
      'Porus acusticus internus · VII ve VIII. kafa sinirleri geçer.',
    ])] : []),
    ...(['kemikpelvis', 'kadinpelvis', 'erkekpelvis'].includes(v.model) ? [
      bas('h3', 'Pubis eklemi · Fotoğraf 9 ve 11'),
      bas('p', 'Symphysis pubica iki pubis arasındaki eklemdir. Discus interpubicus bu eklemin içindeki disktir. Makette disk ayrı bir seçim hedefi olarak gösterilmez.'),
    ] : []),
    ...(v.model === 'govdekas' ? [
      bas('h3', 'Sağ meme · HuBMAP İnsan Referans Atlası'),
      bas('p', 'Heidi Schlehlein, 2024. 3D Reference organ for Breast (mammary gland), Female right v1.1. https://doi.org/10.48539/HBM235.CHRK.259 · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/'),
      bas('p', 'Loblar, ana süt kanalları, süt sinüsleri, areola, meme başı ve areola kabartıları sadeleştirildi ve gövdeye uyarlandı. Kabartıların altındaki bez hacmi gösterilmiyor.'),
    ] : []),
    ...(fotolar(v.model).length ? [bas('p', `Fotoğraftan sorulanlar: ${fotolar(v.model).map((y) => y.latince).join(', ')}.`)] : []),
    bas('p', 'Şematik ekler yapının biçimini veya yüzey ayrıntısını yaklaşık gösterir. Bu sayfa ders maketinin yerine geçmez.'),
    bas('h2', 'Kaynaklar'),
    liste([...(v.atif ?? []), 'BodyParts3D ve HuBMAP İnsan Referans Atlası (Kristen Browne, Heidi Schlehlein) verileri CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) ile kullanılır; kesildi, küçültüldü, yeniden renklendirildi, eksikler şematik çizildi. Ayrıntı: LISANSLAR.md.']),
  );
}
$('#kaynakAc').onclick = () => $('#kaynak').showModal();

// ---------- arayüz bağlantısı ----------
function kapsamDegistir() {
  tamKapsam = !tamKapsam;
  if (secili && !listelenebilir(yapiBul(secili), tamKapsam)) sec(null);
  else arayuz.ogrenCiz();
}
function detayDegistir() {
  detay = !detay;
  if (secili) sec(secili, true);
  else arayuz.ogrenCiz();
}
window.addEventListener('anatomi:odak', async (e) => {
  const { model: ad, id } = e.detail ?? {};
  if (!dizin.some(d => d.model === ad)) return;
  kipSec('ogren');
  fotoKapat();
  if (!(await modelSec(ad)) || kip !== 'ogren') return;
  if (id && !yapiBul(id)?.ekAg && fotoBul(id)?.model === ad) {
    secili = null;
    await fotoAc(fotoBul(id));
    gorunurlukUygula(); arayuz.ogrenCiz();
    return;
  }
  const y = id && yapiBul(id);
  if (y && !listelenebilir(y, false)) tamKapsam = true;
  sec(y?.id ?? null, true);
});
window.addEventListener('anatomi:tekrar', async (e) => {
  const { model: ad, id } = e.detail ?? {};
  if (!id || !dizin.some(d => d.model === ad) || arayuz.sinavda()) return;
  try {
    const y = sinavVerisi(await modelVerisi(ad)).yapilar.find(y => y.id === id) ?? fotolar(ad).find(y => y.id === id);
    if (!y || y.soru === false || !(y.yildiz || y.fotograf) || SINAVDISI[ad]?.includes(id)) {
      durumYaz('Bu yapı puanlı sınavda yok. Öğren bölümünden inceleyebilirsin.');
      return;
    }
    $('#kipSinav').click();
    await arayuz.sinavBaslat({ sorular: [{ model: ad, yapi: y }] });
  } catch (hata) { durumYaz('Tekrar sorusu açılamadı. ' + hata.message); }
});
const arayuz = arayuzKur({
  secimBildir: detail => window.dispatchEvent(new CustomEvent('anatomi:secim', { detail })),
  cevapBildir: detail => window.dispatchEvent(new CustomEvent('anatomi:cevap', { detail })),
  kip: () => kip,
  model: () => model?.veri.model,
  secili: () => (secili ? yapiBul(secili) : null),
  yapilar: yapiListesi,
  tamKapsam: () => tamKapsam, detay: () => detay,
  detayDegistir, kapsamDegistir,
  eksik: () => model?.durum.eksik ?? [],
  fotoNotu(fy) {
    const id = fy.id.replace(/^foto-/, '');
    const y = yapiBul(id);
    if (y && fy.model === model.veri.model && model.parcalar.has(id)) {
      return y.sematik || model.durum.sematik.includes(y)
        ? 'Maket fotoğrafı · 3B modelde şematik gösterim var.'
        : 'Maket fotoğrafı · Yapıyı 3B modelde de inceleyebilirsin.';
    }
    return 'Maket fotoğrafı · Bu görünüm fotoğraf üzerinden çalışılır.';
  },
  sec,
  gizliMi,
  gizleDegistir(id) { if (gizliMi(id)) goster(id); else gizli.add(id); gorunurlukUygula(); arayuz.ogrenCiz(); },
  yukleniyor: () => yukleniyor > 0,
  tohum: () => (Q.has('tohum') ? Number(Q.get('tohum')) | 0 : motorKipi.t !== null || motorKipi.demo || Q.has('soru') ? 7 : Date.now() | 0),
  butunVeriler: async () => [...await Promise.all(dizin.map((d) => modelVerisi(d.model).then(sinavVerisi))), ...dizin.map((d) => ({ model: d.model, yapilar: fotolar(d.model) }))],
  fotolar: () => (model ? fotolar(model.veri.model) : []),
  fotoVar: () => fotoVeri.sorular.length > 0,
  fotoSecili: () => (foto.acik ? fotoBul(foto.id) : null),
  async fotoSec(id) { secili = null; if (id) await fotoAc(fotoBul(id)); else fotoKapat(); gorunurlukUygula(); arayuz.ogrenCiz(); },
  hataGoster: (h) => durumYaz(`Sınav açılamadı: ${h.message}`),
  sinavBasladi() {
    secili = null;
    $('#kaynak').close();
    uyariYaz(undefined, true); cerceve();
    for (const s of ['#model', '#kipOgren', '#kaynakAc']) $(s).disabled = s !== '#kipOgren';
    $('#gorunum').hidden = true;
    $('#modelAlt').hidden = true;     // sınavda hiçbir yapı adı ipucu görünmesin
  },
  /** incele: sınav bitti, sonuç listesinden açıldı; yapı ayrıca vurgulanır. */
  async soruGoster(ad, id, incele = false) {
    const no = ++gosterNo;
    soru = secili = null; yildiz.visible = false; gorunurlukUygula();
    const fy = fotoBul(id);
    if (fy) { soru = null; await fotoAc(fy); return; }
    fotoKapat();
    const y0 = sinavVerisi(await modelVerisi(ad)).yapilar.find((y) => y.id === id);
    if (no !== gosterNo) return;
    const yuklendi = await modelSec(ad, y0.yildiz.gorunum);
    if (no !== gosterNo) return;
    if (!yuklendi) throw Error('Maket yüklenemedi.');
    soru = y0.ekSoru ? y0 : yapiBul(id);
    if (incele) { secili = id; secimGizle = soru.yildiz.gizle ?? []; }
    if (y0.yildiz.gorunum && gorunum !== y0.yildiz.gorunum) { gorunum = y0.yildiz.gorunum; }
    gizli.clear(); soyulan = 0;
    gorunurlukUygula();
    $('#gorunum').hidden = true;
    isik.sigdir(kutuBul());
    if (soru.ekSoru && !aglar(id).some(a => a.visible)) {
      throw Error('Ek yüzey yüklenemedi. Soruyu yeniden dene veya atla.');
    }
    isaretKonumu(yildiz, soru);
    yildiz.visible = true;
    const s = sigdirma(varsayilanYon());
    olcekK = model.veri.kamera?.[gorunum]?.uzak ? THREE.MathUtils.clamp(s.uzak / model.veri.kamera[gorunum].uzak, 0.6, 4) : 1;
    yapiyaUc(soru);
  },
  yildizaDon() { if (foto.acik) foto.odakla(); else if (soru) yapiyaUc(soru); },
  sinavBitti() {
    uyariYaz(undefined, false); cerceve();
    gosterNo++; fotoKapat();
    soru = secili = null; yildiz.visible = false; $('#modelAlt').hidden = false;
    for (const s of ['#model', '#kaynakAc']) $(s).disabled = false;
    if (model) { gorunurlukUygula(); gorunumDugmeleri(); }
  },
});

function kipSec(yeni, filmT) {
  if (kip === yeni && !(yeni === 'ogren' && arayuz.sinavda())) return;
  const onceki = kip;
  odakKaldir();
  kip = yeni; secili = null; gosterNo++;
  canliKapat(); fotoKapat();
  if (onceki === 'film') { film.kapat(); denetim.enabled = true; }
  for (const [ad, s] of [['ogren', '#kipOgren'], ['sinav', '#kipSinav'], ['film', '#kipFilm']]) $(s).setAttribute('aria-pressed', String(kip === ad));
  $('#ogren').hidden = kip !== 'ogren';
  $('#sinav').hidden = kip !== 'sinav';
  if (kip !== 'sinav') { arayuz.sinavKapat(); $('#modelAlt').hidden = false; soru = null; yildiz.visible = false; $('#model').disabled = $('#kaynakAc').disabled = false; }
  if (kip === 'sinav') { gizli.clear(); soyulan = 0; arayuz.sinavAc(); }
  $('#panel').hidden = $('.araclar').hidden = kip === 'film';
  arayuz.ogrenCiz();
  if (kip === 'film') {
    gizli.clear(); soyulan = 0; denetim.enabled = false; ucus = null; noktaIsareti.visible = false;
    gorunurlukUygula();
    if (model) film.ac(filmT);
    return;
  }
  if (model) { gorunurlukUygula(); gorunumDugmeleri(); if (onceki === 'film') { isaretBoyu(); isik.sigdir(kutuBul()); anaGorunum(true); } }
}
$('#kipOgren').onclick = () => kipSec('ogren');
$('#kipSinav').onclick = () => kipSec('sinav');
$('#kipFilm').onclick = () => kipSec('film');

// ---------- Öğren: "Canlı" organ hareketi ----------
let canliAcik = false, canliModel = null, canliBas = 0;
function canliKapat() {
  if (canliModel) { canliSifirla(canliModel); sahne.remove(canliModel.canli.grup); canliModel = null; }
  if (odak) odak.visible = true;
  canliAcik = false;
  $('#canli').setAttribute('aria-pressed', 'false');
  renderer.shadowMap.needsUpdate = true; boya();
}
$('#canli').onclick = () => {
  if (canliAcik || !model) return canliKapat();
  canliHazirla(THREE, model); canliModel = model; sahne.add(model.canli.grup);
  if (odak) odak.visible = false;
  canliAcik = true; canliBas = performance.now(); $('#canli').setAttribute('aria-pressed', 'true');
};
const film = filmKur({
  tamKapsam: () => tamKapsam,
  THREE, renderer, sahne, tuval, azHareket, model: () => model?.filmModeli,
  isik(kamera) { isik.izle(kamera, false); renderer.shadowMap.needsUpdate = true; },   // temas lekesi şerit kenarında kesiliyordu
  halka(y, kamera) {
    noktaIsareti.visible = !!(y && y.tur === 'nokta' && y.yildiz);
    if (!noktaIsareti.visible) return;
    isaretKonumu(noktaIsareti, y);
    noktaIsareti.scale.setScalar(0.06 * Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2)) * 2 / kamera.zoom);
    noktaIsareti.material.opacity = 1;
  },
});
$('#model').onchange = (e) => { const ad = e.target.value; gosterNo++; soru = secili = null; yildiz.visible = false; fotoKapat(); arayuz.ogrenCiz(); $('#model').value = ad; modelSec(ad); };
$('#soy').onclick = () => { soyulan++; secili = null; gorunurlukUygula(); arayuz.ogrenCiz(); };
$('#geriKoy').onclick = () => { soyulan--; gorunurlukUygula(); arayuz.ogrenCiz(); };
$('#hepsi').onclick = () => { soyulan = 0; gizli.clear(); gorunurlukUygula(); arayuz.ogrenCiz(); };
$('#yakin').onclick = () => (foto.acik ? foto.yaklas(1.25) : yaklas(0.8));
$('#uzak').onclick = () => (foto.acik ? foto.yaklas(0.8) : yaklas(1.25));
$('#sifirla').onclick = () => (foto.acik ? foto.odakla() : soru ? yapiyaUc(soru) : (secili = null, gorunurlukUygula(), arayuz.ogrenCiz(), anaGorunum()));

temaKur($('#tema'), (t) => { isik.tema(t === 'koyu'); boya(); });

// telefonda ekran klavyesi: panel klavyenin üstünde kalsın
visualViewport?.addEventListener('resize', () => {
  const k = Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop);
  document.documentElement.style.setProperty('--klavye', `${k}px`);
});

// ---------- döngü ----------
let demoTaban = null;
function guncelle(T) {
  film.adim();
  if (kip === 'film') return;
  if (canliAcik && canliModel) {
    canliUygula(canliModel, (performance.now() - canliBas) / 1000, 1, gorunum);
    butunGorunum(canliModel, gorunum === 'butun' && canliModel.veri.gorunumler?.length > 1);
    parcacikBoyu(canliModel, innerHeight * renderer.getPixelRatio());
    renderer.shadowMap.needsUpdate = true; kirli = true;
  }
  ucusAdimi();
  if (motorKipi.demo && model && !ucus) {
    demoTaban ??= new THREE.Spherical().setFromVector3(kamera.position.clone().sub(denetim.target));
    const s = demoTaban.clone();
    s.theta += Math.sin(T * 0.6) * 0.7; s.phi += Math.sin(T * 0.37) * 0.15;
    kamera.position.setFromSpherical(s).add(denetim.target);
    kamera.lookAt(denetim.target);
    boya();
  } else if (denetim.enableDamping) denetim.update();
  if (kapanmaBakilacak && !ucus && performance.now() - sonHareket > 140) { kapanmaBakilacak = false; if (model && !motorKipi.demo) kapanmaBak(); }
}
function ciz() {
  if (film.acik) { if (film.ciz()) cizimSayisi++; return; }
  if (!kirli) return;
  kirli = false; cizimSayisi++;
  isik.izle(kamera);
  renderer.render(sahne, kamera);
}
const motor = motorKur({
  renderer, sahne, kamera, guncelle, pikselTavan: Number(Q.get('net')) || 2,   // durağan maket yalnız değişince çizilir; ?net=1.5 eski netlik
  post: { render: ciz, setSize: () => { isaretBoyu(); boya(); film?.boyutla(); }, setPixelRatio() {} },
});
// "hazır" = model yüklü ve çizildi (otomatik sınama bunu bekler)
let hazir = false;
Object.defineProperty(motor, 'hazir', { get: () => hazir && motor.kare >= 2, set() {}, enumerable: true });
addEventListener('resize', () => { cerceve(); if (model && !soru) anaGorunum(true); film.boyutla(); });
cerceve(); isaretBoyu();

window.__sinav = {
  get model() { return model?.veri.model ?? null; },
  get gorunum() { return gorunum; },
  get tamKapsam() { return tamKapsam; },
  get detay() { return detay; },
  get detay3B() { return odak?.visible ? odak.children.map(a => a.name) : []; },
  get kip() { return kip; },
  get hazir() { return hazir; },
  get secili() { return secili; },
  get soru() { return arayuz.soru(); },
  get cizim() { return cizimSayisi; },
  get yapilar() { return yapiListesi().map((y) => y.id); },
  get ekler() { return [...new Set(gorunenAglar().filter(a => a.userData.ek).map(a => a.userData.id))]; },
  get gorunenAg() { return gorunenAglar().length; },
  get yildiz() { return yildiz.visible ? { arkada: !!yildiz.userData.arkada, ekran: yildiz.position.clone().project(kamera).toArray() } : null; },
  get bilgi() { return { ...renderer.info.render, programlar: renderer.info.programs?.length }; },
  dokun, sec, modelSec, kipSec,
  get film() { const d = film.durum; return d && { ...d, git: film.git, oynat: film.oynat, kaydet: film.kaydet }; },
  get canli() { return canliAcik; },
  get foto() { return foto.id; },
};

// ---------- başlangıç ----------
async function baslat() {
  durumYaz('Yükleniyor...');
  try {
    dizin = await json('veri/dizin.json');
    if (!dizin.length) { durumYaz('Henüz model yok.', baslat); return; }
    if (FOTOGRAF) try { fotoVeri = await json(`${FOTOGRAF_KLASORU}/foto.json`); } catch (hata) { console.warn('Fotoğraflı sorular yok:', hata.message); }
  } catch (hata) { durumYaz(`Model listesi okunamadı: ${hata.message}`, baslat); return; }
  $('#model').replaceChildren(...dizin.map((d) => new Option(d.ad, d.model)));
  const ilk = dizin.find((d) => d.model === Q.get('model')) ?? dizin[0];
  if (!(await modelSec(ilk.model, Q.get('gorunum')))) return;

  if (Q.has('sec')) await sec(Q.get('sec'), true);
  if (Q.has('soru')) { kipSec('sinav'); await arayuz.sinavBaslat({ ilk: Q.get('soru') }); await new Promise((r) => setTimeout(r, azHareket ? 0 : 800)); }
  else if (Q.get('kip') === 'sinav') kipSec('sinav');
  else if (Q.get('kip') === 'film') kipSec('film', motorKipi.t ?? undefined);   // ?t= durdurulmuş açar; ?demo=1 oynatır
  if (Q.has('yon') || Q.has('uzak')) {
    const simdi = kamera.position.clone().sub(denetim.target);
    const yon = Q.has('yon') ? new THREE.Vector3(...Q.get('yon').split(',').map(Number)) : simdi.clone();
    ucur(yon, Number(Q.get('uzak')) || simdi.length(), denetim.target.clone(), true);
  }
  boya();
  setTimeout(() => { hazir = true; }, 60);
}
baslat();
