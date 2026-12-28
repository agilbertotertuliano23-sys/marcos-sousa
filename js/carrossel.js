// Alguns serviços: carrossel sem fim que passa sozinho; o card do meio cresce e mostra o texto.
(() => {
  const raiz = document.querySelector('.carrossel'); if (!raiz) return;
  const $ = s => raiz.querySelector(s), palco = $('.carrossel__palco'), cards = [...palco.children], n = cards.length, pontos = $('.carrossel__pontos'), pausa = $('.carrossel__pausa');
  const TEMPO = 3400, TROCA = 850, calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const volta = d => ((d % n) + n * 1.5) % n - n / 2, limita = (v, a, b) => Math.min(b, Math.max(a, v));      // menor distância até o meio, dando a volta
  let pos = 0, alvo = 0, quadro = 0, passo = 1, atual = -1;

  function desenha() {
    const L = cards[0].offsetWidth, vao = limita(L * .05, 12, 34); passo = L * .87 + vao;
    cards.forEach((c, i) => {
      const d = volta(i - pos), a = Math.abs(d), perto = Math.min(a, 1), longe = Math.max(a - 1, 0), x = Math.sign(d) * (perto * passo + longe * (L * .69 + vao));
      c.style.transform = `translate(-50%, -50%) translateX(${x.toFixed(1)}px) scale(${(1 - .26 * perto - .10 * Math.min(longe, 1)).toFixed(4)})`;
      c.style.opacity = limita((n / 2 - .15 - a) / .7, 0, 1).toFixed(3); c.style.zIndex = 10 - Math.round(a * 2); c.style.setProperty('--foco', (1 - perto).toFixed(3));
    });
  }
  function marca() {
    const i = ((Math.round(alvo) % n) + n) % n; if (i === atual) return; atual = i;
    cards.forEach((c, k) => { c.classList.toggle('atual', k === i); c.setAttribute('aria-hidden', k !== i); }); [...pontos.children].forEach((b, k) => b.setAttribute('aria-current', k === i));
  }
  function vai(para, suave = true) {
    alvo = Math.round(para); marca(); cancelAnimationFrame(quadro);
    if (calmo.matches) { pos = alvo; return desenha(); }
    const de = pos, t0 = performance.now(), curva = suave ? t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2 : t => 1 - (1 - t) ** 3;
    const anda = t => { const u = limita((t - t0) / TROCA, 0, 1); pos = de + (alvo - de) * curva(u); desenha(); if (u < 1) quadro = requestAnimationFrame(anda); }; quadro = requestAnimationFrame(anda);
  }

  // passa sozinho: quando a barrinha do card atual termina de encher, vem o próximo
  const motivos = new Set(), para = (m, sim) => { motivos[sim ? 'add' : 'delete'](m); raiz.toggleAttribute('data-parado', motivos.size > 0); };
  const automatico = () => { raiz.toggleAttribute('data-auto', !calmo.matches); pausa.hidden = calmo.matches; };
  pontos.addEventListener('animationend', () => vai(alvo + 1)); calmo.addEventListener('change', automatico);
  pausa.addEventListener('click', () => { const p = !motivos.has('botao'); para('botao', p); pausa.setAttribute('aria-pressed', p); pausa.setAttribute('aria-label', p ? 'Continuar o carrossel' : 'Pausar o carrossel'); });
  new IntersectionObserver(([e]) => para('fora', !e.isIntersecting), { threshold: .25 }).observe(palco);

  cards.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${c.querySelector('h3').textContent}, ${i + 1} de ${n}`); b.addEventListener('click', () => vai(alvo + volta(i - alvo), false)); pontos.append(b); });
  raiz.querySelectorAll('[data-carrossel]').forEach(b => b.addEventListener('click', () => vai(alvo + +b.dataset.carrossel, false)));
  palco.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); vai(alvo + d, false); } });

  // arrastar com o dedo ou o mouse; toque num card do lado traz ele para o meio
  let puxa = null;
  palco.addEventListener('pointerdown', e => { if (e.button) return; cancelAnimationFrame(quadro); puxa = { x: e.clientX, pos, card: cards.indexOf(e.target.closest('li')), anda: 0, ux: e.clientX, ut: e.timeStamp, v: 0 }; palco.setPointerCapture(e.pointerId); para('dedo', true); });
  palco.addEventListener('pointermove', e => {
    if (!puxa) return; const dx = e.clientX - puxa.x, dt = e.timeStamp - puxa.ut; puxa.anda = Math.max(puxa.anda, Math.abs(dx)); if (dt > 0) { puxa.v = (e.clientX - puxa.ux) / dt; puxa.ux = e.clientX; puxa.ut = e.timeStamp; }
    if (puxa.anda > 6) { palco.classList.add('puxando'); pos = puxa.pos - dx / passo; desenha(); }
  });
  const solta = e => {
    if (!puxa) return; const { anda, card, v, ut } = puxa; puxa = null; palco.classList.remove('puxando'); para('dedo', false);
    if (e.type === 'pointercancel') vai(pos, false);      // o dedo estava rolando a página
    else if (anda > 6) vai(pos - (e.timeStamp - ut < 80 ? limita(v * .45, -.6, .6) : 0), false); else vai(card < 0 ? alvo : alvo + volta(card - alvo), false);
  };
  palco.addEventListener('pointerup', solta); palco.addEventListener('pointercancel', solta);

  raiz.style.setProperty('--tempo', TEMPO + 'ms'); raiz.classList.add('vivo'); $('.carrossel__comando').hidden = false; automatico(); marca(); desenha(); new ResizeObserver(desenha).observe(palco);
})();
