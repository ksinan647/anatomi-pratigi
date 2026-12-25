// foto.js: maket fotoğrafı üstünde yıldızlı soru (ayar.js ile açılır). three bilmez; kaydırma, yakınlaşma ve işaret burada.
const SVG = 'http://www.w3.org/2000/svg';
const sinirla = (v, a, b) => Math.min(b, Math.max(a, v));
export const EN_YAKIN = 8;

/** Fotoğrafın görünür alana sığdığı ölçek. */
export const sigdir = (resim, alan) => Math.min(alan.en / resim.en, alan.boy / resim.boy);

/** (x, y) noktasını alanın ortasına getirir; fotoğraf alandan büyükse kenarda boşluk bırakmaz, küçükse ortalar. */
export function konumla({ resim, alan, olcek, x, y }) {
  const eksen = (oran, resimBoy, alanBoy) => {
    const b = resimBoy * olcek;
    return b <= alanBoy ? (alanBoy - b) / 2 : sinirla(alanBoy / 2 - oran * b, alanBoy - b, 0);
  };
  return { sol: eksen(x, resim.en, alan.en), ust: eksen(y, resim.boy, alan.boy) };
}

export function fotoKur({ kok, resimAl }) {
  const img = document.createElement('img');
  img.alt = ''; img.draggable = false;
  const katman = document.createElementNS(SVG, 'svg');
  katman.setAttribute('aria-hidden', 'true');
  kok.replaceChildren(img, katman);
  let f = null, resim = null, olcek = 1, orta = { x: 0.5, y: 0.5 }, sira = 0;
  const parmak = new Map();

  // üstteki başlık ve alttaki araç çubuğu fotoğrafın üstüne binmesin
  const alan = () => ({ en: kok.clientWidth, boy: Math.max(80, kok.clientHeight - 128) });
  const sig = () => sigdir(resim, alan());

  function ciz() {
    if (!f || !resim) return;
    const a = alan(), k = konumla({ resim, alan: a, olcek, ...orta });
    const sol = k.sol, ust = k.ust + 64, en = resim.en * olcek, boy = resim.boy * olcek;
    img.style.width = `${en}px`; img.style.height = `${boy}px`;
    img.style.transform = `translate(${sol}px, ${ust}px)`;
    const X = sol + f.x * en, Y = ust + f.y * boy;
    const parca = (ad, o) => { const e = document.createElementNS(SVG, ad); for (const [n, v] of Object.entries(o)) e.setAttribute(n, v); return e; };
    const icerik = [];
    let ux, uy;                        // çizginin yapıdaki ucu
    const yonX = X > a.en * 0.75 ? -1 : 1, yonY = Y < 130 ? 1 : -1;
    if (f.halka) {
      const [rx, ry] = [f.halka[0] * en, f.halka[1] * boy];
      icerik.push(parca('ellipse', { cx: X, cy: Y, rx, ry, class: 'halkaDis' }), parca('ellipse', { cx: X, cy: Y, rx, ry, class: 'halka' }));
      ux = X + yonX * rx * Math.SQRT1_2; uy = Y + yonY * ry * Math.SQRT1_2;
    } else { ux = X; uy = Y; }
    const yx = ux + yonX * 34, yy = uy + yonY * 34;
    icerik.push(parca('line', { x1: ux, y1: uy, x2: yx, y2: yy, class: 'cizgiDis' }), parca('line', { x1: ux, y1: uy, x2: yx, y2: yy, class: 'cizgi' }));
    if (!f.halka) icerik.push(parca('circle', { cx: ux, cy: uy, r: 4.5, class: 'uc' }));
    const nokta = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 6.4 : 15, t = -Math.PI / 2 + (i * Math.PI) / 5; return `${(yx + r * Math.cos(t)).toFixed(1)},${(yy + r * Math.sin(t)).toFixed(1)}`; });
    icerik.push(parca('polygon', { points: nokta.join(' '), class: 'yildiz' }));
    katman.replaceChildren(...icerik);
  }
  function odakla() { if (!f || !resim) return; olcek = sig() * f.yakin; orta = { x: f.x, y: f.y }; ciz(); }
  function yaklas(carpan) { if (!f || !resim) return; const s = sig(); olcek = sinirla(olcek * carpan, s, s * EN_YAKIN); ciz(); }
  function kaydir(dx, dy) {
    if (!resim) return;
    const a = alan(), sinir = (o, b, g) => { const yari = g / 2 / (b * olcek); return yari >= 0.5 ? 0.5 : sinirla(o, yari, 1 - yari); };
    orta = { x: sinir(orta.x - dx / (resim.en * olcek), resim.en, a.en), y: sinir(orta.y - dy / (resim.boy * olcek), resim.boy, a.boy) };
    ciz();
  }

  kok.addEventListener('pointerdown', (e) => { kok.setPointerCapture(e.pointerId); parmak.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  kok.addEventListener('pointermove', (e) => {
    const p = parmak.get(e.pointerId);
    if (!p) return;
    const oncekiler = [...parmak.values()].map((v) => ({ ...v }));
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (parmak.size === 2) {
      const ara = ([m, n]) => Math.hypot(m.x - n.x, m.y - n.y) || 1;
      yaklas(ara([...parmak.values()]) / ara(oncekiler));
    }
    kaydir(dx / parmak.size, dy / parmak.size);
  });
  for (const ad of ['pointerup', 'pointercancel']) kok.addEventListener(ad, (e) => parmak.delete(e.pointerId));
  kok.addEventListener('wheel', (e) => { e.preventDefault(); yaklas(Math.exp(-e.deltaY * 0.0022)); }, { passive: false });
  kok.addEventListener('keydown', (e) => {
    const yon = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
    if (yon) kaydir(...yon); else if (e.key === '+' || e.key === '=') yaklas(1.25); else if (e.key === '-') yaklas(0.8); else return;
    e.preventDefault();
  });
  new ResizeObserver(() => { if (f && resim) odakla(); }).observe(kok);

  return {
    /** yapi: foto.json sorusu, bilgi: resimler[ad]. Daha yeni bir istek geldiyse false döner. */
    async ac(yapi, bilgi) {
      const no = ++sira, adres = await resimAl(bilgi.dosya);
      if (no !== sira) return false;
      if (img.src !== adres) { img.src = adres; await img.decode(); if (no !== sira) return false; }
      f = yapi.fotograf; f.id = yapi.id; resim = bilgi;
      kok.hidden = false; document.body.classList.add('fotoAcik');
      odakla();
      return true;
    },
    kapat() { sira++; f = null; kok.hidden = true; document.body.classList.remove('fotoAcik'); parmak.clear(); },
    odakla, yaklas,
    get acik() { return !!f; },
    get id() { return f?.id ?? null; },
  };
}
