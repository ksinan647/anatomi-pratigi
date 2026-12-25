// tema.js: açık / koyu görünüm. Renkler stil.css değişkenlerinde; tuvale çizilen film kaydı buradaki karşılıklarını kullanır.
export const KAYIT = {
  acik: { yazi: '#23211f', soluk: '#66625d', zemin: ['#f4f2ef', '#e6e3de', '#cfcbc5'], perde: ['rgba(228,225,220,0.97)', 'rgba(230,227,222,0.85)', 'rgba(232,229,224,0)'] },
  koyu: { yazi: '#ece8e1', soluk: '#aaa49b', zemin: ['#45423e', '#2c2a27', '#171614'], perde: ['rgba(50,48,45,0.97)', 'rgba(53,51,47,0.85)', 'rgba(56,54,50,0)'] },
};
export const tema = () => (globalThis.document?.documentElement.dataset.tema === 'koyu' ? 'koyu' : 'acik');

/** Düğmeyi bağlar. İlk değeri index.html başındaki satır koyar (açılışta beyaz parlama olmasın). */
export function temaKur(dugme, degisti) {
  const uygula = (t) => {
    document.documentElement.dataset.tema = t;
    dugme.setAttribute('aria-pressed', String(t === 'koyu'));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'koyu' ? '#211f1d' : '#fbfaf8');
    degisti(t);
  };
  dugme.onclick = () => {
    const t = tema() === 'koyu' ? 'acik' : 'koyu';
    try { localStorage.setItem('model-sinavi:tema', t); } catch { /* depolama yok */ }
    uygula(t);
  };
  // seçim yapılmadıysa cihazın ayarı izlenir
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    try { if (localStorage.getItem('model-sinavi:tema')) return; } catch { /* depolama yok */ }
    uygula(e.matches ? 'koyu' : 'acik');
  });
  uygula(tema());
}
