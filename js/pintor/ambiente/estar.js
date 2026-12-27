import { haste } from './oficina.js';

export function estar(b,sombra) {
  const cores=['#333b37','#ae4c2d','#e0ceab','#54736a'];
  // Tapete cru, debrum duplo e franjas.
  b.box(2.52,.012,2.30,1.89,.008,3.55,'#b69b77');
  for(let i=0;i<4;i++){
    const w=2.45-i*.047,d=2.22-i*.047;
    for(const s of [-1,1]){
      b.box(.014,.002,d,1.89+s*w/2,.015,3.55,cores[i]);
      b.box(w,.002,.014,1.89,.015,3.55+s*d/2,cores[i]);
    }
  }
  for(let i=0;i<101;i++) for(const z of [2.37,4.73])
    b.box(.009,.006,.083,.68+i*.024,.005,z,'#c5ae89',{rot:[0,.12*Math.sin(i*57),0]});
  for(let i=0;i<3;i++) {
    b.box(.27,.031,.34,1.736,.411+i*.033,3.79,cores[i],{rot:[0,i*.13,0]});
    b.box(.267,.022,.332,1.737,.411+i*.033,3.79,'#f1ecd9',{rot:[0,i*.13,0]});
  }
  b.cyl(.133,.048,1.81,.421,3.27,'#75482c',{taper:1.35,seg:30});
  b.cyl(.158,.017,1.81,.439,3.27,'#462f20',{seg:30});
  for(let i=0;i<5;i++) b.ball(.05,.05,.05,1.81+.093*Math.sin(1.26*i),.48,3.27+.09*Math.cos(1.26*i),i%2?'#bb6431':'#bab444',{detail:2});
  // Abajur de linho e livros no aparador.
  b.cyl(.14,.027,4.6,.648,2.49,'#493a2e',{seg:28});
  b.cyl(.018,.44,4.6,.86,2.49,'#a37845');
  b.cyl(.211,.282,4.6,1.143,2.49,'#f8deb0',{taper:.69,seg:36});
  for(let i=0;i<6;i++) b.box(.245,.22+i*.012,.048,4.6,.744+i*.006,2.96+.05*i,cores[i%4]);
  for(const [x,y,z,t] of [[.49,.672,2.23,.73],[4.58,.929,3.86,.95],[.46,.318,4.69,1.42]]){
    if(t>1){
      b.cyl(.16,.35,x,.18,z,'#ad6746',{taper:1.31,seg:28});
      b.cyl(.219,.047,x,.35,z,'#b46d4a',{seg:28});
      b.cyl(.196,.014,x,.372,z,'#392d20',{seg:28});
      sombra(x,z,.6,.6);
    }
    for(let i=0;i<19;i++){
      const a=i*2.4, r=t*(.12+.14*Math.sin(.49*i)**2), h=t*(.26+i*.031);
      const fin=[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r];
      haste(b,[x,y,z],fin,.004*t,'#4d5c38');
      b.ball(.137*t,.013*t,.055*t,...fin,i%3===0?'#839459':'#485e38',
        {detail:2,rot:[0,-a,.48+.19*Math.cos(i)]});
    }
  }
  // Dupla de gravuras abstratas em moldura de madeira.
  for(const s of [-1,1]){
    const z=3.50+s*.483;
    b.box(.052,1.16,.826,.023,1.66,z,'#644632');
    b.box(.009,1.114,.779,.053,1.66,z,'#ede6d2');
    b.box(.002,.902,.581,.059,1.66,z,s>0?'#d1ae8a':'#1b4c52');
    b.cyl(.21,.004,.062,1.79,z,s<0?'#b35f3a':'#ffd698',{axis:'x',seg:40});
    for(let i=0;i<6;i++) b.box(.002,.37-i*.043,.073,.065,1.411-i*.021,z-.228+i*.09,s<0?'#edd6a0':'#335554');
  }
}
