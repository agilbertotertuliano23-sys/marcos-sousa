import * as T from 'three';
import { pega } from '../pacote.js';

// Atlas CC0 da Oficina de Maquetes. Uma célula por acabamento, 4 × 3.
// O azul do mapa de detalhe contém a rugosidade. R e G são a normal tangente.
export async function carregaMoveis(pasta, carrega, conta) {
  const [itens, bin, atlas, detalhe] = await Promise.all([
    fetch(pasta+'moveis.json').then(r=>r.json()), conta(pega(pasta+'moveis.bin')),
    carrega('moveis_cor', true), carrega('moveis_relevo')
  ]);
  return {itens, bin, atlas, detalhe};
}

export function criaMoveis(cena, {itens,bin,atlas,detalhe}, sombra) {
  const mat = new T.MeshStandardMaterial({map:atlas,normalMap:detalhe,
    normalScale:new T.Vector2(.72,-.72),roughnessMap:detalhe,roughness:1,side:T.DoubleSide});
  mat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', T.ShaderChunk.roughnessmap_fragment
        .replace('texelRoughness.g','clamp(texelRoughness.b,.22,.95)'))
      .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps
        .replace('mapN.xy *= normalScale;', 'mapN.z=sqrt(max(.04,1.-dot(mapN.xy,mapN.xy))); mapN.xy *= normalScale;'));
  };
  const geos = new Map();
  function decodifica(id) {
    const {mm,pos,vertices,indices}=itens[id];
    const raw=new Int16Array(bin,pos,vertices*9), g=new T.BufferGeometry();
    const p=new Float32Array(vertices*3), n=new Float32Array(vertices*3), uv=new Float32Array(vertices*2);
    const faixa=x=>T.MathUtils.clamp(x/256,.002,.998);
    for(let i=0;i<vertices;i++){
      const k=i*9;
      for(let j=0;j<3;j++){
        p[3*i+j]=mm[j]/1000*(raw[k+j]/32766+(j===1?.5:0));
        n[3*i+j]=raw[k+j+3]/32767;
      }
      const cel=raw[k+8];
      uv[i*2]=(cel%4+faixa(raw[k+6]))/4;
      uv[i*2+1]=(Math.floor(cel/4)+1-faixa(raw[k+7]))/3;
    }
    g.setAttribute('position',new T.BufferAttribute(p,3));
    g.setAttribute('normal',new T.BufferAttribute(n,3));
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.setIndex(new T.BufferAttribute(new Uint16Array(bin,pos+vertices*18,indices),1));
    return g;
  }
  function movel(id,x,z,angulo=0,escala=1,y=0) {
    if(!geos.has(id)) geos.set(id,decodifica(id));
    const m=new T.Mesh(geos.get(id),mat);
    m.position.set(x,y,z); m.rotation.y=angulo;
    m.scale.setScalar(escala);
    m.name=id; m.castShadow=m.receiveShadow=true;
    cena.add(m);
    const [w,,d]=itens[id].mm;
    sombra(x,z,w*.00145*escala,d*.0016*escala,angulo,y);
    return m;
  }
  // Mobiliário afastado da parede de trabalho. O corredor à direita
  // deixa livre a passagem até a bancada.
  movel('sofa_02',.56,3.56,-Math.PI/2,1.09);
  movel('modern_coffee_table_01',1.78,3.53,Math.PI/2);
  movel('modern_arm_chair_01',2.98,4.18,-2.10,.94);
  movel('side_table_01',.52,2.22,-Math.PI/2,.89);
  movel('ceramic_vase_04',.49,2.23,0,.78,.491);
  movel('modern_wooden_cabinet',4.59,3.21,Math.PI/2,.93);
  movel('ceramic_vase_04',4.58,3.86,0,1.27,.632);
  movel('wooden_bookshelf_worn',.44,-1.60,Math.PI/2,.97);
  movel('metal_office_desk',2.76,-2.03);
  movel('dining_chair_02',2.10,-1.18,Math.PI+.24,.94);
}
