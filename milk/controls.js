'use strict';
const fingers=new Map(),panel=$('#panel'),toggle=$('#toggle'),label=$('span'),msg=$('#msg'),video=$('video');
let pending=null,rotateMode=false,scaleStart=1,fade,timer,session=0,stream=null,engine=null,ready=null,loading=false,closed=false,lastX=null,opened=0,seen=0;
function quiet(){clearTimeout(fade);toggle.classList.remove('quiet');fade=setTimeout(()=>{if(!air&&!loading&&panel.hidden)toggle.classList.add('quiet')},3500)}
function say(s,ms=3600){clearTimeout(timer);msg.textContent=s;if(ms)timer=setTimeout(()=>msg.textContent='',ms)}
quiet();
const local=e=>({x:(e.clientX-w/2)/k,y:(e.clientY-h/2)/k});
c.onpointerdown=e=>{
 panel.hidden=true;quiet();c.setPointerCapture(e.pointerId);
 fingers.set(e.pointerId,local(e));
 if(fingers.size>1){pending=null;if(grabbed)split();else scatter(true);moved=99;return}
 tip=local(e);downX=tip.x;downY=tip.y;moved=0;pressed=t;
 pending=nearest(tip,35);rotateMode=false;spin=0;if(spreadOut&&pending)grab(pending)
};
c.onpointermove=e=>{
 if(!fingers.has(e.pointerId))return;
 let p=local(e);fingers.set(e.pointerId,p);if(fingers.size!==1)return;
 const delta=p.x-tip.x;tip=p;moved=Math.max(moved,Math.hypot(p.x-downX,p.y-downY));
 if(!grabbed&&moved>6){
 if(!rotateMode&&pending&&Math.abs(p.y-downY)>Math.abs(p.x-downX))grab(pending);
 else{rotateMode=true;angle+=delta*.016;spin=Math.max(-.16,Math.min(.16,delta*.012))}
 }
 if(moved>5)trail(p.x,p.y,2)
};
function end(e){
 if(!fingers.delete(e.pointerId))return;
 if(!fingers.size){
 if(e.type==='pointerup'){if(!grabbed&&pending&&moved<7&&!rotateMode)grab(pending);if(grabbed)split();else if(moved<8&&!rotateMode){scatter(!spreadOut);awaken(downX,downY)}}
 else grabbed=null;
 pending=null;rotateMode=false;pressed=Infinity;tip=null;moved=0}
}
c.onpointerup=c.onpointercancel=c.onlostpointercapture=end;
function clearHand(){if(!tip)grabbed=null;palm=false;hand=null;lastX=null;opened=0;closed=false;arm=true}
function detect(res){
 if(!air)return;
 let p=res.multiHandLandmarks?.[0],now=performance.now();
 if(!p){if(now-seen>320)clearHand();return}
 if(!hand)say('已识别 · 张手散开 · 捏住奶蛙',1500);
 seen=now;
 let ratio=video.videoWidth/video.videoHeight||1,dist=(i,j)=>Math.hypot((p[i].x-p[j].x)*ratio,p[i].y-p[j].y);
 let size=Math.max(.001,dist(5,17)),pinch=dist(4,8)/size;
 let cx=1-(p[5].x+p[17].x)*.5;
 if(lastX!==null&&!tip&&!grabbed){let step=Math.max(-.55,Math.min(.55,(cx-lastX)*8));angle+=step;spin=step*.08}
 lastX=cx;
 let x=(.5-clamp((p[8].x-.14)/.72))*w/k,y=(clamp((p[8].y-.12)/.76)-.5)*h/k;
 if(!hand)hand={x,y};
 hand.x+=(x-hand.x)*.81;hand.y+=(y-hand.y)*.81;
 if(tip)return; const fist=[8,12,16,20].every(i=>dist(i,0)<dist(i-2,0)*1.05);if(fist){grabbed=null;closed=true;arm=true;opened=0;palm=false;if(spreadOut)scatter(false);return} if(pinch<.33&&!closed){closed=true;grab(nearest(hand,130))}
 if(pinch>.56&&closed){closed=false;split()}
 const wide=[8,12,16,20].every(i=>dist(i,0)>dist(i-2,0)*1.12)&&dist(4,5)>size*.44&&pinch>.8;
 opened=wide?opened+1:0;palm=opened>=2;
 if(palm&&arm){arm=false;scatter(true);awaken(hand.x,hand.y)}
 if(!wide)arm=true;
 if(!grabbed&&spreadOut&&[8,12,16,20].every(i=>dist(i,0)<dist(i-2,0)*1.05))scatter(false);
}
function stop(s=''){
 ++session;loading=air=false;clearHand();stream?.getTracks().forEach(v=>v.stop());stream=null;video.srcObject=null;
 toggle.classList.remove('on');label.textContent='手势';say(s,5500);quiet();
}
toggle.onclick=()=>{if(air||loading){stop();return}panel.hidden=!panel.hidden;quiet();say('')};
$('#back').onclick=()=>{panel.hidden=true;quiet()};
function init(){
 if(!ready)ready=(async()=>{
 if(!window.Hands)await new Promise((ok,no)=>{let s=document.createElement('script');s.src='../mp/hands.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
 let model=new Hands({locateFile:f=>new URL('../mp/'+f,location.href).href});
 model.setOptions({modelComplexity:0,maxNumHands:1,minDetectionConfidence:.57,minTrackingConfidence:.55});
 model.onResults(detect);await model.initialize();engine=model
 })().catch(e=>{ready=null;throw e});
 return ready
}
$('#go').onclick=async()=>{
 if(air||loading)return;
 panel.hidden=true;
 if(!navigator.mediaDevices?.getUserMedia){stop('请用手机系统浏览器打开，或直接触屏玩');return}
 const id=++session;loading=true;toggle.classList.add('on');label.textContent='取消';say('请允许使用前置镜头',0);
 try{
 const v=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:320},height:{ideal:240},frameRate:{ideal:30}}});
 if(id!==session){v.getTracks().forEach(t=>t.stop());return}
 stream=v;video.srcObject=v;await video.play();if(id!==session)return;
 say('正在准备手势识别…',0);await init();if(id!==session)return;
 loading=false;air=true;label.textContent='关闭镜头';say('手掌朝向镜头 · 露出整只手');
 let prev=-100,stamp=-1;
 async function scan(now){
 if(id!==session||!air)return;
 if(now-prev>=32&&video.readyState>=2&&video.currentTime!==stamp){prev=now;stamp=video.currentTime;try{await engine.send({image:video})}catch(e){if(id===session)stop('识别暂不可用，镜头已关，可直接触屏玩');return}}
 if(id===session)nextScan()
 }
 function nextScan(){if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(scan);else requestAnimationFrame(scan)}
 nextScan()
 }catch(e){if(id===session)stop(e.name==='NotAllowedError'?'镜头未获授权，请检查浏览器权限，或直接触屏玩':'镜头或识别模型未能启动，可直接触屏玩')}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
addEventListener('pagehide',()=>stop());
