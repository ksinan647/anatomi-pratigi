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

// Kaynak üçgenlerin eksen boyunca izdüşümünü ızgarada dizinle. Aynı
// anatomik yüzeye binlerce nokta oturturken tüm maketi tekrar taramayız.
function yuzey(T, kok, eksen, adim, yon=1) {
  const [u,v,w] = eksen;
  const hucre = x=>Math.floor(x/adim);
  const dizin = new Map();
  kok.traverse(o=>{
    if (!o.isMesh) return;
    const g=o.geometry, kaynak=g.attributes.position;
    const p=Array.from({length:kaynak.count},(_,i)=>
      new T.Vector3().fromBufferAttribute(kaynak,i).applyMatrix4(o.matrixWorld));
    const tepe=i=>p[g.index ? g.index.getX(i) : i];
    for(let i=0;i<(g.index?.count ?? kaynak.count);i+=3){
      const a=tepe(i), b=tepe(i+1), c=tepe(i+2);
      const bu=b[u]-a[u], bv=b[v]-a[v], cu=c[u]-a[u], cv=c[v]-a[v];
      const det=bu*cv-bv*cu;
      if(Math.abs(det)<1e-10) continue;
      const uc={a,bu:bu/det,bv:bv/det,cu:cu/det,cv:cv/det,bw:b[w]-a[w],cw:c[w]-a[w]};
      const sonU=hucre(Math.max(a[u],b[u],c[u])),sonV=hucre(Math.max(a[v],b[v],c[v]));
      for(let j=hucre(Math.min(a[u],b[u],c[u]));j<=sonU;j++){
        for(let k=hucre(Math.min(a[v],b[v],c[v]));k<=sonV;k++){
          const key=j*65536+k;
          if(!dizin.has(key)) dizin.set(key,[]);
          dizin.get(key).push(uc);
        }
      }
    }
  });
  return (x,y)=>{
    let dis=-Infinity;
    for(const t of dizin.get(hucre(x)*65536+hucre(y)) ?? []){
      const dx=x-t.a[u],dy=y-t.a[v];
      const b=dx*t.cv-dy*t.cu, c=dy*t.bu-dx*t.bv;
      if(b>=-1e-6 && c>=-1e-6 && b+c<=1.000001)
        dis=Math.max(dis,yon*(t.a[w]+b*t.bw+c*t.cw));
    }
    return dis*yon;
  };
}

function meme(T, sahne, ekle) {
  const kas = parca(sahne,'m-pectoralis-major@butun');
  if (!kas) return;
  const merkez = [-7.55,8.15];
  function duzlem(r,t) {
    const kuyruk = pow((1+cos(t-2.4))/2, 12);
    const s = r * (1 + r*(0.13*kuyruk + 0.025*sin(3*t) + 0.015*sin(7*t+1)));
    return [merkez[0]+4.36*s*cos(t), merkez[1]+3.89*s*sin(t)+0.28*r*r];
  }
  const zBul=yuzey(T,kas,'xyz',0.45);
  const z0=zBul(...merkez);
  if (!Number.isFinite(z0)) return;
  // Lobüllerin bölmeleri düzensiz kümeler halinde. Her komşu çiftin
  // birleşme yerinde kabartı sönümlenir, ince bağ dokusu oluğu kalır.
  const odaklar=Array.from({length:92},(_,i)=>{
    const a=i*2.39996, s=Math.sqrt((i+0.5)/92);
    return [s*cos(a)+0.031*sin(17*i),s*sin(a)+0.04*cos(9*i),1+0.18*cos(8*i)];
  });
  let eksik=false;
  function lob(r,t) {
    const [x,y]=duzlem(r,t);
    const taban=zBul(x,y);
    if(!Number.isFinite(taban)){ eksik=true; return [0,0,0,0]; }
    const aci=t+0.06*sin(4*t+3*r)+0.027*sin(9*t-4*r);
    const u=r*cos(aci),v=r*sin(aci);
    let ilk=Infinity, ikinci=Infinity;
    for(const q of odaklar){
      const d=((u-q[0])**2+(v-q[1])**2)*q[2];
      if(d<ilk){ikinci=ilk; ilk=d;}
      else if(d<ikinci) ikinci=d;
    }
    const oluk=Math.exp(-115*(ikinci-ilk));
    const bolum=15*aci+1.4*sin(6*t-3*r)+0.74*cos(3*t);
    const ayirac=pow((1+cos(bolum))/2,5);
    const gecis=Math.max(0,Math.min(1,(r-0.25)*8,(1-r)*14));
    const relief=gecis*(0.31*Math.exp(-72*ilk)-0.19*oluk-0.14*ayirac);
    const z=z0+(taban-z0)*r + 3.24*pow(1-r*r,0.65) - 0.16 + relief;
    return [x,y,z,0.97-gecis*(0.22*oluk+0.16*ayirac)-0.32*pow(r,10)];
  }
  // Tek bir ortak koordinat sistemi, göğüs kası üzerinde kesilmiş bez,
  // areola ve küçük kabartıların birbirine kesintisiz oturmasını sağlar.
  const zTepe = lob(0,0)[2];
  function halka(r,t) {
    const s=r*(1+0.025*sin(5*t)+0.015*cos(9*t+1)+0.038*cos(2*t-1));
    const kat=0.013*sin(18*t+4*r)+0.007*cos(11*t-6*r);
    return [merkez[0]+1.47*s*cos(t), merkez[1]+1.38*s*sin(t),
      zTepe+0.38-0.45*s*s-0.47*pow(r,12)+r*kat+0.042*r*cos(t),
      0.92-0.28*pow(r,8)+kat];
  }
  function bas(r,t) {
    const s=r*(1+0.038*sin(7*t)+0.031*cos(5*t+3*r));
    const girinti=0.047*pow((1+cos(7*t+0.6*cos(3*t)))/2,3)*Math.exp(-74*(r-0.49)**2);
    const z=zTepe+1.06-0.81*pow(r,3.4)-0.075*Math.exp(-32*r*r)-girinti;
    return [merkez[0]+0.51*s*cos(t)+0.055*(1-r*r),merkez[1]+0.47*s*sin(t),
      z+0.013*r*sin(11*t),0.96-0.28*r*r-girinti*4];
  }
  function kayit(id, latince, turkce, es, renk, nokta, nesne, kural) {
    ekle({id,latince,turkce,es,renk,doku:id==='glandula-mammaria'?'yag':'deri',
      ekNotu:'Göğüs kası yüzeyi kaynak maketten alındı. Bez ve yüzey ayrıntıları fotoğrafa göre yaklaşık modellendi.',
      kaynak:'Fotoğraf 14 · BodyParts3D sağ m. pectoralis major üzerinde şematik maket', kural,
      yildiz:{nokta:nokta.slice(0,3),normal:[0,0,1],kamera:[0,0,1],gorunum:'butun',uzak:34}},
      nesne,'butun');
  }
  const govde=kabartma(T,192,56,lob);
  if(eksik) return;
  kayit('glandula-mammaria','glandula mammaria','meme bezi',['glandula mammae','corpus mammae'],
    '#ecb66e',lob(0.64,0),govde,
    'Sağ büyük göğüs kasının üzerinde, meme başına doğru toplanan lobları izle.');
  kayit('areola-mammae','areola mammae','meme başı çevresi',[],'#b7675b',halka(0.5,PI),
    kabartma(T,96,24,halka),'Meme başını çevreleyen pigmentli alan.');
  kayit('papilla-mammaria','papilla mammaria','meme başı',['papilla mammae'],'#a45450',bas(0,0),
    kabartma(T,64,20,bas),'Areolanın merkezindeki çıkıntı.');
  const bezler = new T.Group();
  let hedef;
  for (let i=0;i<13;i++) {
    const t=tur*i/13+0.084*sin(i*8);
    const r0=0.685+0.094*cos(5*i);
    const boy=0.117+0.033*cos(i*3.7);
    function bez(r,a) {
      const u=r0*cos(t)+boy*r*cos(a)/1.42;
      const v=r0*sin(t)+boy*r*sin(a)/1.35;
      const [x,y,z]=halka(Math.hypot(u,v),Math.atan2(v,u));
      const h=boy*(0.81-0.85*r*r-0.21*Math.exp(-24*r*r)+0.038*r*cos(3*a));
      return [x,y,z+h,0.95-0.27*r*r-0.22*Math.exp(-25*r*r)];
    }
    if (!i) hedef=bez(0,0);
    bezler.add(kabartma(T,18,8,bez));
  }
  kayit('glandulae-areolares','glandulae areolares','areola bezleri',['glandula areolaris'],
    '#d28970',hedef,bezler,'Areola üzerindeki küçük kabartılar bezlerin yüzeydeki yerlerini gösterir.');
}

// Her iki tarafta conus elasticus'un en yüksek çizgisini ayrı izle.
// Üst ve alt mukoza yaprakları ince serbest kenarda buluşur. Ortadaki
// açıklığın eni, maketin kesitindeki plica vocalis'e göre değişir.
function glottis(T, veri, sahne, ekle) {
  const kayit=veri.yapilar.find(y=>y.id==='glottis');
  const koni=parca(sahne,'conus-elasticus@butun'), kesit=parca(sahne,'plica-vocalis@kesit');
  if (!kayit || !koni || !kesit) return;
  const yukseklik=yuzey(T,koni,'xzy',0.08);
  const ic=yuzey(T,kesit,'yzx',0.07);
  const cift=new T.Group();
  let hedef;
  for (const yan of [-1,1]) {
    const yol=[];
    for(let i=0;i<=24;i++){
      const z=-0.88+i*1.32/24;
      let boy=-Infinity, en=0;
      for(let j=1;j<=84;j++){
        const x=0.006*j, y=yukseklik(yan*x,z);
        if(y>boy){ boy=y; en=x; }
      }
      const kesitEn=0.065-ic(0.237,z);
      if(!Number.isFinite(boy+kesitEn)) return;
      yol.push(new T.Vector3(en,boy,kesitEn));
    }
    const hat=new T.CatmullRomCurve3(yol);
    // Kalın taban dışta kasa doğru genişler. Ön birleşim ve arka uç,
    // aynı taraftaki bağın altına girerek sonlanır.
    const kenar=kabartma(T,36,56,(u,t)=>{
      const {x:en,y:boy,z:kesitEn}=hat.getPoint(u);
      const z=-0.88+1.32*u;
      const pay=pow(Math.max(0,sin(PI*u)),0.4);
      const icEn=Math.max(0.018,Math.min(en-0.018,kesitEn-0.064*pay));
      const disEn=en+0.182*pay;
      const kat=(1+cos(t))/2;
      const x=yan*(icEn+(disEn-icEn)*kat);
      const tepe=0.12*pay*(0.89+0.11*cos(4*u)+0.028*sin(19*u+2*t));
      const y=boy+tepe*sin(t)*(sin(t)<0?1.65:1)-0.102*kat-0.043*(1-pay);
      if(yan>0 && u===0.5 && Math.abs(t-PI/2)<1e-6) hedef=[x,y,z];
      return [x,y,z,0.83+0.15*sin(t)-0.16*kat];
    },true);
    cift.add(kenar);
  }
  kayit.kural='İki ses kıvrımının serbest kenarlarını ve aralarında kalan açıklığı birlikte izle. Yalnız açıklık rima glottidis adını alır.';
  kayit.ekNotu='Kıvrımlar, elastik koninin iki kenarından ve kesitteki ses kıvrımından modellendi. Mukoza kalınlığı yaklaşık.';
  kayit.yildiz={...kayit.yildiz,nokta:hedef,normal:[0,1,0]};
  ekle({id:'glottis',ekNotu:kayit.ekNotu},cift,'butun');
}

// Sağ burun kanadının alt kıvrımı. Cutis'in aşağı bakan üçgenlerine
// oturur. İçte mukoza dudağı geriye kıvrılır, açıklıkta ek yüzey yok.
function nares(T,sahne,ekle) {
  const deri=parca(sahne,'cutis');
  if(!deri) return;
  const alt=yuzey(T,deri,'xzy',0.4,-1);
  let eksik=false;
  function kenar(u,t) {
    const kanat=(1-cos(t))/2;
    const r=0.49+0.66*u-0.082*sin(2*PI*u);
    const x=-0.78 + 0.365*r*cos(t)*(1-0.28*sin(t))+0.166*r*sin(t)+0.03*r*cos(2*t);
    const z=10.61+0.47*r*sin(t)+0.044*r*cos(2*t-0.7);
    const yuz=alt(x,z);
    if(!Number.isFinite(yuz)) eksik=true;
    const hacim=(0.129+0.102*kanat)*(1+0.093*cos(t*3));
    const y=yuz+0.02-hacim*pow(sin(PI*pow(u,0.78)),1.25);
    return [x,y,z,0.17+0.77*Math.min(1,u*2.2)-0.14*pow(u,6)];
  }
  const dudak=kabartma(T,72,16,kenar,true);
  if(eksik) return;
  ekle({id:'nares',latince:'nares',turkce:'dış burun delikleri',es:['naris'],
    doku:'mukoza',renk:'#bd8173',kaynak:'Fotoğraf 18 · BodyParts3D cutis, sağ yarı',
    ekNotu:'Sağ burun kanadının alt yüzü kaynak maketten alındı. Açıklığın kenarı yaklaşık gösterildi.',
    kural:'Yarım baş maketinde sağ burun deliğinin kenarını alttan izle. Arkadaki açıklık choana.',
    yildiz:{nokta:kenar(0.42,0).slice(0,3),normal:[0,-1,0],kamera:[0.36,-0.89,0.28],gorunum:'kesit',uzak:16}},
    dudak);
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
    const ic=yuzey(T,lob,'yzx',0.5);
    let hedef, eksik = false;
    const zar = kabartma(T,80,27,(r,t)=>{
      const s = r*(1+0.051*sin(3*t+1)-0.035*cos(5*t));
      const y = 12.93 + 2.13*s*sin(t);
      const z = -0.92 + 2.49*s*cos(t) - 0.69*s*sin(t) - 0.29*s*s;
      const taban=ic(y,z);
      if (!Number.isFinite(taban)) { eksik=true; return [0,0,0,0]; }
      // Çevrede zarın lob yüzeyine hafifçe dönmesi, kenar ve yüzey
      // arasındaki ayrımı yakın planda da inceltir.
      const x = taban + 0.024 - 0.027*pow(r,10) + 0.004*r*sin(t*6+3*r)*(1-r);
      if (t===0 && r===2/9) hedef=[x,y,z];
      return [x,y,z,0.95-0.18*pow(r,5)];
    });
    if (eksik) continue;
    ekle({id:'mediastinum',latince:'mediastinum',turkce:'iki plevra kesesi arasındaki bölge',
      renk:'#d9a49b',doku:'zar',saydam:0.84,
      ekNotu:'Zarın eğrisi sağ üst lobun yüzeyinden alındı. Gösterilen alan sınırın bir örneği.',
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
    case 'girtlak': glottis(T,veri,sahne,ekle); break;
    case 'bas': nares(T,sahne,ekle); break;
    case 'akciger': mediastinum(T,sahne,ekle); break;
  }
}
