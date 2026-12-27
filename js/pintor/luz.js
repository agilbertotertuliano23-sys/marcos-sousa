// Luzes do personagem, lidas da própria cena do Blender (cena.json). A sala já vem com a luz assada nas texturas.
import * as T from 'three';

export function criaLuz(cena, dados, { sombra = 2048 } = {}) {
  const luzes = {};
  for (const d of dados.luzes) {
    if (d.nome === 'Reflexo') continue;                       // só clareia a parede, e a parede já vem com a luz assada
    const l = new T.SpotLight(new T.Color().setRGB(...d.cor), d.cd * (d.nome === 'Janela' ? .45 : 1), 0, Math.min(d.ang, 1.35), d.penumbra, 2), dir = new T.Vector3(...d.dir);
    l.position.set(...d.pos); if (d.nome === 'Janela') l.position.addScaledVector(dir, -.45);           // luz larga e perto: recua para não estourar no braço
    l.target.position.copy(l.position).add(dir); cena.add(l, l.target); luzes[d.nome] = l;
  }
  // Uma única projeção de sombra para as duas salas, incluindo o pintor em movimento.
  const sol = new T.DirectionalLight(0xffedcf, .80);
  sol.target.position.set(2.5,.8,1.20);
  sol.position.set(6.8,7.8,7.6);
  sol.castShadow = true;
  Object.assign(sol.shadow.camera, {left:-4.9,right:4.9,bottom:-4.6,top:4.6,near:1,far:19});
  sol.shadow.camera.updateProjectionMatrix();
  sol.shadow.mapSize.set(sombra, sombra);
  sol.shadow.bias = -.00028; sol.shadow.normalBias = .006; sol.shadow.radius = 3;
  const ambiente = new T.HemisphereLight(0xfff8eb,0xe9c7a5,.56);
  const bancada = new T.PointLight(0xffd496,1.16,2.62);
  bancada.position.set(2.82,1.92,-1.97);
  cena.add(sol,sol.target,ambiente,bancada);
  Object.assign(luzes,{sol,ambiente,bancada});
  return luzes;
}
