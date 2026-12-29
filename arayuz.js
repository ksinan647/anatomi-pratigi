import { ilkBakis } from './ilk-bakis.js';
import { ekSoru } from './ek-sorular.js';
// arayuz.js: paneller. three bilmez; uygulamayla yalnız verilen "u" nesnesi üzerinden konuşur.
import { denetle, okunusNotu, turNotu, soruSec, puan, yanlisSatirlari } from './sinav.js';
import { ayrinti } from './kapsam.js';
import { SINAVDISI } from './ayar.js';

const $ = (s) => document.querySelector(s);
function el(etiket, ozellik = {}, ...cocuk) {
  const e = document.createElement(etiket);
  for (const [k, v] of Object.entries(ozellik)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...cocuk.filter((c) => c !== null && c !== undefined && c !== false));
  return e;
}

// Geçmiş: depolama kapalıysa ya da bozuksa sessizce boş.
const ANAHTAR = 'model-sinavi:gecmis';
const gecmisOku = () => { try { const d = JSON.parse(localStorage.getItem(ANAHTAR)); return Array.isArray(d) ? d : []; } catch { return []; } };
const gecmisYaz = (kayit) => { try { localStorage.setItem(ANAHTAR, JSON.stringify([kayit, ...gecmisOku()].slice(0, 20))); } catch { /* depolama yok */ } };
const bugun = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function arayuzKur(u) {
  let sinav = null;                  // { sorular, no, cevaplar, havuz }
  const ayar = { kapsam: 'ilk', adet: '10' };

  // ---------- Öğren ----------
  const kapsam = el('button', { id: 'tamKapsam', type: 'button', onclick: u.kapsamDegistir,
    title: 'Öğren listesi ve film turunda ek yapıları göster' }, 'Tam kapsam');
  const detay = el('button', { id: 'detay', type: 'button', onclick: u.detayDegistir,
    title: 'Seçtiğin yapının işaretine yaklaş' }, 'Detay');
  $('#ogren').prepend(el('div', { class: 'parcali', role: 'group', 'aria-label': 'Çalışma seçenekleri' }, kapsam, detay));
  let sonSecim = '';
  function secimBildir() {
    kapsam.setAttribute('aria-pressed', String(u.tamKapsam()));
    detay.setAttribute('aria-pressed', String(u.detay()));
    const model = u.model();
    if (u.kip() !== 'ogren' || !model) { sonSecim = ''; return; }
    const y = u.fotoSecili() ?? u.secili();
    const key = model + ':' + (y?.id ?? '');
    if (key === sonSecim) return;
    sonSecim = key;
    u.secimBildir({ model, id: y?.id ?? null, latince: y?.latince ?? '', es: y?.es ?? [] });
  }
  function kart() {
    const k = $('#kart');
    k.replaceChildren();
    if (sinav || u.kip() !== 'ogren') return;
    const fy = u.fotoSecili();
    if (fy) {
      k.append(el('p', { class: 'latince', lang: 'la' }, fy.latince), el('p', { class: 'turkce' }, fy.turkce ?? ''),
        el('p', { class: 'not' }, `${u.fotoNotu(fy)} ${fy.uyari ?? ''}`),
        el('button', { type: 'button', onclick: () => u.fotoSec(null) }, 'Makete dön'));
      return;
    }
    const y = u.secili();
    if (!y) {
      k.append(el('p', { class: 'turkce' }, u.detay() ? 'Yakından görmek için listeden bir yapı seç.' : 'Bir yapıya dokun ya da listeden seç.'));
      if (u.tamKapsam()) k.append(el('p', { class: 'not' }, 'Yıldızı kontrol edilen ek yapılar sınavda da sorulur.'));
      return;
    }
    k.append(el('p', { class: 'latince', lang: 'la' }, y.latince), el('p', { class: 'turkce' }, y.turkce ?? ''));
    if (u.tamKapsam() || u.detay()) {
      const ipucu = ayrinti(u.model(), y);
      if (ipucu) k.append(el('p', { class: 'not' }, ipucu));
      if (u.detay() && y.tur === 'nokta' && y.yildiz) {
        const tasiyici = u.yapilar().find(z => z.id === y.tasiyici);
        if (tasiyici) k.append(el('p', { class: 'not' }, 'Halka konumu gösterir. Vurgulanan yapı · ' + tasiyici.latince));
      }
    }
    if (y.soru === false && !ekSoru(u.model(), y.id)) k.append(el('p', { class: 'not' }, y.yildiz
      ? '3B sınav dışında. Konumu maketle karşılaştır.' : 'Kesin işaret yok. Yalnızca çevre bölge gösteriliyor.'));
    const kaynakNotu = y.ekNotu || (y.ekAg && y.ek && !y.sematik
      ? 'Bu parça kaynak anatomi ağından aktarıldı.'
      : y.sematik || y.ekAg ? 'Şematik gösterim. Biçim ve sınırlar yaklaşık modellendi.' : '');
    if (kaynakNotu) k.append(el('p', { class: 'not' }, kaynakNotu));
    if (y.tur !== 'nokta') {
      k.append(el('button', { type: 'button', onclick: () => u.gizleDegistir(y.id) }, u.gizliMi(y.id) ? 'Göster' : 'Gizle'));
    }
  }
  function liste() {
    const l = $('#liste');
    l.replaceChildren();
    if (sinav || u.kip() !== 'ogren') return;
    const secili = u.secili();
    for (const y of u.yapilar()) {
      l.append(el('li', {}, el('button', {
        type: 'button', lang: 'la', 'aria-current': secili?.id === y.id ? 'true' : 'false',
        class: u.gizliMi(y.id) ? 'gizlenmis' : '', onclick: async () => { if (u.fotoSecili()) await u.fotoSec(null); u.sec(y.id, true); },
      }, y.latince, y.soru === false && u.tamKapsam()
        ? el('small', { lang: 'tr', style: 'display:block;color:var(--soluk)' }, 'Ek yapı') : null)));
    }
    const fotolar = u.fotolar(), fs = u.fotoSecili();
    if (fotolar.length) {
      l.append(el('li', {}, el('h3', {}, 'Fotoğrafta')), ...fotolar.map((y) => el('li', {}, el('button', {
        type: 'button', lang: 'la', 'aria-current': fs?.id === y.id ? 'true' : 'false', onclick: () => u.fotoSec(y.id),
      }, y.latince))));
    }
    const eksik = u.eksik();
    if (eksik.length) {
      l.append(el('li', {}, el('h3', {}, 'Bu modelde yok, başka kaynaktan çalış')),
        ...eksik.map((e) => el('li', { class: 'eksik' }, el('b', { lang: 'la' }, e.latince), ` ${e.neden ?? ''}`)));
    }
  }

  // ---------- Sınav ----------
  const kutu = $('#sinav');
  const doldur = (...cocuk) => kutu.replaceChildren(...cocuk.filter(Boolean));   // replaceChildren(null) ekrana "null" yazar
  function kur() {
    sinav = null;
    u.sinavBitti();
    const sec = (ad, deger, metin) => el('label', { class: 'secim' },
      el('input', { type: 'radio', name: ad, value: deger, checked: ayar[ad] === deger, onchange: () => { ayar[ad] = deger; } }), metin);
    const gecmis = gecmisOku().slice(0, 4);
    doldur(
      el('h2', {}, 'Pratik sınavı'),
      el('p', { class: 'ilerleme' }, 'İlk bakışta belirgin yapıları çalış. Yıldızlı yapının Latince adını yaz. Tüm sorular için Bütün modeller’i seç.'),
      el('fieldset', {}, el('legend', {}, 'Kapsam'), sec('kapsam', 'ilk', 'İlk bakış · 15 maket'), sec('kapsam', 'model', 'Bu model'), sec('kapsam', 'karisik', 'Bütün modeller'), u.fotoVar() ? sec('kapsam', 'foto', 'Yalnız fotoğraflar') : null),
      el('fieldset', {}, el('legend', {}, 'Soru sayısı'), sec('adet', '10', '10'), sec('adet', '20', '20'), sec('adet', 'hepsi', 'Hepsi')),
      el('button', { type: 'button', class: 'ana', onclick: () => basla() }, 'Sınavı başlat'),
      gecmis.length ? el('div', {}, el('p', { class: 'ilerleme' }, 'Son sınavlar'),
        el('ul', { class: 'gecmis' }, ...gecmis.map((g) => el('li', {}, `${g.tarih} · ${g.kapsam} · ${g.dogru}/${g.toplam} doğru`)))) : null,
    );
  }

  async function basla({ sorular = null, ilk = null } = {}) {
    let havuz, secilen;
    try {
      const veriler = await u.butunVeriler();
      havuz = veriler.flatMap((v) => v.yapilar);
      if (sorular) secilen = soruSec(sorular, 'hepsi', Date.now() | 0);
      else {
        const adaylar = veriler.filter((v) => ayar.kapsam !== 'model' || v.model === u.model())
          .flatMap((v) => v.yapilar.filter((y) => y.soru !== false && !SINAVDISI[v.model]?.includes(y.id) && (y.fotograf || (y.yildiz && ayar.kapsam !== 'foto'))).map((y) => ({ model: v.model, yapi: y })));
        secilen = ayar.kapsam === 'ilk' && !ilk
          ? ilkBakis(adaylar, ayar.adet, u.tohum())
          : soruSec(adaylar, ayar.adet, u.tohum());
        if (ilk) {
          const bas = adaylar.find((a) => a.model === u.model() && a.yapi.id === ilk);
          if (bas) secilen = [bas, ...secilen.filter((a) => a !== bas)].slice(0, secilen.length);
        }
      }
    } catch (hata) { u.hataGoster(hata); return; }
    if (!secilen.length) { kutu.append(el('p', {}, 'Bu kapsamda sorulacak yapı yok.')); return; }
    sinav = { sorular: secilen, no: 0, cevaplar: [], havuz };
    soruCiz();
  }

  async function soruCiz() {
    const s = sinav, { model, yapi } = s.sorular[s.no];
    u.sinavBasladi();
    kart(); liste();
    const giris = el('input', { id: 'cevap', type: 'text', lang: 'la', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': 'Yıldızlı yapının Latince adı' });
    let hazir = false;
    const gonder = (cevap) => {
      if (!hazir || sinav !== s || s.cevaplar.length > s.no || u.yukleniyor()) return;
      const sonuc = denetle(cevap, yapi, s.havuz);
      s.cevaplar.push({ sonuc, cevap, okunus: sonuc === 'dogru' && okunusNotu(cevap, yapi), turEk: sonuc === 'dogru' ? turNotu(cevap, yapi) : null, model, latince: yapi.latince, turkce: yapi.turkce, soru: s.sorular[s.no] });
      u.cevapBildir({ model, id: yapi.id, latince: yapi.latince, sonuc, cevap });
      s.no++;
      if (s.no < s.sorular.length) soruCiz(); else sonucCiz();
    };
    doldur(
      el('p', { class: 'ilerleme', 'aria-live': 'polite' }, `Soru ${s.no + 1} / ${s.sorular.length}`),
      yapi.ekSoru && yapi.sematik ? el('p', { class: 'ilerleme' }, 'Şematik gösterim · sınırlar yaklaşık.') : null,
      yapi.fotograf ? el('p', { class: 'ilerleme' }, yapi.ipucu ?? 'Maket fotoğrafı: çizginin ucundaki yapıyı yaz.') : null,
      el('form', { onsubmit: (e) => { e.preventDefault(); if (giris.value.trim()) gonder(giris.value); } },
        giris,
        el('div', { class: 'dugmeler', style: 'margin-top:10px' },
          el('button', { type: 'submit', class: 'ana' }, s.no + 1 < s.sorular.length ? 'Sonraki' : 'Bitir'),
          el('button', { type: 'button', onclick: () => gonder('') }, 'Bilmiyorum'),
          el('button', { type: 'button', onclick: () => (s.cevaplar.length ? sonucCiz() : kur()) }, 'Sınavı kes'))),
      el('button', { type: 'button', onclick: () => u.yildizaDon() }, 'Yıldıza dön'),
    );
    giris.focus({ preventScroll: true });
    try {
      await u.soruGoster(model, yapi.id);
      hazir = true;
    } catch (hata) {
      if (sinav !== s) return;
      doldur(el('p', { role: 'alert' }, hata.message),
        el('button', { type: 'button', onclick: soruCiz }, 'Yeniden dene'),
        el('button', { type: 'button', onclick: () => {
          s.sorular.splice(s.no, 1);
          if (s.no < s.sorular.length) soruCiz();
          else if (s.cevaplar.length) sonucCiz();
          else kur();
        } }, 'Puanlamadan atla'));
    }
  }

  function sonucCiz() {
    const s = sinav, p = puan(s.cevaplar);
    sinav = null;
    u.sinavBitti();
    const kapsam = new Set(s.cevaplar.map((c) => c.model)).size > 1 ? 'karışık' : s.cevaplar[0].model;
    gecmisYaz({ tarih: bugun(), kapsam, dogru: p.dogru, toplam: p.toplam });
    const yanlislar = s.cevaplar.filter((c) => c.sonuc !== 'dogru');
    const metin = yanlisSatirlari(bugun(), s.cevaplar);
    const bilgi = el('p', { class: 'ilerleme', 'aria-live': 'polite' });
    const goster = (c) => async (e) => {
      const d = e.currentTarget;
      for (const b of kutu.querySelectorAll('.sonuc button')) b.setAttribute('aria-current', String(b === d));
      try { await u.soruGoster(c.model, c.soru.yapi.id, true); } catch (hata) { u.hataGoster(hata); }
    };
    const kopyala = async () => {
      try { await navigator.clipboard.writeText(metin); bilgi.textContent = 'Panoya kopyalandı.'; }
      catch {
        const alan = el('textarea', { readonly: true, 'aria-label': 'Yanlış satırları' }, metin);
        bilgi.replaceChildren('Pano açılamadı, buradan kopyala:', alan); alan.select();
      }
    };
    doldur(
      el('h2', {}, 'Sonuç'),
      el('div', { class: 'puan' }, `%${p.yuzde}`),
      el('p', {}, `${p.dogru} doğru, ${p.yazim} yazım hatası, ${p.yanlis} yanlış (${p.toplam} soru). Yazım hatası yarım puan.`),
      el('div', { class: 'dugmeler' },
        yanlislar.length ? el('button', { type: 'button', class: 'ana', onclick: () => basla({ sorular: yanlislar.map((c) => c.soru) }) }, 'Yalnız yanlışları tekrar sor') : null,
        yanlislar.length ? el('button', { type: 'button', onclick: kopyala }, 'Yanlışları kopyala') : null,
        el('button', { type: 'button', onclick: kur }, 'Yeni sınav')),
      bilgi,
      s.cevaplar.some(c => c.okunus) ? el('ul', { class: 'sonuc' },
        ...s.cevaplar.filter(c => c.okunus).map(c => el('li', { class: 'not' },
          el('b', { lang: 'la' }, c.latince), el('span', {}, 'Tam puan · Yazdığın: ' + c.cevap.trim())))) : null,
      s.cevaplar.some((c) => c.turEk) ? el('ul', { class: 'sonuc' }, ...s.cevaplar.filter((c) => c.turEk).map((c) => el('li', { class: 'not' },
        el('b', { lang: 'la' }, c.latince), el('span', {}, `Doğru, ama sınavda "${c.turEk}" yaz. Yazdığın: ${c.cevap.trim()}`)))) : null,
      yanlislar.length ? el('p', { class: 'ilerleme' }, 'Bir yanlışa dokun, yerini göstereyim.') : null,
      el('ul', { class: 'sonuc' }, ...yanlislar.map((c) => el('li', { class: c.sonuc }, el('button', { type: 'button', 'aria-current': 'false', onclick: goster(c) },
        el('b', { lang: 'la' }, c.latince),
        el('span', {}, `${c.turkce ?? ''} · ${c.sonuc === 'yazim' ? 'yazım hatası' : 'yanlış'} · yazdığın: ${c.cevap.trim() || 'boş'}`))))),
    );
  }

  return {
    ogrenCiz() { kart(); liste(); secimBildir(); },
    sinavAc: kur,
    sinavKapat() { sinav = null; kutu.replaceChildren(); },
    sinavBaslat: basla,
    sinavda: () => !!sinav,
    soru: () => (sinav ? { no: sinav.no + 1, toplam: sinav.sorular.length, id: sinav.sorular[sinav.no]?.yapi.id } : null),
    ayar,
  };
}
