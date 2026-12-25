// isik.js: stüdyo. Kodla kurulan yumuşak kutu ortamı (PMREM), tek gölgeli ana ışık, temas gölgesi.
// Işıklar kamerayla birlikte döner: maket elde çevriliyormuş gibi, hangi yüzden bakılırsa bakılsın aydınlık.
import * as THREE from 'three';

function ortam(renderer) {
  const s = new THREE.Scene();
  const oda = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 v; void main(){ float y = normalize(v).y;
      float a = mix(0.19, 0.34, smoothstep(-0.7, 0.0, y)); a = mix(a, 0.55, smoothstep(0.0, 0.9, y));
      gl_FragColor = vec4(vec3(a) * vec3(1.0, 0.99, 0.975), 1.0); }`,
  }));
  s.add(oda);
  const kutu = (x, y, z, en, boy, guc, renk = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(en, boy),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(renk).multiplyScalar(guc), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  kutu(-7, 8, 8, 7, 7, 3.2);              // büyük kutu: sol üst ön
  kutu(11, 2, 3, 2, 11, 2.2, 0xeaf0ff);   // dar şerit: sağ
  kutu(2, 11, -3, 10, 4, 1.6);            // tavan
  kutu(-6, 3, -10, 6, 8, 1.4, 0xfff0e2);  // arka kenar ışığı
  const pmrem = new THREE.PMREMGenerator(renderer);
  const doku = pmrem.fromScene(s, 0.02, 0.1, 100).texture;
  pmrem.dispose();
  return doku;
}

function lekeDokusu() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(40,32,28,0.55)'); g.addColorStop(0.5, 'rgba(40,32,28,0.22)'); g.addColorStop(1, 'rgba(40,32,28,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function isikKur(renderer, sahne) {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  sahne.environment = ortam(renderer);
  sahne.environmentIntensity = 0.85;

  const ana = new THREE.DirectionalLight(0xfff4e8, 2.1);
  ana.castShadow = true;
  ana.shadow.mapSize.set(2048, 2048);
  ana.shadow.radius = 5;
  ana.shadow.intensity = 0.7;
  ana.shadow.bias = -0.0004;
  const dolgu = new THREE.DirectionalLight(0xdfe8ff, 0.45);
  sahne.add(ana, ana.target, dolgu, dolgu.target);

  const zemin = new THREE.Group();
  const leke = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: lekeDokusu(), transparent: true, depthWrite: false, toneMapped: false }));
  leke.rotation.x = -Math.PI / 2;
  zemin.add(leke);
  sahne.add(zemin);

  const merkez = new THREE.Vector3(), q = new THREE.Quaternion(), v = new THREE.Vector3(), e = new THREE.Euler();
  let R = 8;
  const sonGolge = new THREE.Vector3(), yon = new THREE.Vector3();
  return {
    /** Koyu zeminde kahverengi leke parlar; siyaha döner. */
    tema(koyu) { leke.material.color.set(koyu ? 0x000000 : 0xffffff); leke.material.opacity = 1; },
    /** Model değişince: gölge kutusu ve zemin modele sıkı oturur. */
    sigdir(kutu) {
      kutu.getCenter(merkez);
      sonGolge.set(0, 0, 0);
      const boy = kutu.getSize(v);
      R = boy.length() / 2;
      const k = ana.shadow.camera;
      k.left = k.bottom = -R * 1.1; k.right = k.top = R * 1.1; k.near = R * 0.5; k.far = R * 7;
      k.updateProjectionMatrix();
      ana.shadow.normalBias = R * 0.006;
      zemin.position.set(merkez.x, kutu.min.y - R * 0.05, merkez.z);
      leke.scale.set(boy.x * 1.35, Math.max(boy.z * 1.6, boy.x * 0.5), 1);
    },
    /** Kamera her oynadığında: ışık düzeneği kamerayı izler. */
    izle(kamera, zeminli = true) {
      q.copy(kamera.quaternion);
      ana.position.copy(v.set(-0.45, 0.62, 0.64).normalize().applyQuaternion(q).multiplyScalar(R * 3.5)).add(merkez);
      ana.target.position.copy(merkez); ana.target.updateMatrixWorld();
      dolgu.position.copy(v.set(0.8, -0.1, 0.5).normalize().applyQuaternion(q).multiplyScalar(R * 3)).add(merkez);
      dolgu.target.position.copy(merkez); dolgu.target.updateMatrixWorld();
      e.setFromQuaternion(q, 'YXZ');
      sahne.environmentRotation.set(0, e.y, 0);
      zemin.visible = zeminli && kamera.position.y > zemin.position.y + R * 0.1;   // alttan bakışta zemin yok
      // gölge haritası ışık 4 dereceden fazla dönünce yenilenir: döndürürken kare süresi yarıya yakın iner
      yon.copy(ana.position).sub(merkez).normalize();
      if (yon.dot(sonGolge) < 0.9976) { sonGolge.copy(yon); renderer.shadowMap.needsUpdate = true; }
    },
  };
}
