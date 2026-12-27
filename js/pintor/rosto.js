// O centro da cabeça em repouso fica 21 mm à esquerda da origem do GLB.
// u e v são calculados antes do ajuste. A pele acompanha a animação do esqueleto.
import * as T from 'three';
import { suavizaBarba } from './contorno.js';
import { modela } from './volume.js';
import { refinaTracos } from './proporcoes.js';
import { peleComOlhar } from './olhar.js';

const suave = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
const sino = (x, r) => Math.exp(-((x / r) ** 2));

function forma(x, y, z, v) {
  const l = Math.abs(x), s = Math.sign(x);
  const frente = suave(32, 70, z), baixo = suave(1470, 1520, y);
  const local = (px, py, rx, ry) => sino(l - px, rx) * sino(y - py, ry);
  const arco = local(34, 1675, 28, 13), olho = local(37, 1654, 19, 11);
  const asa = local(18, 1610, 12, 12), nariz = local(0, 1626, 18, 24);
  const maca = local(55, 1622, 30, 35), queixo = local(0, 1534, 41, 23);
  const maxilar = local(63, 1548, 34, 34) * suave(-22, 38, z) * baixo;
  const orelha = local(110, 1625, 15, 30) * sino(z + 23, 32);
  const labio = 1.7 * local(8, 1581, 18, 5.6) + 2.25 * local(0, 1569, 21, 5.9)
    - 1.1 * local(0, 1576, 24, 3.3);
  const dx = (2.3 * asa + .9 * olho + 3.8 * maca) * frente
    + 1.9 * maxilar - 4 * orelha;
  const dy = (1.8 * arco + 2.0 * asa + 1.3 * nariz + 6.3 * queixo) * frente + 2.6 * maxilar;
  const dz = -4.6 * arco + 4.2 * olho - 5.6 * nariz + 1.7 * asa + 3.4 * maca
    + labio + 3.2 * local(31, 1580, 30, 29) - 6.3 * queixo;
  return v.set(x + s * dx, y + dy, z + dz * frente);
}

function ajusta(g, pele) {
  const { position: p, normal: n } = g.attributes;
  const mapa = pele && new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  const a = new T.Vector3(), b = a.clone(), c = a.clone(), u = a.clone(), v = a.clone();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 1000 + 21, y = p.getY(i) * 1000, z = p.getZ(i) * 1000;
    if (y < 1465 || y > 1775 || z < -90 || Math.abs(x) > 150) continue;
    if (mapa) {
      const ang = Math.atan2(x, z + 32);
      const faixa = T.MathUtils.lerp(x, 105 * ang, suave(.34, 1.35, Math.abs(ang)));
      const peso = suave(-28, -5, z) * Math.max(suave(1490, 1518, y), suave(39, 74, z));
      mapa.setXYZ(i, .5 + faixa / 384, (1770 - y) / 300, peso);
    }
    forma(x, y, z, a);
    p.setXYZ(i, (a.x - 21) * .001, a.y * .001, a.z * .001);
    if (!pele) continue;
    // Transforma as duas tangentes para manter as normais contínuas nas costuras UV.
    c.fromBufferAttribute(n, i);
    u.set(0, Math.abs(c.y) < .9 ? 1 : 0, Math.abs(c.y) < .9 ? 0 : 1).cross(c).normalize();
    v.crossVectors(c, u);
    forma(x + .1 * u.x, y + .1 * u.y, z + .1 * u.z, b).sub(a);
    forma(x + .1 * v.x, y + .1 * v.y, z + .1 * v.z, c).sub(a);
    u.crossVectors(b, c).normalize();
    n.setXYZ(i, u.x, u.y, u.z);
  }
  if (mapa) g.setAttribute('mapaRosto', mapa);
  p.needsUpdate = true;
  n.needsUpdate = true;
}

function apara(g, acessorios) {
  // O boné antigo e a pulseira estão na mesma malha. Preserva a pulseira,
  // os pelos dos braços e o cabelo curto, já que a textura traz a barba.
  const p = g.attributes.position, f = g.index.array, manter = new f.constructor(f.length);
  let t = 0;
  for (let i = 0; i < f.length; i += 3) {
    const a = f[i], b = f[i + 1], c = f[i + 2];
    if (p.getY(a) > 1.44 && (acessorios || p.getY(a) > 1.66 ||
      (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 > -.060)) continue;
    manter[t++] = a; manter[t++] = b; manter[t++] = c;
  }
  g.setIndex(new T.BufferAttribute(manter.slice(0, t), 1));
  if (acessorios) return;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 1.44 || p.getZ(i) > -.052) continue;
    const x = p.getX(i) + .021, z = p.getZ(i) + .031;
    const k = Math.min(.96, 1.025 / Math.hypot(x / .102, z / .132));
    p.setXYZ(i, x * k - .021, p.getY(i), z * k - .031);
  }
  p.needsUpdate = true;
}

export function aplicaRosto(obj, mapa, altura) {
  if (obj.name.startsWith('Fios')) return apara(obj.geometry, false);
  if (obj.name.startsWith('Acessorios')) return apara(obj.geometry, true);
  if (obj.name.startsWith('Sombra')) {
    ajusta(obj.geometry, false);
    modela(obj, altura);
    refinaTracos(obj.geometry);
    return;
  }
  if (!obj.name.startsWith('Pintor')) return;
  suavizaBarba(obj.geometry);
  ajusta(obj.geometry, true);
  modela(obj, altura);
  refinaTracos(obj.geometry);
  return peleComOlhar(obj, mapa);
}

