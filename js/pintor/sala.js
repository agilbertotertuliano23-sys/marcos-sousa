import * as T from 'three';
import { criaTinta } from './tinta.js';
import { criaMoveis } from './ambiente/moveis.js';
import { Builder } from './ambiente/kit.js';
import { oficina } from './ambiente/oficina.js';
import { estar } from './ambiente/estar.js';
import { estrutura, contatos } from './ambiente/casa.js';

export const PECAS = ['Lado', 'Teto', 'Moldura', 'Persiana', 'Fora', 'Carvalho'];

// A janela, o forro e a persiana mantêm a luz assada no Blender.
// O GLB reunia a janela, o rodapé frontal e a lata em Moldura.
function separaJanela(obj) {
  const g=obj.geometry, p=g.attributes.position, f=g.index.array;
  const ids=[];
  for(let i=0;i<f.length;i+=3) {
    const x=(p.getX(f[i])+p.getX(f[i+1])+p.getX(f[i+2]))/3+obj.position.x;
    if(x<.115) ids.push(f[i],f[i+1],f[i+2]);
  }
  g.setIndex(ids);
}

export function criaSala(cena,glb,texturas,moveis,leve) {
  glb.traverse(o=>{
    if(!o.isMesh) return;
    const nome=PECAS.find(n=>o.name.startsWith(n));
    if(!nome) {o.visible=false; return;}
    if(nome==='Moldura') separaJanela(o);
    o.material=new T.MeshBasicMaterial({map:texturas[nome],toneMapped:false,
      side:nome==='Persiana'?T.DoubleSide:T.FrontSide});
  });
  cena.add(glb);
  const tinta=criaTinta(cena,leve), sombra=contatos(cena);
  const abre=estrutura(cena,texturas.Carvalho);
  const b=new Builder();
  if(moveis){
    criaMoveis(cena,moveis,sombra.poe);
    estar(b,sombra.poe);
  }
  oficina(cena,tinta,b,sombra.poe,!moveis);
  const materiais=new T.MeshStandardMaterial({vertexColors:true,roughness:.66});
  materiais.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 ponto;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nponto=position;');
    s.fragmentShader='varying vec3 ponto; uniform sampler2D superficie;\n'+s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 local=vec2(ponto.x+ponto.z*.71,ponto.y+ponto.z*.33);
        float marcas=texture2D(superficie,local*.92).g;
        float fundo=smoothstep(-2.51,-2.06,ponto.z);
        diffuseColor.rgb*=.72+.19*fundo+.18*marcas;
        diffuseColor.rgb*=.70+.30*smoothstep(0.,.18,ponto.y);`);
    s.uniforms.superficie={value:tinta.parede.material.bumpMap};
  };
  const detalhes=b.mesh(materiais);
  detalhes.name='Ferramentas e decoração'; cena.add(detalhes);
  sombra.fecha();

  const teto=glb.getObjectByName('Teto'), fora=glb.getObjectByName('Fora');
  const ceu=new T.Color('#f3f0e8'), fundo=new T.Color('#293639');
  function vista(camera,modo) {
    const corte=modo==='maquete'||modo==='oficina'||camera.position.y>2.73;
    const tras=camera.position.z<0;
    abre(corte,tras,modo==='oficina');
    tinta.parede.visible=modo!=='oficina';
    teto.visible=!corte;
    fora.visible=!corte;
    cena.background=corte?ceu:fundo;
  }
  return {tinta,vista};
}
