import * as T from 'three';
import { Builder } from './kit.js';

// Pranchas desencontradas, em escala real. Uma só malha para os dois ambientes.
function assoalho(cena, mapa) {
  const b=new Builder();
  for(let i=0;i<40;i++){
    const x=(i+.5)*.125;
    let z=-2.56;
    for(let j=0;z<5;j++){
      const fim=Math.min(5,z+(j===0?.42+(i*7%13)*.101:1.72));
      const v=(i+7*j)%10/10;
      const cor=new T.Color(z<0?'#937052':'#b78155').multiplyScalar(.81+.032*((i*7+j*19)%11));
      b.box(fim-z-.002,.028,.123,x,-.014,(z+fim)/2,cor,
        {rot:[0,Math.PI/2,0],uv:[0,v+.001,(fim-z)/1.72,v+.099]});
      z=fim;
    }
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,map:mapa,bumpMap:mapa,bumpScale:.00063,roughness:.45});
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 chao;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nchao=position;');
    s.fragmentShader='varying vec3 chao;\n'+s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 raio=vec2(chao.z-.47*chao.x, chao.x*.57);
        vec2 d=abs(raio-vec2(1.30,1.52));
        float sol=(1.-smoothstep(.48,.64,d.x))*(1.-smoothstep(.50,.61,d.y));
        sol*=.15+.85*smoothstep(.015,.067,min(abs(raio.x-1.30),abs(raio.y-1.38)));
        sol*=mix(1.,.25+.25*sin(raio.y*302.),smoothstep(1.37,1.46,raio.y));
        diffuseColor.rgb*=.55+.45*smoothstep(0.,.40,min(abs(chao.z),chao.x));`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance+=sol*diffuseColor.rgb*vec3(4.6,3.38,1.95);`);
  };
  const piso=b.mesh(mat,{cast:false});
  piso.name='Assoalho'; cena.add(piso);
}

export function contatos(cena) {
  const sombra=new Builder();
  const n=96, a=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=Math.abs((i%n+.5)/n-.5)*2, y=Math.abs((Math.floor(i/n)+.5)/n-.5)*2;
    a[4*i+3]=Math.round(158*(1-T.MathUtils.smoothstep((x**4+y**4)**.25,.22,.99)));
  }
  const mapa=new T.DataTexture(a,n,n); mapa.needsUpdate=true;
  mapa.magFilter=mapa.minFilter=T.LinearFilter;
  return {
    poe(x,z,w,d,rot=0,y=0) {
      const altura=y===0&&z>2.48&&x<3.45?.018:y+.002;
      sombra.plane(w,d,x,altura,z,0xffffff,{rot:[-Math.PI/2,0,rot]});
    },
    fecha(){
      const m=sombra.mesh(new T.MeshBasicMaterial({map:mapa,transparent:true,depthWrite:false}),{cast:false,receive:false});
      m.name='Contato dos móveis'; cena.add(m);
    }
  };
}

export function estrutura(cena,mapa) {
  assoalho(cena,mapa);
  protecao(cena);
  const solido=new Builder(), portal=new Builder(), limite=new Builder(), aros=new Builder();
  const creme='#d6c4a6', madeira='#905d39', tinta='#245053', borda='#eddec0';
  // A parede de trabalho ocupa o vão esquerdo. O vão central liga à oficina.
  limite.box(2.36,2.75,.114,1.18,1.375,-.058,'#b2a487');
  limite.box(2.36,.11,.037,1.18,.055,.018,borda);
  limite.box(2.36,.018,.046,1.18,.105,.023,'#faf0d4');
  limite.box(2.34,.026,.002,1.18,.103,.048,'#397599');
  limite.box(2.34,.002,.048,1.18,.115,.024,'#5391b4');
  portal.box(1.50,2.75,.115,4.25,1.375,-.058,creme);
  portal.box(1.50,.112,.033,4.25,.056,.016,borda);
  portal.box(1.14,.53,.115,2.93,2.485,-.058,creme);
  for(const x of [2.37,3.49]){
    portal.box(.085,2.24,.178,x,1.12,-.053,madeira,{shade:.63});
    portal.box(.014,2.24,.021,x+.027,1.12,.041,'#c49661');
  }
  portal.box(1.205,.093,.18,2.93,2.227,-.052,madeira);
  portal.box(1.154,.017,.142,2.93,.009,-.056,'#71533d');
  // Rodapé, guarnições e interruptor junto à porta.
  portal.box(.087,.126,.016,3.74,1.21,.008,'#efe2c4');
  portal.box(.039,.063,.019,3.74,1.21,.015,'#b3a687',{rot:[-.14,0,0]});
  solido.box(5.18,.18,7.76,2.45,-.118,1.22,'#352d27');
  solido.box(5.16,.052,7.74,2.45,-.04,1.22,'#714d32');
  solido.box(5.28,.061,7.86,2.45,-.235,1.22,'#b39972');
  solido.box(5.13,2.75,.125,2.435,1.375,-2.618,'#476568',{shade:.62});
  solido.box(.13,2.75,2.56,-.065,1.375,-1.28,'#486567');
  solido.box(.14,.14,2.56,.015,2.68,-1.28,'#65472e');
  solido.box(5,.13,.034,2.5,.065,-2.534,borda);
  for(const [a,b,c,d] of [[0,.74,0,2.75],[1.86,5,0,2.75],[.74,1.86,0,.98],[.74,1.86,2.06,2.75]])
    solido.box(.13,d-c,b-a,-.066,(d+c)/2,(a+b)/2,tinta);
  // Caixilho da oficina e vidro fosco no recorte da maquete.
  const vidros=new Builder();
  vidros.plane(1.111,1.02,1.108,1.58,-2.551,0xffffff);
  for (const x of [.54,1.108,1.676]) aros.box(.048,1.15,.068,x,1.58,-2.50,madeira);
  for (const y of [1.036,1.58,2.124]) aros.box(1.18,.046,.073,1.108,y,-2.50,madeira);
  for(let i=0;i<13;i++) aros.box(1.1,.018,.026,1.108,1.76+i*.026,-2.50,'#8a623e',{rot:[-.37,0,0]});
  const janela=vidros.mesh(new T.MeshBasicMaterial({color:'#fff3d8',toneMapped:false}),{cast:false});
  const fora=new T.Mesh(new T.PlaneGeometry(1.12,1.08),janela.material);
  fora.rotation.y=Math.PI/2; fora.position.set(-.118,1.52,1.3);
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.79});
  solido.box(.214,.204,5,.04,2.655,2.50,'#65472e');
  solido.box(2.36,.127,.19,1.18,2.69,-.031,'#63452e');
  solido.box(5.13,.105,.14,2.435,2.718,-2.618,'#65472e');
  const caixa=solido.mesh(m,{cast:false}), porta=portal.mesh(m,{cast:false}), fundo=limite.mesh(m,{cast:false});
  caixa.name='Casa'; porta.name='Vão da oficina'; fundo.name='Alvenaria';
  cena.add(caixa,porta,fundo,aros.mesh(m),janela,fora);
  const apoio=sombraBase(cena);
  return (corte,tras,oficina)=>{
    porta.visible=!corte&&!tras; fundo.visible=!tras&&!oficina;
    apoio.visible=corte&&!oficina;
    fora.visible=corte;
  };
}

// Lona de algodão com dobras junto às bordas. O centro fica esticado sob as botas.
function protecao(cena) {
  const g=new T.PlaneGeometry(2.42,1.43,72,34).rotateX(-Math.PI/2);
  const p=g.attributes.position, cores=[], cor=new T.Color('#cbbba1');
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), z=p.getZ(i);
    const borda=T.MathUtils.smoothstep(Math.abs(z),.43,.72)+T.MathUtils.smoothstep(Math.abs(x),1.075,1.21);
    const dobra=Math.sin(28*x+3*z)*Math.cos(11*z)+.6*Math.sin(14*x-24*z);
    const vinco=Math.exp(-Math.abs(z-.57-.019*Math.cos(x*13))*61);
    const y=.001+.004*borda*(1.7+dobra)+.021*vinco;
    p.setXYZ(i,x+.01*borda*Math.sin(z*13),y,z+.009*borda*Math.sin(x*11));
    const tom=(Math.abs(z)>.674||Math.abs(x)>1.161?.72:1)*(.95+.035*dobra-.18*vinco);
    cores.push(cor.r*tom,cor.g*tom,cor.b*tom);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(cores,3));
  g.computeVertexNormals();
  const lona=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
  lona.position.set(1.248,0,.772); lona.name='Lona de proteção'; lona.receiveShadow=true;
  cena.add(lona);
}

// Oclusão sob a madeira da maquete. Desaparece na câmera interna.
function sombraBase(cena) {
  const w=192,h=256,data=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){
    const x=Math.max(0,Math.abs((i/w-.5)*8)-2.59);
    const z=Math.max(0,Math.abs((j/h-.5)*10.5)-3.88);
    const d=x*x+z*z;
    data[4*(i+j*w)+3]=Math.round(65*Math.exp(-9*d)+66*Math.exp(-85*d));
  }
  const t=new T.DataTexture(data,w,h); t.needsUpdate=true;
  t.magFilter=t.minFilter=T.LinearFilter;
  const mesh=new T.Mesh(new T.PlaneGeometry(8,10.5),new T.MeshBasicMaterial({
    map:t,transparent:true,depthWrite:false,toneMapped:false}));
  mesh.name='Sombra da base'; mesh.rotation.x=-Math.PI/2;
  mesh.position.set(2.31,-.27,1.08); cena.add(mesh);
  return mesh;
}
