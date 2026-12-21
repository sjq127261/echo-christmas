'use strict';
const $=s=>document.querySelector(s),c=$('#scene'),g=c.getContext('2d'),S=Math.sin,C=Math.cos,T=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
let gpu=null;let w,h,k,d,seed=122103,angle=0,spin=0,t=0,last=0,hold=0,zoom=1,air=false,hand=null,palm=false,pressed=Infinity,moved=0,tip=null;
const R=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
function resize(){w=innerWidth;h=innerHeight;d=Math.min(devicePixelRatio||1,3,Math.sqrt(3500000/(w*h)));k=Math.min(w/440,h/775);c.width=w*d;c.height=h*d;gpu?.fit()}
resize();addEventListener('resize',resize);
const colors=['#fff9e9','#ffe0aa','#f9b6cc','#ffe9ed','#c5d8ff','#f48da9','#fff','#c4b4fc'];
function makeBatch(){
 const el=document.createElement('canvas'),gl=el.getContext('webgl',{alpha:true,premultipliedAlpha:true,depth:false,antialias:false,stencil:false});
 if(!gl||!gl.createShader)return null;
 const vs=`attribute vec4 point;
 attribute vec4 tint;
 uniform vec3 view;
 varying lowp vec4 color;
 varying mediump float kind;
 void main(){
 gl_Position=vec4(point.xy*view.xy,0.,1.);
 gl_PointSize=max(1.,point.z*view.z);
 color=tint;kind=point.w;
 }`;
 const fs=`precision mediump float;
 varying lowp vec4 color;
 varying mediump float kind;
 void main(){
 vec2 p=abs(gl_PointCoord*2.-1.);
 float a=1.;
 if(kind<0.5){a=1.-smoothstep(.55,1.05,p.x+p.y*.82);}
 else if(kind<1.5){float r=dot(p,p);a=max(0.,1.-r)/(1.+110.*r);}
 else if(kind<2.5){a=max(0.,1.-min(p.x,p.y)*24.)*max(0.,1.-max(p.x,p.y))+.6*max(0.,1.-length(p)*5.);}
 else{a=(1.-smoothstep(.65,1.,p.x))*(1.-smoothstep(.1,.32,p.y));}
 gl_FragColor=vec4(color.rgb*color.a*a,0.);
 }`;
 const prog=gl.createProgram();
 function compile(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s)}
 compile(gl.VERTEX_SHADER,vs);compile(gl.FRAGMENT_SHADER,fs);gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('link');
 gl.useProgram(prog);let arr=new Float32Array(36000*8),count=0;
 let palette=colors.map(c=>{let n=parseInt(c.length===4?'ffffff':c.slice(1),16);return [(n>>16)/255,((n>>8)&255)/255,(n&255)/255]});
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,arr.byteLength,gl.STREAM_DRAW);
 for(let [key,offset] of [['point',0],['tint',16]]){let loc=gl.getAttribLocation(prog,key);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,32,offset)}
 let view=gl.getUniformLocation(prog,'view');
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
 el.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;background:radial-gradient(ellipse at 50% 46%,#191328,#0b0c1d 55%,#02030a)';
 c.before(el);
 function fit(){el.width=c.width;el.height=c.height;gl.viewport(0,0,el.width,el.height)}
 fit();el.addEventListener('webglcontextlost',e=>{e.preventDefault();el.remove();gpu=null;resize()});
 return {fit,put(x,y,size,i,a,type){
 if(count>=arr.length||a<.008)return;
 let p=palette[i];arr[count++]=x;arr[count++]=y;arr[count++]=size;arr[count++]=type;
 arr[count++]=p[0];arr[count++]=p[1];arr[count++]=p[2];arr[count++]=a>1?1:a
 },flush(scale){
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform3f(view,2*scale/w,-2*scale/h,scale*d);
 gl.bufferSubData(gl.ARRAY_BUFFER,0,arr.subarray(0,count));gl.drawArrays(gl.POINTS,0,count/8);count=0
 }}
}

try{gpu=makeBatch()}catch(err){console.warn(err)}
const sprites=colors.map(col=>{const e=document.createElement('canvas');e.width=e.height=80;const x=e.getContext('2d'),l=x.createRadialGradient(40,40,0,40,40,40);for(const [v,a] of [[0,1],[.05,.95],[.13,.43],[.3,.12],[.54,.035],[1,0]])l.addColorStop(v,col+(col.length===4?'fff':'')+Math.round(a*255).toString(16).padStart(2,'0'));x.fillStyle=l;x.fillRect(0,0,80,80);return e});
function glow(x,y,r,i,a){if(a<.01)return;if(gpu)return gpu.put(x,y,r*1.75,i,a*.62,1);g.globalAlpha=clamp(a);g.drawImage(sprites[i],x-r,y-r,2*r,2*r)}
function dot(x,y,r,a,i){if(a<.01)return;if(gpu)return gpu.put(x,y,Math.max(.54,r*1.52),i,a*1.23,0);g.globalAlpha=clamp(a);g.fillStyle=colors[i];g.fillRect(x-r*.48,y-r*.56,r,r*1.15)}
function star(x,y,r,a,i=0){if(gpu)return gpu.put(x,y,r*2,i,a,2);g.globalAlpha=clamp(a);g.fillStyle=colors[i];g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x+.46,y-.46,x+r*.72,y);g.quadraticCurveTo(x+.46,y+.46,x,y+r);g.quadraticCurveTo(x-.46,y+.46,x-r*.72,y);g.quadraticCurveTo(x-.46,y-.46,x,y-r);g.fill()}
const sky=[],water=[],snow=[],echo=[],sparks=[],drops=[];
for(let i=0;i<710;i++)sky.push({x:R(),y:R(),s:.2+R()**5*1.48,p:R()*T});
for(let i=0;i<1400;i++)water.push({x:(R()-.5)*450,y:R()**1.8*146,s:.25+R()*2.7,p:R()*T});
for(let i=0;i<230;i++)snow.push({x:R(),y:R(),s:.3+R()**2*1.4,v:R(),p:R()*T});
function awaken(x,y){echo.push({x,y,t});if(echo.length>3)echo.shift();trail(x,y,45)}
function trail(x,y,n){for(let j=0;j<n;j++){let a=R()*T,v=R()*(n>10?90:20);sparks.push({x,y,vx:C(a)*v,vy:S(a)*v-7,b:t,l:.6+R(),s:.5+R(),i:j%3?1:4})}if(sparks.length>420)sparks.splice(0,sparks.length-420)}
const frogs=[],eggs=[],frog=new Image(),egg=new Image();
const king=new Image();king.src='king.png';frog.src='round.webp';egg.src='egg.png';
let grabbed=null,spreadOut=false,grabAt=0,autoReturn=0,arm=true,swipe=0,downX=0,downY=0;
for(let row=0;row<6;row++)for(let j=0;j<2*row+1;j++){
 const phase=j*T/(2*row+1)+row*.65;
 frogs.push({row,j,phase,x:0,y:0,id:frogs.length,p:R()*T,face:j%2?1:-1,size:96,hidden:0,depth:0,tilt:0})
}
function nearest(p,range=90){
 let best=null,dist=range;
 for(let o of frogs){if(o.hidden)continue;let r=Math.hypot(o.x-p.x,(o.y-p.y)*.68);r+=Math.max(0,-o.depth)*.1;if(r<dist){best=o;dist=r}}
 return best
}
function scatter(s){
 spreadOut=s;autoReturn=s?t+14:0;
 if(!s)spin=.087;
 if(!s)for(let e of eggs)e.b=Math.min(e.b,t-2.5)
}
function grab(o){if(!o||grabbed)return;grabbed=o;grabAt=t;autoReturn=0;trail(o.x,o.y,12)}
function split(){
 let o=grabbed;if(!o)return;
 grabbed=null;o.hidden=t+3.3;awaken(o.x,o.y);
 for(let i=0;i<12;i++){
 let a=i*T/12+o.p,f=135+R()*150;
 eggs.push({o,b:t,x:o.x,y:o.y,vx:C(a)*f,vy:S(a)*f-152,s:23+R()*19,p:R()*T})
 }
 if(spreadOut)autoReturn=t+10;
 if(eggs.length>144)eggs.splice(0,eggs.length-144)
}
function drawMilk(dt,W,H){
 g.save();g.globalCompositeOperation='source-over';g.globalAlpha=1;
 if(autoReturn&&t>autoReturn)scatter(false);
 swipe*=Math.exp(-dt*4);
 const point=tip||hand;
 const near=point&&!grabbed?nearest(point,44):null;
 const ground=Math.min(H/2-28,302),edge=W/2-22;
 const paint=(im,x,y,height,dir,rot,a)=>{
 if(!im.naturalWidth||height<=0)return;
 let width=height*im.naturalWidth/im.naturalHeight;
 g.save();g.globalAlpha=clamp(a);g.translate(x,y);g.rotate(rot);if(im===frog){
 let i=(Math.round(dir*32/T)%32+32)%32;
 g.drawImage(im,i%8*224,(i>>3)*224,224,224,-height/2,-height/2,height,height);g.restore();return}
 
 g.drawImage(im,-width/2,-height/2,width,height);g.restore()
 };
 const depthOrder=[];
 for(let o of frogs){
 const id=o.id,r=o.row,phase=angle+o.phase+.09*S(2.6*t-r*.82),rad=r*29;
 const swing=.215*S(3.35*t-o.phase*2+r*.92)+.085*S(5.2*t+o.p)+.21*Math.tanh(spin*9);
 const z=rad*C(phase),f=1000/(1000-z),bop=8*S(3.35*t+r*.85+2*o.phase)+4*C(4.8*t+o.p);
 const bx=rad*S(phase)*f-32*S(swing),by=(r?-200:-225)+r*74+Math.abs(z)*.17+bop*.61+3*C(2*swing);
 let dx=bx+( ((id*13)%6-2.5)*Math.min(64,W/6.5)+11*S(o.p+t*1.7)-bx)*hold;
 let dy=by+( (Math.floor((id*13%36)/6)-2.5)*Math.min(99,H/7)+13*C(t*2+o.p)-by)*hold;
 o.yaw=Math.atan2(S(phase),C(phase))*(1-hold);o.depth=z*(1-hold);o.anchorX=dx;o.anchorY=dy;
 if(o===grabbed&&point){dx=point.x;dy=point.y-12}
 const ease=o===grabbed?1-Math.exp(-32*dt):1;
 o.x+=(dx-o.x)*ease;o.y+=(dy-o.y)*ease;
 o.tilt=swing+(o===grabbed?Math.tanh((o.x-dx)*.04)*.42:0);
 o.size=((r?118+r*1.7:145)*f+hold*(75-(r?118+r*1.7:145)*f))*(o===near?1.09:1);
 if(o.hidden&&o.hidden<t)o.hidden=0;
 if(o!==grabbed&&!o.hidden)depthOrder.push(o)
 }
 depthOrder.sort((a,b)=>a.depth-b.depth||a.row-b.row);
 if(hold<.95){
 g.save();g.globalAlpha=(1-hold)*.24;
 for(let o of depthOrder)if(o.row===5){let x=o.x,y=281+o.depth*.055;g.drawImage(sprites[1],x-48,y-7,96,14)}
 g.restore()
 }
 if(hold<.96){
 g.save();g.globalCompositeOperation='lighter';
 for(let o of frogs){
 if(o.row===0||o.hidden||o===grabbed)continue;
 let b=frogs[o.j===o.row*2?o.row*o.row:o.id+1];
 if(b===grabbed||b.hidden)continue;
 let alpha=(1-hold)*(.51+(o.depth+b.depth)*.0015);
 let x=o.x,y=o.y+o.size*.22,X=b.x,Y=b.y+b.size*.22;
 g.strokeStyle='#ffdb84';g.lineWidth=.7;g.globalAlpha=alpha*.62;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+X)/2,(y+Y)/2+33,X,Y);g.stroke();
 for(let n=1;n<=5;n++){
 let u=n/6,xx=x+(X-x)*u,yy=y+(Y-y)*u+66*u*(1-u),s=1.4+.54*S(t*3+n+o.phase);
 g.globalAlpha=alpha;g.drawImage(sprites[n===3?2:1],xx-9*s,yy-9*s,18*s,18*s);
 g.fillStyle=n===3?'#ffa5b3':'#fff9bc';g.beginPath();g.arc(xx,yy,s,0,T);g.fill();
 }
 }
 g.restore()
 }
 for(let o of depthOrder){
 let z=o.depth,sz=o.size;
 if(hold<.97){
 g.save();g.globalAlpha=(1-hold)*(.34+.16*C(t*3+o.p));g.drawImage(sprites[1],o.x-sz*.83,o.y-sz*.83,sz*1.66,sz*1.66);g.restore()
 }
 if(near===o){g.globalAlpha=.9;g.drawImage(sprites[1],o.x-77,o.y-77,154,154)}
 paint(o.row?frog:king,o.x,o.y,sz,o.yaw,o.tilt,1+Math.min(0,z)*.0006);
 }
 if(hold<.99){
 g.save();g.globalAlpha=1-hold;
 for(let r of [1.24,2.23,3.23,4.24]){
 let radius=r*29+32;
 for(let j=0;j<=72;j++){
 let u=(j/72-.5)*Math.PI,x=radius*S(u),y=-217+r*74+20*C(u)+6*C(4*(u-angle)+r)+3*S(t*3+r);
 let ball=(x,y,d,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,d,0,T);g.fill()};
 ball(x,y+1,4.4,'#cd802b');ball(x,y,3.8,'#ffefd1');ball(x,y-1,2.5,'#fffdf4');
 }
 for(let j=0;j<8;j++){
 let u=j*T/8+angle-r/4;
 if(C(u)<.1)continue;
 let x=radius*S(u),y=-217+r*74+20*C(u)+6*C(4*(u-angle)+r)+3*S(t*3+r);
 g.save();g.translate(x,y);g.rotate(.22*S(t*3+j));
 if(j%2){
 g.fillStyle='#b27122';g.fillRect(-1,2,2,8);
 let l=g.createRadialGradient(-2,11,0,0,14,7);l.addColorStop(0,'#fffad5');l.addColorStop(.4,'#ffb533');l.addColorStop(1,'#a53d11');g.fillStyle=l;g.beginPath();g.arc(0,14,6.5,0,T);g.fill()
 }else{
 for(let k of [-1,1]){
 g.save();g.scale(k,1);g.fillStyle='#bd1931';g.beginPath();g.moveTo(0,0);g.lineTo(11,16);g.lineTo(6,14);g.lineTo(3,18);g.fill();
 let l=g.createLinearGradient(0,-9,0,8);l.addColorStop(0,'#ff9583');l.addColorStop(.42,'#f22836');l.addColorStop(1,'#9a071f');g.fillStyle=l;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(15,-17,17,-5,14,5);g.quadraticCurveTo(12,10,0,0);g.fill();g.restore()
 }
 g.fillStyle='#ffbb52';g.beginPath();g.arc(0,0,3.7,0,T);g.fill()
 }
 g.restore()
 }
 }
 g.restore()
 }
 for(let i=eggs.length-1;i>=0;i--){
 let e=eggs[i],age=t-e.b;
 if(age>3.3){eggs.splice(i,1);continue}
 if(age<2.5){
 e.vy+=510*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;
 if(e.x<-edge||e.x>edge){e.x=Math.min(edge,Math.max(-edge,e.x));e.vx*=-.78}
 if(e.y< -H/2+25){e.y=-H/2+25;e.vy=Math.abs(e.vy)}
 if(e.y>ground-e.s/2){e.y=ground-e.s/2;e.vy=-Math.abs(e.vy)*.64;e.vx*=.9}
 }else{let f=1-Math.exp(-dt*(3+19*(age-2.5)));e.x+=(e.o.x-e.x)*f;e.y+=(e.o.y-e.y)*f}
 paint(egg,e.x,e.y,e.s*clamp(age*11+.26)*clamp((3.3-age)*2.7),1,.17*S(age*6+e.p)+e.vx*.0013,1)
 }
 if(grabbed){let o=grabbed;let amount=1-Math.exp(-19*(t-grabAt));
 g.globalAlpha=.8;g.drawImage(sprites[1],o.x-124,o.y-124,248,248);
 paint(o.row?frog:king,o.x,o.y,93+64*amount,0,o.tilt,1)}
 if(hand&&!tip){g.globalAlpha=.98;g.strokeStyle='#fff5cc';g.lineWidth=1.7;g.beginPath();g.arc(hand.x,hand.y,grabbed?7:13,0,T);g.stroke()}
 g.restore()
}

function frame(ms){
 requestAnimationFrame(frame);if(ms-last<(gpu?8:15))return;
 const dt=Math.min(.06,(ms-last)/1000);last=ms;t+=dt;
 if(tip&&pending&&!rotateMode&&!grabbed&&t-pressed>.16)grab(pending);
 hold+=((spreadOut?1:0)-hold)*(1-Math.exp(-dt*5.8));
 if(!tip){angle+=dt*(.64+spin*55);spin*=Math.exp(-dt*2.65)}
 const A=C(angle),B=S(angle),K=k*zoom,W=w/K,H=h/K,pt=tip||hand;
 g.setTransform(K*d,0,0,K*d,w*d/2,h*d/2);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 if(gpu){g.clearRect(-W,-H,W*2,H*2)}else{let bg=g.createRadialGradient(0,-35,0,0,0,Math.max(H*.68,410));bg.addColorStop(0,'#191328');bg.addColorStop(.5,'#0b0c1d');bg.addColorStop(1,'#02030a');g.fillStyle=bg;g.fillRect(-W,-H,W*2,H*2);g.globalCompositeOperation='lighter';}
 if(!gpu)for(let j=0;j<3;j++)for(let n=0;n<16;n++){let x=(n/15-.5)*W;glow(x,-160+j*82+S(x*.008+t*.16+j)*52+C(x*.019-t*.13)*17,138,j===1?7:4,.022+hold*.05)}
 for(let o of sky){let x=(o.x-.5)*W+S(t*.13+o.p)*3,y=(o.y-.5)*H,a=.25+.21*S(t*.8+o.p);dot(x,y,o.s,a,4);if(o.s>1.45){glow(x,y,8,4,a*.52);star(x,y,3,a)}}
 for(let j=0;j<4;j++){let u=((t+j*4.93)%19)/1.8;if(u>1)continue;let x=(.45-j*.11)*W-u*340,y=-H*.46+j*42+u*150;for(let n=0;n<84;n++)dot(x+n,y-n*.44,.85,(1-n/84)**2*S(u*Math.PI),3);glow(x,y,14,0,S(u*Math.PI));star(x,y,3,S(u*Math.PI))}
 for(let o of water){let x=o.x+S(o.y*.23+t+o.p)*3,y=254+o.y+S(t*.83+o.p)*1.6;if(gpu){gpu.put(x,y,o.s*(1+o.y*.035),o.p<3?1:4,.09*(.5+.5*S(o.p+t*.93))*(1-o.y/154),3);continue}g.globalAlpha=(.07+.15*Math.exp(-x*x/13000))*(.5+.5*S(o.p+t*.93))*(1-o.y/154);g.fillStyle=colors[o.p<3?1:4];g.fillRect(x,y,o.s*(1+o.y*.04),.4)}
 while(echo.length&&t-echo[0].t>5.5)echo.shift();
 for(let e of echo){let age=t-e.t;if(!e.sent&&age>1.25){e.sent=true;for(let j=0;j<42;j++)drops.push({x:(R()-.5)*280,y:40+R()*130,b:t+R()*.32,l:.48+R()*.44,p:R()*T})}
 for(let j=0;j<4;j++){let u=(age-1.8-j*.17)/2.6;if(u<=0||u>=1)continue;let r=180*Math.sqrt(u);for(let n=0;n<160;n++){let a=n*T/160;dot(e.x*.45+C(a)*r,260+S(a)*r*.13,.8,(1-u)*(.45+.22*S(n*9+t)),j%2?1:4)}}}
 glow(0,-275,105,1,.52*(1-hold));

 for(let o of snow){let u=(o.y+t*(.009+o.v*.025))%1,x=(o.x-.5)*W+S(o.p+u*9)*14,y=(u-.5)*H,a=.36*S(u*Math.PI)*(.74+.26*S(t*1.4+o.p));dot(x,y,o.s,a,3);if(o.s>1.3)glow(x,y,6,4,a*.38)}
 
 for(let i=drops.length-1;i>=0;i--){let o=drops[i],u=(t-o.b)/o.l;if(u<0)continue;if(u>1){drops.splice(i,1);continue}let x=o.x+S(o.p+u*3)*7,y=o.y+(255-o.y)*u*u;glow(x,y,8,1,.55);star(x,y,2.4,.8)}
 for(let i=sparks.length-1;i>=0;i--){let o=sparks[i],u=(t-o.b)/o.l;if(u>1){sparks.splice(i,1);continue}o.x+=o.vx*dt;o.y+=o.vy*dt;o.vx*=.98;o.vy*=.98;dot(o.x,o.y,o.s,1-u,o.i);glow(o.x,o.y,8,o.i,(1-u)*.48)}
 if(hand){glow(hand.x,hand.y,23,1,.9);star(hand.x,hand.y,6,.9)}
 if(gpu)gpu.flush(K);drawMilk(dt,W,H);
}
requestAnimationFrame(frame);
