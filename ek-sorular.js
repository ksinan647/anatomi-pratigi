// Yalnız sınav için. GLB yüklemeden karma sınav kurabilmek için yüzey hedefleri burada tutulur.
const hedefler = {
  bobrek: [
    {"id":"papilla-renalis","latince":"papilla renalis","turkce":"böbrek papillası","es":["papillae renales"],"sematik":false,"yildiz":{"gorunum":"kesit","nokta":[1.3319659,2.9770151,0.3243766],"kamera":[-0.09,0.04,0.995],"gizle":[]}},
    {"id":"foramina-papillaria","latince":"foramina papillaria","turkce":"papilla delikleri","es":["foramen papillare","area cribrosa"],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[1.7946282,-1.6719078,0.3436836],"kamera":[0,0,1],"gizle":[]}},
  ],
  girtlak: [
    {"id":"glottis","latince":"glottis","turkce":"ses telleri ve aralarındaki açıklık","es":[],"sematik":true,"yildiz":{"gorunum":"butun","nokta":[0.2777091,0.2961938,-0.22],"kamera":[0,0.981,0.196],"gizle":["cartilago-epiglottica"]}},
  ],
  bas: [
    {"id":"nares","latince":"nares","turkce":"dış burun delikleri","es":["naris"],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[-0.4928616,-2.2891645,10.6342546],"kamera":[0.36,-0.89,0.28],"gizle":[]}},
  ],
  kadinpelvis: [
    {"id":"os-ilium","latince":"os ilium","turkce":"kalça kemiğinin üst bölümü","es":[],"sematik":false,"yildiz":{"gorunum":"kesit","nokta":[-10.2299995,2.868,1.864],"kamera":[0.9578262852211513,0.2873478855663454,0],"gizle":["discus-intervertebralis"]}},
    {"id":"crista-iliaca","latince":"crista iliaca","turkce":"kalça kemiğinin üst kenarı","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[-9.8269997,6.5320001,-0.228],"kamera":[0.7715167498104595,0.6172133998483676,0.1543033499620919],"gizle":[]}},
    {"id":"os-ischii","latince":"os ischii","turkce":"oturak kemiği","es":[],"sematik":false,"yildiz":{"gorunum":"kesit","nokta":[-5.381,-10.0380001,-2.131],"kamera":[0.8687444855261388,-0.4778094670393764,0.1303116728289208],"gizle":[]}},
    {"id":"lig-umbilicale-medianum","latince":"lig. umbilicale medianum","turkce":"mesane tepesinden göbeğe uzanan orta bağ","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[1.4017797,-6.1200037,10.8737278],"kamera":[1,0,0],"gizle":[]}},
    {"id":"lig-anococcygeum","latince":"lig. anococcygeum","turkce":"anüs ile koksiks arasındaki bağ","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[1.272765,-10.5512133,-4.6295524],"kamera":[1,0,0],"gizle":["tela-pelvica"]}},
    {"id":"fascia-rectovaginalis","latince":"fascia rectovaginalis","turkce":"vajina ile rektum arasındaki bağ dokusu","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[1.3968515,-10.4766989,-0.3693838],"kamera":[1,0,0],"gizle":[]}},
    {"id":"mons-pubis","latince":"mons pubis","turkce":"pubis önündeki yağ kabartısı","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[0.276197,-11.4184303,7.2688818],"kamera":[1,0,0],"gizle":["tela-subcutanea","tela-pelvica"]}},
    {"id":"labium-majus-pudendi","latince":"labium majus pudendi","turkce":"büyük dudak","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[-0.0634762,-13.6595488,2.708391],"kamera":[0.5715476066494083,-0.8164965809277261,0.08164965809277262],"gizle":["labium-minus-pudendi"]}},
    {"id":"bulbus-vestibuli","latince":"bulbus vestibuli","turkce":"vajina girişinin yanındaki erektil doku","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[-0.5503166,-13.1322546,1.2993737],"kamera":[-0.21403654411072048,-0.9728933823214567,-0.0875604044089311],"gizle":["labium-majus-pudendi"]}},
    {"id":"glandula-vestibularis-major","latince":"glandula vestibularis major","turkce":"büyük vestibüler bez (Bartholin)","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[0.2072373,-13.6497984,0.4420555],"kamera":[-0.21403654411072048,-0.9728933823214567,-0.0875604044089311],"gizle":["labium-majus-pudendi"]}},
    {"id":"labium-minus-pudendi","latince":"labium minus pudendi","turkce":"küçük dudak","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[0.7989585,-14.061224,2.4323239],"kamera":[0.8944271909999159,-0.4472135954999579,0],"gizle":[]}},
    {"id":"clitoris","latince":"clitoris","turkce":"klitoris","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[1.3413332,-12.7380829,5.3527145],"kamera":[1,0,0],"gizle":["tela-subcutanea"]}},
    {"id":"ostium-vaginae","latince":"ostium vaginae","turkce":"vajina açıklığı","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[0.7180712,-13.4514322,1.3114398],"kamera":[-0.21403654411072048,-0.9728933823214567,-0.0875604044089311],"gizle":["labium-minus-pudendi","vestibulum-vaginae"]}},
    {"id":"ostium-urethrae-externum","latince":"ostium urethrae externum","turkce":"üretranın dış açıklığı","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[1.0791104,-13.4553585,3.2573318],"kamera":[-0.21403654411072048,-0.9728933823214567,-0.0875604044089311],"gizle":[]}},
    {"id":"vestibulum-vaginae","latince":"vestibulum vaginae","turkce":"vajina girişinin yan mukozası","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[0.6361266,-13.6312265,2.3862917],"kamera":[-0.21403654411072048,-0.9728933823214567,-0.0875604044089311],"gizle":["labium-minus-pudendi"]}},
  ],
  erkekpelvis: [
    {"id":"scrotum","latince":"scrotum","turkce":"erbezi torbası (açılmış)","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[-0.0253724,-14.6754254,4.6797143],"kamera":[-0.6716888918327106,-0.5926666692641563,0.44450000194811734],"gizle":[]}},
    {"id":"septum-scroti","latince":"septum scroti","turkce":"torbanın orta bölmesi (kısmi kesit)","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[2.3620908,-12.4355831,3.8964136],"kamera":[1,0,0],"gizle":[]}},
    {"id":"plexus-pampiniformis","latince":"plexus pampiniformis","turkce":"testis toplardamar ağı","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[0.7890841,-10.4141531,4.2104712],"kamera":[1,0,0],"gizle":[]}},
  ],
  perine: [
    {"id":"lig-anococcygeum","latince":"lig. anococcygeum","turkce":"anüs ile koksiks arasındaki bağ","es":[],"sematik":true,"yildiz":{"gorunum":"butun","nokta":[0.0014554,-6.3539632,-5.1066556],"kamera":[0,-0.4472135954999579,-0.8944271909999159],"gizle":[]}},
  ],
  akciger: [
    {"id":"mediastinum","latince":"mediastinum","turkce":"iki plevra kesesi arasındaki bölge","es":[],"sematik":true,"yildiz":{"gorunum":"kesit","nokta":[-2.4941686,12.9299998,-0.3768355],"kamera":[0.86,0.4,-0.27],"gizle":["lobus-superior-sinister","trachea"]}},
  ],
  pankreas: [
    {"id":"ampulla-hepatopancreatica","latince":"ampulla hepatopancreatica","turkce":"safra-pankreas ampullası","es":["ampulla of Vater","ampulla Vateri"],"sematik":true,"yildiz":{"gorunum":"butun","nokta":[-6.318,-2.76,1.0478403],"kamera":[0,0,1],"gizle":[]}},
  ],
  govdekas: [
    {"id":"glandula-mammaria","latince":"glandula mammaria","turkce":"meme bezi","es":["glandula mammae","corpus mammae"],"sematik":false,"yildiz":{"gorunum":"butun","nokta":[-6.55,7.18,14.7982713],"kamera":[0,0,1],"gizle":[]}},
    {"id":"areola-mammae","latince":"areola mammae","turkce":"meme başı çevresi","es":[],"sematik":false,"yildiz":{"gorunum":"butun","nokta":[-7.3,7.5,15.9196445],"kamera":[0,0,1],"gizle":[]}},
    {"id":"papilla-mammaria","latince":"papilla mammaria","turkce":"meme başı","es":["papilla mammae"],"sematik":false,"yildiz":{"gorunum":"butun","nokta":[-8,7.4,16.2867588],"kamera":[0,0,1],"gizle":[]}},
    {"id":"glandulae-areolares","latince":"tubercula areolae","turkce":"areola kabartıları","es":["glandulae areolares","glandula areolaris"],"sematik":false,"yildiz":{"gorunum":"butun","nokta":[-7.52,7.1365,16.0429671],"kamera":[0,0,1],"gizle":[]}},
  ],
  retroperiton: [
    {"id":"a-iliaca-externa","latince":"a. iliaca externa","turkce":"dış kalça atardamarı","es":[],"sematik":false,"yildiz":{"gorunum":"butun","nokta":[-5.7620001,-15.7620001,-0.014],"kamera":[-0.23809523809523808,-0.19047619047619047,0.9523809523809523],"gizle":[]}},
    {"id":"v-iliaca-externa","latince":"v. iliaca externa","turkce":"dış kalça toplardamarı","es":[],"sematik":false,"yildiz":{"gorunum":"butun","nokta":[-4.822,-15.7919998,-0.537],"kamera":[0.40370517361463093,-0.17942452160650266,0.8971226080325132],"gizle":[]}},
    {"id":"a-iliaca-interna","latince":"a. iliaca interna","turkce":"iç kalça atardamarı","es":[],"sematik":false,"yildiz":{"gorunum":"butun","nokta":[-3.4849999,-12.0200005,-3.7720001],"kamera":[-0.23809523809523808,-0.19047619047619047,0.9523809523809523],"gizle":[]}},
    {"id":"v-iliaca-interna","latince":"v. iliaca interna","turkce":"iç kalça toplardamarı","es":[],"sematik":false,"yildiz":{"gorunum":"butun","nokta":[-2.7388517,-12.3255104,-3.0154482],"kamera":[0.40370517361463093,-0.17942452160650266,0.8971226080325132],"gizle":[]}},
  ],
  kemikpelvis: [
    {"id":"m-pubococcygeus","latince":"m. pubococcygeus","turkce":"pubokoksigeal kas (m. levator ani)","es":[],"sematik":false,"yildiz":{"gorunum":"butun","nokta":[-2.3347211,-7.5579399,0.1580876],"kamera":[0,-0.9887155042247666,0.14980537942799493],"gizle":["m-puborectalis"]}},
    {"id":"m-iliococcygeus","latince":"m. iliococcygeus","turkce":"iliokoksigeal kas (m. levator ani)","es":[],"sematik":false,"yildiz":{"gorunum":"butun","nokta":[2.2307476,-7.2825426,-4.2130843],"kamera":[0,-0.9887155042247666,0.14980537942799493],"gizle":[]}},
    {"id":"m-puborectalis","latince":"m. puborectalis","turkce":"puborektal kas (m. levator ani)","es":[],"sematik":false,"yildiz":{"gorunum":"butun","nokta":[-1.6523987,-8.8399129,-2.035364],"kamera":[0,-0.9887155042247666,0.14980537942799493],"gizle":[]}},
    {"id":"m-coccygeus","latince":"m. coccygeus","turkce":"kuyruk sokumu kası","es":[],"sematik":false,"yildiz":{"gorunum":"butun","nokta":[2.6845176,-4.8508043,-5.0317153],"kamera":[0,-0.9887155042247666,0.14980537942799493],"gizle":[]}},
    {"id":"lig-anococcygeum","latince":"lig. anococcygeum","turkce":"anüs ile koksiks arasındaki bağ","es":[],"sematik":true,"yildiz":{"gorunum":"butun","nokta":[0.0094554,-8.0959632,-5.1406556],"kamera":[0,-0.4472135954999579,-0.8944271909999159],"gizle":[]}},
  ],
};

// Öğren ve Film kayıtlarını değiştirme. Var olan etiketi ikinci kez sorma.
export function ekSoru(model, id) {
  return hedefler[model]?.find(y => y.id === id);
}

export function sinavVerisi(veri) {
  const ekler = hedefler[veri.model];
  if (!ekler) return veri;
  const havuz = new Map(veri.yapilar.map(y => [y.id, y]));
  for (const y of ekler) havuz.set(y.id, { ...y, soru: true, ekSoru: true });
  return { ...veri, yapilar: [...havuz.values()] };
}

export function agGorunur(ag, ekleriGoster) {
  return ekleriGoster ? !ag.userData.eskiDelik : !ag.userData.ek;
}
