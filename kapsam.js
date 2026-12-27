// Öğren/Film kapsamı ile puanlı sınav farklıdır. Soru bayraklarına dokunma.
const temelEk = new Set(['conjugata-vera', 'dorsum-penis', 'sulcus-glandis', 'glottis']);
export function listelenebilir(y, tamKapsam = false) {
  if (!y) return false;
  if (y.ekAg || y.soru !== false || temelEk.has(y.id)) return true;
  // Yalnızca model boşluklarını kapatmak için oluşturulan arka yüzleri ayıkla.
  return !!tamKapsam && !/^(?:paries-|tela$|tela-pelvica$)/.test(y.id);
}

// Maket 19. Kanal boyunca ilerlerken ana ve ek yolun hedeflerini ayrı göster.
const pankreas = {
  'facies-diaphragmatica': 'Dalağın diyaframa bakan yüzü.',
  'a-splenica': 'Pankreasın üst kenarından dalağa uzanan atardamar.',
  'pars-superior-duodeni': 'Onikiparmak bağırsağının üst parçası.',
  'papilla-duodeni-minor': 'Ek kanalı izle. Küçük papilla büyük papillanın üstünde. Kabartının ağzı şematiktir.',
  'fundus-vesicae-biliaris': 'Safra kesesinin yuvarlak ve geniş ucu.',
  'collum-vesicae-biliaris': 'Safra kesesinin ductus cysticus ile devam eden dar ucu.',
  'a-gastroduodenalis': 'Mide ve onikiparmak bağırsağına giden atardamar.',
  'a-pancreaticoduodenalis-inferior': 'Pankreas başı ile duodenumun alt bölümündeki atardamar.',
  'a-mesenterica-superior': 'Üst mezenterik atardamar. Yanındaki toplardamarı da bul.',
  'v-mesenterica-superior': 'Üst mezenterik toplardamar. Pankreas boynuyla ilişkisini izle.',
  'ampulla-hepatopancreatica': 'Şematik genişleme iki kanalın birleştiği bölümü gösterir. Büyük papilla ise bağırsak duvarındaki kabartı.',
  'ductus-pancreaticus': 'Ana kanalı kuyruktan başa doğru izle.',
  'ductus-pancreaticus-accessorius': 'Ana kanaldan ayrılan kısa dalı küçük papillaya kadar izle.',
  'papilla-duodeni-major': 'İnen parçanın iç yüzünde, küçük papillanın altındaki kabartı. Kabartının ağzı şematiktir.',
};
const bobrek = {
  'medulla-renalis': 'İç bölgeyi gösteren örnek nokta. Çevredeki korteksle ve tek bir piramitle karşılaştır.',
  'papilla-renalis': 'Bir piramidin küçük kalikse doğru uzanan ucunu bul.',
  'foramina-papillaria': 'Papillanın ucundaki küçük açıklıklar. Kesit yüzeyindeki dört koyu çöküntü şematik gösterimdir.',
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
export function acikliklar(T, ag) {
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
  const bobrek = model.veri.model === 'bobrek', pankreas = model.veri.model === 'pankreas';
  // Kaynaktaki dalları ve kesit yüzlerini takip et. Yeni dallanma tahmin etme.
  const kanal = pankreas && /^ductus-pancreaticus/.test(y.id);
  const piramit = bobrek && ['medulla-renalis', 'papilla-renalis'].includes(y.id);
  if (kanal || piramit) {
    for (const ag of aglar(y.tasiyici ?? y.id)) {
      if (!ag.visible || ag.userData.ek) continue;
      const kenar = new T.EdgesGeometry(ag.geometry, kanal ? 25 : 38).applyMatrix4(ag.matrixWorld);
      const hat = new T.LineSegments(kenar, new T.LineBasicMaterial({ color: turkuaz, transparent: true, opacity: 0.68 }));
      hat.name = kanal ? 'kanal-dallari' : 'kesit-siniri';
      grup.add(hat);
    }
  }
  // Derinlik sınaması açık olduğundan arka taraftaki konum önden görünmez.
  const r = y.id === 'foramina-papillaria' ? 0.176 : model.veri.yaricap * 0.021;
  const p = merkez.clone().addScaledVector(bakis, r * 0.28);
  for (let i = 0; i < 4; i++) {
    const yay = parca('odak', new T.TorusGeometry(r, r * 0.058, 8, 22, 1.1), p, bakis, i % 2 ? altin : turkuaz);
    yay.rotateZ(i * Math.PI / 2 + 0.235);
  }
  return grup;
}

// Başlangıç JSON'u yalnız eski GLB'yi tanır. Ekler gerçekten yüklendikten
// sonra birden çok parçadan oluşan kayıtları bileşen bazında değerlendir.
const eksikParcalari = {
  kadinpelvis: { 'dış genital yapılar': ['labium-majus-pudendi','labium-minus-pudendi','clitoris','vestibulum-vaginae','ostium-vaginae','ostium-urethrae-externum'] },
  erkekpelvis: { 'scrotum ve septum scroti': ['scrotum','septum-scroti'] },
  govdekas: { 'glandula mammaria': ['glandula-mammaria'], 'papilla ve areola mammae': ['papilla-mammaria','areola-mammae'] },
  retroperiton: { 'a./v. iliaca interna': ['a-iliaca-interna','v-iliaca-interna'], 'a./v. iliaca externa': ['a-iliaca-externa','v-iliaca-externa'] },
  kemikpelvis: { 'm. levator ani': ['m-pubococcygeus','m-iliococcygeus','m-puborectalis'] },
};

export function maketDurumu(veri, parcalar) {
  const varMi = id => Object.values(parcalar.get(id) ?? {}).some(liste => liste.length);
  const ekler = veri.yapilar.filter(y => y.ekAg && varMi(y.id));
  const sematik = ekler.filter(y => y.sematik || !y.ek);
  const kaynak = ekler.filter(y => !sematik.includes(y));
  const eksik = (veri.eksik ?? []).flatMap(e => {
    const ids = eksikParcalari[veri.model]?.[e.latince];
    if (!ids) {
      if (veri.model === 'perine' && e.latince === 'kadın dış genital yapıları')
        return [{ ...e, neden: 'Bu görünüm erkek perinesine ait. Kadın pelvisindeki şematik ekleri incele.' }];
      return [e];
    }
    return ids.filter(id => !varMi(id)).map(id => ({
      latince: id.replaceAll('-', ' '), neden: 'Bu makette ayrı bir 3B parça yüklenmedi.'
    }));
  });
  return { eksik, kaynak, sematik };
}
