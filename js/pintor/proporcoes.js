// Medidas em milímetros no repouso. Centro da testa em x = -21 mm.
// As distâncias foram comparadas depois de nivelar a linha das pupilas.
import { MathUtils, Vector3 } from 'three';

const s = MathUtils.smoothstep;
const gauss = t => Math.exp(-t * t);
function ajusta(x, y, z, ponto) {
  const l = Math.abs(x), lado = Math.sign(x);
  const frente = s(z, 39, 76);
  const area = (u, v, largura, altura) => gauss((l - u) / largura) * gauss((y - v) / altura);
  const maca = area(68, 1626, 31, 44) * s(z, -32, 28);
  const mandibula = area(62, 1566, 32, 39) * s(z, -31, 27);
  const queixo = area(0, 1532, 40, 21) * s(z, 30, 78);
  const temporas = area(82, 1661, 24, 37) * s(z, -32, 30);
  const orelha = area(102, 1625, 13, 32) * gauss((z + 24) / 27);

  // Canto externo dos olhos, arco menos inclinado e volume sob a pálpebra.
  const canto = area(56, 1654, 10, 13);
  const pupila = area(37, 1654, 12, 12);
  const arco = area(27, 1676, 25, 10);
  const bolsa = area(38, 1645, 16, 3.9), sulco = area(39, 1640, 15, 2.6);

  // Nariz mais largo nas asas, com ponta arredondada e levemente elevada.
  const nariz = area(0, 1617, 17, 15), asa = area(20, 1612, 10, 12);
  const raiz = area(0, 1640, 13, 16);
  const labio = area(0, 1579, 22, 13), cantos = area(30, 1574, 11, 11);
  const vinco = area(26 + 10 * (1 - s(y, 1576, 1607)), 1590, 3.5, 16);

  const dx = 4.8 * maca + 4.3 * mandibula + 1.7 * temporas - 5.2 * orelha
    + frente * (.5 * canto - .85 * pupila + 1.33 * asa + 1.13 * cantos + .055 * l * queixo);
  const dy = -2.45 * queixo - 1.9 * mandibula - 2.2 * orelha
    + frente * (3.1 * arco + 2.3 * nariz + .7 * asa + 1.2 * labio - .7 * cantos);
  const dz = 2.3 * maca + 1.5 * mandibula - 1.3 * queixo
    + frente * (.65 * arco + .86 * bolsa - .5 * sulco - 2.9 * nariz - 1.9 * raiz
      + .96 * asa + .92 * labio - .97 * vinco);
  return ponto.set(x + lado * s(l, 0, 6) * dx, y + dy, z + dz);
}

export function refinaTracos(g) {
  const { position: p, normal: n } = g.attributes;
  const a = new Vector3(), b = a.clone(), c = a.clone(), u = a.clone(), v = a.clone();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 1000 + 21, y = p.getY(i) * 1000, z = p.getZ(i) * 1000;
    if (y < 1480 || y > 1760 || z < -78 || Math.abs(x) > 135) continue;
    ajusta(x, y, z, a);
    p.setXYZ(i, (a.x - 21) / 1000, a.y / 1000, a.z / 1000);
    c.fromBufferAttribute(n, i);
    u.set(0, Math.abs(c.y) < .9 ? 1 : 0, Math.abs(c.y) < .9 ? 0 : 1).cross(c).normalize();
    v.crossVectors(c, u);
    ajusta(x + .1 * u.x, y + .1 * u.y, z + .1 * u.z, b).sub(a);
    ajusta(x + .1 * v.x, y + .1 * v.y, z + .1 * v.z, c).sub(a);
    u.crossVectors(b, c).normalize();
    n.setXYZ(i, u.x, u.y, u.z);
  }
  p.needsUpdate = n.needsUpdate = true;
}

