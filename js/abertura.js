// A foto e o vídeo são independentes de WebGL. No celular o 3D só entra por solicitação.
(() => {
  const palco = document.querySelector('#palco-hero');
  if (!palco) return;
  const video = palco.querySelector('video'), tela = palco.querySelector('canvas');
  const pausa = document.querySelector('[data-hero-pausa]'), dica = document.querySelector('[data-hero-dica]');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const retrato = matchMedia('(max-width: 900px) and (orientation: portrait)');
  const economia = !!navigator.connection?.saveData || /(^|-)2g$/.test(navigator.connection?.effectiveType);
  const pedido = matchMedia('(max-width: 900px), (pointer: coarse)').matches || economia;
  let rodando = !calmo.matches && !economia, visivel = true, assumiu = false, cena;

  const rotulo = () => {
    pausa.hidden = false;
    pausa.dataset.estado = rodando ? 'rodando' : 'parado';
    pausa.setAttribute('aria-label', rodando ? 'Pausar a animação' : 'Continuar a animação');
  };
  function aplica() {
    if (assumiu) return;
    rotulo();
    if (!rodando || !visivel || document.hidden) { video.pause(); return; }
    if (!video.hasAttribute('src')) video.src = retrato.matches ? video.dataset.celular : video.dataset.amplo;
    video.play().catch(e => {
      if (assumiu || e.name === 'AbortError') return;
      rodando = false;
      rotulo();
    });
  }
  video.addEventListener('playing', () => video.classList.add('tocando'));
  pausa.addEventListener('click', () => { if (!assumiu) { rodando=!rodando; aplica(); } });
  const observa = new IntersectionObserver(([e]) => { visivel=e.isIntersecting; aplica(); });
  observa.observe(palco);
  const muda = () => { rodando=!calmo.matches; aplica(); };
  const orienta = () => {
    if (!video.hasAttribute('src')) return;
    video.classList.remove('tocando');
    video.removeAttribute('src');
    video.load();
    aplica();
  };
  calmo.addEventListener('change', muda);
  retrato.addEventListener('change', orienta);
  document.addEventListener('visibilitychange', aplica);
  tela.tabIndex = -1;
  aplica();

  const abertura = {
    tempo: () => video.currentTime || 0,
    assume() {
      assumiu = true;
      observa.disconnect();
      calmo.removeEventListener('change', muda);
      retrato.removeEventListener('change', orienta);
      document.removeEventListener('visibilitychange', aplica);
      tela.tabIndex = 0;
      setTimeout(() => { video.pause(); video.removeAttribute('src'); video.load(); video.remove(); }, 350);
      return rodando;
    }
  };
  const modulos = ['hero3d','cena','movimento','lente','tinta','sala','luz','marcos','juntas','pacote',
    'ambiente/moveis','ambiente/kit','ambiente/oficina','ambiente/estar','ambiente/casa'].map(n=>'js/pintor/'+n+'.js');
  modulos.push('vendor/three.module.min.js','vendor/three.core.min.js','vendor/addons/loaders/GLTFLoader.js',
    'vendor/addons/libs/meshopt_decoder.module.js','vendor/addons/utils/BufferGeometryUtils.js');
  function carrega() {
    if (cena || assumiu) return;
    dica.hidden=false;
    dica.disabled=true;
    dica.textContent='Abrindo 3D…';
    if (modulos.length) {
      if(typeof DecompressionStream==='function'){
        const link=document.createElement('link');
        link.rel='preload'; link.as='fetch'; link.crossOrigin='anonymous';
        const leve=matchMedia('(max-width: 900px), (pointer: coarse)').matches || !!navigator.connection?.saveData;
        link.href='assets/3d/'+(leve?'leve-v6/':'')+'marcos2.glbz';
        document.head.append(link);
      }
      for (const url of modulos.splice(0)) {
        const l=document.createElement('link');
        l.rel='modulepreload'; l.href=url; document.head.append(l);
      }
    }
    cena=import('./pintor/hero3d.js')
      .then(m=>m.liga(abertura, n=>{ dica.textContent='Abrindo 3D · '+Math.round(n*100)+'%'; }))
      .catch(e=>{
        console.error('Cena 3D não abriu:',e);
        window.hero3dErro=String(e.stack || e);
        cena=null;
        dica.disabled=false;
        dica.textContent='Tentar 3D de novo';
      });
  }
  palco.addEventListener('click',carrega);
  dica.addEventListener('click',carrega);
  if (pedido || !rodando) {
    dica.hidden=dica.disabled=false;
    dica.textContent='Toque para girar';
  } else {
    // O vídeo tem prioridade. A primeira interação pode antecipar o carregamento.
    const depois = () => {
      if (assumiu || cena) return;
      if (visivel && !document.hidden) carrega();
      else { dica.hidden=dica.disabled=false; dica.textContent='Ativar 3D'; }
    };
    const inicia = () => {
      if(video.readyState>=3) depois();
      else {
        video.addEventListener('canplay',depois,{once:true});
        setTimeout(depois,3500);
      }
    };
    if(document.readyState==='complete') inicia();
    else addEventListener('load',inicia,{once:true});
  }
})();
