// Öğren/Film kapsamı ile puanlı sınav farklıdır. Soru bayraklarına dokunma.
const temelEk = new Set(['conjugata-vera', 'dorsum-penis', 'sulcus-glandis', 'glottis']);
export function listelenebilir(y, tamKapsam = false) {
  if (!y) return false;
  if (y.soru !== false || temelEk.has(y.id)) return true;
  // Yalnızca model boşluklarını kapatmak için oluşturulan arka yüzleri ayıkla.
  return !!tamKapsam && !/^(?:paries-|tela$|tela-pelvica$)/.test(y.id);
}

// Maket 19. Kanal boyunca ilerlerken ana ve ek yolun hedeflerini ayrı göster.
const pankreas = {
  'facies-diaphragmatica': 'Dalağın diyaframa bakan yüzü.',
  'a-splenica': 'Pankreasın üst kenarından dalağa uzanan atardamar.',
  'pars-superior-duodeni': 'Onikiparmak bağırsağının üst parçası.',
  'papilla-duodeni-minor': 'Ek kanalı izle. Küçük papilla büyük papillanın üstünde. Detay kipindeki ağız şematiktir.',
  'fundus-vesicae-biliaris': 'Safra kesesinin yuvarlak ve geniş ucu.',
  'collum-vesicae-biliaris': 'Safra kesesinin ductus cysticus ile devam eden dar ucu.',
  'a-gastroduodenalis': 'Mide ve onikiparmak bağırsağına giden atardamar.',
  'a-pancreaticoduodenalis-inferior': 'Pankreas başı ile duodenumun alt bölümündeki atardamar.',
  'a-mesenterica-superior': 'Üst mezenterik atardamar. Yanındaki toplardamarı da bul.',
  'v-mesenterica-superior': 'Üst mezenterik toplardamar. Pankreas boynuyla ilişkisini izle.',
  'ampulla-hepatopancreatica': 'Detay kipindeki şematik kesit iki kanalın birleştiği bölümü gösterir. Büyük papilla ise bağırsak duvarındaki kabartı.',
  'ductus-pancreaticus': 'Ana kanalı kuyruktan başa doğru izle.',
  'ductus-pancreaticus-accessorius': 'Ana kanaldan ayrılan kısa dalı küçük papillaya kadar izle.',
  'papilla-duodeni-major': 'İnen parçanın iç yüzünde, küçük papillanın altındaki kabartı. Detay kipindeki ağız şematiktir.',
};
const bobrek = {
  'medulla-renalis': 'İç bölgeyi gösteren örnek nokta. Çevredeki korteksle ve tek bir piramitle karşılaştır.',
  'papilla-renalis': 'Bir piramidin küçük kalikse doğru uzanan ucunu bul.',
  'foramina-papillaria': 'Papillanın ucundaki küçük açıklıklar. Detay kipinde açıklıkların kenarları şematik olarak yükseltilir.',
  'columnae-renales': 'Komşu piramitler arasına uzanan korteks bölümlerini izle.',
};
export function ayrinti(model, y) {
  return (model === 'pankreas' ? pankreas[y.id] : model === 'bobrek' ? bobrek[y.id] : '') ||
    y.kural || (y.es?.length ? 'Diğer adlar · ' + y.es.join(', ') : '');
}
export function filmDuraklari(veri, temel, tamKapsam) {
  if (!tamKapsam) return temel;
  const ek = veri.yapilar.filter((y) => listelenebilir(y, true) && y.yildiz);
  const sirali = new Map(temel);
  for (const y of ek) {
    if (sirali.has(y.id)) continue;
    const ipucu = ayrinti(veri.model, y) || 'Makette bul · ' + (y.turkce || y.latince);
    sirali.set(y.id, ipucu);
  }
  if (veri.model !== 'pankreas') return [...sirali];
  const sira = [
    'splen', 'facies-diaphragmatica', 'a-splenica', 'cauda-pancreatis', 'corpus-pancreatis',
    'collum-pancreatis', 'caput-pancreatis', 'pars-superior-duodeni', 'pars-descendens-duodeni',
    'ductus-pancreaticus-accessorius', 'papilla-duodeni-minor', 'vesica-biliaris',
    'fundus-vesicae-biliaris', 'collum-vesicae-biliaris', 'ductus-cysticus', 'ductus-hepaticus-communis',
    'ductus-choledochus', 'ductus-pancreaticus', 'ampulla-hepatopancreatica', 'papilla-duodeni-major',
    'pars-horizontalis-duodeni', 'pars-ascendens-duodeni', 'flexura-duodenojejunalis',
    'a-gastroduodenalis', 'a-pancreaticoduodenalis-inferior', 'a-mesenterica-superior', 'v-mesenterica-superior',
  ];
  return [...new Set([...sira, ...sirali.keys()])].filter(id => sirali.has(id)).map(id => [id, sirali.get(id)]);
}

// Öğren katmanı. Orijinal ağlara, soru hedeflerine ve film sahnesine eklenmez.
// Küçük deliklerin merkezlerini tek tek ağdaki bağlı üçgen gruplarından al.
function acikliklar(T, ag) {
  const { index, attributes: { position } } = ag.geometry;
  if (!index) return [];
  const bag = Array.from({ length: position.count }, (_, i) => i);
  function kok(i) {
    while (bag[i] !== i) i = bag[i];
    return i;
  }
  for (let i = 0; i < index.count; i += 3) {
    const a = kok(index.getX(i));
    bag[kok(index.getX(i + 1))] = a;
    bag[kok(index.getX(i + 2))] = a;
  }
  const kutular = new Map(), p = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    const k = kok(i);
    if (!kutular.has(k)) kutular.set(k, new T.Box3());
    kutular.get(k).expandByPoint(p.fromBufferAttribute(position, i).applyMatrix4(ag.matrixWorld));
  }
  return [...kutular.values()];
}

export function odakKatmani(T, model, y, aglar) {
  const grup = new T.Group();
  grup.name = 'ogren-odak-' + y.id;
  const v = (...deger) => new T.Vector3(...deger);
  const merkez = v(...y.yildiz.nokta);
  const bakis = v(...(y.yildiz.kamera ?? [0, 0, 1])).normalize();
  const normal = v(...(y.yildiz.normal ?? bakis.toArray())).normalize();
  if (normal.lengthSq() < 0.1) normal.copy(bakis);
  model.kok.updateMatrixWorld(true);
  function parca(ad, geometri, konum, yon, renk, opaklik = 1) {
    const malzeme = new T.MeshBasicMaterial({ color: renk, side: T.DoubleSide,
      transparent: opaklik < 1, opacity: opaklik, depthWrite: opaklik === 1 });
    const ag = new T.Mesh(geometri, malzeme);
    ag.name = ad;
    ag.position.copy(konum);
    ag.quaternion.setFromUnitVectors(v(0, 0, 1), yon);
    grup.add(ag);
    return ag;
  }
  const altin = 0xffce64, turkuaz = 0x63f3e2;
  function agiz(p, n, r, h) {
    // Açık kovan, iç yüz ve kenar. Yönü yerel yüzey normali belirler.
    parca('kanal-ici', new T.CylinderGeometry(r, r * 1.2, h, 32, 1, true).rotateX(Math.PI / 2),
      p.clone().addScaledVector(n, h / 2), n, 0xa15b39);
    const uc = p.clone().addScaledVector(n, h);
    parca('aciklik-kenari', new T.TorusGeometry(r, r * 0.2, 10, 36), uc, n, altin);
    parca('aciklik-derinligi', new T.CircleGeometry(r * 1.1, 32), p.clone().addScaledVector(n, h * 0.35), n, 0x382230);
  }
  const bobrek = model.veri.model === 'bobrek', pankreas = model.veri.model === 'pankreas';
  if (bobrek && y.id === 'foramina-papillaria') {
    for (const ag of aglar(y.id)) for (const kutu of acikliklar(T, ag)) {
      const r = kutu.getSize(v()).x / 2;
      if (r <= 0) continue;
      const p = kutu.getCenter(v());
      p.addScaledVector(normal, r);
      agiz(p, normal, r * 0.38, r * 0.65);
    }
    if (grup.children.length) return grup;
  }
  if (pankreas && y.id === 'ampulla-hepatopancreatica') {
    const hedef = model.veri.yapilar.find(a => a.id === 'papilla-duodeni-major')?.yildiz;
    if (hedef) {
      const eksen = v(...hedef.nokta).sub(merkez);
      const boy = eksen.length();
      eksen.normalize();
      const kesit = new T.LatheGeometry([[0.095, -0.24], [0.15, -0.15], [0.19, 0], [0.16, 0.18], [0.095, 0.38], [0.08, 0.8]]
        .map(([r, t]) => new T.Vector2(r, t * boy)), 40, 0.52, 5.24).rotateX(Math.PI / 2);
      parca('ampulla-acik-kesit', kesit, merkez, eksen, altin, 0.72);
      parca('ampulla-ic-yol', new T.CylinderGeometry(0.05, 0.065, boy, 24, 1, true).rotateX(Math.PI / 2),
        merkez.clone().addScaledVector(eksen, boy * 0.36), eksen, turkuaz);
    }
  }
  if (pankreas && /^papilla-duodeni-/.test(y.id)) {
    agiz(merkez, normal, y.id.endsWith('major') ? 0.105 : 0.075, 0.105);
  }
  // Kaynaktaki dalları ve kesit yüzlerini takip et. Yeni dallanma tahmin etme.
  const kanal = pankreas && /^ductus-pancreaticus/.test(y.id);
  const piramit = bobrek && ['medulla-renalis', 'papilla-renalis'].includes(y.id);
  if (kanal || piramit) {
    for (const ag of aglar(y.tasiyici ?? y.id)) {
      if (!ag.visible) continue;
      if (piramit) {
        // Yalnız örnek noktanın ön yüzündeki gerçek üçgenleri çok az kaldır.
        const g = ag.geometry, noktalar = [], abc = [v(), v(), v()];
        const n = g.index?.count ?? g.attributes.position.count;
        const cap = y.id === 'medulla-renalis' ? 0.88 : 0.42;
        const orta = v();
        for (let i = 0; i < n; i += 3) {
          abc.forEach((p, k) => p.fromBufferAttribute(g.attributes.position, g.index?.getX(i+k) ?? i+k)
            .applyMatrix4(ag.matrixWorld));
          orta.copy(abc[0]).add(abc[1]).add(abc[2]).multiplyScalar(1 / 3);
          if (orta.distanceTo(merkez) > cap || Math.abs(orta.sub(merkez).dot(normal)) > 0.07) continue;
          for (const p of abc) noktalar.push(p.x, p.y, p.z);
        }
        if (noktalar.length) {
          const yuz = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(noktalar, 3));
          parca('kesit-yuzeyi', yuz, normal.clone().multiplyScalar(0.018), v(0, 0, 1), altin, 0.42);
        }
      }
      const kenar = new T.EdgesGeometry(ag.geometry, kanal ? 25 : 38).applyMatrix4(ag.matrixWorld);
      const hat = new T.LineSegments(kenar, new T.LineBasicMaterial({ color: turkuaz, transparent: true, opacity: 0.68 }));
      hat.name = kanal ? 'kanal-dallari' : 'kesit-siniri';
      grup.add(hat);
    }
  }
  // Derinlik sınaması açık olduğundan arka taraftaki konum önden görünmez.
  const r = model.veri.yaricap * 0.021;
  const p = merkez.clone().addScaledVector(bakis, r * 0.28);
  for (let i = 0; i < 4; i++) {
    const yay = parca('odak', new T.TorusGeometry(r, r * 0.058, 8, 22, 1.1), p, bakis, i % 2 ? altin : turkuaz);
    yay.rotateZ(i * Math.PI / 2 + 0.235);
  }
  return grup;
}
