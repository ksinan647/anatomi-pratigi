import { belirgin } from './ilk-bakis.js';
import { ekSoru } from './ek-sorular.js';
// Hoca modu: kendine ait fotoğraflarla tarayıcı içinde çalışır.
import { KARELER, kareNo } from './hoca-veri.js';
import { denetle } from './sinav.js';

const ayni = (a, b) => a.model === b.model && a.id === b.id;
export function eksikIsle(liste, detay, tarih) {
  const { model, id, latince, sonuc, cevap = '' } = detay;
  if (!model || !id || !latince) return liste;
  const eski = liste.find(x => ayni(x, detay));
  const kalan = liste.filter(x => !ayni(x, detay));
  if (sonuc === 'dogru') {
    if (!eski || eski.ilk === tarih) return liste;
    return eski.ilk ? kalan : [...kalan, { ...eski, ilk: tarih }];
  }
  return [{ model, id, latince, cevap, tarih, ilk: null, kare: detay.kare ?? eski?.kare }, ...kalan];
}

const ANAHTAR = 'anatomi:eksikler:v1';
const bugun = () => new Date().toLocaleDateString('sv-SE', { timeZone:'Europe/Istanbul' });
const $ = id => document.getElementById(id);
const eleman = (tip, yazi, sinif = '') => {
  const el = document.createElement(tip);
  el.className = sinif;
  el.textContent = yazi;
  return el;
};
const buton = (yazi, islem, sinif) => {
  const b = eleman('button', yazi, sinif);
  b.type = 'button';
  b.onclick = islem;
  return b;
};
const karistir = liste => {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const kareBul = no => KARELER.find(k => k.no === no);
const bilgi = yazi => { $('hBilgi').textContent = yazi; };
const tekrar = () => window.dispatchEvent(new Event('resize'));
const olayiYolla = (ad, detail) => window.dispatchEvent(new CustomEvent(ad, { detail }));

// Tek transaction. Başarılı sonucu ancak tarayıcı yazmayı tamamladığında bildir.
function depola(kip, satirlar) {
  return new Promise((resolve, reject) => {
    const ac = indexedDB.open('anatomi-hoca', 1);
    ac.onupgradeneeded = () => ac.result.createObjectStore('kareler');
    ac.onerror = () => reject(ac.error);
    ac.onblocked = () => reject(Error('Depo meşgul'));
    ac.onsuccess = () => {
      const db = ac.result;
      const tx = db.transaction('kareler', kip === 'oku' ? 'readonly' : 'readwrite');
      const o = tx.objectStore('kareler');
      let okuma;
      if (kip === 'oku') okuma = o.getAll();
      if (kip === 'sil') o.clear();
      if (kip === 'yaz') for (const [no, dosya] of satirlar) o.put({ no, dosya }, no);
      tx.oncomplete = () => { db.close(); resolve(okuma?.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

// Harici adreslere yönlendirme, otomatik yükleme ya da gönderme yok.
async function yerelManifest() {
  const meta = document.querySelector('meta[name="anatomi-kareler"]');
  if (!meta?.content) return [];
  const adres = new URL(meta.content, location.href);
  if (adres.origin !== location.origin) throw Error('Manifest aynı sitede olmalı.');
  const sonuc = await fetch(adres, { mode: 'same-origin', redirect:'error' });
  if (!sonuc.ok) throw Error('Kare listesi açılamadı.');
  const veri = await sonuc.json();
  const adresler = [];
  for (const [no, dosya] of Object.entries(veri)) {
    const url = new URL(dosya, adres);
    if (kareBul(+no) && url.origin === location.origin && /\.jpe?g$/i.test(url.pathname)) adresler.push([+no, url]);
  }
  return adresler;
}

async function resimAc(dosya, kare) {
  const im = new Image();
  im.src = URL.createObjectURL(dosya);
  try {
    await im.decode();
    if (Math.abs((im.naturalWidth / im.naturalHeight) / (kare.en / kare.boy) - 1) > 0.005) throw Error('Kare oranı uyuşmadı');
    return im;
  } finally { URL.revokeObjectURL(im.src); }
}

// Üstteki yıldızın kılavuz çizgisinin bittiği küçük daire hedefi gösterir.
// Kaynak koordinatları değişmez. Çizim, ekran ölçeği ve yönünü tarayıcıda uygular.
function goruntuKur(tuval) {
  let kare, im, nokta, maske, zoom, dx, dy, surukle;
  const sinirla = (v, max) => Math.max(-max, Math.min(max, v));
  function ciz() {
    if (!im || !tuval.clientWidth) return;
    const w = tuval.clientWidth, h = tuval.clientHeight, oran = Math.min(devicePixelRatio || 1, 2);
    tuval.width = Math.round(w * oran); tuval.height = Math.round(h * oran);
    const c = tuval.getContext('2d');
    c.scale(oran, oran);
    const [x, y, en, boy] = maske ? kare.kirp : [0, 0, kare.en, kare.boy];
    const [W, H] = kare.aci ? [boy, en] : [en, boy];
    const s = Math.min(w / W, h / H) * zoom;
    dx = sinirla(dx, Math.max(0,(W*s-w)/2)); dy = sinirla(dy, Math.max(0,(H*s-h)/2));
    c.translate(w/2 + dx, h/2 + dy);
    c.rotate(kare.aci * Math.PI / 180);
    c.scale(s, s);
    c.translate(-x-en/2, -y-boy/2);
    c.save();
    c.beginPath(); c.rect(x, y, en, boy); c.clip();
    if (maske) {
      // El yazısı makete taşan bölgeleri sınavda kaynağa dokunmadan dışarıda bırak.
      const sinir = {
        19: [[560,940],[683,738],[785,578],[901,529],[1010,537],[1152,595],[1210,596],
          [1192,513],[1227,456],[1302,461],[1380,588],[1444,735],[1456,829],
          [1508,918],[1504,1053],[1200,1057],[1190,1161],[1109,1177],
          [1101,1237],[1071,1285],[1054,1383],[1022,1467],[992,1591],[1055,1672],
          [1214,1642],[1286,1758],[1236,1962],[1120,2061],[963,2086],[775,2051],
          [630,1925],[625,1705],[765,1652],[793,1346],[546,1280]],
        20: [[447,292],[1597,292],[1597,1127],[1516,1325],[1325,1640],[1222,1722],[447,1722]],
        8: [[361,322],[505,296],[786,304],[786,462],[497,465],[487,617],[612,681],[564,735],[368,541]],
        10: [[312,410],[417,385],[484,286],[721,246],[832,317],[832,473],[659,485],
          [633,679],[468,679],[451,584],[344,547]],
        17: [[268,187],[753,186],[812,312],[804,454],[725,554],[623,609],[616,506],[488,445],[415,368],[269,370]]
      }[kare.no];
      if (sinir) {
        c.beginPath();
        for (const p of sinir) c.lineTo(...p);
        c.closePath(); c.clip();
      }
    }
    c.drawImage(im, 0, 0, kare.en, kare.boy);
    if (maske) {
      c.fillStyle = '#242120';
      const kapat = {
        1:[[855,443,81,145],[1031,452,49,116]],
        4:[[691,292,46,227],[266,230,101,157]],
        10:[[545,554,78,145],[677,490,177,208],[312,634,163,70]],
        17:[[404,392,114,89]]
      };
      for (const kutu of kapat[kare.no] ?? []) c.fillRect(...kutu);
    }
    c.restore();
    if (nokta) {
      const {e:X, f:Y} = c.getTransform().translate(...nokta);
      c.setTransform(oran,0,0,oran,X,Y);
      const a = X / oran < w/2 ? 24 : -24, b = Y / oran < h/2 ? 24 : -24;
      for (const [renk, kalinlik] of [['#160f06',5],['#ffe032',2]]) {
        c.lineWidth = kalinlik; c.strokeStyle = renk;
        c.beginPath(); c.moveTo(a/5,b/5); c.lineTo(a,b); c.stroke();
        c.beginPath(); c.arc(0,0,6,0,2*Math.PI); c.stroke();
      }
      c.font = 'bold 24px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.strokeStyle = '#160f06'; c.lineWidth = 3; c.strokeText('★',a,b);
      c.fillStyle = '#ffe032'; c.fillText('★',a,b);
    }
  }
  function olcek(f) {
    if (!f) { dx = dy = 0; zoom = 1; }
    else { const z = Math.min(6, Math.max(1,zoom*f)); dx *= z/zoom; dy *= z/zoom; zoom = z; }
    ciz();
  }
  $('hYakin').onclick = () => olcek(1.5);
  $('hUzak').onclick = () => olcek(1/1.5);
  $('hSigdir').onclick = () => olcek(0);
  tuval.onpointerdown = e => {
    tuval.setPointerCapture(e.pointerId);
    surukle = [e.clientX-dx,e.clientY-dy];
  };
  tuval.onpointermove = e => {
    if (!surukle || !tuval.hasPointerCapture(e.pointerId)) return;
    dx = e.clientX-surukle[0]; dy = e.clientY-surukle[1]; ciz();
  };
  tuval.onlostpointercapture = () => { surukle = null; };
  new ResizeObserver(ciz).observe(tuval);
  return (k, resim, hedef, sinav) => {
    kare = k; im = resim; nokta = hedef; maske = sinav;
    $('hBak').hidden = !im;
    olcek(0);
  };
}
function hocaKur() {
  const panel = $('hoca'), kaydir = panel.querySelector('.h-kaydir');
  const ekran = goruntuKur($('hGorsel'));
  const dosyalar = new Map(), adresler = new Map();
  let kare = KARELER[0], etiket = kare.etiketler[0], gorsel, sira = 0;
  let acik = false, tur = null, yanlislar = [], gecici = false;
  try {
    const eski = JSON.parse(localStorage.getItem(ANAHTAR));
    if (Array.isArray(eski)) yanlislar = eski.filter(x => x?.model && x.id && x.latince);
  } catch { gecici = true; }
  function say() {
    $('hEksikler').textContent = 'Eksiklerim · ' + yanlislar.length;
    $('hSayac').textContent = 'Fotoğraf ekle · ' + new Set([...dosyalar.keys(), ...adresler.keys()]).size + ' / 18';
    $('hSil').hidden = !dosyalar.size;
  }
  function kaydet(detay) {
    yanlislar = eksikIsle(yanlislar, detay, bugun());
    try { localStorage.setItem(ANAHTAR, JSON.stringify(yanlislar)); }
    catch { gecici = true; }
    say();
  }
  window.addEventListener('anatomi:cevap', e => kaydet(e.detail));

  const mevcut = k => dosyalar.has(k.no) || adresler.has(k.no);
  function secenekler() {
    $('hKare').replaceChildren(...KARELER.map(k => new Option((mevcut(k) ? '● ' : '') + k.no + ' · ' + k.ad, k.no)));
    $('hKare').value = kare.no;
    say();
  }
  function buyut(b) {
    document.body.classList.toggle('hoca-buyuk',b);
    $('hBuyut').textContent = b ? 'Yan yana' : 'Büyüt';
    $('hBuyut').setAttribute('aria-pressed', String(b));
    tekrar();
  }
  $('hBuyut').onclick = () => buyut(!document.body.classList.contains('hoca-buyuk'));
  const adaylar = k => k.etiketler.filter(x => x.nokta).map(x => ({k, x}));
  async function yukle(k) {
    let f = dosyalar.get(k.no);
    if (!f && adresler.has(k.no)) {
      const sonuc = await fetch(adresler.get(k.no), { mode:'same-origin', redirect:'error' });
      if (!sonuc.ok) throw Error('Kare alınamadı');
      f = await sonuc.blob();
    }
    return f && resimAc(f,k);
  }
  function odak(x) {
    const basit = x.id.replace(/^foto-/,'');
    const id = x.id === 'discus-interpubicus' ? 'symphysis-pubica' : basit;
    olayiYolla('anatomi:odak', { model:x.model, id });
  }
  function sec(x, git) {
    etiket = x;
    const foto = x.id.startsWith('foto-');
    $('hYapi').textContent = x.latince;
    let not = x.nokta ? '★ Küçük halka hedefi gösterir.' : 'Yeri kesin işaretlenmedi. Etiketi fotoğraftan kontrol et.';
    if (!gorsel) not = 'Bu kare için fotoğraf ekle. Adları seçerek makette çalışabilirsin.';
    if (foto) not += ' Fotoğraf etiketi. Ayrı bir 3B hedef olmayabilir.';
    if (x.id === 'discus-interpubicus') not += ' 3B görünümde komşu symphysis pubica açılır.';
    $('hIpucu').textContent = not;
    ekran(kare, gorsel, x.nokta, false);
    for (const b of $('hListe').querySelectorAll('button')) b.setAttribute('aria-current',String(b.dataset.id === x.id));
    if (git) {
      odak(x);
      kaydir.scrollTop = 0;
    }
  }
  function gorunum(kip) {
    $('hCalis').hidden = kip === 'eksik';
    $('hTekrar').hidden = kip !== 'eksik';
    $('hEksikler').setAttribute('aria-pressed', String(kip === 'eksik'));
    $('hKare').hidden = $('hKarsilastir').hidden = $('hAktar').hidden = kip !== 'bak';
    $('hTur').hidden = kip !== 'tur';
    $('hBilgi').textContent = '';
    kaydir.scrollTop = 0;
  }
  const belirginler = () => KARELER.filter(mevcut).flatMap(adaylar)
    .filter(({x}) => belirgin(x.model, x.id));
  const hizli = buton('İlk bakış', () => {
    const tekil = new Map(karistir(belirginler()).map(a => [a.x.id, a]));
    baslat([...tekil.values()].slice(0, 10));
  }, 'h-ana');
  $('hKarma').before(hizli);
  async function goster(k, x = k.etiketler[0], git = true) {
    const istek = ++sira;
    tur = null;
    kare = k;
    gorsel = null;
    gorunum('bak');
    $('hKare').value = k.no;
    $('hSinav').disabled = $('hOz').disabled = true;
    $('hOz').textContent = 'Kendini değerlendir · ' + k.etiketler.length;
    $('hSinav').textContent = '★ Bu kareyi sor · ' + adaylar(k).length;
    const adet = new Set(belirginler().map(a => a.x.id)).size;
    hizli.disabled = !adet;
    hizli.textContent = 'İlk bakış · ' + Math.min(10, adet);
    $('hKarma').disabled = !KARELER.some(mevcut);
    $('hListe').replaceChildren(...k.etiketler.map(e => {
      const li = eleman('li','');
      const b = buton((e.nokta ? '★ ' : '') + e.latince, () => sec(e,true));
      b.dataset.id = e.id;
      li.append(b); return li;
    }));
    sec(x,git);
    if (!mevcut(k)) {
      if (document.body.classList.contains('hoca-buyuk')) buyut(false);
      return;
    }
    try {
      const im = await yukle(k);
      if (istek !== sira) return;
      gorsel = im;
      $('hOz').disabled = false;
      sec(etiket,false);
      $('hSinav').disabled = !adaylar(k).length;
      $('hSinav').textContent = '★ Bu kareyi sor · ' + adaylar(k).length;
    } catch { if (sira === istek) bilgi('Kare açılamadı. Özgün dosyayı tekrar seç.'); }
  }
  $('hKare').onchange = e => goster(kareBul(+e.target.value));
  window.addEventListener('anatomi:secim', e => {
    if (!acik || tur || !$('hTekrar').hidden || !e.detail?.id) return;
    const x = e.detail;
    if (etiket.id === 'discus-interpubicus' && x.id === 'symphysis-pubica') return;
    const uygun = y => ayni(y,x) || (y.model === x.model && y.id === 'foto-'+x.id);
    const k = [kare,...KARELER].find(t => t.etiketler.some(uygun));
    if (!k) {
      bilgi('Seçtiğin 3B yapı için fotoğraf eşleştirmesi yok.');
      return;
    }
    bilgi('');
    const hedef = k.etiketler.find(uygun);
    if (k !== kare) goster(k,hedef,false);
    else if (hedef !== etiket) sec(hedef,false);
  });

  function bitir() {
    if (!tur) return;
    const {dogru,no} = tur;
    const oz = tur.liste.some(v => v.oz || !v.x.nokta);
    ++sira;
    tur = null;
    if (document.body.classList.contains('hoca-buyuk')) buyut(false);
    goster(kare,etiket);
    bilgi(no + ' soru · ' + dogru + (oz ? ' başarılı (öz değerlendirme dâhil) · ' : ' doğru · ') + (no-dogru) + ' tekrar');
  }
  async function sor() {
    if (tur.no >= tur.liste.length) return bitir();
    const istek = ++sira;
    const { k, x, oz } = tur.liste[tur.no];
    let im;
    const kutu = $('hTur');
    gorunum('tur');
    ekran(k,null);
    kutu.replaceChildren(eleman('p','Kare açılıyor…'),buton('Turu bitir', bitir));
    try {
      im = await yukle(k);
      if (sira !== istek || !tur) return;
      if (!im) throw Error('Kare yok');
      ekran(k, im, oz ? null : x.nokta, true);
    } catch {
      if (sira === istek) kutu.replaceChildren(eleman('p','Kare açılamadı. Özgün fotoğrafı tekrar ekle.'),buton('Geri dön',bitir));
      return;
    }
    if (oz || !x.nokta) {
      const baslik = eleman('p', x.latince, 'h-sonuc');
      const notla = ok => {
        if (!tur || sira !== istek) return;
        kaydet({ ...x, kare:k.no, sonuc:ok?'dogru':'yanlis', cevap:ok?'Buldum':'Bulamadım' });
        tur.no++;
        if (ok) tur.dogru++;
        sor();
      };
      const atla = buton('Atla', () => { tur.liste.splice(tur.no,1); sor(); });
      const kontrol = buton('Etiketleri aç', () => {
        ekran(k, im, x.nokta, false);
        odak(x);
        kutu.replaceChildren(baslik,
          eleman('p','Fotoğraftaki işaretle karşılaştır. Emin değilsen tekrar listene al.'),
          buton('Buldum', () => notla(true), 'h-ana'), buton('Tekrar et', () => notla(false)),
          atla, buton('Turu bitir',bitir));
      }, 'h-ana');
      kutu.replaceChildren(eleman('p',(tur.no+1)+' / '+tur.liste.length+' · Öz değerlendirme'),
        baslik,eleman('p','Yapıyı fotoğrafta bul. Sonra etiketleri açarak kontrol et.'),
        kontrol, atla, buton('Turu bitir',bitir));
      return;
    }
    const form = eleman('form','');
    const girdi = eleman('input','');
    girdi.autocomplete = 'off'; girdi.spellcheck = false; girdi.autocapitalize = 'off';
    girdi.placeholder = 'Latince ad'; girdi.id = 'hCevap';
    const et = eleman('label', (tur.no+1)+' / '+tur.liste.length+' · Halkadaki yapının Latince adı nedir?');
    et.htmlFor = girdi.id;
    const kontrol = eleman('button','Kontrol et','h-ana');
    kontrol.type = 'submit';
    const alt = eleman('div','','h-satir');
    alt.append(kontrol,buton('Boş bırak',()=>{ girdi.value=''; form.requestSubmit(); }),buton('Turu bitir',bitir));
    form.append(et,girdi,alt);
    kutu.replaceChildren(form);
    form.onsubmit = e => {
      e.preventDefault();
      if (sira !== istek || !tur) return;
      const cevap = girdi.value.trim();
      const sonuc = denetle(cevap,x,k.etiketler);
      kaydet({ ...x, sonuc, cevap, kare:k.no });
      tur.no++;
      if (sonuc === 'dogru') tur.dogru++;
      ekran(k,im,x.nokta,false);
      const durum = sonuc === 'dogru' ? 'Doğru' : sonuc === 'yazim' ? 'Yazımı tekrarla' : cevap ? 'Yanlış' : 'Boş';
      const ileri = buton(tur.no === tur.liste.length ? 'Sonucu gör' : 'Sonraki soru',sor,'h-ana');
      kutu.replaceChildren(eleman('p',durum+' · '+x.latince,'h-sonuc'),
        eleman('p','Cevabın · '+(cevap || '—')),ileri,buton('Turu bitir',bitir));
      ileri.focus();
    };
  }
  function baslat(liste) {
    if (!liste.length) return bilgi('Önce yıldızlı bir fotoğraf ekle.');
    tur = { liste:karistir(liste), no:0, dogru:0 };
    sor();
  }
  $('hOz').onclick = () => baslat(kare.etiketler.map(x => ({k:kare, x, oz:true})));
  $('hSinav').onclick = () => baslat(adaylar(kare));
  $('hKarma').onclick = () => baslat(karistir(KARELER.filter(mevcut).flatMap(adaylar)).slice(0,10));

  function eksikleriGoster() {
    ++sira;
    tur = null;
    gorunum('eksik');
    if (document.body.classList.contains('hoca-buyuk')) buyut(false);
    const kutu = $('hTekrar');
    kutu.replaceChildren(buton('Fotoğraflara dön',()=>goster(kare,etiket)));
    kutu.append(eleman('p',yanlislar.length
      ? 'İki ayrı günde doğru cevapladığın yapı listeden çıkar. Yanlış veya boş cevap sayacı sıfırlar.'
      : 'Henüz açık yanlış yok. 3B ve fotoğraf sorularında kaçırdığın yapılar burada birikir.'));
    if (gecici) kutu.append(eleman('p','Depolama kapalı. Bu oturumdaki ilerleme kalıcı olmayabilir.','h-hata'));
    const turAday = [];
    for (const y of yanlislar) {
      const satir = eleman('div','','h-kayit');
      satir.append(eleman('strong',y.latince),eleman('p', y.model+' · '+(y.ilk ? '1/2 · '+y.ilk : '0/2')+' · '+(y.cevap || 'Boş')));
      const k = [kareBul(y.kare), ...KARELER].find(t=>t && mevcut(t) && t.etiketler.some(x => ayni(x,y) && (x.nokta || y.kare)));
      if (k) {
        const hedef = {k,x:k.etiketler.find(x=>ayni(x,y))};
        turAday.push(hedef);
        satir.append(buton('Fotoğrafta sor',()=>baslat([hedef])));
      }
      if (!y.kare || ekSoru(y.model, y.id)) satir.append(buton('3B sınavda sor',()=>{ kapat(); olayiYolla('anatomi:tekrar',y); }));
      const ilgili = k || KARELER.find(t=>t.etiketler.some(x=>ayni(x,y)));
      satir.append(buton('İncele',()=>{
        if (ilgili) goster(ilgili,ilgili.etiketler.find(x=>ayni(x,y)));
        else { kapat(); odak(y); }
      }));
      kutu.append(satir);
    }
    if (turAday.length) kutu.prepend(buton('★ Fotoğraflı tekrar · '+turAday.length,()=>baslat(turAday),'h-ana'));
  }
  $('hEksikler').onclick = () => $('hTekrar').hidden ? eksikleriGoster() : goster(kare,etiket);

  $('hocaDosya').onchange = async e => {
    const girdi = e.target;
    const yeni = new Map();
    let atlanan = 0;
    girdi.disabled = true;
    bilgi('Fotoğraflar bu cihazda kontrol ediliyor…');
    for (const f of girdi.files) {
      const no = kareNo(f.name);
      if (!no || f.size > 15*1024*1024 || f.type !== 'image/jpeg') { atlanan++; continue; }
      try {
        const im = await resimAc(f,kareBul(no));
        im.removeAttribute('src');
        yeni.set(no,f);
      } catch { atlanan++; }
    }
    girdi.value = '';
    girdi.disabled = false;
    if (!yeni.size) return bilgi('Dosya adı veya oranı uymadı. Özgün Photo 1.jpg – Photo 20.jpg dosyalarını seç.');
    for (const [no, f] of yeni) dosyalar.set(no,f);
    let kalici = true;
    try { await depola('yaz',yeni); } catch { kalici = false; }
    secenekler();
    $('hAktar').open = false;
    const hedef = yeni.has(kare.no) ? kare : KARELER.find(k=>yeni.has(k.no));
    if (acik && !tur && $('hTekrar').hidden) await goster(hedef);
    bilgi(yeni.size+' farklı kare eklendi.'+(atlanan ? ' '+atlanan+' dosya atlandı.' : '')+
      (kalici ? '' : ' Cihazda saklanamadı. Sayfayı kapatana kadar kullanılabilir.'));
  };
  $('hSil').onclick = async () => {
    if (!confirm('Bu tarayıcıya eklediğin fotoğraflar kaldırılsın mı? Asıl dosyalar ve yanlışların korunur.')) return;
    try { await depola('sil'); } catch { return bilgi('Tarayıcıdaki kopyalar silinemedi.'); }
    dosyalar.clear();
    secenekler();
    await goster(kare,etiket,false);
    bilgi('Bu tarayıcıya aktarılan fotoğraflar kaldırıldı.');
  };
  function kapat() {
    if (!acik) return;
    ++sira;
    acik = false;
    tur = null;
    panel.hidden = true;
    document.body.classList.remove('hoca-acik');
    $('hocaAc').setAttribute('aria-pressed','false');
    buyut(false);
  }
  $('hKapat').onclick = kapat;
  for (const id of ['kipOgren','kipFilm','kipSinav']) $(id).addEventListener('click',kapat,true);
  $('hocaAc').onclick = () => {
    if (acik) return kapat();
    $('kipOgren').click();
    acik = true;
    panel.hidden = false;
    $('hocaAc').setAttribute('aria-pressed','true');
    document.body.classList.add('hoca-acik');
    $('hAktar').open = !KARELER.some(mevcut);
    tekrar();
    goster(kare,etiket);
  };
  window.addEventListener('keydown',e=>{
    if (acik && e.key==='Escape') {
      if (document.body.classList.contains('hoca-buyuk')) buyut(false);
      else kapat();
    }
  });
  secenekler();
  Promise.allSettled([depola('oku'),yerelManifest()]).then(([yerel,dis])=>{
    for (const {no,dosya} of yerel.value ?? []) if (kareBul(no) && !dosyalar.has(no)) dosyalar.set(no,dosya);
    for (const [no,url] of dis.value ?? []) adresler.set(no,url);
    secenekler();
    if (!mevcut(kare)) kare = KARELER.find(mevcut) ?? KARELER[0];
    etiket = kare.etiketler[0];
    if (acik && !tur && $('hTekrar').hidden) {
      $('hAktar').open = !KARELER.some(mevcut);
      goster(kare,etiket);
    }
  });
}
if (typeof document !== 'undefined' && $('hocaAc')) hocaKur();

