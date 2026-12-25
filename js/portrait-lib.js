// drawing helpers: smooth curves, tapered ink lines, hair clumps
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function mix(a,b,t){const h=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));const A=h(a),B=h(b);return'#'+A.map((v,i)=>Math.round(lerp(v,B[i],clamp(t))).toString(16).padStart(2,'0')).join('')}
function rgba(c,a){return`rgba(${parseInt(c.slice(1,3),16)},${parseInt(c.slice(3,5),16)},${parseInt(c.slice(5,7),16)},${a})`}
function cr(p,n=14,closed=false){const N=p.length,o=[],g=i=>closed?p[(i+N)%N]:p[clamp(i,0,N-1)],m=closed?N:N-1;
  for(let i=0;i<m;i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),D=(u,v)=>Math.max(1e-3,Math.sqrt(Math.hypot(u[0]-v[0],u[1]-v[1])));
    const t1=D(a,b),t2=D(b,c),t3=D(c,d);const T=k=>{const e1=(i>0||closed)?(b[k]-a[k])/t1-(c[k]-a[k])/(t1+t2)+(c[k]-b[k])/t2:(c[k]-b[k])/t2;
      const e2=(i<m-1||closed)?(c[k]-b[k])/t2-(d[k]-b[k])/(t2+t3)+(d[k]-c[k])/t3:(c[k]-b[k])/t2;return[e1*t2,e2*t2]};
    const X=T(0),Y=T(1);for(let j=0;j<n;j++){const t=j/n,h1=2*t**3-3*t*t+1,h2=t**3-2*t*t+t,h3=-2*t**3+3*t*t,h4=t**3-t*t;
      o.push([h1*b[0]+h2*X[0]+h3*c[0]+h4*X[1],h1*b[1]+h2*Y[0]+h3*c[1]+h4*Y[1]])}}
  if(!closed)o.push(p[N-1].slice(0,2));return o}
let WP=null; // current head-turn mapping
function path(c,P,close=true){c.beginPath();for(let i=0;i<P.length;i++){const p=WP?WP(P[i]):P[i];i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}if(close)c.closePath()}
function turned(w,f){const o=WP;WP=w;f();WP=o}
const oval=(x,y,a,b,r=0,n=40)=>Array.from({length:n},(_,i)=>{const t=i/n*6.28319,u=a*Math.cos(t),v=b*Math.sin(t);return[x+u*Math.cos(r)-v*Math.sin(r),y+u*Math.sin(r)+v*Math.cos(r)]});
function fill(c,P,s){path(c,P);c.fillStyle=s;c.fill()}
const norm=(P,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/l,(b[0]-a[0])/l]};
// tapered brush line
function ink(c,pts,w,col,ta=.4,tb=.4,raw=false){const P=raw?pts:cr(pts,12),n=P.length-1,L=[],R=[];
  P.forEach((p,i)=>{const t=i/n,k=w/2*Math.sqrt(clamp(ta?t/ta:1))*Math.sqrt(clamp(tb?(1-t)/tb:1)),v=norm(P,i);L.push([p[0]+v[0]*k,p[1]+v[1]*k]);R.push([p[0]-v[0]*k,p[1]-v[1]*k])});
  fill(c,L.concat(R.reverse()),col)}
function clip(c,P,f){c.save();path(c,P);c.clip();f();c.restore()}
function blur(c,px,f){c.save();c.filter=`blur(${px*K}px)`;f();c.restore()}
let K=1; // pixels per face unit, set by the renderer
// a lock of hair: centre line, width, colours
function lock(c,pts,w,o={}){const P=cr(pts,10),n=P.length-1,r0=o.r0??.55,pk=o.pk??.35,tp=o.tp??1.1;
  const wd=t=>w/2*(t<pk?lerp(r0,1,smooth(t/pk)):Math.pow(1-(t-pk)/(1-pk),tp)*1);
  const L=[],R=[],at=(i,s)=>{const v=norm(P,i),k=wd(i/n)*s;return[P[i][0]+v[0]*k,P[i][1]+v[1]*k]};
  for(let i=0;i<=n;i++){L.push(at(i,1));R.push(at(i,-1))}
  const B=L.concat(R.slice().reverse());
  const a=P[0],b=P[n],g=c.createLinearGradient(a[0],a[1],b[0],b[1]);(o.g||[[0,'#1a1320'],[.5,'#2b2030'],[1,'#120c18']]).forEach(s=>g.addColorStop(s[0],s[1]));
  fill(c,B,g);
  clip(c,B,()=>{
    // shade on one side
    const sh=o.sh??-1,Q=[];for(let i=0;i<=n;i++)Q.push(at(i,sh*1.3));for(let i=n;i>=0;i--)Q.push(at(i,sh*(.22+.2*Math.sin(i*.13+(o.seed||0)))));
    fill(c,Q,rgba(o.dark||'#07040c',.55));
    // shine
    if(o.hl)for(const h of [].concat(o.hl)){const i0=Math.round(h.a*n),i1=Math.round(h.b*n),m=h.n||5,r=rng((o.seed||1)*97+Math.round(h.a*50));
      for(let k=0;k<m;k++){const s=lerp(-.85,.85,(k+.5)/m)+(r()-.5)*.12,e0=i0+Math.round((r()-.5)*.09*n),e1=i1+Math.round((r()-.5)*.12*n),q=[];
        for(let i=Math.max(0,e0);i<=Math.min(n,e1);i++)q.push(at(i,s));if(q.length>3)ink(c,q,w*(h.w||.13)*(.6+r()*.7),rgba(h.c,h.o??.8),.5,.5,true)}}
    // strand lines
    const r=rng((o.seed||1)*31+7);for(let k=0;k<(o.st??3);k++){const s=(r()-.5)*1.5,q=[],e=Math.round(n*(.55+r()*.4));for(let i=Math.round(r()*n*.25);i<=e;i++)q.push(at(i,s*(1-.1*i/n)));if(q.length>3)ink(c,q,(o.sw||.9),rgba(o.line||'#050308',.75),.3,.7,true)}
  });
  if(o.ln!==0){ink(c,L,o.ln||1.25,o.line||'#050308',.08,.25,true);ink(c,R,o.ln||1.25,o.line||'#050308',.08,.25,true)}
  return{P,L,R,B,at,n}}
// split tip: main lock with one or two smaller tips
function tuft(c,pts,w,o={}){const P=pts,N=P.length,s=o.fork??0;if(s){const a=P[N-2],b=P[N-1],v=[b[0]-a[0],b[1]-a[1]];
    const q=P.slice(0,N-1).map(p=>p.slice());q.push([b[0]-v[1]*.42*s-v[0]*.18,b[1]+v[0]*.42*s-v[1]*.18]);lock(c,q,w*.72,{...o,seed:(o.seed||1)+50,hl:null})}
  return lock(c,P,w,o)}
