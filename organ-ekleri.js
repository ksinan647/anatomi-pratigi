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
    if (y.ekNotu) kayit.ekNotu = y.ekNotu;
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
  if (veri.model === 'pankreas') pankreasEkle(T, sahne, bul, ekle);
  if (veri.model === 'bobrek') bobrekEkle(T, sahne, bul, ekle);
  perineSahnesi?.updateMatrixWorld(true);
  pelvisEkle(T, veri, sahne, ekle, perineSahnesi);
  dokuEkle(T, veri, sahne, ekle);
}

// Birleşim için iki kanalın yerel enkesit merkezlerini kaynak ağdan al.
// Uçlara doğru daralan kesitlerin yumuşak birleşiminin sıfır yüzeyini ör.
function birlesim(T, yollar) {
  const kesitler = [], kutu = new T.Box3();
  for (const yol of yollar) yol.forEach(([p,r],i) => {
    kutu.expandByPoint(p);
    if (!i) return;
    const [a,r0] = yol[i-1], d = p.clone().sub(a);
    kesitler.push({a,d,r0,dr:r-r0,ters:1/d.lengthSq()});
  });
  const h = 0.021, yumusak = 0.041;
  kutu.expandByScalar(0.29);
  const [nx,ny,nz] = kutu.getSize(new T.Vector3()).toArray().map(x => Math.ceil(x/h)+1);
  const adim = [1,nx,nx*ny], sayi = nx*ny*nz;
  const alan = new Float32Array(sayi), dugum = new Int32Array(sayi).fill(-1);
  const p = new T.Vector3(), fark = new T.Vector3();
  for (let k=0;k<nz;k++) for (let j=0;j<ny;j++) for (let i=0;i<nx;i++) {
    p.set(i*h,j*h,k*h).add(kutu.min);
    let mesafe = Infinity;
    for (const {a,d,r0,dr,ters} of kesitler) {
      fark.subVectors(p,a);
      const t = T.MathUtils.clamp(fark.dot(d)*ters,0,1);
      const l = fark.addScaledVector(d,-t).length()-r0-t*dr;
      const q = Math.max(0, yumusak-Math.abs(mesafe-l));
      mesafe = Math.min(mesafe,l)-q*q/(4*yumusak);
    }
    alan[i+nx*(j+ny*k)] = mesafe;
  }
  // Her kesilen hücredeki kenar geçişlerinin ortalaması tek bir ortak düğümdür.
  const poz = [], indis = [], ao = [], koseler = [];
  for (let u=0;u<8;u++) koseler.push((u&1)+((u>>1)&1)*nx+(u>>2)*nx*ny);
  for (let k=0;k<nz-1;k++) for (let j=0;j<ny-1;j++) for (let i=0;i<nx-1;i++) {
    const m = i+nx*(j+ny*k);
    let n=0;
    p.set(0,0,0);
    for (let u=0;u<8;u++) {
      const v = m+koseler[u], a = alan[v];
      for (let e=0;e<3;e++) {
        if (u & (1<<e)) continue;
        const b = alan[v+adim[e]];
        if ((a<0)===(b<0)) continue;
        p.x += u&1; p.y += (u>>1)&1; p.z += u>>2;
        p.setComponent(e,p.getComponent(e)+a/(a-b));
        n++;
      }
    }
    if (!n) continue;
    p.divideScalar(n).add(fark.set(i,j,k)).multiplyScalar(h).add(kutu.min);
    dugum[m] = ao.length;
    poz.push(p.x,p.y,p.z);
    ao.push(0.81+0.15*Math.tanh((p.z-0.75)*5));
    for (let e=0;e<3;e++) {
      if ((alan[m]<0)===(alan[m+adim[e]]<0)) continue;
      const di = adim[(e+1)%3], dj = adim[(e+2)%3];
      const a=dugum[m], b=dugum[m-di], c=dugum[m-di-dj], d=dugum[m-dj];
      if (alan[m]<0) indis.push(a,b,c,a,c,d);
      else indis.push(a,d,c,a,c,b);
    }
  }
  return yuzey(T,poz,ao,indis);
}

function yuzey(T,poz,ao,indis) {
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(poz,3));
  g.setAttribute('_ao',new T.Float32BufferAttribute(ao,1));
  g.setIndex(indis);
  g.computeVertexNormals();
  return new T.Mesh(g);
}

// Aynı duvarı kökten orifisin içine kadar devam ettir. Ağız hafif yarık,
// taban uzunlamasına kıvrımlı ve papilla başlığının altı gölgeli.
function papilla(T, ag, buyuk) {
  const kutu = new T.Box3().setFromObject(ag), orta = kutu.getCenter(new T.Vector3());
  const r = kutu.getSize(new T.Vector3()).multiplyScalar(0.5);
  const poz=[],ao=[],indis=[],n=64;
  const profil = [[-1,0.04,0.3],[-0.87,0.6,0.42],[-0.56,0.91,0.63],[-0.2,1.03,0.81],
    [0.12,1,0.85],[0.39,0.92,0.92],[0.6,0.78,1],[0.75,0.64,0.96],[0.8,0.53,0.79],
    [0.89,0.42,0.88],[0.99,0.34,0.98],[1.024,0.26,0.9],[0.998,0.19,0.57],
    [0.91,0.15,0.27],[0.77,0.12,0.09],[0.7,0.01,0]];
  const t = new T.CatmullRomCurve3(profil.map(p => new T.Vector3(...p)),false,'catmullrom',0.42);
  const an = buyuk ? -0.43 : 0.1;
  for (let i=0;i<=45;i++) {
    const {x:z,y:w,z:g} = t.getPoint(i/45);
    const agir = T.MathUtils.smoothstep(i,17,34);
    for(let j=0;j<n;j++) {
      const a=2*Math.PI*j/n, c=Math.cos(a), s=Math.sin(a);
      const kivrim = Math.cos(6*a+0.6*z)+0.45*Math.sin(9*a-z);
      const d = w*(1+0.033*kivrim+0.04*Math.sin(3*a));
      const x = c*d*(1-0.18*agir)+an*agir;
      const y = s*d*(1+0.38*agir)+(s>0?0.18:0.025)*w-0.14*agir;
      poz.push(orta.x+r.x*x, orta.y+r.y*y, orta.z+r.z*(z+0.06*w*s+0.025*w*kivrim));
      ao.push(T.MathUtils.clamp(g+0.04*kivrim*w,0,1));
      const u=n*i+j, v=n*i+(j+1)%n;
      if(i) indis.push(u-n,v-n,u,u,v-n,v);
    }
  }
  return yuzey(T,poz,ao,indis);
}

function pankreasEkle(T, sahne, bul, ekle) {
  function merkez(ad,x) {
    const ag = sahne.getObjectByName(ad), p = new T.Vector3(), kutu = new T.Box3();
    const pos = ag.geometry.attributes.position;
    for (let i=0;i<pos.count;i++) {
      p.fromBufferAttribute(pos,i).applyMatrix4(ag.matrixWorld);
      if (Math.abs(p.x-x)<0.055 && p.y < -2) kutu.expandByPoint(p);
    }
    return kutu.getCenter(p);
  }
  const pank = x => merkez('ductus-pancreaticus',x);
  const safra = x => merkez('ductus-choledochus',x);
  const ortak = pank(-6.49).lerp(safra(-6.49),0.25);
  const ag = birlesim(T,[
    [[pank(-6.11),0.07],[pank(-6.24),0.12],[pank(-6.34),0.156],[ortak,0.186]],
    [[safra(-6.27),0.11],[safra(-6.4),0.157],[ortak,0.177]],
    [[ortak,0.186],[pank(-6.59),0.161],[pank(-6.73),0.128],[pank(-6.91),0.082]]
  ]);
  ekle({id:'ampulla-hepatopancreatica',ekNotu:'İki kanalın seyri BodyParts3D ağından alındı. Ortak genişlemenin sınırları yaklaşık modellendi.'},ag);
  for (const id of ['papilla-duodeni-major','papilla-duodeni-minor']) {
    const eski = sahne.getObjectByName(id);
    const yeni = papilla(T,eski,id.endsWith('major'));
    eski.userData.eskiDelik = true;
    ekle({id,ekNotu:'Konum maketteki kanal ucuna dayanıyor. Mukoza kıvrımları ve açıklığın biçimi yaklaşık modellendi.'},yeni);
  }
}

// HRA kesitinde örnek noktanın düştüğü bağlı piramit yüzünü ayır.
// İki görünür parça aynı konumları ve boyama verisini, ayrık üçgenleri kullanır.
// Sınav ve film, bölünmemiş özgün GLB ağını kullanmaya devam eder.
function medullaKesiti(T, sahne, ag, kayit, ekle) {
  if (!ag?.geometry.index) return;
  const g = ag.geometry, indeks = g.index, konum = g.attributes.position;
  const hedef = new T.Vector3(...kayit.yildiz.nokta);
  const nokta = new T.Vector3(), kokler = Array.from({ length:konum.count }, (_,i) => i);
  function kok(i) {
    while (i !== kokler[i]) {
      kokler[i] = kokler[kokler[i]];
      i = kokler[i];
    }
    return i;
  }
  let enYakin = -1, uzaklik = Infinity;
  for (let i=0; i<indeks.count; i+=3) {
    const a = indeks.getX(i), b = indeks.getX(i+1), c = indeks.getX(i+2);
    kokler[kok(b)] = kok(a);
    kokler[kok(c)] = kok(a);
    for (const u of [a,b,c]) {
      nokta.fromBufferAttribute(konum,u).applyMatrix4(ag.matrixWorld);
      const uzak = nokta.distanceToSquared(hedef);
      if (uzak < uzaklik) { uzaklik = uzak; enYakin = u; }
    }
  }
  if (enYakin < 0 || uzaklik > 0.04) return;
  const secilen = kok(enYakin), ornek = [], kalan = [];
  for (let i=0; i<indeks.count; i+=3) {
    const a = indeks.getX(i);
    (kok(a) === secilen ? ornek : kalan).push(a,indeks.getX(i+1),indeks.getX(i+2));
  }
  if (!ornek.length || !kalan.length) return;
  function parca(sira) {
    const geometri = new T.BufferGeometry();
    for (const [ad, veri] of Object.entries(g.attributes)) geometri.setAttribute(ad,veri);
    geometri.setIndex(sira);
    geometri.userData = { ...g.userData };
    const agParcasi = new T.Mesh(geometri);
    agParcasi.applyMatrix4(ag.matrixWorld);
    agParcasi.userData = { ek:true, dokuKaynak:'pyramis-renalis' };
    return agParcasi;
  }
  const diger = parca(kalan);
  diger.name = 'pyramis-renalis@kesit';
  sahne.add(diger);
  ag.userData.eskiDelik = true;
  ekle({id:kayit.id,ekNotu:'Vurgulanan alan medullanın bir örneğidir. HRA böbrek kesitindeki tek bir piramidi gösterir. Medulla diğer piramitleri de içerir.'},parca(ornek),'kesit');
  kayit.doku = 'bobrek-piramit';
  kayit.sematik = false;
  kayit.kaynak = 'HuBMAP HRA v1.0 · VHF_renal_pyramid_L · örnek kesit';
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
    ekle({id,ekNotu:'Papilla konumu HRA böbrek kesitine dayanıyor. Açıklıkların sayısı, dağılımı ve derinliği bu makete özgü.'}, yeni, 'kesit');
    for (const ag of aglar(id)) ag.userData.eskiDelik = true;
    const y = bul(id);
    y.yildiz = { ...y.yildiz, nokta: [noktalar[0].x, noktalar[0].y, z + 0.029] };
  }
  const papilla = bul('papilla-renalis');
  papilla.ekAg = papilla.ek = true;
  papilla.ekNotu = 'Papillalar HuBMAP HRA kadın sol böbrek modelinden alınmıştır. İşaret seçilen papilla kesitini gösterir.';
  medullaKesiti(T, sahne, aglar('pyramis-renalis').find(a => a.geometry.userData.yuz === 'kesit'),
    bul('medulla-renalis'), ekle);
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
      const boyunca = dx*Math.cos(a)+dy*Math.sin(a);
      const enine = dy*Math.cos(a)-dx*Math.sin(a);
      const r = Math.hypot(boyunca/(0.022+0.001*k),
        (enine+8*boyunca*boyunca)/(0.014+0.001*Math.sin(k*4)));
      cukur = Math.max(cukur,Math.exp(-1.18*r**4));
      kenar = Math.max(kenar, Math.exp(-9*(r-1.12)**2));
    });
    // Dış çeperi eliptik kes ve kesit düzleminin içine doğru kıvır.
    sinir.push(dis < 0.91);
    const h = Math.max(0,1-dis)**1.38 * (0.062+0.003*Math.sin(8*u+4*v)+0.002*Math.sin(31*u-14*v));
    konum.push(x,y,z-0.004-0.012*Math.min(1,Math.max(0,(dis-0.72)/0.19))**2+h+0.0026*kenar-Math.min(h*0.79,0.036)*cukur);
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
