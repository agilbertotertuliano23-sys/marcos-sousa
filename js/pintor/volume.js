import { MathUtils, Vector3 } from 'three';
import { detalha } from './subdivisao.js';

const s = MathUtils.smoothstep, mix = MathUtils.lerp;

// O rosto acompanha o crânio. A mistura com o pescoço termina sob a mandíbula.
function fixaQueixo(g, cabeca) {
  const { position, skinIndex: ids, skinWeight: pesos } = g.attributes;
  if (!ids || !pesos) return;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i), z = position.getZ(i);
    if (y < 1.47) continue;
    const k = Math.max(s(y, 1.47, 1.518) * s(z, .005, .035), s(y, 1.5, 1.574));
    if (k === 1) {
      ids.setXYZW(i, cabeca, 0, 0, 0);
      pesos.setXYZW(i, 1, 0, 0, 0);
    } else if (k > 0) {
      const off = i * 4;
      let menor = off;
      for (let j = off; j < off + 4; j++) {
        if (ids.array[j] === cabeca) { menor = j; break; }
        if (pesos.array[j] < pesos.array[menor]) menor = j;
      }
      ids.array[menor] = cabeca;
      for (let j = off; j < off + 4; j++) pesos.array[j] = pesos.array[j] * (1 - k) + (j === menor ? k : 0);
    }
  }
  ids.needsUpdate = pesos.needsUpdate = true;
}

// Profundidade em mm/256, com passo de 0,5 mm. A base neutra ICT FaceKit
// foi alinhada aos 68 pontos de Marcos e esculpida no sistema UV do pintor.
function perfil(h, x, y) {
  const u = 159.5 + x * 2, v = (1715 - y) * 2 - .5;
  const i = Math.floor(u), j = Math.floor(v), k = i + 320 * j;
  const base = mix(mix(h[k], h[k + 1], u - i), mix(h[k + 320], h[k + 321], u - i), v - j) / 256;
  // A córnea se projeta entre as pálpebras. Os cantos e os sulcos recuam.
  const dx = Math.abs(x) - 37.6, dy = y - 1655.4;
  if (Math.abs(dx) > 23 || Math.abs(dy) > 16) return base;
  const t = dx / 18, arco = Math.max(0, 1 - t*t), centro = .7*t - 1.45*t*t;
  const curva = (d, r) => Math.exp(-((d/r)**2));
  const sup = dy - centro - 4.2*arco, inf = dy - centro + 5.1*arco;
  const relevo = 1.45*curva(dx,8)*curva(dy,6) + arco * (
    .88*curva(sup,1.15) - .68*curva(sup-2.7,1.25)
    + .52*curva(inf,1.25) - .45*curva(inf+2.6,1.8));
  return base + relevo;
}

export function modela(obj, altura) {
  const g = obj.geometry, esq = obj.skeleton;
  const cabeca = esq.bones.findIndex(b => b.name === 'cabeca');
  if (cabeca === -1) return;
  fixaQueixo(g, cabeca);
  if (!altura || altura.length !== 320 * 400) return;
  const sombra = !g.attributes.mapaRosto, tris = sombra ? null : detalha(g, cabeca);
  const { position: p, normal: n, mapaRosto: uv } = g.attributes;
  const peso = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) <= .04 || p.getY(i) < 1.52 || p.getY(i) > 1.71) continue;
    const x = uv ? (uv.getX(i) - .5) * 384 : p.getX(i) * 1000 + 21;
    const y = uv ? 1770 - 300 * uv.getY(i) : p.getY(i) * 1000;
    const largura = 48 + 24 * s(y, 1530, 1574);
    const k = (1 - s(Math.abs(x), largura - 22, largura)) * s(y, 1521, 1549)
      * (1 - s(y, 1674, 1704)) * s(p.getZ(i), .04, .063);
    if (k <= 0) continue;
    peso[i] = k;
    const testa = 4 * s(y, 1675, 1698);
    p.setZ(i, mix(p.getZ(i), (perfil(altura, x, y) + testa) * .001, k));
  }
  p.needsUpdate = true;
  if (sombra) return;

  // Normais por área, unificadas nas divisões da textura antiga.
  const soma = new Map(), porVertice = new Map();
  const a = new Vector3(), b = a.clone(), c = a.clone();
  function acumula(i, v) {
    if (!peso[i]) return;
    if (!porVertice.has(i)) {
      const chave = (Math.round(p.getX(i) * 1e5) * 30000 + Math.round(p.getY(i) * 1e5)) * 30000 + Math.round(p.getZ(i) * 1e5);
      if (!soma.has(chave)) soma.set(chave, new Vector3());
      porVertice.set(i, soma.get(chave));
    }
    porVertice.get(i).add(v);
  }
  for (let k = 0; k < tris.length; k += 3) {
    const i = tris[k], j = tris[k + 1], l = tris[k + 2];
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, j).sub(a);
    c.fromBufferAttribute(p, l).sub(a);
    b.cross(c);
    if (b.z < 0) b.negate();
    acumula(i, b); acumula(j, b); acumula(l, b);
  }
  for (const v of soma.values()) v.normalize();
  for (let i = 0; i < n.count; i++) {
    if (p.getY(i) < 1.5) continue;
    a.fromBufferAttribute(n, i);
    const v = porVertice.get(i);
    if (v && v.lengthSq()) a.lerp(v, s(peso[i], 0, .3));
    a.normalize();
    n.setXYZ(i, a.x, a.y, a.z);
  }
  n.needsUpdate = true;
}

