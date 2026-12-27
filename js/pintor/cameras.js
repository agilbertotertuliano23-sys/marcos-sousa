import * as T from 'three';
import { DURACAO } from './tinta.js';

const v=new T.Vector3();
const rad=T.MathUtils.degToRad;
export function tomada(p,modo,aspecto,quadro) {
  const {x,y}=p.rolo.getWorldPosition(v);
  const estreito=Math.min(1,Math.max(0,(1.48-aspecto)/1.01));
  const pos=new T.Vector3(), alvo=new T.Vector3();
  let fov;
  if(modo==='maquete') {
    const d=22.2;
    alvo.set(2.49,.88,1.20);
    pos.set(.55,.91,.94).normalize().multiplyScalar(d).add(alvo);
    fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(5.48,5.24/aspecto)/d));
  } else if(modo==='oficina') {
    pos.set(3.26,1.53,1.50+estreito*.29);
    alvo.set(2.59,1.10,-1.92);
    fov=42+estreito*29;
  } else if(modo==='rolo') {
    pos.set(x+.39,y+.068,.461);
    alvo.set(x-.043,y-.044,.024);
    fov=32+26*estreito;
  } else {
    // O operador acompanha o tronco. A inclinação sobe menos que o rolo.
    const nivel=(y-.235)/1.855;
    const fim=T.MathUtils.smoothstep(quadro,DURACAO-32,DURACAO);
    pos.set(x+1.21+estreito*.27,1.02+.55*nivel,2.05+.43*estreito+fim*.64);
    alvo.set(x-.16-.28*estreito-fim*.27,.77+.83*nivel-.18*fim-.20*estreito,.28);
    fov=39+estreito*32+fim*10;
  }
  return {pos,alvo,fov};
}

export function enquadraJogo(p,modo,quadro) {
  const {pos,alvo,fov}=tomada(p,modo,p.camera.aspect,quadro);
  p.camera.position.copy(pos);
  p.camera.lookAt(alvo);
  p.camera.fov=fov;
  p.camera.updateProjectionMatrix();
  return alvo;
}

export function limitaOrbita(orb) {
  orb.minPolarAngle=rad(21); orb.maxPolarAngle=rad(78);
  orb.minAzimuthAngle=rad(-8); orb.maxAzimuthAngle=rad(87);
  orb.minDistance=5.8; orb.maxDistance=28;
  orb.enableDamping=true; orb.dampingFactor=.12;
  orb.enablePan=false; orb.rotateSpeed=.72;
}
