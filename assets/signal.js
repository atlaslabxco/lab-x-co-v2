/* LabX Co home: one cloud of dots that forms an X, then a new shape for each service as you scroll.
   Shapes are drawn in H below, in the same order as the sections inside .sig. Plain WebGL, no library.
   On the other pages <canvas id="dots" data-shape="n"> starts as the X and settles into shape n (6 = voucher).
   Stops when off screen or in a hidden tab; stands still when the visitor asks for less motion. */
(()=>{
const dc=document.getElementById('dots');if(!dc)return;
const still=matchMedia('(prefers-reduced-motion:reduce)');let mx=0,my=0,sx=0,sy=0;
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1}},{passive:true});
const gl=(c,vs,fs)=>{const g=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:false});if(!g)return null;const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(o));g.attachShader(p,o)}g.linkProgram(p);g.useProgram(p);return{g,u:n=>g.getUniformLocation(p,n),a:n=>g.getAttribLocation(p,n)}};
const fit=(c,k)=>{const w=c.clientWidth*k|0,h=c.clientHeight*k|0;if(c.width!==w||c.height!==h){c.width=w;c.height=h}return[w,h]};

const N=innerWidth<900?9000:15000,shape=f=>{const c=document.createElement('canvas');c.width=c.height=240;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle=x.strokeStyle='#fff';x.lineCap=x.lineJoin='round';const cut=f=>{x.globalCompositeOperation='destination-out';f();x.globalCompositeOperation='source-over'},rr=(a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r)},ci=(a,b,r)=>{x.beginPath();x.arc(a,b,r,0,7);x.fill()};f(x,rr,cut,ci);const D=x.getImageData(0,0,240,240).data,P=[];for(let i=0;i<57600;i++)if(D[i*4+3]>128)P.push(i);const o=new Float32Array(N*3);for(let i=0;i<N;i++){const k=P[Math.random()*P.length|0];o[i*3]=((k%240)+Math.random()-120)/110;o[i*3+1]=-((k/240|0)+Math.random()-120)/110;o[i*3+2]=(Math.random()-.5)*.42}return o};
const H=[(x)=>{x.lineWidth=44;x.lineCap='butt';x.beginPath();x.moveTo(50,30);x.lineTo(190,210);x.moveTo(190,30);x.lineTo(50,210);x.stroke()},
(x,rr)=>{x.lineWidth=7;rr(14,40,212,160,14);x.stroke();x.fillRect(14,66,212,6);[30,44,58].forEach(a=>{x.beginPath();x.arc(a,54,4,0,7);x.fill()});rr(32,88,84,58,6);x.fill();[90,108,126].forEach((y,i)=>{rr(130,y,[78,60,70][i],8,4);x.fill()});[32,94,156].forEach(a=>{rr(a,160,52,24,5);x.fill()})},
(x,rr,cut,ci)=>{x.beginPath();x.moveTo(70,66);x.bezierCurveTo(100,78,140,78,170,66);x.bezierCurveTo(212,62,230,130,226,172);x.bezierCurveTo(222,204,190,196,166,156);x.lineTo(74,156);x.bezierCurveTo(50,196,18,204,14,172);x.bezierCurveTo(10,130,28,62,70,66);x.fill();cut(()=>{x.fillRect(66,92,14,42);x.fillRect(52,106,42,14);ci(168,96,8);ci(184,112,8);ci(152,112,8);ci(168,128,8)})},
(x,rr,cut,ci)=>{rr(44,66,152,116,38);x.fill();rr(20,104,14,42,7);x.fill();rr(206,104,14,42,7);x.fill();x.fillRect(116,40,8,28);ci(120,34,11);rr(76,194,88,20,10);x.fill();cut(()=>{rr(62,86,116,72,26);x.fill()});ci(94,118,11);ci(146,118,11);x.lineWidth=6;x.beginPath();x.arc(120,128,15,.4,2.74);x.stroke()},
(x,rr)=>{x.lineWidth=5;const l=(a,b,c,d)=>{x.beginPath();x.moveTo(a,b);x.bezierCurveTo((a+c)/2,b,(a+c)/2,d,c,d);x.stroke()};l(80,62,150,116);l(80,178,150,124);rr(12,34,72,56,10);x.fill();rr(12,150,72,56,10);x.fill();rr(148,82,80,76,12);x.stroke();x.beginPath();x.moveTo(176,102);x.lineTo(206,120);x.lineTo(176,138);x.fill()},
(x,rr,cut)=>{rr(24,92,192,122,10);x.fill();cut(()=>{x.beginPath();x.moveTo(102,122);x.lineTo(150,153);x.lineTo(102,184);x.fill()});x.save();x.translate(24,84);x.rotate(-.2);rr(0,-26,192,28,5);x.fill();cut(()=>{[24,72,120,168].forEach(a=>{x.beginPath();x.moveTo(a,-28);x.lineTo(a+18,-28);x.lineTo(a+4,4);x.lineTo(a-14,4);x.fill()})});x.restore()},
(x,rr,cut,ci)=>{rr(10,58,220,124,12);x.fill();cut(()=>{ci(160,58,13);ci(160,182,13);for(let y=80;y<168;y+=16)x.fillRect(157,y,6,8);rr(34,84,58,12,5);x.fill();x.lineWidth=11;x.beginPath();x.moveTo(40,156);x.lineTo(118,112);x.stroke();ci(48,120,9);ci(110,150,9);for(let i=0;i<5;i++)x.fillRect(182+i*7,92,i%2?2:4,56)})}];
const one=+dc.dataset.shape,HS=(one?[H[0],H[one]]:H.slice(0,6)).map(shape);
const D=gl(dc,`attribute vec3 a,b;attribute float r;uniform float m,t,s,px;uniform vec2 A,O,M;varying float v,q;void main(){float k=smoothstep(0.,1.,clamp(m*1.6-r*.6,0.,1.));vec3 p=mix(a,b,k);float w=sin(k*3.1416);
p+=w*.9*vec3(sin(r*91.),cos(r*57.),sin(r*33.));p+=.018*vec3(sin(t+r*60.),cos(t*1.2+r*40.),0.);if(r>.93)p*=1.+(r-.93)*9.*(1.+.2*sin(t*.6+r*200.));
float y=.38*sin(t*.4)+M.x*.4,c=cos(y),n=sin(y);p.xz=vec2(c*p.x+n*p.z,c*p.z-n*p.x);float e=M.y*.2+.08,g=cos(e),h=sin(e);p.yz=vec2(g*p.y-h*p.z,g*p.z+h*p.y);float z=3.4/(3.4-p.z);gl_Position=vec4(p.xy*z*s*A+O,0.,1.);v=clamp(.5+p.z*1.5,0.1,1.);q=r;gl_PointSize=px*z*(.7+fract(r*77.)*1.1);}`,
`precision mediump float;varying float v,q;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.2,d)*(.25+.75*v);vec3 c=fract(q*13.)>.8?vec3(1.,.95,.88):mix(vec3(.75,.13,0.),vec3(1.,.42,.08),v);gl_FragColor=vec4(c*a,a);}`);
let B=[];if(D){const g=D.g;B=HS.map(h=>{const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,h,g.STATIC_DRAW);return b});g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,Float32Array.from({length:N},Math.random),g.STATIC_DRAW);g.enableVertexAttribArray(D.a('r'));g.vertexAttribPointer(D.a('r'),1,g.FLOAT,false,0,0);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA)}
if(!D)return;
const secs=[...document.querySelectorAll('.sig>section')],wrap=dc.parentElement.parentElement,last=B.length-1;let seen=true,busy=false,t0=0;
const draw=t=>{const g=D.g,k=Math.min(devicePixelRatio,2),[w,h]=fit(dc,k),ph=innerWidth<=900;let f=0;
secs.forEach((s,i)=>{if(i)f+=Math.min(1,Math.max(0,(innerHeight*.85-s.getBoundingClientRect().top)/(innerHeight*.6)))});
if(one){if(!t0)t0=t;f=still.matches?1:Math.min(1,Math.max(0,(t-t0-.5)/1.6))}
f=Math.min(f,last);const i=Math.min(last-1,f|0);
g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
for(const[n,b]of[['a',B[i]],['b',B[i+1]]]){g.bindBuffer(g.ARRAY_BUFFER,b);g.enableVertexAttribArray(D.a(n));g.vertexAttribPointer(D.a(n),3,g.FLOAT,false,0,0)}
if(!w||!h)return;const q=Math.min(w,h);sx+=(mx-sx)*.05;sy+=(my-sy)*.05;
g.uniform1f(D.u('m'),f-i);g.uniform1f(D.u('t'),t);g.uniform1f(D.u('s'),ph?.72:.72);g.uniform1f(D.u('px'),(ph?1.7:2.1)*k);
g.uniform2f(D.u('A'),q/w,q/h);g.uniform2f(D.u('O'),ph?0:.46,ph?.4:.02);g.uniform2f(D.u('M'),sx,sy);g.drawArrays(g.POINTS,0,N)};
const tick=()=>{if(!seen||document.hidden){busy=false;return}draw(still.matches?1.2:performance.now()/1000);requestAnimationFrame(tick)};
const wake=()=>{if(!busy){busy=true;requestAnimationFrame(tick)}};
new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;if(seen)wake()}).observe(wrap);
document.addEventListener('visibilitychange',wake);wake();
})();
