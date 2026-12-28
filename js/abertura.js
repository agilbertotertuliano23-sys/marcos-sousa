// Abertura: o vídeo do pintor toca assim que a página abre. A cena 3D carrega por trás e assume no mesmo ponto do movimento.
// No celular a cena 3D (cerca de 9 MB) só carrega quando a pessoa toca na imagem.
(() => {
  const palco = document.querySelector('#palco-hero'); if (!palco) return;
  const video = palco.querySelector('video'), pausa = document.querySelector('[data-hero-pausa]'), dica = document.querySelector('[data-hero-dica]'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pedido = matchMedia('(max-width: 900px), (pointer: coarse)').matches || !!navigator.connection?.saveData;
  const FIM = 186 / 24, VOLTA = 124 / 24, INICIO = 110 / 24;      // o vídeo começa no quadro da capa e repete duas passadas do rolo
  const MODULOS = ['js/pintor/hero3d.js', 'js/pintor/cena.js', 'js/pintor/lente.js', 'js/pintor/tinta.js', 'js/pintor/sala.js', 'js/pintor/luz.js', 'js/pintor/marcos.js', 'js/pintor/juntas.js', 'js/pintor/pacote.js',
    'js/pintor/ambiente/moveis.js', 'js/pintor/ambiente/kit.js', 'js/pintor/ambiente/oficina.js', 'js/pintor/ambiente/estar.js', 'js/pintor/ambiente/casa.js',
    'vendor/three.module.min.js', 'vendor/three.core.min.js', 'vendor/addons/loaders/GLTFLoader.js', 'vendor/addons/loaders/DRACOLoader.js', 'vendor/addons/libs/meshopt_decoder.module.js', 'vendor/addons/utils/BufferGeometryUtils.js', 'vendor/addons/utils/SkeletonUtils.js'];
  let rodando = !calmo, visivel = true, assumiu = false, cena = null;

  const aplica = () => {
    if (assumiu) return; if (rodando && visivel && !document.hidden) video.play().catch(() => {}); else video.pause();
    pausa.dataset.estado = rodando ? 'rodando' : 'parado'; pausa.setAttribute('aria-label', rodando ? 'Pausar a animação' : 'Continuar a animação');
  };
  const mostra = () => { video.classList.add('tocando'); if (!assumiu) pausa.hidden = false; };
  if (video.currentTime > 0 && !video.paused) mostra(); else video.addEventListener('playing', mostra, { once: true });
  pausa.addEventListener('click', () => { if (!assumiu) { rodando = !rodando; aplica(); } }); document.addEventListener('visibilitychange', aplica);
  new IntersectionObserver(e => { visivel = e[0].isIntersecting; aplica(); }).observe(palco);

  window.abertura = {
    tempo: () => { const t = INICIO + video.currentTime % VOLTA; return t < FIM ? t : t - VOLTA; },
    assume() { assumiu = true; setTimeout(() => { video.pause(); video.remove(); }, 700); return rodando; }      // o vídeo só sai depois que a cena 3D cobriu tudo
  };
  function carrega() {
    if (cena) return cena;
    for (const m of MODULOS) { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = m; document.head.append(l); }
    return cena = import('./pintor/hero3d.js').then(m => m.liga()).then(() => true, e => { console.error('Cena 3D não abriu:', e); window.hero3dErro = String(e && e.stack || e); return false; });
  }
  if (pedido) {
    dica.hidden = dica.disabled = false; dica.textContent = 'Toque para girar';
    const toque = async () => { if (cena) return; dica.disabled = true; dica.textContent = 'Carregando…'; if (!await carrega()) dica.hidden = true; }; palco.addEventListener('click', toque); dica.addEventListener('click', toque);
  } else {
    // no computador, só depois que o vídeo já tem o que tocar: a cena 3D não disputa a internet com ele
    const pagina = new Promise(ok => document.readyState === 'complete' ? ok() : addEventListener('load', ok, { once: true })), pronto = new Promise(ok => { if (calmo || video.readyState === 4) ok(); video.addEventListener('canplaythrough', ok, { once: true }); setTimeout(ok, 4000); });
    Promise.all([pagina, pronto]).then(carrega);
  }
})();
