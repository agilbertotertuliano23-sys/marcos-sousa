import * as T from 'three';

export const CORES = [
  ['Azul-petróleo', '#326467'], ['Argila', '#bb6042'],
  ['Oliva', '#828855'], ['Azul-ardósia', '#436386'], ['Areia', '#d2af81']
];
export const CICLO = 62, PASSO = .15, FAIXAS = 6;
const BORDA = 1.415, ALTO = CICLO - 1, FINAL = (FAIXAS-1)*CICLO + ALTO;
export const DURACAO = FINAL + 32;

export function passada(quadro) {
  const f = T.MathUtils.clamp(quadro, 0, DURACAO);
  const faixa = Math.min(FAIXAS - 1, Math.floor(f / CICLO));
  return { faixa, fase: f - faixa*CICLO, deslocamento: faixa*PASSO,
    progresso: f / DURACAO, acabamento: T.MathUtils.smoothstep(f, FINAL, DURACAO) };
}

// Distâncias em metros na parede. A passada anterior é permanente. Na
// sobreposição o rolo avança 15 cm com uma manga de 23 cm.
const pintura = `
  vec2 p = paredeXY;
  vec2 gr = texture2D(grao, p*vec2(1.35,1.15)).rg;
  float fibra = texture2D(grao, p*vec2(1.38,.075)).g;
  float manchas = texture2D(grao,p*.13).b;
  float largura = max(.00085,fwidth(p.x));
  float pente = texture2D(grao,vec2(p.x*.084,.65)).r;
  float topo = 2.108 + (fibra-.5)*.030 + (gr.r-.5)*.009 + (pente-.5)*.033
    + .013 * sin(floor(p.x/.152) * 3.8);
  float borda = p.x + .003*(gr.g-.5);
  float pronta = (1.-smoothstep(anterior-largura, anterior+largura, borda))
    * (1.-smoothstep(topo-.011,topo+.007,p.y));
  float nova = (1.-smoothstep(direita-largura,direita+largura,borda))
    * smoothstep(frente-.003,frente+.008,p.y+(gr.r-.5)*.007)
    * (1.-smoothstep(topo-.011,topo+.007,p.y));
  float faixa = max(pronta,nova) * smoothstep(.176,.187,p.y+(fibra-.5)*.012);
  float cobertura = mix(faixa,1.,arremate);
  float perto = smoothstep(anterior-.080,anterior-.066,borda);
  float molhado = nova*perto*(1.-arremate);
  // Segunda demão na abertura. O reflexo segue o contato e vai assentando na faixa anterior.
  vec2 d = p - contato;
  float trilha = 1.-smoothstep(.106,.117,abs(d.x)+.006*(fibra-.5));
  float frescor = trilha * exp(-abs(d.y)*2.45) * (1.-arremate);
  float sombraRolo = (1.-smoothstep(.09,.156,abs(d.x-.003))) * exp(-abs(d.y+.018)*31.);
  float ida = smoothstep(.02,.14,p.x-1.424);
  float passada = mix(1.-umidade,umidade,ida);
  float rastro = 1.-smoothstep(.0,.012,abs(d.x)-.107);
  float alturaNova = smoothstep(-.015,.01,d.y+(gr.r-.5)*.017);
  float verniz = smoothstep(1.19,1.242,p.x) * (.22*passada + .78*rastro*alturaNova*passada);
  molhado = mix(molhado,verniz,repassa);
  molhado = max(molhado,frescor) * cobertura;
  float junta = smoothstep(.472,.50,abs(fract((p.x-.065)/.15)-.5));
  float tom = 1. + .125*(fibra-.5) + .13*(gr.r-.5) + .15*(manchas-.5)
    - .034*junta - .18*molhado;
  float brilho = exp(-dot((p-vec2(.57,1.63))*vec2(1.85,2.23),
                           (p-vec2(.57,1.63))*vec2(1.85,2.23)));
  float canto = .72+.28*smoothstep(0.,.36,min(p.y,p.x));
  vec3 base = vec3(.58,.457,.298) * (1.+(manchas-.5)*.32 + .15*(gr.r-.5));
  // A primeira demão ainda é mais clara no limite externo da pintura.
  float fundo = smoothstep(1.334,1.349,borda) * (1.-molhado);
  float retorno = smoothstep(1.448,1.461,borda);
  tom += repassa * fundo * mix(.31,.65,retorno);
  vec3 demao = mix(tinta*tom,base, .16*repassa*retorno*fundo);
  // Faixa suave de luz rasante projetada pela persiana de bambu.
  float altura = p.y+.29*p.x;
  float luz = smoothstep(.04,.18,altura-.76)*(1.-smoothstep(1.85,2.16,altura));
  luz *= 1.-smoothstep(.1,1.59,p.x);
  float veneziana = .68+.32*sin(altura*79.)*(1.-smoothstep(.01,.045,fwidth(altura)));
  vec3 sol = vec3(.44,.33,.18)*luz*veneziana;
  diffuseColor.rgb = mix(base, demao, cobertura) * canto * (1.+.37*brilho+sol) * (1.-.52*sombraRolo);
`;

// Ruído determinístico com três escalas. Uma textura repetida dá relevo ao reboco.
function reboco(n) {
  const rgba=new Uint8Array(n*n*4);
  let seed=917;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const noise=Float32Array.from({length:n*n},rand);
  const at=(i,j)=>noise[(i & (n-1))+(j & (n-1))*n];
  function interp(x,y) {
    const i=Math.floor(x), j=Math.floor(y);
    const u=x-i, v=y-j;
    return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v;
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const k=(y*n+x)*4;
    rgba[k]=at(x,y)*175+80*interp(x/3.2,y/3.2);
    rgba[k+1]=at(x,y)*90+165*interp(x/2,y/8);
    rgba[k+2]=interp(x/64,y/64)*128+interp(x/16,y/16)*82+interp(x/4,y/4)*45;
    rgba[k+3]=255;
  }
  const tex=new T.DataTexture(rgba,n,n);
  tex.generateMipmaps=true;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=T.LinearMipmapLinearFilter; tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

export function criaTinta(cena,leve) {
  const grao=reboco(leve ? 256 : 512);
  grao.repeat.set(3.1,3.7);
  const u={tinta:{value:new T.Color(CORES[0][1])}, anterior:{value:BORDA}, direita:{value:BORDA},
    frente:{value:2.25}, arremate:{value:0}, grao:{value:grao},
    contato:{value:new T.Vector2()}, repassa:{value:0}, umidade:{value:0}};
  const mat=new T.MeshStandardMaterial({bumpMap:grao,bumpScale:.00061});
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,u);
    shader.vertexShader='varying vec2 paredeXY;\n'+shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nparedeXY=(modelMatrix * vec4(position,1.)).xy;');
    shader.fragmentShader='varying vec2 paredeXY; uniform vec3 tinta; uniform vec2 contato; uniform float anterior, direita, frente, arremate, repassa, umidade; uniform sampler2D grao;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',pintura)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.86,.60-.24*molhado,cobertura);');
  };
  const parede = new T.Mesh(new T.PlaneGeometry(2.36,2.75),mat);
  parede.name = 'Parede de pintura';
  parede.position.set(1.18,1.375,0);
  parede.receiveShadow = true;
  cena.add(parede);
  const liquido = new T.MeshStandardMaterial({color:CORES[0][1],roughness:.21});
  const manga = new T.MeshStandardMaterial({color:CORES[0][1], roughness:.78, bumpMap:grao,bumpScale:.00042});
  return {parede,liquido,manga,
    cor(i) {
      u.tinta.value.set(CORES[i][1]);
      liquido.color.copy(u.tinta.value);
      manga.color.copy(u.tinta.value).multiplyScalar(.78);
    },
    aplica({faixa,fase,acabamento,retoque},rolo) {
      u.contato.value.set(rolo.x,rolo.y);
      u.repassa.value=retoque===undefined ? 0 : 1;
      if(retoque!==undefined){
        u.umidade.value=.5+.5*Math.sin(Math.PI*(retoque-4)/CICLO);
        u.anterior.value=u.direita.value=1.573;
        u.frente.value=u.arremate.value=0;
        return;
      }
      // o rolo anda para o lado lá em cima, desce molhando a parede e sobe pela mesma faixa
      u.anterior.value=BORDA+faixa*PASSO;
      u.direita.value=u.anterior.value+(fase>=9?PASSO:T.MathUtils.clamp(rolo.x+.115-u.anterior.value,0,PASSO));
      u.frente.value=fase>=30?0:Math.max(0,rolo.y-.021-.06*(1-T.MathUtils.smoothstep(rolo.y,.238,.70)));
      u.arremate.value=acabamento;
    }
  };
}
