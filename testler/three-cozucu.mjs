// Testlerde çıplak 'three' adını depodaki kopyaya yönlendirir (node_modules gerekmez).
import { register } from 'node:module';
const hedef = new URL('../kutuphane/three/three.module.js', import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export const resolve = (ad, b, sonraki) => ad === 'three' ? { url: ${JSON.stringify(hedef)}, shortCircuit: true } : sonraki(ad, b);`)}`);
