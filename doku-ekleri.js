// GLB'nin cm cinsinden dünya koordinatları. Ekler aynı yüzey gölgelendiricisini
// kullanır. _ao, lob aralarındaki ve mukoza kıvrımlarındaki gölgeyi taşır.
const {sin, cos, PI, pow} = Math;
const tur = 2 * PI;

function ag(T, p, ao, indis) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('_ao', new T.Float32BufferAttribute(ao, 1));
  g.setIndex(indis);
  g.computeVertexNormals();
  return new T.Mesh(g);
}

// Dairesel parametreyi dikişsiz kapat. Açıklıklarda merkezi boş bırak.
function kabartma(T, n, sira, profil, acik = false) {
  const p = [], ao = [], indis = [];
  function ekle([x,y,z,a]) { p.push(x,y,z); ao.push(a); }
  if (!acik) ekle(profil(0,0));
  for (let i = acik ? 0 : 1; i <= sira; i++) {
    const k = ao.length;
    for (let j = 0; j < n; j++) {
      ekle(profil(i/sira, tur*j/n));
      const u = k+j, v = k+(j+1)%n;
      if (!i) continue;
      if (k === 1) indis.push(0,u,v);
      else indis.push(u-n,u,v, u-n,v,v-n);
    }
  }
  return ag(T,p,ao,indis);
}

function parca(sahne, ad) {
  return sahne.children.find(o => (o.userData.name ?? o.name) === ad);
}

// Pektoralisin gerçek yüzeyinden eşit açılarda yükseklik örnekleri al.
// Yanal eğim ve koltuk altına doğru incelme sağda ve solda farklıdır.
function meme(T, sahne, ekle) {
  const kas = parca(sahne,'m-pectoralis-major@butun');
  if (!kas) return;
  const merkez = [-7.55,8.15];
  function duzlem(r,t) {
    const kuyruk = pow((1+cos(t-2.4))/2, 12);
    const s = r * (1 + r*(0.13*kuyruk + 0.025*sin(3*t) + 0.015*sin(7*t+1)));
    return [merkez[0]+4.36*s*cos(t), merkez[1]+3.89*s*sin(t)+0.28*r*r];
  }
  const isin = new T.Raycaster();
  function zBul(r,t) {
    const [x,y] = duzlem(r,t);
    isin.set(new T.Vector3(x,y,20), new T.Vector3(0,0,-1));
    return isin.intersectObject(kas)[0]?.point.z;
  }
  const z0 = zBul(0,0);
  const cevre = Array.from({length:64}, (_,i) => zBul(1,tur*i/64));
  if (!Number.isFinite(z0) || !cevre.every(Number.isFinite)) return;
  function lob(r,t) {
    const [x,y] = duzlem(r,t);
    const k = t/tur*64, i = Math.floor(k);
    const dis = cevre[i%64] + (cevre[(i+1)%64]-cevre[i%64])*(k-i);
    const bolum = 14*t + 0.78*sin(5*t+2*r) + 1.1*sin(3*t-4*r);
    const yarik = pow((1+cos(bolum))/2, 5);
    const tanecik = sin(27*r+sin(bolum)+2*sin(7*t))*cos(23*t+sin(12*r));
    const derinlik = Math.min(1,3*r) * (0.12*tanecik - 0.31*yarik + 0.067*sin(9*t+17*r));
    const z = z0+(dis-z0)*r*r + 3.34*pow(1-r*r,0.68) - 0.26
      + derinlik*Math.min(1,(1-r)*12);
    return [x,y,z, 0.96 - 0.29*yarik*r + 0.055*tanecik - 0.3*pow(r,10)];
  }
  // Tek bir ortak koordinat sistemi, göğüs kası üzerinde kesilmiş bez,
  // areola ve küçük kabartıların birbirine kesintisiz oturmasını sağlar.
  const zTepe = lob(0,0)[2];
  function halka(r,t) {
    const s = r*(1+0.022*sin(5*t)+0.017*cos(9*t+1));
    return [merkez[0]+1.47*s*cos(t), merkez[1]+1.38*s*sin(t),
      zTepe+0.37-0.43*r*r-0.48*pow(r,12)+r*0.019*sin(21*t+2*r), 0.91-0.28*pow(r,8)];
  }
  function bas(r,t) {
    const s = r*(1+0.042*sin(7*t)+0.021*cos(9*t+4*r));
    return [merkez[0]+0.51*s*cos(t), merkez[1]+0.47*s*sin(t),
      zTepe+1.02-0.76*pow(r,4)-0.11*Math.exp(-45*r*r)+0.017*r*sin(9*t), 0.96-0.28*r*r];
  }
  function kayit(id, latince, turkce, es, renk, nokta, nesne, kural) {
    ekle({id,latince,turkce,es,renk,doku:id==='glandula-mammaria'?'yag':'deri',
      kaynak:'Fotoğraf 14 · BodyParts3D sağ m. pectoralis major üzerinde şematik maket', kural,
      yildiz:{nokta:nokta.slice(0,3),normal:[0,0,1],kamera:[0,0,1],gorunum:'butun',uzak:34}},
      nesne,'butun');
  }
  kayit('glandula-mammaria','glandula mammaria','meme bezi',['glandula mammae','corpus mammae'],
    '#ecb66e',lob(0.64,0),kabartma(T,192,56,lob),
    'Sağ büyük göğüs kasının üzerinde, meme başına doğru toplanan lobları izle.');
  kayit('areola-mammae','areola mammae','meme başı çevresi',[],'#b7675b',halka(0.5,PI),
    kabartma(T,96,24,halka),'Meme başını çevreleyen pigmentli alan.');
  kayit('papilla-mammaria','papilla mammaria','meme başı',['papilla mammae'],'#a45450',bas(0,0),
    kabartma(T,64,20,bas),'Areolanın merkezindeki çıkıntı.');
  const bezler = new T.Group();
  let hedef;
  for (let i=0;i<12;i++) {
    const t = tur*i/12 + 0.07*sin(i*8);
    const [x,y,z] = halka(0.71+0.063*cos(5*i),t);
    const boy = 0.126+0.027*cos(i*3.7);
    if (!i) hedef = [x,y,z+boy*0.73];
    bezler.add(kabartma(T,20,8,(r,a)=>{
      const dx=boy*r*cos(a), dy=boy*r*sin(a);
      return [x+dx,y+dy,z+boy*(0.73-1.12*r*r)-0.48*(dx*cos(t)+dy*sin(t)),0.95-0.3*r*r];
    }));
  }
  kayit('glandulae-areolares','glandulae areolares','areola bezleri',['glandula areolaris'],
    '#d28970',hedef,bezler,'Areola üzerindeki küçük kabartılar bezlerin yüzeydeki yerlerini gösterir.');
}

// Conus elasticus'un GLB'de ölçülen sağ ve sol üst serbest kenarları.
// Kesit görünümünde plica vocalis zaten mevcut. Bütün görünümünde iki
// mukoza kıvrımını izleyen eşlenik yüzeyler arasında hava yolu açık kalır.
function glottis(T, veri, ekle) {
  const kayit = veri.yapilar.find(y=>y.id==='glottis');
  if (!kayit) return;
  const cift = new T.Group();
  for (const isaret of [-1,1]) {
    const hat = new T.CatmullRomCurve3([
      [0.32,0.26,-0.83],[0.27,0.255,-0.67],[0.24,0.25,-0.51],[0.22,0.24,-0.35],
      [0.21,0.24,-0.19],[0.20,0.24,-0.03],[0.19,0.24,0.13],[0.195,0.24,0.29]
    ].map(([x,y,z])=>new T.Vector3(isaret*x,y,z)));
    const kenar = kabartma(T,36,56,(u,t)=>{
      const p = hat.getPoint(u);
      const pay = 0.12+0.88*pow(sin(PI*u),0.55);
      const kalinlik = (1+0.05*sin(9*u+3*t))*pay;
      return [p.x+isaret*(0.087*cos(t)-0.016)*kalinlik,
        p.y-0.039+0.103*sin(t)*kalinlik-0.022*cos(t)*pay,p.z,0.84+0.14*sin(t)];
    },true);
    cift.add(kenar);
  }
  kayit.kural = 'İki ses kıvrımının serbest kenarlarını ve aralarında kalan açıklığı birlikte izle. Yalnız açıklık rima glottidis adını alır.';
  kayit.yildiz = {...kayit.yildiz,nokta:[0.222,0.309,-0.51],normal:[0,1,0]};
  ekle({id:'glottis'},cift,'butun');
}

// Baş maketinde yalnız sağ yarı mevcut. Burun kanadı alt yüzünde,
// kesitteki nasus boşluğunun önünde, dış deliğin kenarını takip et.
// Taban eğimi cutis üzerinde aşağıdan alınan GLB ölçülerine göredir.
function nares(T,ekle) {
  function kenar(u,t) {
    const r = 0.66 + 0.42*u;
    const x = -0.76 + 0.38*r*cos(t)*(1-0.26*sin(t)) + 0.13*r*sin(t);
    const z = 10.62 + 0.51*r*sin(t);
    const y = -2.07 - 0.48*(x+0.76) + 0.73*(z-10.62) - 0.54*(z-10.62)**2;
    return [x,y-0.035-0.094*sin(PI*u)+0.052*u,z,0.28+0.66*sin(PI*u/2)];
  }
  ekle({id:'nares',latince:'nares',turkce:'dış burun delikleri',es:['naris'],
    doku:'mukoza',renk:'#bc796a',kaynak:'Fotoğraf 18 · BodyParts3D cutis, sağ yarı',
    kural:'Yarım baş maketinde sağ burun deliğinin kenarını alttan izle. Arkadaki açıklık choana.',
    yildiz:{nokta:kenar(0.5,0).slice(0,3),normal:[0,-1,0],kamera:[0.36,-0.89,0.28],gorunum:'kesit',uzak:16}},
    kabartma(T,72,10,kenar,true));
}

// Üst mediastinumun sağ yan sınırını sağ üst lobun iç yüzünde örnekle.
// Sol lob kamera önünden çekildiğinde bağlı olmayan bir zar kalmasın.
// https://www.ncbi.nlm.nih.gov/books/NBK539819/
function mediastinum(T,sahne,ekle) {
  for (const gorunum of ['butun','kesit']) {
    const lob = parca(sahne,'lobus-superior-dexter@'+gorunum);
    if (!lob) continue;
    // Üçgenleri tümüyle kesip almak iri dişli dış hatlar bırakır. Bunun
    // yerine her noktayı orta hattan gerçek lob yüzeyine izdüşür.
    const isin = new T.Raycaster();
    const yon = new T.Vector3(-1,0,0);
    const baslangic = new T.Vector3();
    let hedef, eksik = false;
    const zar = kabartma(T,48,9,(r,t)=>{
      const s = r*(1+0.051*sin(3*t+1)-0.035*cos(5*t));
      const y = 12.93 + 2.13*s*sin(t);
      const z = -0.92 + 2.49*s*cos(t) - 0.69*s*sin(t) - 0.29*s*s;
      isin.set(baslangic.set(0,y,z),yon);
      const iz = isin.intersectObject(lob)[0];
      if (!iz) { eksik=true; return [0,0,0,0]; }
      // Çevrede zarın lob yüzeyine hafifçe dönmesi, kenar ve yüzey
      // arasındaki ayrımı yakın planda da inceltir.
      const x = iz.point.x + 0.043 - 0.046*pow(r,8);
      if (t===0 && r===2/9) hedef=[x,y,z];
      return [x,y,z,0.95-0.18*pow(r,5)];
    });
    if (eksik) continue;
    ekle({id:'mediastinum',latince:'mediastinum',turkce:'iki plevra kesesi arasındaki bölge',
      renk:'#d9a49b',doku:'zar',saydam:0.84,
      kaynak:'Fotoğraf 10 · BodyParts3D sağ üst lobun iç yüzü · NCBI Bookshelf NBK539819',
      kural:'Sağ akciğerin iç yüzündeki ince zar, üst mediastinumun sağ sınırını örnekler. Bu sınırı görmek için sol üst lob, trakea ve yemek borusu geçici olarak gizlendi.',
      yildiz:{nokta:hedef,normal:[1,0,0],kamera:[0.86,0.40,-0.27],gorunum:'kesit',uzak:37,
        gizle:['lobus-superior-sinister','trachea','oesophagus']}},
      zar,gorunum);
  }
}

export function dokuEkle(T,veri,sahne,ekle) {
  switch (veri.model) {
    case 'govdekas': meme(T,sahne,ekle); break;
    case 'girtlak': glottis(T,veri,ekle); break;
    case 'bas': nares(T,ekle); break;
    case 'akciger': mediastinum(T,sahne,ekle); break;
  }
}
