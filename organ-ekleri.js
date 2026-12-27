// Öğren için kalıcı maket parçaları. GLB ile aynı dünya koordinatlarında üretilir.
import { pelvisEkle } from './pelvis-ekleri.js';
import { dokuEkle } from './doku-ekleri.js';
import { acikliklar } from './kapsam.js';

export function organEkle(T, veri, sahne, perineSahnesi = null) {
  sahne.updateMatrixWorld(true);
  const bul = id => veri.yapilar.find(y => y.id === id);
  function ekle(y, nesne, gorunum = 'tek') {
    let kayit = bul(y.id);
    if (!kayit) {
      kayit = { katman: 0, doku: 'zar', es: [], saydam: 1, sematik: true, ...y,
        tur: 'ag', soru: false, ek: true };
      veri.yapilar.push(kayit);
    } else if (kayit.tur === 'nokta' && kayit.soru === false) {
      kayit.tur = 'ag';
      kayit.sematik = true;
      kayit.ek = true;
      delete kayit.tasiyici;
    }
    kayit.ekAg = true;
    const grup = new T.Group();
    grup.name = y.id + (gorunum === 'tek' ? '' : '@' + gorunum);
    grup.userData = { name: grup.name, ek: true };
    grup.add(nesne);
    grup.traverse(o => {
      if (!o.isMesh) return;
      o.userData.ek = true;
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    });
    sahne.add(grup);
    grup.updateMatrixWorld(true);
  }
  if (veri.model === 'pankreas') pankreasEkle(T, bul, ekle);
  if (veri.model === 'bobrek') bobrekEkle(T, sahne, bul, ekle);
  perineSahnesi?.updateMatrixWorld(true);
  pelvisEkle(T, veri, sahne, ekle, perineSahnesi);
  dokuEkle(T, veri, sahne, ekle);
}

// Kesit profili boyunca yumuşak kıvrımlar, içe dönen dudak ve kıvrım gölgesi.
// Her sıra [eksen boyunca uzaklık, yarıçap, ortam ışığı, yanal kayma].
function kabuk(T, taban, yon, profil, oran, kivrim) {
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), yon);
  const p = new T.Vector3(), konum = [], indis = [], ao = [], n = 48;
  profil.forEach(([z, r, isik, kayma = 0], i) => {
    for (let j = 0; j < n; j++) {
      const a = 2 * Math.PI * j / n;
      const dalga = Math.sin(3*a + 0.4*i) + 0.42*Math.sin(7*a - 0.17*i);
      const R = r * (1 + kivrim * dalga);
      p.set(R*Math.cos(a) + kayma, R*oran*Math.sin(a), z + kivrim*r*Math.cos(5*a))
        .applyQuaternion(q).add(taban);
      konum.push(p.x, p.y, p.z);
      ao.push(isik);
      const u = n*i + j, v = n*i + (j+1)%n;
      if (i) indis.push(u-n, v-n, u, u, v-n, v);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(konum, 3));
  g.setAttribute('_ao', new T.Float32BufferAttribute(ao, 1));
  g.setIndex(indis);
  g.computeVertexNormals();
  return new T.Mesh(g);
}

function agiz(T, p, yon, r) {
  const profil = [[-0.65,1.7,0.45],[-0.14,1.45,0.68],[0.09,1.23,0.81],[0.33,1.04,0.95],
    [0.48,0.88,1],[0.51,0.72,0.91],[0.44,0.59,0.68],[0.28,0.5,0.29],[-0.22,0.38,0]];
  return kabuk(T,p,yon,profil.map(([z,d,a])=>[z*r,d*r,a]),0.81,0.057);
}

function pankreasEkle(T, bul, ekle) {
  const nokta = id => new T.Vector3(...bul(id).yildiz.nokta);
  const id = 'ampulla-hepatopancreatica', merkez = nokta(id);
  const eksen = nokta('papilla-duodeni-major').sub(merkez).normalize();
  // Kanalın yüzeyinden içeri oturan, çıkışa doğru daralan ortak bölüm.
  const kok = merkez.clone().addScaledVector(new T.Vector3(...bul(id).yildiz.normal), -0.072);
  const profil = [[-0.22,0.054,0.35],[-0.16,0.086,0.62],[-0.095,0.121,0.84],
    [0,0.157,0.98],[0.085,0.162,1,0.012],[0.18,0.145,0.94,0.017],
    [0.27,0.116,0.89,0.025],[0.36,0.092,0.76,0.035],[0.49,0.073,0.5,0.048],
    [0.59,0.041,0.35,0.067]];
  ekle({id}, kabuk(T,kok,eksen,profil,0.91,0.027));
  for (const ad of ['papilla-duodeni-major','papilla-duodeni-minor']) {
    ekle({id:ad}, agiz(T,nokta(ad),new T.Vector3(...bul(ad).yildiz.normal).normalize(),ad.endsWith('major') ? 0.139 : 0.097));
  }
}

// Yalnız makette gerçekten kesilmiş piramit ve papilla yüzlerinden kabartı al.
// Işınlar modelin dışında kalan hücreleri ayıklar. Çevreye doğru yükseklik sıfırlanır.
function kesitLifleri(T, aglar, merkez, r, yukseklik) {
  const poz = [], ao = [], indis = [], alan = [], n = 40;
  // Önce yüzeydeki yakın üçgenleri süz. Mobilde her örnek için bütün böbreği tarama.
  const ucgenler = [], abc = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  for (const ag of aglar) {
    const g = ag.geometry, sayi = g.index?.count ?? g.attributes.position.count;
    for (let i = 0; i < sayi; i += 3) {
      abc.forEach((p, k) => p.fromBufferAttribute(g.attributes.position, g.index?.getX(i+k) ?? i+k)
        .applyMatrix4(ag.matrixWorld));
      if (abc.some(p => Math.abs(p.z - merkez.z) > 0.006)) continue;
      if (['x','y'].some(k => abc.every(p => p[k] < merkez[k]-r) || abc.every(p => p[k] > merkez[k]+r))) continue;
      ucgenler.push(abc.map(p => p.clone()));
    }
  }
  const isin = new T.Ray(new T.Vector3(), new T.Vector3(0,0,-1)), hit = new T.Vector3();
  for (let j=0;j<=n;j++) for (let i=0;i<=n;i++) {
    const x = (2*i/n-1)*r, y = (2*j/n-1)*r, t = Math.hypot(x,y)/r;
    const k = alan.length;
    alan.push(-1);
    if (t >= 1) continue;
    isin.origin.set(merkez.x+x, merkez.y+y, merkez.z+0.08);
    if (!ucgenler.some(([a,b,c]) => isin.intersectTriangle(a,b,c,false,hit))) continue;
    const lif = Math.cos((x/r + 0.14*y/r) * 36 / (1-0.26*y/r));
    const h = yukseklik * (1-t*t)**2 * (0.85 + 0.15*lif);
    alan[k] = ao.length;
    poz.push(hit.x,hit.y,hit.z+h+0.0008);
    ao.push(0.86+0.14*lif);
    const a = alan[k-n-2], b = alan[k-n-1], c = alan[k-1], d = alan[k];
    if (a>=0 && b>=0 && c>=0) indis.push(a,b,c,b,d,c);
  }
  if (!indis.length) return null;
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(poz,3));
  g.setAttribute('_ao',new T.Float32BufferAttribute(ao,1));
  g.setIndex(indis);
  g.computeVertexNormals();
  g.userData.yuz = 'kesit';
  return new T.Mesh(g);
}

function bobrekEkle(T, sahne, bul, ekle) {
  const aglar = id => {
    const sonuc = [];
    for (const a of sahne.children) {
      const [ad,g] = (a.userData.name ?? a.name).split('@');
      if (ad === id && g !== 'butun' && !a.userData.ek) a.traverse(o => { if (o.isMesh) sonuc.push(o); });
    }
    return sonuc;
  };
  const id = 'foramina-papillaria';
  const noktalar = aglar(id).flatMap(ag => acikliklar(T, ag).map(k => k.getCenter(new T.Vector3())));
  if (noktalar.length) {
    const z = bul('papilla-renalis').yildiz.nokta[2];
    const yeni = papillaYuzeyi(T, noktalar, z);
    ekle({id}, yeni, 'kesit');
    for (const ag of aglar(id)) ag.userData.eskiDelik = true;
    const y = bul(id);
    y.yildiz = { ...y.yildiz, nokta: [noktalar[0].x, noktalar[0].y, z + 0.029] };
  }
  for (const [ad,tasiyici,r,h] of [['medulla-renalis','pyramis-renalis',0.64,0.027],['papilla-renalis','papilla-renalis',0.23,0.043]]) {
    const yuz = kesitLifleri(T,aglar(tasiyici),new T.Vector3(...bul(ad).yildiz.nokta),r,h);
    if (!yuz) continue;
    yuz.userData.dokuKaynak = tasiyici;
    ekle({id:ad}, yuz, 'kesit');
  }
}

// Eski küresel işaretlerin merkezlerini koru, dört ayrı kabarcık yerine
// tek bir kesit yüzeyini çökert. Aynı ağın taban üçgenleri daha koyu boyanır.
function papillaYuzeyi(T, noktalar, z) {
  const orta = new T.Vector3();
  for (const p of noktalar) orta.add(p);
  orta.multiplyScalar(1 / noktalar.length);
  const konum = [], ao = [], derinlik = [], sinir = [], yuz = [], ic = [], n = 92;
  for (let j=0; j<=n; j++) for (let i=0; i<=n; i++) {
    const u = 2*i/n-1, v = 2*j/n-1;
    const x = orta.x + u*0.17, y = orta.y + v*0.129 + 0.091*u;
    const dis = u*u + v*v + 0.065*Math.sin(5*u+3*v);
    let cukur = 0, kenar = 0;
    noktalar.forEach((p,k) => {
      const a = k*0.83+0.37, dx=x-p.x, dy=y-p.y;
      const r = Math.hypot((dx*Math.cos(a)+dy*Math.sin(a))/(0.021+0.001*k),
        (dy*Math.cos(a)-dx*Math.sin(a))/0.015);
      cukur = Math.max(cukur,Math.exp(-1.3*r**3));
      kenar = Math.max(kenar, Math.exp(-9*(r-1.12)**2));
    });
    // Dış çeperi eliptik kes ve kesit düzleminin içine doğru kıvır.
    sinir.push(dis < 0.91);
    const h = Math.max(0,1-dis)**1.38 * (0.057+0.003*Math.sin(8*u+4*v));
    konum.push(x,y,z-0.004-0.012*Math.min(1,Math.max(0,(dis-0.72)/0.19))**2+h+0.0016*kenar-Math.min(h*0.58,0.025)*cukur);
    ao.push(0.93-0.9*cukur);
    derinlik.push(cukur);
    if (!i || !j) continue;
    const d=ao.length-1, c=d-1, b=d-n-1, a=b-1;
    for (const t of [[a,b,c],[b,d,c]]) {
      if (!t.every(k => sinir[k])) continue;
      (t.reduce((s,k)=>s+derinlik[k],0)>1.23 ? ic : yuz).push(...t);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(konum,3));
  g.setAttribute('_ao',new T.Float32BufferAttribute(ao,1));
  g.setIndex([...yuz,...ic]);
  g.computeVertexNormals();
  const govde = new T.Mesh(g);
  govde.userData.dokuKaynak = 'papilla-renalis';
  const taban = new T.Mesh(g.clone());
  g.setIndex(yuz);
  taban.geometry.setIndex(ic);
  return new T.Group().add(govde,taban);
}
