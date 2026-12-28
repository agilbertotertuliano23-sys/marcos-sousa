import * as T from 'three';
import { CICLO } from './tinta.js';

// Duas demãos, na ida e na volta. A capa começa com o punho acima da cintura.
export const VOLTA = 6, CAPA = 2.4;
const partes = ['Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ArmTwist0','ArmTwist1','ForeArmTwist1','ForeArmTwist2','Trapezio','Escapula'];
const ossos = ['Hips','Spine','Spine1','Spine2','Neck','Head', ...['Left','Right'].flatMap(l => partes.map(p => l+p))];
const N = 2*CICLO, largura = 10+4*ossos.length;

// Valores gerados com os dois pés apoiados. A amostra seguinte à última é a primeira.
// Mantemos as correções da roupa, dedos e formas do ombro do clipe original.
export function demao(raiz, dados) {
  const a = new Int16Array(dados);
  if (a.length !== N*largura) throw Error('Trajetória incompleta');
  const busca = nome => raiz.getObjectByName(nome);
  const rotacoes = [busca('Rolo'), ...ossos.map(n => busca('mixamorig'+n))];
  const posicoes = [rotacoes[1],rotacoes[0]], q = new T.Quaternion(), v = new T.Vector3();
  const ler = (alvo,i) => alvo.set(a[i],a[i+1],a[i+2],a[i+3]).normalize();
  return f => {
    const k = Math.floor(f), t = f-k;
    let i = (k%N)*largura, j = ((k+1)%N)*largura;
    for(const no of posicoes){
      no.position.fromArray(a,i).lerp(v.fromArray(a,j),t).multiplyScalar(.0001);
      i+=3; j+=3;
    }
    for(const no of rotacoes){
      ler(no.quaternion,i).slerp(ler(q,j),t);
      i+=4; j+=4;
    }
  };
}

// Freia na parte mais rápida da descida e solta o braço na volta.
// A derivada é contínua na emenda e a segunda faixa tem um ritmo levemente diferente.
export function fasePintor(t) {
  const u = t / VOLTA, a = 2 * Math.PI * u;
  return N*u + 1.42*Math.sin(a) + 1.65*Math.sin(2*a) + .38*Math.sin(4*a);
}

export function cameraCapa(tempo, pos, dir, eixo) {
  const a = 2*Math.PI*tempo/VOLTA, altura = Math.cos(2*a-.05);
  // A câmera acompanha a transferência de peso, sem repetir cada tranco do braço.
  const x = 2.588 + .064*Math.sin(a-.25);
  pos.set(x,1.382+.047*altura,2.037-.028*altura+.044*Math.cos(a));
  dir.set(-.578-.018*Math.sin(a-.25),-.133+.158*altura,-.809).normalize();
  eixo?.set(.815+.045*Math.sin(a),1.14,.66);
}
