// Hero ao vivo: a cena 3D roda sozinha com a câmera do Blender e a pessoa pode arrastar para girar em volta do pintor.
// O canvas é espelhado no CSS (a parede livre fica à esquerda, atrás do texto), por isso o arrasto lateral troca de sinal.
import * as T from 'three';
import { criaPintor } from './cena.js';
import { criaLente, ZOOM } from './lente.js';
import { CICLO, PASSO } from './tinta.js';

const G = T.MathUtils.degToRad, LIM = { yaw: [G(-45), G(48)], pit: [G(-14), G(26)] }, INICIO = 48 / 24, SAIDA = .45, CIMA = new T.Vector3(0, 1, 0);      // a capa é o quadro 48
const palco = document.querySelector('#palco-hero'), canvas = palco.querySelector('canvas'), pausa = document.querySelector('[data-hero-pausa]'), dica = document.querySelector('[data-hero-dica]'), zoom = document.querySelector('[data-hero-zoom]'), calmo = matchMedia('(prefers-reduced-motion: reduce)');

async function liga() {
  const p = await criaPintor(canvas, { dprMax: 1.5, sombra: innerWidth < 900 ? 1024 : 2048 }), { camera, dados, r } = p, lente = criaLente(camera, p.homem, dados.camera.fovV);
  let yaw = 0, pit = 0, yawQ = 0, pitQ = 0, z = 1, zQ = 1, W = 0, H = 0, rodando = !calmo.matches, visivel = true, antes = 0, laco = 0, w = 0, h = 0; const pos = new T.Vector3(), dir = new T.Vector3(), lado = new T.Vector3(), K = new T.Vector3();
  const giro = new T.Quaternion(), giro2 = new T.Quaternion(), preso = (v, [a, b]) => Math.max(a, Math.min(b, v));

  function enquadra() {                                       // quadro 2:1 do Blender; em tela estreita, abre o ângulo para caber o pintor e o rolo
    w = palco.clientWidth; h = palco.clientHeight; if (!w || !h) return; r.setSize(w, h, false);
    W = w / h > 1.3 ? Math.max(w, 2 * h) : Math.min(2 * h, w / .66); H = W / 2; camera.fov = dados.camera.fovV; camera.aspect = 2; lente.fecha(z, W, H, w, h);
  }
  function filma(dt = 1) {
    // a câmera acompanha o passo e a altura do rolo, como quem filma de lado
    const f = p.agora() * dados.fps / CICLO, sobe = Math.cos(2 * Math.PI * f), anda = PASSO * f;
    pos.set(2.46 + anda, 1.395 + .045 * sobe, 1.95 - .045 * sobe); dir.set(-.589, .15 * sobe - .115, -.796).normalize(); K.set(.62 + anda, 1.15, .75);
    giro.setFromAxisAngle(CIMA, yaw); lado.crossVectors(dir, CIMA).normalize().applyQuaternion(giro); giro2.setFromAxisAngle(lado, -pit).multiply(giro);     // gira câmera e olhar juntos: o pintor não sai do lugar na tela
    camera.position.copy(pos.sub(K).applyQuaternion(giro2)).add(K); dir.applyQuaternion(giro2); lente.segue(dt, z); lente.recua(z);
    camera.position.y = Math.max(.25, camera.position.y); camera.lookAt(dir.add(camera.position)); lente.fecha(z, W, H, w, h);
  }
  // se a máquina não acompanhar, baixa a resolução; se isso não ajudar (navegador limitado a 30 qps, por exemplo), devolve a nitidez
  let soma = 0, n = 0, aquece = 60, teste = null, firme = false; const nitidez = d => { r.setPixelRatio(d); enquadra(); };
  function mede(ms) {
    if (firme || ms > 250 || aquece-- > 0) return; soma += ms; if (++n < 45) return; const m = soma / n, d = r.getPixelRatio(); soma = n = 0;
    if (teste && m > teste.m * .92) { nitidez(teste.d); firme = true; return; }
    if (m > 24 && d > .8) { teste = { m, d }; nitidez(Math.max(.8, d * .82)); } else firme = !teste || m <= 24 || d <= .8;
  }
  function quadro(agora) {
    laco = requestAnimationFrame(quadro); const ms = agora - antes, dt = Math.min(.05, ms / 1000); antes = agora; mede(ms); if (rodando) p.passo(dt);
    palco.classList.toggle('troca', rodando && p.FIM - p.agora() < SAIDA);            // no fim das faixas a imagem some um instante e ele recomeça
    const e = 1 - Math.exp(-dt * 9); yaw += (yawQ - yaw) * e; pit += (pitQ - pit) * e; z = Math.abs(zQ - z) < .0005 ? zQ : z * (zQ / z) ** e; filma(dt); p.desenha();
  }
  const aplica = () => {
    const quer = visivel && !document.hidden; if (quer && !laco) { antes = performance.now(); soma = n = 0; laco = requestAnimationFrame(quadro); } else if (!quer && laco) { cancelAnimationFrame(laco); laco = 0; }
    pausa.setAttribute('aria-label', rodando ? 'Pausar a animação' : 'Continuar a animação'); pausa.dataset.estado = rodando ? 'rodando' : 'parado';
  };
  const [mais, menos] = zoom.children;
  function avisa() { const fora = Math.abs(yawQ) + Math.abs(pitQ) > .01 || zQ !== 1; dica.textContent = fora ? 'Voltar à vista inicial' : 'Arraste para girar'; dica.disabled = !fora; mais.disabled = zQ >= ZOOM[1]; menos.disabled = zQ <= ZOOM[0]; palco.parentElement.classList.toggle('de-perto', zQ > 1.3); }
  const gira = (a, b) => { yawQ = preso(yawQ + a, LIM.yaw); pitQ = preso(pitQ + b, LIM.pit); avisa(); };
  const aproxima = k => { const antes = zQ; zQ = preso(zQ * k, ZOOM); if (Math.abs(zQ - 1) < .03) zQ = 1; avisa(); return zQ !== antes; };      // devolve false no limite

  let dedo = null, ux = 0, uy = 0; const toques = new Map(), abre = () => { const [a, b] = [...toques.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; }; let vao = 0;
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { toques.set(e.pointerId, [e.clientX, e.clientY]); if (toques.size === 2) { vao = abre(); canvas.setPointerCapture(e.pointerId); } } if (dedo !== null || e.button) return; dedo = e.pointerId; ux = e.clientX; uy = e.clientY; canvas.setPointerCapture(dedo); canvas.classList.add('girando'); });
  canvas.addEventListener('pointermove', e => { if (toques.has(e.pointerId)) { toques.set(e.pointerId, [e.clientX, e.clientY]); if (toques.size === 2) { const v = abre(); aproxima(v / vao); vao = v; if (e.pointerId === dedo) { ux = e.clientX; uy = e.clientY; } return; } } if (e.pointerId !== dedo) return; const k = 3.2 / Math.max(1, z) / Math.max(360, Math.min(w, 1100)); gira((e.clientX - ux) * k, e.pointerType === 'touch' ? 0 : (e.clientY - uy) * k * .7); ux = e.clientX; uy = e.clientY; });
  for (const x of ['pointerup', 'pointercancel']) canvas.addEventListener(x, e => { toques.delete(e.pointerId); if (e.pointerId === dedo) { dedo = null; canvas.classList.remove('girando'); } });
  // roda do mouse: só depois de clicar na cena; no limite do zoom, volta a rolar a página. Pinça do touchpad chega como ctrl + roda
  canvas.addEventListener('wheel', e => { if (!e.ctrlKey && document.activeElement !== canvas) return; const px = e.deltaY * (e.deltaMode ? 30 : 1); if (aproxima(Math.exp(-px * (e.ctrlKey ? .01 : .0016))) || e.ctrlKey) e.preventDefault(); }, { passive: false });
  mais.addEventListener('click', () => aproxima(1.35)); menos.addEventListener('click', () => aproxima(1 / 1.35));
  canvas.addEventListener('keydown', e => { if (e.key === '+' || e.key === '=' || e.key === '-') { e.preventDefault(); aproxima(e.key === '-' ? 1 / 1.2 : 1.2); return; } const m = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (m) { e.preventDefault(); gira(...m); } });
  dica.addEventListener('click', () => { zQ = 1; gira(-yawQ, -pitQ); }); pausa.addEventListener('click', () => { rodando = !rodando; aplica(); }); calmo.addEventListener('change', () => { rodando = !calmo.matches; aplica(); });

  new ResizeObserver(enquadra).observe(palco); enquadra(); p.tempo(INICIO); filma(); await r.compileAsync(p.cena, camera); p.desenha();
  palco.classList.add('ao-vivo'); pausa.hidden = dica.hidden = zoom.hidden = false; gira(0, 0);
  new IntersectionObserver(e => { visivel = e[0].isIntersecting; aplica(); }).observe(palco); document.addEventListener('visibilitychange', aplica); aplica();
  window.pintor = p; window.hero3d = { gira, aproxima, estado: () => ({ yaw, pit, zoom: z, dpr: r.getPixelRatio(), t: p.agora(), rodando, laco: !!laco }), para: v => { rodando = !v; }, filma, enquadra, ja: () => { yaw = yawQ; pit = pitQ; z = zQ; filma(); p.desenha(); } };
}
// só começa depois que a página carregou; sem WebGL, fica a imagem de capa
const comeca = () => liga().catch(e => { console.error('Cena 3D não abriu:', e); window.hero3dErro = String(e && e.stack || e); });
if (document.readyState === 'complete') comeca(); else addEventListener('load', comeca, { once: true });
