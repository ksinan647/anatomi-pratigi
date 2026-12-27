// Öğren'e özel bağımsız kesitler. Ölçek, renk ve ayrılmış katmanlar öğretim amaçlı.
// Kaynaklar: 2, 4–10, 13–18 numaralı etiketli maketler ve anatomi vize notları
// (kafa tabanı geçitleri, iliak arterler). Sınav adaylarına veya GLB'ye eklenmez.
import * as THREE from 'three';

const kemik=0xf1d6a6, kas=0xba5355, deri=0xe3a57c, kan=0xd94846, ven=0x457db2,
  bez=0xe3a841, zar=0xffdfba, ic=0x5d2535, pembe=0xda8085, sinir=0xf4bd38, mavi=0x57a0ab;
const iki = fn => [-1,1].forEach(fn);
const v = a => new THREE.Vector3(...a);

// Her bölümde etiketler gruplanır. Aynı hedefe ait farklı parçalar birlikte aydınlanır.
function cizim() {
  const kok=new THREE.Group(), kayit=new Map();
  let ad;
  function hedef(id, latin, ipucu) {
    ad=id;
    if(id) kayit.set(id,{latin,ipucu});
  }
  function ekle(geo, renk, yer, don=0, alfa=1) {
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
      color:renk, roughness:0.61, side:THREE.DoubleSide, transparent:alfa<1, opacity:alfa,depthWrite:alfa===1
    }));
    m.position.set(...yer); m.rotation.z=don;
    m.userData={ad,alfa}; kok.add(m); return m;
  }
  function oval(renk,yer,olcu,don=0,alfa=1) {
    const m=ekle(new THREE.SphereGeometry(1,36,24),renk,yer,don,alfa);
    m.scale.set(...olcu); return m;
  }
  function yol(renk,r,...p) {
    const egri=new THREE.CatmullRomCurve3(p.map(v));
    return ekle(new THREE.TubeGeometry(egri,Math.max(28,p.length*5),r,12,false),renk,[0,0,0]);
  }
  function cember(renk,yer,en,boy,r=.1) {
    const m=ekle(new THREE.TorusGeometry(1,r,14,64),renk,yer);
    m.scale.set(en,boy,Math.min(en,boy)); return m;
  }
  function kabuk(renk,kenar,z,delik=[],derinlik=.26) {
    const sekil=new THREE.Shape();
    sekil.moveTo(...kenar[0]);sekil.splineThru(kenar.slice(1).concat([kenar[0]]).map(a=>new THREE.Vector2(...a)));
    for(const [x,y,rx,ry] of delik) {
      const d=new THREE.Path();d.absellipse(x,y,rx,ry,0,Math.PI*2,true);sekil.holes.push(d);
    }
    return ekle(new THREE.ExtrudeGeometry(sekil,{depth:derinlik,bevelSize:.035,bevelThickness:.04,bevelSegments:3,curveSegments:16}),renk,[0,0,z]);
  }
  return {kok,kayit,hedef,oval,yol,cember,kabuk};
}

const seriler=[
  ['Göğüs bezi','govdekas','14 · Önden, deri kaldırılmış',({hedef:h,oval:o,yol:y,cember:c})=>{
    h();o(kas,[0,0,-.58],[2.05,1.9,.42],.22);
    h('glandula-mammaria','Glandula mammaria','Meme bezinin loblarını merkezdeki meme başına kadar izle.');
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7,u=Math.cos(a),w=Math.sin(a),r=1.07+.08*Math.sin(i*9);
      o(bez,[r*u,r*w,0],[.66,.27,.36],a);
      for(const d of [-.11,.09])o(0xf1b74d,[1.35*Math.cos(a+d),1.35*Math.sin(a+d),.21],[.31,.17,.19],a);
      y(zar,.037,[1.29*u,1.29*w,.37],[.77*u,.77*w,.34],[.12*u,.12*w,.59]);
    }
    h('areola-mammae','Areola mammae','Meme başının çevresindeki koyu renkli halka.');
    o(0xb96e5d,[0,0,.45],[.72,.72,.21]);
    h('glandulae-areolares','Glandulae areolares','Areola üzerindeki küçük kabartılara bak.');
    for(let i=0;i<10;i++)o(0xe6a088,[.51*Math.cos(i*.628),.51*Math.sin(i*.628),.59],[.066,.062,.066]);
    h('papilla-mammaria','Papilla mammaria','Halkanın ortasındaki çıkıntı.');
    o(0xad4f4b,[0,0,.75],[.245,.245,.32]);c(pembe,[0,0,.82],.23,.23);
  }],
  ['Testis ve kordon','erkekpelvis','7 · Ön duvar açılmış',({hedef:h,oval:o,yol:y,kabuk:k})=>{
    h('scrotum','Scrotum','İki testisi çevreleyen kese. Ön duvarı açık.');
    k(deri,[[-1.65,-.98],[-1.29,.02],[-.74,.27],[0,.07],[.71,.25],[1.47,-.21],[1.56,-1.52],[.82,-2],[0,-1.84],[-.95,-2]],-.5);
    h('septum-scroti','Septum scroti','Kesenin iki bölümünü ayıran orta duvar.');
    o(zar,[0,-.91,.06],[.075,.99,.63]);
    h('testis','Testis','Kesenin iki yanında birer testis.');
    iki(s=>o(0xf5c99b,[.78*s,-.92,.05],[.63,.88,.57],-.12*s));
    h('epididymis','Epididymis','Testisin üst ucundan arka kenarına uzanır.');
    iki(s=>y(bez,.135,[.6*s,-.14,.29],[.92*s,-.08,.29],[1.3*s,-.4,.04],[1.36*s,-1.16,-.04],[1.08*s,-1.58,.01]));
    h('a-testicularis','A. testicularis','Kırmızı atardamarı toplardamar ağının arasında bul.');
    iki(s=>y(kan,.058,[1.47*s,2.04,0],[1.25*s,1.24,0],[.9*s,.6,0],[.77*s,-.27,.42]));
    h('plexus-pampiniformis','Plexus pampiniformis','Kordonun içinde atardamarı saran toplardamar ağı.');
    for(let j=0;j<5;j++) y(ven,.041,...Array.from({length:21},(_,i)=>{
      const t=i/20,a=5.6*t+j*1.256;
      return [-.75-.73*t+Math.cos(a)*(.18+.08*Math.sin(t*10)),.015+t*2,.09+.2*Math.sin(a)];
    }));
    h('m-cremaster','M. cremaster','Sağdaki kordon çevresinde kas lifleri gösteriliyor.');
    for(let j=0;j<8;j++){
      const d=j*.048;y(kas,.028,[1.18+d,1.97,.18],[.76+d,1,.22],[.55+d,.35,.22],[.78+d,.07,.12],[1.01+d,.57,.15],[1.45+d,1.94,.15]);
    }
  }],
  ['Perine ve vestibulum','perine kadinpelvis','6, 16 · Alttan, ön taraf yukarıda. Katmanlar ayrılmış.',({hedef:h,oval:o,yol:y,cember:c})=>{
    h('mons-pubis','Mons pubis','Önde, pubis üzerinde yer alan kabartı.');
    o(deri,[0,1.78,-.17],[.91,.4,.3]);
    h('sulcus-genitofemoralis','Sulcus genitofemoralis','Dış dudak ile uyluk arasındaki oluğu izle.');
    iki(s=>y(0x844356,.055,[s*.85,1.53,-.14],[s*1.53,.7,-.15],[s*1.52,-.64,-.15],[s*.97,-1.35,-.13]));
    h('labium-majus-pudendi','Labium majus pudendi','Dıştaki kalın çift kıvrım.');
    iki(s=>o(deri,[1.18*s,.12,-.12],[.32,1.4,.37],-.08*s));
    h('bulbus-vestibuli','Bulbus vestibuli','Vestibulumun iki yanındaki uzun, mavi gösterilen yapılar.');
    iki(s=>o(ven,[.8*s,-.12,0],[.19,.96,.19],-.07*s));
    h('glandula-vestibularis-major','Glandula vestibularis major','Vajina açıklığının iki yanında, arkaya doğru yerleşen bez.');
    iki(s=>{o(bez,[s*.73,-1.05,.22],[.17,.19,.14]);y(bez,.03,[s*.71,-1,.22],[s*.51,-.8,.33],[s*.35,-.72,.28])});
    h('vestibulum-vaginae','Vestibulum vaginae','İç dudaklar arasında kalan alan.');
    o(pembe,[0,0,.015],[.62,1.16,.19]);
    h('labium-minus-pudendi','Labium minus pudendi','Vestibulumu sınırlayan ince kıvrımlar.');
    iki(s=>y(0xbb575a,.09,[0,1.09,.31],[.42*s,.63,.32],[.55*s,-.36,.32],[.33*s,-.98,.31],[0,-1.11,.29]));
    h('clitoris','Clitoris','Ön uçta glans bölümü gösteriliyor.');
    o(0xc64e62,[0,1,.4],[.15,.2,.13]);
    h('ostium-urethrae-externum','Ostium urethrae externum','Öndeki küçük açıklık.');
    o(ic,[0,.4,.205],[.083,.106,.03]);c(zar,[0,.4,.24],.09,.11,.15);
    h('ostium-vaginae','Ostium vaginae','Üretra açıklığının arkasındaki daha büyük açıklık.');
    o(ic,[0,-.41,.21],[.3,.45,.04]);c(0xe79b8d,[0,-.41,.26],.31,.45,.16);
    h('anus','Anus','Perinenin arka bölümünde yer alır.');
    o(ic,[0,-1.73,.09],[.25,.23,.1]);c(kas,[0,-1.73,.15],.29,.26,.55);
  }],
  ['Pelvik taban','kemikpelvis perine kadinpelvis','15 · Arkadan ve alttan, koksiks üstte',({hedef:h,oval:o,yol:y,kabuk:k,cember:c})=>{
    h('os-coccygis','Os coccygis','Orta hatta daralan kuyruk sokumu kemiği.');
    for(let i=0;i<4;i++)o(kemik,[0,1.86-.19*i,.24],[.29-i*.05,.16,.18]);
    h('m-coccygeus','M. coccygeus','Koksiksin yanında. Levator ani grubundan ayrı incele.');
    iki(s=>k(0xb97579,[[s*.17,1.83],[s*1.04,1.61],[s*1.88,1.03],[s*.96,1.04],[s*.12,1.18]],-.15));
    h('m-iliococcygeus','M. iliococcygeus','Levator ani grubunun dışta kalan yelpaze biçimli bölümü.');
    iki(s=>k(pembe,[[s*.1,1.12],[s*1.92,.91],[s*1.78,-.74],[s*.96,-1.32],[s*.7,-.2],[s*.21,.28]],-.21));
    h('m-pubococcygeus','M. pubococcygeus','Levator ani grubunda orta hatta yakın uzanan lifler.');
    iki(s=>{for(let i=0;i<7;i++)y(i%2?kas:0xc35e63,.068,[s*(.09+.068*i),1.02,.12],[s*(.5+.08*i),.07,.15],[s*(.5+.077*i),-.7,.13],[s*(.27+.076*i),-1.63,.08]);});
    h('m-puborectalis','M. puborectalis','Levator ani grubunda rektumu arkadan saran askı.');
    y(0x954258,.13,[-.45,-1.61,.23],[-.47,-.24,.28],[0,.16,.29],[.47,-.24,.28],[.45,-1.61,.23]);
    h('lig-anococcygeum','Lig. anococcygeum','Koksiks ile anal bölge arasında orta hattı izle.');
    y(zar,.085,[0,1.19,.28],[0,.72,.32],[0,.14,.31]);
    h('anus','Anus','Arka açıklığı bul.');
    c(kas,[0,-.29,.33],.34,.35,.36);o(ic,[0,-.29,.26],[.27,.28,.08]);
    h('arcus-pubicus','Arcus pubicus','Ön taraftaki kemik yay.');
    y(kemik,.17,[-1.89,-.65,-.08],[-1.3,-1.29,-.07],[0,-1.88,-.01],[1.3,-1.29,-.07],[1.89,-.65,-.08]);
  }],
  ['Pelvis orta hat kesiti','kadinpelvis','9, 17 · Sol taraf ön, sağ taraf arka',({hedef:h,oval:o,yol:y})=>{
    h('vesica-urinaria','Vesica urinaria','Mesaneyi kesitte önde bul.');
    o(mavi,[-1,.13,0],[.79,.57,.46],-.2);
    h('lig-umbilicale-medianum','Lig. umbilicale medianum','Mesane tepesinden yukarı uzanan bağı izle.');
    y(zar,.075,[-1.61,.45,0],[-1.77,1.07,0],[-1.79,1.92,0]);
    h('cervix-vesicae','Cervix vesicae','Mesanenin üretraya daraldığı bölge.');
    o(0x428591,[-.8,-.36,0],[.26,.25,.22]);
    h('urethra-feminina','Urethra feminina','Mesane boynundan aşağı inen kanal.');
    y(0x71aab8,.12,[-.8,-.43,0],[-.85,-.97,0],[-1.13,-1.56,0]);
    h('corpus-uteri','Corpus uteri','Mesanenin arkasındaki organın gövdesi.');
    o(pembe,[.11,.82,0],[.56,.94,.47],.67);o(kas,[.53,.16,0],[.26,.44,.25],.46);
    h('vagina','Vagina','Üretra ile rektum arasında uzanır.');
    y(0xc36878,.28,[.44,.03,0],[.02,-.81,0],[-.55,-1.68,0]);
    h('ampulla-recti','Ampulla recti','Rektumun genişleyen bölümü.');
    y(0x975456,.28,[1.24,1.82,0],[1.46,.44,0],[1.06,-.65,0],[.6,-1.13,0],[.92,-1.85,0]);
    o(0x975456,[.98,-.65,0],[.47,.69,.41],-.55);
    h('fascia-rectovaginalis','Fascia rectovaginalis','Rektum ve vajina arasındaki ince tabaka.');
    y(zar,.046,[.9,.02,.33],[.52,-.77,.33],[.02,-1.59,.33]);
  }],
  ['Pubis ve iliak kret','kemikpelvis kadinpelvis erkekpelvis','8, 9 · Önden, eklem aralığı büyütülmüş',({hedef:h,yol:y,oval:o,kabuk:k})=>{
    h('os-pubis','Os pubis','Önde simfize katılan iki kemik ucunu izle.');
    iki(s=>{
      y(kemik,.22,[s*.25,-.58,0],[s*1.15,-.13,0],[s*1.65,-.28,-.26],[s*1.15,-1.51,-.05],[s*.25,-1.14,0],[s*.22,-.62,0]);
      o(kemik,[s*.29,-.89,.05],[.2,.47,.25]);
    });
    h();iki(s=>k(0xe8c494,[[s*1.35,-.12],[s*.57,1.03],[s*1.06,1.62],[s*2.08,1.52],[s*1.91,.24]],-.66));
    h('crista-iliaca','Crista iliaca','Kalça kemiği kanadının üst kenarı.');
    iki(s=>y(kemik,.124,[s*.64,1.23,-.36],[s*1.18,1.69,-.41],[s*1.97,1.58,-.36],[s*2.14,1.29,-.32]));
    h('discus-interpubicus','Discus interpubicus','İki pubis arasındaki eklem diskini ayrı seç.');
    o(mavi,[0,-.9,.06],[.113,.42,.235]);
  }],
  ['İliak damarlar','retroperiton kadinpelvis','8, 9 · Önden, damarlar karşılaştırma için ayrıldı',({hedef:h,yol:y})=>{
    for(const [tur,renk,d,z] of [['a',kan,.18,.15],['v',ven,-.18,-.13]]){
      h(tur==='a'?'aorta-abdominalis':'v-cava-inferior',tur==='a'?'Aorta abdominalis':'V. cava inferior','Büyük damarı iki yana ayrıldığı düzeye kadar izle.');
      y(renk,.15,[d,2,z],[d,1.18,z],[d,.71,z]);
      for(const [dal,metin,noktalar] of [
        ['communis','Ortak bölüm. İç ve dış dalları takip et.',[[0,.73],[.43,.38],[.97,-.15]]],
        ['interna','Pelvis içine yönelen dal.',[[.97,-.15],[.74,-.63],[.6,-1.29]]],
        ['externa','Alt tarafa doğru devam eden damar.',[[.97,-.15],[1.37,-.89],[1.67,-1.83]]]
      ]){
        h(tur+'-iliaca-'+dal,tur.toUpperCase()+'. iliaca '+dal,metin);
        iki(s=>y(renk,dal==='interna'?.085:.115,...noktalar.map(([x,b])=>[s*x+d,b,z])));
      }
    }
  }],
  ['Göğüs boşluğu','akciger kalp','10 · Önden, akciğerler yanlara alınmış',({hedef:h,kabuk:k,yol:y,oval:o})=>{
    h('mediastinum','Mediastinum','İki akciğerin arasındaki bölge saydam gösterildi. Kalbi ve büyük damarları burada ara.');
    o(mavi,[0,0,0],[.95,1.85,.82],0,.29);
    h();iki(s=>{k(pembe,[[s*.88,-1.63],[s*.75,.25],[s*1.2,1.77],[s*1.92,.72],[s*2.11,-1.49]],-.53,[],.92);
      y(0x954453,.039,[s*.81,.42,.445],[s*1.6,-.36,.445],[s*2.04,-.69,.445])});
    y(0x954453,.04,[-.81,.07,.45],[-1.18,.06,.45],[-2,.11,.45]);
    h('cor','Cor','İki akciğer arasında kalbin konumuna bak.');
    o(kas,[.13,-.69,.36],[.59,.82,.51],.54);
    h('trachea','Trachea','İki ana bronşa ayrılmadan önceki bölümü izle.');
    y(zar,.2,[0,1.99,0],[0,1.23,0],[0,.69,0]);
    for(let j=0;j<6;j++)o(0xb9d0cd,[0,1.94-.21*j,.01],[.218,.069,.214]);
    iki(s=>{h('bronchus-principalis-'+(s<0?'dexter':'sinister'),'Bronchus principalis '+(s<0?'dexter':'sinister'),'Trakeanın ikiye ayrıldığı noktadan akciğere doğru izle.');
      y(zar,.131,[0,.7,0],[s*.39,.46,.1],[s*.93,s<0?-.11:.19,.23])});
    h('arcus-aortae','Arcus aortae','Aortanın kavisli bölümü.');
    y(kan,.129,[-.24,-.16,.43],[-.19,.52,.43],[.43,.53,.37],[.5,-.13,-.05]);
  }],
  ['Burun tabanı','bas','18 · Alttan, burun ucu üstte',({hedef:h,kabuk:k,yol:y})=>{
    h('nasus','Nasus','Burun kanatları iki açıklığı dıştan sınırlar.');
    k(deri,[[-2,-.24],[-1.38,.47],[-.6,1.31],[0,1.63],[.65,1.27],[1.44,.45],[2,-.28],[1.47,-1.04],[.4,-.96],[0,-1.25],[-.53,-.95],[-1.48,-1.05]],-.34,[[-.98,-.27,.62,.44],[.98,-.27,.62,.44]],.68);
    h('nares','Nares','Öndeki iki burun deliğinin çevresi vurgulanır.');
    iki(s=>{const p=Array.from({length:33},(_,i)=>[s*.98+.625*Math.cos(i*Math.PI/16),-.27+.44*Math.sin(i*Math.PI/16),.35]);y(0xb46157,.067,...p)});
  }],
  ['Glottis','girtlak bas','2 · Üstten, ön birleşim yukarıda',({hedef:h,kabuk:k,oval:o,yol:y})=>{
    h();k(pembe,[[0,2.07],[1.5,.88],[1.62,-.88],[0,-1.82],[-1.62,-.88],[-1.5,.88]],-.42,[[0,-.16,1.11,1.34]],.34);
    h('glottis','Glottis','İki ses kıvrımı ile aralarındaki açıklığı birlikte izle.');
    iki(s=>{y(zar,.15,[0,1.23,.18],[s*.29,.16,.11],[s*.62,-.94,.08]);o(mavi,[s*.67,-1.06,.08],[.32,.35,.24])});
    h('rima-glottidis','Rima glottidis','Ses kıvrımları arasındaki aralık yarı saydamdır.');
    const m=k(0x3d8e9b,[[0,.81],[.18,-.02],[.47,-.93],[0,-1.15],[-.47,-.93],[-.18,-.02]],-.18,[],.06);
    m.material.transparent=true;m.material.opacity=.45;m.userData.alfa=.45;
  }],
  ['Kafa tabanı geçitleri','kafatabani','Ders notu · Ayrı örnek kesitler, yerleşim haritası değildir',({hedef:h,kabuk:k,yol:y})=>{
    const delikler=[
      ['foramen-spinosum','Foramen spinosum','Kırmızı damar a. meningea media.',[kan]],
      ['foramen-jugulare','Foramen jugulare','Mavi damar ve sarı sinirler. V. jugularis interna ile IX, X, XI. çiftler.',[ven,sinir,sinir,sinir]],
      ['porus-acusticus-internus','Porus acusticus internus','VII ve VIII. kafa çiftleri iki sarı lifle gösterildi.',[sinir,sinir]]
    ];
    delikler.forEach(([id,ad,ipucu,renkler],i)=>{
      const x=(i-1)*1.52;
      h(id,ad,ipucu);
      k(kemik,[[x-.65,-.51],[x-.66,.52],[x,.81],[x+.65,.51],[x+.65,-.52],[x,-.79]],-.33,[[x,0,.45,.46]],.61);
      renkler.forEach((r,j)=>{
        const a=j*2*Math.PI/renkler.length,dx=renkler.length===1?0:.225*Math.cos(a),dy=.225*Math.sin(a);
        y(r,r===ven?.171:r===kan?.11:.073,[x+dx,-.67+dy,-1.44],[x+dx,dy,0],[x+dx,dy,.4],[x+dx*1.43,.8+dy,1.32]);
      });
    });
  }]
];

export function atlasKur(){
  const ogren=document.getElementById('ogren');
  if(!ogren||document.getElementById('atlasAc'))return;
  const d=document.createElement('dialog');
  d.id='atlas3d';d.setAttribute('aria-labelledby','atlasBaslik');
  d.innerHTML=`
    <style>
      #atlasAc{width:100%;margin:7px 0;font-weight:600}
      #atlas3d{padding:14px;width:825px;max-width:96vw;max-height:94dvh;overscroll-behavior:contain}
      #atlas3d .satirA{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
      #atlas3d h2{margin:0;font-size:17px}
      #atlas3d select{width:100%;margin:8px 0;padding:0 6px}
      #atlas3d small{display:block;margin:5px 0;line-height:1.4;color:var(--soluk)}
      #atlas3d .alanA{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(198px,1fr);gap:12px;margin-top:9px}
      #atlas3d canvas{width:100%;height:clamp(230px,47vh,455px);display:block;touch-action:none;cursor:grab;outline-offset:-3px;background:radial-gradient(ellipse at top,#335160,#101c26);border-radius:12px}
      #atlas3d .secA{overflow:auto;max-height:clamp(230px,47vh,455px)}
      #atlas3d .secA button{border:1px solid transparent;display:block;padding:6px 9px;width:100%;text-align:left;line-height:1.2}
      #atlas3d .secA button[aria-pressed=true]{background:#186056;color:white}
      #atlas3d .bilgiA{padding:10px 12px;border-radius:10px;background:var(--secili);margin-top:8px;min-height:70px}
      #atlas3d .bilgiA b{display:block}
      @media(max-width:640px){
        #atlas3d{padding:10px}
        #atlas3d .alanA{display:flex;flex-direction:column;gap:4px}
        #atlas3d canvas{height:clamp(185px,34dvh,320px)}
        #atlas3d .secA{max-height:145px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));font-size:13px}
        #atlas3d .secA button{overflow-wrap:anywhere}
      }
    </style>
    <div class="satirA"><h2 id="atlasBaslik">3B ayrıntı atlası</h2><button type="button" id="atlasKapat">Kapat</button></div>
    <select id="atlasBolge" aria-label="Anatomik bölge"></select>
    <small id="atlasYon"></small>
    <div class="alanA">
      <div>
        <canvas tabindex="0" aria-label="Döndürülebilir şematik kesit. Ok tuşlarıyla döndür, artı ve eksiyle büyüt veya küçült."></canvas>
        <div class="satirA" style="margin-top:6px">
          <button type="button" id="atlasAz" aria-label="Uzaklaş">−</button>
          <button type="button" id="atlasIlk">İlk bakış</button>
          <button type="button" id="atlasCok" aria-label="Yaklaş">+</button>
        </div>
      </div>
      <div class="secA" aria-label="Şemadaki yapılar"></div>
    </div>
    <div class="bilgiA" aria-live="polite"><b></b><span></span></div>
    <small>Sürükleyerek döndür. Yapıya veya adına dokun. Bunlar büyütülmüş şemalardır. Renkler ve oranlar öğretim amaçlıdır. Sınavda sorulmaz.</small>`;
  document.body.append(d);
  const q=selector=>d.querySelector(selector);
  const buton=document.createElement('button');
  buton.id='atlasAc';buton.type='button';buton.textContent='3B ayrıntı atlası';
  buton.setAttribute('aria-haspopup','dialog');
  ogren.insertBefore(buton,ogren.querySelector('#kart'));
  const sec=q('select'),tuval=q('canvas'),liste=q('.secA'),kamera=new THREE.OrthographicCamera(-3,3,3,-3,.1,80);
  kamera.position.z=13;
  const sahne=new THREE.Scene(),isik=new THREE.DirectionalLight(0xfff4ed,2.2);
  isik.position.set(-4,6,8); sahne.add(isik,new THREE.HemisphereLight(0xffffff,0xbcc9ec,1.75));
  const vurgu=new THREE.DirectionalLight(0xc6eaff,1.8);vurgu.position.set(2,1,-4);sahne.add(vurgu);
  const isin=new THREE.Raycaster();
  let renderer,g,acik,aktif=null,baslangic=null;
  const bolgeler=seriler.map(([ad,modeller,yon,kur],i)=>{
    sec.add(new Option((i+1)+' · '+ad,String(i)));
    const hedefler=new Set();
    const bos=()=>({material:{},userData:{}});
    kur({hedef:id=>{if(id)hedefler.add(id)},oval:bos,kabuk:bos,yol:bos,cember:bos});
    return {modeller:modeller.split(' '),yon,kur,hedefler};
  });
  const seciniz=new Option('Bağımsız bir kesit seçin','');
  seciniz.disabled=true;
  sec.add(seciniz);
  function ciz(){
    if(!d.open||!renderer||!g)return;
    const w=tuval.clientWidth,h=tuval.clientHeight;
    if(!w||!h)return;
    const b=2.46/Math.min(w,h);
    kamera.left=-w*b;kamera.right=w*b;kamera.top=h*b;kamera.bottom=-h*b;
    kamera.updateProjectionMatrix();
    if(tuval.width!==Math.floor(w*renderer.getPixelRatio())||tuval.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
    renderer.render(sahne,kamera);
  }
  function temizle(){
    if(!g)return;
    sahne.remove(g.kok);
    for(const m of g.kok.children){m.geometry.dispose();m.material.dispose()}
    g=null;
  }
  function odak(id){
    aktif=g.kayit.has(id)?id:null;
    for(const m of g.kok.children){
      const secili=aktif&&m.userData.ad===aktif,soluk=aktif&&!secili;
      const mat=m.material;
      mat.opacity=soluk?m.userData.alfa*.24:m.userData.alfa;
      mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;
      mat.emissive.set(secili?0x643313:0);
    }
    for(const el of liste.children)el.setAttribute('aria-pressed',String(el.dataset.id===aktif));
    const bilgi=g.kayit.get(aktif);
    q('.bilgiA b').textContent=bilgi?.latin??seriler[sec.selectedIndex][0];
    q('.bilgiA span').textContent=bilgi?.ipucu??'Bir yapıyı seçerek komşularından ayırt et.';
    ciz();
  }
  function ilk(){g.kok.rotation.set(0,0,0);kamera.zoom=1;odak(null)}
  function goster(i,id){
    q('.alanA').hidden=false;
    q('.alanA').style.display='';
    temizle();g=cizim();
    const bolge=bolgeler[i];sec.selectedIndex=i;
    bolge.kur(g);sahne.add(g.kok);
    q('#atlasYon').textContent=(/^\d/.test(bolge.yon)?'Fotoğraf ':'')+bolge.yon;
    liste.replaceChildren();
    for(const [anahtar,k] of g.kayit){
      const b=document.createElement('button');
      b.type='button';b.dataset.id=anahtar;b.textContent=k.latin;b.lang='la';
      b.onclick=()=>odak(aktif===anahtar?null:anahtar);liste.append(b);
    }
    liste.scrollTop=0;kamera.zoom=1;odak(id);
    if(aktif)liste.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  }
  window.addEventListener('anatomi:secim',e=>{acik=e.detail});
  buton.onclick=()=>{
    const model=acik?.model??document.getElementById('model')?.value;
    const id=acik?.id?.replace(/^foto-/,'');
    const yerel=bolgeler.findIndex(b=>b.modeller.includes(model)&&b.hedefler.has(id));
    const yakin=bolgeler.findIndex(b=>b.modeller.includes(model));
    const diger=bolgeler.findIndex(b=>b.hedefler.has(id));
    if(!renderer){
      renderer=new THREE.WebGLRenderer({canvas:tuval,alpha:true,antialias:true});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    }
    d.showModal();
    const i=yakin<0 ? -1 : [yerel,diger,yakin].find(x=>x>=0);
    if(i>=0){goster(i,id);return}
    temizle();
    sec.selectedIndex=bolgeler.length;
    q('.alanA').style.display='none';
    q('#atlasYon').textContent='Bu maketin bağımsız kesiti yok.';
    q('.bilgiA b').textContent='Başka bölgeleri incelemek için yukarıdan kesit seç.';
    q('.bilgiA span').textContent=['pankreas','bobrek'].includes(model)
      ? 'Bu maketin ayrıntıları için atlası kapat, Öğren’de Tam kapsamı aç, yapıyı seç ve Detay’a dokun.'
      : 'Mevcut maketin yapıları için Öğren paneline dön.';
    sec.focus();
  };
  q('#atlasKapat').onclick=()=>d.close();
  d.addEventListener('close',()=>{temizle();baslangic=null;renderer?.renderLists.dispose()});
  sec.onchange=()=>goster(sec.selectedIndex);
  const zoom=k=>{kamera.zoom=THREE.MathUtils.clamp(kamera.zoom*k,.65,3);ciz()};
  q('#atlasAz').onclick=()=>zoom(1/1.23);q('#atlasCok').onclick=()=>zoom(1.23);q('#atlasIlk').onclick=ilk;
  tuval.onpointerdown=e=>{
    if(!g||!e.isPrimary)return;
    tuval.setPointerCapture(e.pointerId);
    baslangic={x:e.clientX,y:e.clientY,a:g.kok.rotation.x,b:g.kok.rotation.y,id:e.pointerId};
  };
  tuval.onpointermove=e=>{
    const t=baslangic;if(!t||e.pointerId!==t.id)return;
    g.kok.rotation.set(t.a+(e.clientY-t.y)*.011,t.b+(e.clientX-t.x)*.011,0,'YXZ');ciz();
  };
  tuval.onpointercancel=()=>{baslangic=null};
  tuval.onpointerup=e=>{
    const t=baslangic;if(!t||e.pointerId!==t.id)return;
    baslangic=null;
    if(Math.hypot(e.clientX-t.x,e.clientY-t.y)>5)return;
    const r=tuval.getBoundingClientRect();
    isin.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},kamera);
    const hedef=isin.intersectObjects(g.kok.children,false).find(x=>x.object.userData.ad)?.object.userData.ad;
    odak(hedef===aktif?null:hedef);
  };
  tuval.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(e.key==='Home')ilk();
    else if(e.key==='+'||e.key==='-')zoom(e.key==='+'?1.2:1/1.2);
    else {g.kok.rotation.y+=(e.key==='ArrowRight')*.16-(e.key==='ArrowLeft')*.16;
      g.kok.rotation.x+=(e.key==='ArrowDown')*.16-(e.key==='ArrowUp')*.16;ciz()}
  };
  tuval.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.1:1/1.1)};
  new ResizeObserver(ciz).observe(tuval);
}
