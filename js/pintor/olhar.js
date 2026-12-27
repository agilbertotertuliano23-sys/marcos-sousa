import * as T from 'three';

// No UV da face há 4 pixels por mm. A borda úmida e as pálpebras ficam
// ancoradas à pele. Só o interior da abertura acompanha o ponto de fixação.
const cor = `#include <map_fragment>
  vec2 mm = (vRosto.xy - vec2(.5,455./1200.)) * vec2(384.,300.);
  vec2 olho = vec2(abs(mm.x)-37.65, mm.y);
  float t = olho.x / 17.9;
  float arco = max(0.,1.-t*t);
  float centro = 1.45*t*t - .7*t;
  float umido = (1.-smoothstep(.92,1.,abs(t))) *
    smoothstep(-.45,.65,min(olho.y-centro+4.15*arco,centro+5.05*arco-olho.y));
  float pupila = 1.-smoothstep(6.,13.,abs(olho.x));
  vec4 rosto = texture2D(peleMarcos, vRosto.xy - olhar * umido * pupila);
  vec2 centroIris = vec2(sign(mm.x)*olho.x,olho.y)-olhar*vec2(384.,300.);
  vec2 reflexo = (centroIris-vec2(-1.7,-1.37))/vec2(.68,.52);
  float janela = exp(-dot(reflexo,reflexo));
  rosto.rgb *= 1.+.22*umido;
  vec2 narina = vec2((abs(mm.x)-11.5)/4.6,(mm.y-49.)/2.23);
  rosto.rgb *= 1.-.67*exp(-dot(narina,narina));
  float cobertura = rosto.a * vRosto.z;
  diffuseColor.rgb = mix(diffuseColor.rgb, rosto.rgb, cobertura);
`;

export function peleComOlhar(corpo, mapa) {
  const olhar = new T.Vector2();
  corpo.material.onBeforeCompile = shader => {
    shader.uniforms.peleMarcos = { value: mapa };
    shader.uniforms.olhar = { value: olhar };
    shader.vertexShader = 'attribute vec3 mapaRosto; varying vec3 vRosto;\n' + shader.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvRosto = mapaRosto;');
    shader.fragmentShader = 'uniform sampler2D peleMarcos; uniform vec2 olhar; varying vec3 vRosto;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', cor)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(.84,.92,1.)*janela*umido*cobertura*.61;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float nariz = (1.-smoothstep(10.,27.,abs(mm.x))) * (1.-smoothstep(7.,25.,abs(mm.y-43.)));
        roughnessFactor = mix(roughnessFactor, mix(.60-.1*nariz,.19,umido), cobertura);`)
      .replace('#include <normal_fragment_maps>', `vec3 superficiePele = normal;
        #include <normal_fragment_maps>
        normal = normalize(mix(normal, superficiePele, cobertura * (.78+.22*umido)));`);
  };
  const esq = corpo.skeleton, cabeca = esq.getBoneByName('cabeca');
  const repouso = esq.boneInverses[esq.bones.indexOf(cabeca)].clone().multiply(corpo.bindMatrix);
  const inversa = new T.Matrix4(), dir = new T.Vector3(), olhos = new T.Vector3(-.021,1.655,.084);
  return alvo => {
    cabeca.updateWorldMatrix(true, false);
    inversa.multiplyMatrices(cabeca.matrixWorld, repouso).invert();
    dir.copy(alvo).applyMatrix4(inversa).sub(olhos).normalize();
    olhar.set(T.MathUtils.clamp(dir.x*10,-2.2,2.2)/384, T.MathUtils.clamp(-dir.y*4.8,-1.25,1.85)/300);
  };
}
