import { karistir } from './sinav.js';

// Maket üzerinde geniş yüzey, belirgin dış hat veya kolay ayırt edilen açıklık.
// Bu seçki çalışma önerisidir. Aynı isim farklı makette farklı görünebilir.
const secim = {
  bobrek: 'cortex-renalis pyramis-renalis pelvis-renalis ureter a-renalis v-renalis',
  girtlak: 'os-hyoideum cartilago-thyroidea cartilago-cricoidea trachea cartilago-epiglottica',
  bas: 'mandibula palatum-durum lingua cerebellum nasus',
  kadinpelvis: 'corpus-uteri vagina vesica-urinaria rectum colon-sigmoideum os-sacrum vertebra-lumbalis aorta-abdominalis v-cava-inferior',
  erkekpelvis: 'vesica-urinaria prostata testis rectum glans-penis scrotum corpus-cavernosum-penis corpus-spongiosum-penis',
  perine: 'os-sacrum os-coccygis anus m-sphincter-ani-externus',
  akciger: 'cor diaphragma trachea arcus-aortae v-cava-superior pars-thoracica-aortae oesophagus',
  pankreas: 'caput-pancreatis corpus-pancreatis cauda-pancreatis vesica-biliaris splen pars-descendens-duodeni',
  govdekas: 'm-pectoralis-major m-rectus-abdominis linea-alba umbilicus papilla-mammaria glandula-mammaria sternum',
  kafatabani: 'foramen-magnum os-occipitale os-sphenoidale os-temporale',
  kalp: 'apex-cordis arcus-aortae truncus-pulmonalis v-cava-superior ventriculus-sinister ventriculus-dexter',
  retroperiton: 'ren-dexter ren-sinister aorta-abdominalis v-cava-inferior ureter bifurcatio-aortae',
  kemikpelvis: 'acetabulum foramen-obturatum symphysis-pubica crista-iliaca',
  karaciger: 'lobus-hepatis-dexter lobus-hepatis-sinister vesica-biliaris',
  mide: 'fundus-gastricus corpus-gastricum curvatura-major curvatura-minor pylorus',
};
export function belirgin(model, id) {
  return secim[model]?.split(' ').includes(id.replace(/^foto-/, '')) ?? false;
}

// Her turda her maketten bir soru al. Aynı yapı başka makette de varsa sona bırak.
export function ilkBakis(adaylar, adet, tohum) {
  const gruplar = new Map();
  for (const a of karistir(adaylar, tohum)) {
    if (a.yapi.fotograf || !belirgin(a.model, a.yapi.id)) continue;
    if (!gruplar.has(a.model)) gruplar.set(a.model, []);
    gruplar.get(a.model).push(a);
  }
  const secilen = [], tekrar = [], ids = new Set();
  while (gruplar.size) {
    for (const [model, grup] of gruplar) {
      const i = grup.findIndex(a => !ids.has(a.yapi.id));
      if (i < 0) {
        tekrar.push(...grup);
        gruplar.delete(model);
      } else {
        const [a] = grup.splice(i, 1);
        ids.add(a.yapi.id);
        secilen.push(a);
      }
    }
  }
  const tum = secilen.concat(tekrar);
  return adet === 'hepsi' ? tum : tum.slice(0, Number(adet));
}
