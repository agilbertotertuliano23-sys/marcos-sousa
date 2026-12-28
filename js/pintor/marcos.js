// O Marcos: malhas, imagens, um ciclo da pintura, olhos soltos que seguem o rolo e piscada.
import * as T from 'three';
import './juntas.js';

const ARQ = 'marcos2';      // muda a cada versão: o navegador guarda imagens e modelo por 7 dias
export const IMAGENS = {
  corpo: ['cor', 'normal', 'rug'], bone: ['cor', 'normal'], rosto: ['cor', 'rug'], cabeca: ['cor'], olhos: ['cor'], cilios: ['cor'], pelos: ['cor']
};
const FIOS = ['cilios', 'pelos'], SEM_SOMBRA = [...FIOS, 'olhos'];
// A luz da janela não faz sombra: sem isso ela risca de branco a beira do queixo e do nariz, vista de lado.
const BEIRA = '( .06 + .50 * smoothstep( .10, .55, dot( geometryNormal, geometryViewDir ) ) )';
const CAMPO = { cor: 'map', normal: 'normalMap', rug: 'roughnessMap' };
const LUGAR = { x: .931, z: .81284 };      // no primeiro quadro o rolo encosta na parede (z = 0) e o pé fica livre da janela
const OSSOS = { cabeca: 'mixamorigHead', mao: 'mixamorigLeftHand', maoTras: 'mixamorigRightHand', quadril: 'mixamorigHips' };

// Pelo e olho com menos reflexo: sem isso o fio escuro vira claro contra a luz da sala.
function reflexo(m, k) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    reflectedLight.directSpecular *= ${k}; reflectedLight.indirectSpecular *= ${k};`); };
  m.customProgramCacheKey = () => 'reflexo' + k;
}

export async function carregaMarcos(gl, tex, D) {
  const nomes = Object.entries(IMAGENS).flatMap(([m, tipos]) => tipos.map(t => [m, t]));
  const [modelo, ...mapas] = await Promise.all([gl.loadAsync(`${D}${ARQ}.glb`), ...nomes.map(([m, t]) => tex(`${ARQ}_${m}_${t}`, t === 'cor'))]);
  const imagens = {};
  nomes.forEach(([m, t], i) => { (imagens[m] ??= {})[CAMPO[t]] = mapas[i]; });
  return { modelo, imagens };
}

export function montaMarcos({ modelo, imagens }, tinta) {
  const raiz = modelo.scene, malhas = [], pele = []; let faces = 0;
  raiz.rotation.y = Math.PI;
  raiz.position.set(LUGAR.x, 0, LUGAR.z);
  raiz.traverse(o => {
    if (!o.isMesh) return;
    const nome = o.material.name, m = o.material;
    if (nome === 'manga') o.material = tinta.manga;
    else {
      Object.assign(m, imagens[nome] || {});
      if (m.roughnessMap) m.roughness = 1;
      if (FIOS.includes(nome)) { m.depthWrite = false; reflexo(m, '.08'); }
      if (nome === 'olhos') reflexo(m, '.55');
      if (nome === 'rosto' || nome === 'cabeca') reflexo(m, BEIRA);
      m.needsUpdate = true;
    }
    o.frustumCulled = false;
    o.castShadow = !SEM_SOMBRA.includes(nome);
    o.receiveShadow = !SEM_SOMBRA.includes(nome);
    malhas.push(o);
    if (['corpo', 'rosto', 'cabeca'].includes(nome)) pele.push(o);
    faces += o.geometry.index.count / 3;
  });
  const no = n => raiz.getObjectByName(n), cabeca = no(OSSOS.cabeca), olhos = [no('OlhoEsquerdo'), no('OlhoDireito')];
  const mixer = new T.AnimationMixer(raiz), acao = mixer.clipAction(modelo.animations[0]);
  acao.setLoop(T.LoopOnce); acao.clampWhenFinished = true; acao.play();
  let baixa = 0;      // quanto o olhar desce: a pálpebra acompanha
  const fecham = malhas.filter(o => 'eyeBlink_L' in (o.morphTargetDictionary || {})), alvo = new T.Vector3();
  return {
    raiz, malhas, pele, faces, cabeca, olhos, rolo: no('Rolo'), corpo: no('Corpo'),
    mao: no(OSSOS.mao), maoTras: no(OSSOS.maoTras), quadril: no(OSSOS.quadril),
    pes: ['Left', 'Right'].map(l => [no(`mixamorig${l}Foot`), no(`mixamorig${l}ToeBase`)]),
    pose(segundos, deslocamento) {
      raiz.position.x = LUGAR.x + deslocamento;
      acao.paused = false; acao.enabled = true;
      acao.time = Math.min(segundos, modelo.animations[0].duration - 1e-4);
      mixer.update(0);
    },
    // cada olho gira no próprio centro; o resto do movimento fica com a cabeça
    olha(ponto) {
      cabeca.updateWorldMatrix(true, false);
      for (const o of olhos) {
        cabeca.worldToLocal(alvo.copy(ponto)).sub(o.position);
        o.rotation.set(T.MathUtils.clamp(-Math.atan2(alvo.y, Math.hypot(alvo.x, alvo.z)) * .7, -.14, .16), T.MathUtils.clamp(Math.atan2(alvo.x, alvo.z) * .8, -.34, .34), 0, 'YXZ');
      }
      baixa = T.MathUtils.clamp((olhos[0].rotation.x + olhos[1].rotation.x) * .6, -.12, .16);
    },
    pisca(segundos) {
      const t = segundos % 6, dt = Math.min(Math.abs(t-1.57),Math.abs(t-4.85));
      const v = Math.max(baixa, 1-T.MathUtils.smoothstep(dt, .009, .098));
      for (const o of fecham) for (const n of ['eyeBlink_L', 'eyeBlink_R']) o.morphTargetInfluences[o.morphTargetDictionary[n]] = v;
    }
  };
}
