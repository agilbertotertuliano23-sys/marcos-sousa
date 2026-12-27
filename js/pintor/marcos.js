// O Marcos: malhas, imagens, um ciclo da pintura, olhos soltos que seguem o rolo e piscada.
import * as T from 'three';
import './juntas.js';

export const IMAGENS = {
  corpo: ['cor', 'normal', 'rug'], bone: ['cor', 'normal'], rosto: ['cor'], cabeca: ['cor'], olhos: ['cor'], cilios: ['cor']
};
const CAMPO = { cor: 'map', normal: 'normalMap', rug: 'roughnessMap' };
const LUGAR = { x: .931, z: .81284 };      // no primeiro quadro o rolo encosta na parede (z = 0) e o pé fica livre da janela
const OSSOS = { cabeca: 'mixamorigHead', mao: 'mixamorigLeftHand', maoTras: 'mixamorigRightHand', quadril: 'mixamorigHips' };

export async function carregaMarcos(gl, tex, D) {
  const nomes = Object.entries(IMAGENS).flatMap(([m, tipos]) => tipos.map(t => [m, t]));
  const [modelo, ...mapas] = await Promise.all([gl.loadAsync(`${D}marcos.glb`), ...nomes.map(([m, t]) => tex(`marcos_${m}_${t}`, t === 'cor'))]);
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
      if (m.roughnessMap) m.roughness = 1.35;      // a sala tem luz forte e perto: a pele fica menos molhada
      if (nome === 'cilios') m.depthWrite = false;
      m.needsUpdate = true;
    }
    o.frustumCulled = false;
    o.castShadow = nome !== 'cilios' && nome !== 'olhos';
    o.receiveShadow = nome !== 'cilios' && nome !== 'olhos';
    malhas.push(o);
    if (['corpo', 'rosto', 'cabeca'].includes(nome)) pele.push(o);
    faces += o.geometry.index.count / 3;
  });
  const no = n => raiz.getObjectByName(n), cabeca = no(OSSOS.cabeca), olhos = [no('OlhoEsquerdo'), no('OlhoDireito')];
  const mixer = new T.AnimationMixer(raiz), acao = mixer.clipAction(modelo.animations[0]);
  acao.setLoop(T.LoopOnce); acao.clampWhenFinished = true; acao.play();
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
        o.rotation.set(T.MathUtils.clamp(-Math.atan2(alvo.y, Math.hypot(alvo.x, alvo.z)) * .7, -.16, .20), T.MathUtils.clamp(Math.atan2(alvo.x, alvo.z) * .8, -.42, .42), 0, 'YXZ');
      }
    },
    pisca(segundos) {
      const t = (segundos + 1.9) % 3.4, v = t < .17 ? Math.sin(Math.PI * t / .17) : 0;
      for (const o of fecham) for (const n of ['eyeBlink_L', 'eyeBlink_R']) o.morphTargetInfluences[o.morphTargetDictionary[n]] = v;
    }
  };
}
