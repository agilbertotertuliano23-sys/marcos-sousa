// Boné de seis gomos. Os pontos são relativos ao eixo da cabeça, em mm.
import { Mesh } from 'three';
import { V, giro, construtorBone, sarja } from './bone-malha.js';

const { sin, cos, asin, abs, sqrt, PI } = Math;
const volta = u => u * giro;
const costura = t => Math.exp(-((sin(3 * t) / .115) ** 2));
const barra = t => 1681 + 25 * cos(t) + 7 * cos(t) ** 2;
function copa(t, v, folga = 0) {
  const d = Math.acos(-cos(t)) / .395;
  const base = barra(t) + 35 * sqrt(Math.max(0, 1 - d * d));
  const inicio = asin((base - 1694) / 126);
  const a = inicio + (PI / 2 - inicio) * v;
  const r = cos(a) ** .82 * (1 - .009 * costura(t) - .005 * cos(6 * t))
    + .005 * sin(t * 18 + v * 7) * (1 - v) ** 3;
  return V((106 * r + folga) * sin(t), 1694 + 126 * sin(a), (138 * r + folga) * cos(t) - 31);
}

function paineis({ grade, linha }) {
  grade(192, 36, (u, v) => copa(volta(u), .985 * v),
    (u, v) => .82 - .103 * costura(volta(u)) - .085 * Math.exp(-36 * v), 756, 198, false, true);
  // Acabamento da base e faixa interna junto à testa.
  grade(192, 3, (u, v) => copa(volta(u), 0, -v * 7), .48, 756, 7, true, true);
  grade(192, 4, (u, v) => copa(volta(u), .085 * v, -7), .38, 756, 16, true, true);
  linha(192, u => copa(volta(u), 0, -.3), 1.25, .73, 6);
  linha(432, u => copa(volta(u), .032, .16), .42, .94, 4, true);
  for (let i = 0; i < 6; i++) {
    const t = i * PI / 3;
    linha(42, v => copa(t, .97 * v, .36), .92, .73, 5);
    for (const s of [-1, 1]) {
      linha(138, v => copa(t + .024 * s / (1 - v * .86), v * .952, .15), .42, .95, 4, true);
    }
    // Ilhós bordado no plano tangente de cada gomo.
    const a = t + PI / 6, p = copa(a, .49);
    const x = copa(a + .001, .49).sub(p).normalize();
    const z = x.clone().cross(copa(a, .491).sub(p)).normalize();
    const y = z.clone().cross(x);
    const anel = (u, r, h) => p.clone().addScaledVector(x, r * cos(volta(u)))
      .addScaledVector(y, r * sin(volta(u))).addScaledVector(z, h);
    grade(20, 1, (u, v) => anel(u, 2.72 - 2.7 * v, .23), .088, 17, 3, false, true);
    linha(20, u => anel(u, 3.18, .52), 1.07, .79, 7);
  }
  // Botão recoberto no topo.
  grade(36, 8, (u, v) => {
    const a = 1.566 * v, r = 10.5 * cos(a);
    return V(r * sin(volta(u)), 1818.7 + 5 * sin(a), -31 + r * cos(volta(u)));
  }, .77, 66, 12, false, true);
}

function fecho({ grade, linha }) {
  const cinta = (u, v, r = 0) => {
    const t = PI + (u - .5) * .92;
    return V((105 + r) * sin(t), barra(t) - 1 + 17 * v, (137 + r) * cos(t) - 31);
  };
  grade(42, 4, (u, v) => cinta(u, v), .74, 96, 17);
  for (const v of [.1, .9]) linha(69, u => cinta(u, v, .3), .53, .93, 4, true);
  for (const u of [.66, .74]) linha(6, v => cinta(u, v, 1), 1.8, .29, 7);
  for (const v of [0, 1]) linha(6, u => cinta(.66 + .08 * u, v, 1), 1.8, .29, 7);
}

function pala({ grade, linha }) {
  // As duas faces compartilham a mesma curva transversal, com caída nas laterais.
  function ponto(u, v, h = 0) {
    const s = 2 * u - 1, a = s * PI / 2, raiz = copa(s * 1.05, 0, -1.8);
    raiz.y += 3.75;
    const fim = V(97 * sin(a), 1705 - 31 * abs(sin(a)) ** 2.15, 49 + 127 * cos(a) ** .82);
    const p = raiz.lerp(fim, v);
    p.y += 2.3 * sin(PI * v) + h;
    return p;
  }
  grade(84, 16, (u, v) => ponto(u, v), .812, 216, 72, true);
  grade(84, 16, (u, v) => ponto(u, v, -4.2), (u, v) => .44 + .17 * v, 216, 72);
  grade(84, 2, (u, v) => ponto(u, 1, -4.2 * (1 - v)), .7, 300, 4);
  grade(84, 1, (u, v) => ponto(u, 0, -4.2 * v), .46, 225, 4);
  for (const u of [0, 1]) grade(16, 2, (v, h) => ponto(u, v, -4.2 * h), .67, 26, 4, u === 0);
  for (const h of [-3.9, -.4]) linha(96, u => ponto(u, 1, h), .79, .82, 6);
  for (let i = 0; i < 5; i++) {
    linha(204, u => ponto(u, .95 - .052 * i, .12), .42, .95, 4, true);
  }
  linha(126, u => ponto(u, .95, -4.27), .46, .69, 4, true);
}

// A transformação inversa do repouso prende a peça rígida ao osso animado.
export function criaBone(corpo) {
  const malha = construtorBone();
  paineis(malha);
  fecho(malha);
  pala(malha);
  const bone = new Mesh(malha.geometria(), sarja());
  bone.name = 'BoneMarcos';
  bone.castShadow = bone.receiveShadow = true;
  const esq = corpo.skeleton, cabeca = esq.getBoneByName('cabeca');
  bone.matrixAutoUpdate = false;
  bone.matrix.copy(esq.boneInverses[esq.bones.indexOf(cabeca)]).multiply(corpo.bindMatrix);
  cabeca.add(bone);
  return bone;
}

