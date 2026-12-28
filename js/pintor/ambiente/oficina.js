import * as T from 'three';

const escuro='#252e31', metal='#b3af9f', laranja='#e18035', azul='#2b5a64', branco='#ede3cd';
const paleta=[laranja,azul,'#8b4832','#e1bc73','#629188','#905738'];
export function haste(b, de, ate, raio, cor) {
  const a=new T.Vector3(...de), c=new T.Vector3(...ate), v=c.clone().sub(a);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());
  const p=a.lerp(c,.5);
  b.cyl(raio,v.length(),p.x,p.y,p.z,cor,{rot:new T.Euler().setFromQuaternion(q).toArray(),seg:10});
}

function lata(b,x,y,z,r,tom,aberta=false) {
  const h=r*2.13;
  b.cyl(.96*r,h,x,y+h/2,z,branco,{taper:1.04,seg:32,shade:.68});
  b.cyl(r,h*.49,x,y+h*.45,z,tom,{seg:32});
  b.cyl(1.01*r,.012,x,y+h*.76,z,tom,{seg:32});
  for (const fator of [.04,.98]) b.cyl(r*1.035,.016,x,y+fator*h,z,metal,{seg:32});
  if(aberta) b.cyl(.96*r,.024,x,y+h,z,escuro,{seg:48});
  for (let i=0;i<12;i++){
    const ponto=j=>[x+Math.cos(j*Math.PI/12)*1.05*r,y+h*.88-Math.sin(j*Math.PI/12)*r*.81,
      z+Math.sin(Math.PI*j/12)*r*1.06];
    haste(b,ponto(i),ponto(i+1),.0026,metal);
  }
}

// Porta-latas adaptado dos montantes azul-acinzentados e travessas
// laranja do rack da Indústria Viva, em escala de marcenaria.
function estante(b) {
  const x=4.41,z=-2.23;
  for(const a of [-.49,.49]) for(const c of [-.226,.226])
    b.box(.037,2.08,.037,x+a,1.04,z+c,'#5b7486');
  for(const [i,y] of [.12,.61,1.10,1.59,2.03].entries()) {
    b.box(1,.032,.445,x,y,z,'#cfa879');
    for (const c of [-.22,.22]) b.box(1,.047,.028,x,y-.02,z+c,'#ee9a3c');
    if(i===2 || i===4){
      for(const a of [-.22,.22]){
        b.box(.405,.26,.347,x+a,y+.147,z,'#ba8d59',{shade:.7});
        b.box(.055,.264,.349,x+a,y+.147,z,'#d8b58b');
        b.box(.093,.066,.004,x+a+.109,y+.19,z+.175,branco);
      }
    } else for(let k=-1;k<=1;k++) lata(b,x+k*.29,y+.021,z,.131,paleta[i*2+k+1]||azul);
  }
}

function painel(b,capa) {
  b.box(2.04,.997,.043,2.76,1.58,-2.50,'#865637');
  b.box(1.99,.95,.02,2.76,1.58,-2.47,'#aa8b68');
  if(!capa) for(let i=0;i<31;i++) for(let j=0;j<14;j++)
    b.cyl(.005,.003,1.815+i*.063,1.17+j*.063,-2.459,'#462f21',{axis:'z',seg:6});
  for(let i=0;i<6;i++){
    const x=2.01+i*.125, l=.34-i*.025;
    b.box(.022,l,.013,x,1.902-l/2,-2.431,metal);
    for(const y of [1.902,1.902-l]){
      b.cyl(.039-i*.002,.02,x,y,-2.431,metal,{axis:'z'});
      b.cyl(.02-i*.001,.022,x,y,-2.431,'#5c4d3c',{axis:'z',seg:6});
    }
  }
  for(let i=0;i<4;i++){
    const x=2.90+i*.18;
    b.cyl(.018,.185,x,1.785,-2.423,i%2?azul:laranja);
    b.box(.097,.062,.035,x,1.667,-2.423,metal);
    b.box(.092,.111,.026,x,1.58,-2.423,branco,{shade:.52});
  }
  b.box(2.18,.043,.28,2.75,2.143,-2.373,'#95693e');
  b.box(1.5,.02,.037,2.77,2.112,-2.295,'#ffd794');
  for(let i=0;i<4;i++) lata(b,1.91+i*.23,2.17,-2.37,.09,paleta[i]);
  for(let i=0;i<3;i++) b.box(.37,.063,.24,3.31,2.197+i*.066,-2.39,paleta[i+1]);
}

export function oficina(cena,tinta,b,sombra,capa=false) {
  if(!capa) estante(b);
  painel(b,capa);
  if(!capa){
    for(const [i,y] of [.062,.369,.636,.92,1.22,1.60].entries()) {
      for(let j=0;j<3;j++){
        const z=-2+j*.4;
        if(i===1 || i===3) lata(b,.45,y,z,.095,paleta[i+j]);
        else {
          b.box(.34,.209,.334,.47,y+.107,z,i%2?azul:'#af7e49',{shade:.72});
          b.box(.003,.067,.127,.642,y+.115,z,'#e8dbbd');
          b.box(.004,.015,.083,.646,y+.118,z,escuro);
        }
      }
    }
    for (let j=0;j<4;j++) lata(b,1.97+j*.23,.79,-2.22,.096,paleta[j]);
    for(let j=0;j<7;j++) b.box(.28,.006,.17,3.26,.796+j*.006,-1.84,paleta[j%6],{rot:[0,j*.22,0]});
    b.cyl(.095,.154,3.51,.865,-2.23,metal);
    for(let i=0;i<6;i++) haste(b,[3.50,.80,-2.23],[3.5+.13*Math.sin(i),1.19+.04*Math.sin(5*i),-2.23+.12*Math.cos(i)],.011,paleta[i]);
    // Cavalete de alumínio, degraus, travas e bandeja.
    const ax=4.3,az=.72;
    for(const a of [-.28,.28]) for(const s of [-1,1]){
      haste(b,[ax+a,.023,az+s*.46],[ax+.75*a,1.45,az+s*.023],.027,metal);
      b.cyl(.04,.065,ax+a,.035,az+s*.46,escuro);
      if(s===1) haste(b,[ax+.88*a,.68,az-.26],[ax+.88*a,.68,az+.26],.011,azul);
    }
    b.box(.56,.064,.20,ax,1.461,az,laranja);
    for(let i=1;i<=5;i++) b.box(.56-i*.022,.036,.119,ax,i*.25,az+.46-.075*i,metal);
    sombra(ax,az,.98,1.48);
  } else {
    // Só a bancada aparece através do vão nesta câmera.
    b.box(1.79,.056,.75,2.76,.76,-2.03,'#948579');
    for(const xx of [2.1,3.42]) b.box(.44,.73,.68,xx,.367,-2.03,'#504841');
    for(let j=0;j<4;j++) lata(b,1.97+j*.23,.79,-2.22,.096,paleta[j]);
  }
  const x=1.875,z=.68,r=.149;
  lata(b,x,0,z,r,azul,true);
  const topo=r*2.13+.015;
  b.add(new T.TorusGeometry(.146,.009,8,48),{at:[x,topo,z],rot:[Math.PI/2,0,0],color:'#ddd8cb'});
  const pool=new T.Mesh(new T.CylinderGeometry(.140,.140,.004,48),tinta.liquido);
  pool.name='Tinta na lata'; pool.position.set(x,topo,z); cena.add(pool);
  for(let i=0;i<19;i++){
    const a=2.4*i, d=.20+.21*Math.sin(23*i)**2;
    const r=.002+.008*Math.cos(i*8)**4;
    b.disc(r,x+Math.sin(a)*d,.003,z+Math.cos(a)*d,azul,{seg:8});
  }
  b.cyl(.15,.016,x+.31,.015,z+.149,metal,{seg:36});
  b.cyl(.135,.004,x+.31,.024,z+.149,'#797a70',{seg:32});
  for(const h of [.12,.135,.15]) b.box(.125,.008,.006,x,h,z+r,branco);
  sombra(x,z,.65,.65);
  sombra(x+.31,z+.149,.45,.45);
  if(capa) return;
  // Rolo de reserva e bandeja com ranhuras ao lado da passagem.
  b.box(.36,.045,.47,3.69,.029,.42,escuro);
  b.box(.339,.009,.444,3.69,.053,.42,'#425355');
  for(let i=0;i<11;i++) b.box(.305,.009,.008,3.69,.061,.24+i*.019,metal);
  b.cyl(.033,.221,3.69,.089,.546,branco,{axis:'x',seg:24});
  haste(b,[3.55,.091,.55],[3.68,.103,.69],.006,metal);
  haste(b,[3.68,.103,.69],[3.68,.031,.98],.017,laranja);
  sombra(3.69,.42,.57,.73);
}
