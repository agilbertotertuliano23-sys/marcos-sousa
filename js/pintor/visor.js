// Visor: girar, aproximar, trocar de vista, ver a malha e o esqueleto. Rosto e mãos acompanham o movimento.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { criaPintor } from './cena.js';

const $ = s => document.querySelector(s), canvas = $('#cena'), carga = $('#carga');
try {
  const p = await criaPintor(canvas, { progresso: v => { carga.lastElementChild.textContent = Math.round(Math.min(1, v) * 100) + '%'; } });
  const C = p.dados.camera, Q = p.dados.pontos, mais = (a, b) => a.map((x, i) => x + b[i]);
  const params = new URLSearchParams(location.search), inicial = params.get('vista');
  const detalhaRosto = nome => nome === 'rosto' || nome === 'perfil';
  const abreRosto = detalhaRosto(inicial);
  const quadroRosto = 36 / p.dados.fps;
  // No quadro 36 a cabeça está erguida e o rolo já passou pelo rosto.
  // Usa a transformação do próprio osso para enquadrar a cabeça de frente.
  p.tempo(quadroRosto);
  p.raiz.updateMatrixWorld(true);
  const esqueleto = p.corpo.skeleton, cabeca = esqueleto.getBoneByName('cabeca');
  const matriz = cabeca.matrixWorld.clone().multiply(esqueleto.boneInverses[esqueleto.bones.indexOf(cabeca)]).multiply(p.corpo.bindMatrix);
  const naCabeca = (y, z, x = 0) => new T.Vector3(x - .021, y, z).applyMatrix4(matriz).toArray();
  if (!abreRosto) p.tempo(0);
  // [posição, alvo, abertura, osso que a câmera acompanha]
  const VISTAS = { hero: [C.pos, C.alvo, C.fovV], frente: [mais(Q.cabeca, [.75, .02, -2.3]), mais(Q.cabeca, [.1, -.35, 0]), 34], costas: [mais(Q.cabeca, [1.1, .35, 2.5]), mais(Q.cabeca, [0, -.4, -.2]), 34],
    rosto: [naCabeca(1.664, .728), naCabeca(1.638, 0), 36, 'cabeca'],
    perfil: [naCabeca(1.653, .185, -.687), naCabeca(1.638, -.022), 36, 'cabeca'],
    maos: [mais(Q.mao_frente, [1.05, .22, .75]), mais(Q.mao_frente, [.08, -.10, .22]), 30, 'antebracoL'], corpo: [mais(Q.quadril, [2.7, .35, 1.5]), mais(Q.quadril, [-.25, -.05, -.25]), 42] };
  carga.hidden = true; $('#ficha').textContent = `${Math.round(p.faces / 1000)} mil faces, ${p.corpo.skeleton.bones.length} ossos, dedos articulados`;
  const orb = new OrbitControls(p.camera, canvas); orb.enableDamping = true; orb.dampingFactor = .08; orb.minDistance = .35; orb.maxDistance = 6; orb.maxPolarAngle = Math.PI * .52; orb.target.set(...C.alvo); orb.update();
  let rodando = !abreRosto && !matchMedia('(prefers-reduced-motion: reduce)').matches, viagem = null, antes = performance.now(), osso = null; const onde = new T.Vector3(), foi = new T.Vector3(); $('#pausa').textContent = rodando ? 'Pausar' : 'Continuar';
  const ossos = new T.SkeletonHelper(p.raiz); ossos.visible = false; ossos.material.depthTest = false; ossos.renderOrder = 5; p.cena.add(ossos);
  const fovDe = f => { const a = p.camera.aspect; return a >= 1.6 ? f : T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(f / 2)) * Math.min(1.9, 1.6 / a))); }; let fov = C.fovV;
  const ajusta = () => { p.tamanho(innerWidth, innerHeight); p.camera.fov = fovDe(fov); p.camera.updateProjectionMatrix(); }; addEventListener('resize', ajusta); ajusta();
  function vai(nome, ja) {
    document.querySelectorAll('[data-vista]').forEach(x => x.setAttribute('aria-pressed', x.dataset.vista === nome)); const [pos, alvo, f, o] = VISTAS[nome]; osso = o ? p.raiz.getObjectByName(o) : null; const d = new T.Vector3();
    if (osso) { const s = p.agora(); p.tempo(detalhaRosto(nome) ? quadroRosto : p.ENTRADA + 34 / 24); osso.getWorldPosition(foi); p.tempo(s); p.raiz.updateMatrixWorld(true); osso.getWorldPosition(onde); d.subVectors(onde, foi); foi.copy(onde); }
    viagem = { k: ja ? 1 : 0, p0: p.camera.position.clone(), a0: orb.target.clone(), f0: fov, p1: new T.Vector3(...pos).add(d), a1: new T.Vector3(...alvo).add(d), f1: f };
    if (ja) { p.camera.position.copy(viagem.p1); orb.target.copy(viagem.a1); fov = f; p.camera.fov = fovDe(f); p.camera.updateProjectionMatrix(); orb.update(); viagem = null; }
  }
  document.querySelectorAll('[data-vista]').forEach(b => { b.onclick = () => vai(b.dataset.vista); });
  if (Object.hasOwn(VISTAS,inicial)) vai(inicial, true);
  orb.addEventListener('start', () => { viagem = null; });
  $('#pausa').onclick = e => { rodando = !rodando; e.target.textContent = rodando ? 'Pausar' : 'Continuar'; };
  $('#refaz').onclick = () => { p.tempo(0); rodando = true; $('#pausa').textContent = 'Pausar'; };
  const chave = (id, f) => $(id).onclick = e => { const v = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', v); f(v); };
  const pele = p.corpo.material, argila = new T.MeshStandardMaterial({ color: 0xcac3b6, roughness: .82 });
  chave('#relevo', ativo => {
    const material = ativo ? argila : pele;
    material.wireframe = p.corpo.material.wireframe;
    p.corpo.material = material;
  });
  if (params.get('relevo') === '1') $('#relevo').click();
  chave('#malha', v => p.malhas.forEach(m => { m.material.wireframe = v; })); chave('#ossos', v => { ossos.visible = v; });
  p.r.setAnimationLoop(agora => {
    const dt = Math.min(.05, (agora - antes) / 1000); antes = agora; if (rodando) p.passo(Math.max(0, dt));
    if (osso) { osso.getWorldPosition(onde); const d = onde.clone().sub(foi); foi.copy(onde); p.camera.position.add(d); orb.target.add(d); if (viagem) for (const k of ['p0', 'a0', 'p1', 'a1']) viagem[k].add(d); }
    if (viagem) { viagem.k = Math.min(1, viagem.k + dt / .9); const e = 1 - (1 - viagem.k) ** 3; p.camera.position.lerpVectors(viagem.p0, viagem.p1, e); orb.target.lerpVectors(viagem.a0, viagem.a1, e); fov = viagem.f0 + (viagem.f1 - viagem.f0) * e; p.camera.fov = fovDe(fov); p.camera.updateProjectionMatrix(); if (viagem.k === 1) viagem = null; }
    orb.update(); p.desenha();
  });
  window.pintor = p; window.visor = { VISTAS, orb, vai, para: v => { rodando = !v; } };
} catch (e) { console.error(e); carga.textContent = 'Não consegui abrir o modelo 3D neste navegador. Atualize a página ou tente outro navegador.'; }
