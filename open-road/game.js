import * as THREE from './lib/three.module.min.js';
import {GLTFLoader,skClone} from './lib/loaders.min.js';
import {EffectComposer,RenderPass,GTAOPass,UnrealBloomPass,SMAAPass,OutputPass,ShaderPass} from './lib/post.min.js';
'use strict';
const $=s=>document.querySelector(s);
const rnd=(a,b)=>Math.floor(Math.random()*(b-a+1))+a,pick=a=>a[Math.floor(Math.random()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const money=n=>(n<0?'-':'')+'$'+Math.abs(Math.round(n)).toLocaleString();
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ACC='#d9a04a';
const TOUCH=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&innerWidth<1000);
const STATN={AUD:'Audio',CAM:'Camera',VID:'Video',LGT:'Lighting',TEC:'Tech',HUS:'Hustle',PPL:'People'};
const STATD={AUD:'Ring-outs, mixing, mic problems',CAM:'Framing and camera fixes',VID:'Switching and graphics',LGT:'Focus and followspot',TEC:'Power, cable and network fixes',HUS:'Walk speed and energy',PPL:'Clients, crew and talking your way out'};
const ROLE={
 UTIL:{n:'Utility',job:null,st:null},
 CAM:{n:'Camera Op',job:'frame',st:'cam0'},
 A1:{n:'A1 Audio',job:'mix',st:'foh'},
 LD:{n:'Lighting',job:'spot',st:'spot'},
 DIR:{n:'Director',job:'cut',st:'ctrl'},
 EIC:{n:'Engineer in Charge',job:null,st:null},
 OWNER:{n:'Owner',job:null,st:null}
};
/* day rates: CAM and A1 sit inside posted ranges ($275-$750 camera, $550+ A1). UTIL, LD, DIR, EIC are game estimates. */
const RATE={UTIL:275,CAM:400,A1:600,LD:450,DIR:650,EIC:800};
const LADDER=[{r:'UTIL',xp:0},{r:'CAM',xp:250},{r:'A1',xp:700},{r:'DIR',xp:1400},{r:'EIC',xp:2400},{r:'OWNER',xp:3600}];
const CLASSES={
 CAM:{n:'Camera Op',d:'Frame the action. Your shots are what people see.',stats:{AUD:1,CAM:5,VID:2,LGT:1,TEC:2,HUS:3,PPL:1}},
 A1:{n:'A1 Audio',d:'Ring out the room, mix the show, save every mic.',stats:{AUD:5,CAM:1,VID:1,LGT:1,TEC:3,HUS:2,PPL:2}},
 LD:{n:'Lighting',d:'Focus the rig and run the followspot. Stage shows.',stats:{AUD:1,CAM:2,VID:1,LGT:5,TEC:3,HUS:2,PPL:1}},
 DIR:{n:'Director',d:'Sit in the truck and call every shot.',stats:{AUD:1,CAM:2,VID:5,LGT:1,TEC:1,HUS:1,PPL:4}}
};
const BASE_STATS={AUD:1,CAM:1,VID:1,LGT:1,TEC:2,HUS:3,PPL:2};
const OWNER_STATS={AUD:2,CAM:2,VID:2,LGT:1,TEC:3,HUS:2,PPL:4};
const SKINS=['#f1d3b3','#e3b58f','#c98f62','#9a6644','#6b4429'];
const HAIRS=['#2b2220','#5a3a24','#a0703c','#d8c49a','#7b7b7b','#3b2a40'];
const STYLES=['Short','Long','Cap','Buzzed'];
const FIRST=['Mara','Jules','Dee','Hector','Priya','Cole','Tasha','Ren','Mike','Luz','Omar','Kit','Sam','Bea','Theo','Nico','Ivy','Rafa','Gus','June','Dante','Wren'];
const LAST=['Reyes','Okafor','Lind','Barrow','Nakamura','Holt','Pryce','Duarte','Kowal','Sutton','Ames','Ortiz','Byrne'];
const GIGS=[
 {n:'Friday Night Football',client:'School district',type:'sports',fee:[1500,2000],cams:2,diff:1,rep:0},
 {n:'Sunday Service Stream',client:'Community church',type:'service',fee:[1800,2400],cams:2,diff:1,rep:0},
 {n:'Wedding Livestream',client:'The couple',type:'event',fee:[1500,2500],cams:2,diff:1,rep:0},
 {n:'Basketball Doubleheader',client:'Athletics department',type:'sports',fee:[1800,2400],cams:3,diff:2,rep:5},
 {n:'Corporate Town Hall',client:'Regional bank',type:'corp',fee:[4500,7000],cams:3,diff:2,rep:10},
 {n:'Playoff Game',client:'Local media outlet',type:'sports',fee:[2000,2500],cams:3,diff:3,rep:15},
 {n:'Concert Livestream',client:'Promoter',type:'event',fee:[6000,10000],cams:4,diff:3,rep:25},
 {n:'Conference General Session',client:'Industry association',type:'corp',fee:[15000,22000],cams:4,diff:4,rep:45}
];
const ITEMS={tape:{n:'Gaff tape',max:3},batt:{n:'AA batteries',max:4},xlr:{n:'Spare XLR',max:2},sdi:{n:'Spare SDI cable',max:2},sleeve:{n:'Rain sleeve',max:2}};
/* problems: at = station kind, stat = main skill for radio fixes */
const PROBLEMS=[
 {id:'mic',t:'Mic dropout',at:'stage',stat:'AUD',diff:3,sev:.35,d:"The talker's wireless is crackling and cutting out.",opts:[
  {l:'Swap the batteries',stat:'AUD',diff:1,item:'batt',ok:'Fresh batteries. Clean audio again.',fail:'Wrong pack. Took a minute.',q:[4,-4]},
  {l:'Check the antenna and gain',stat:'AUD',diff:4,ok:'Bumped antenna. Fixed.',fail:'Still crackly. Rough minute.',q:[3,-6]},
  {l:'Push through it',ok:'You let it ride. It sounded rough.',q:[-6]}]},
 {id:'rf',t:'RF interference',at:'foh',stat:'AUD',diff:4,sev:.3,d:'Something in the building is stepping on your wireless frequency.',opts:[
  {l:'Rescan and move the frequency',stat:'AUD',diff:4,ok:'Clean frequency found. Everyone moved.',fail:'Took a while to find clear spectrum.',q:[4,-5]},
  {l:'Patch in a wired mic',item:'xlr',stat:'TEC',diff:2,ok:'Wired mic is solid.',fail:'Bad cable. Lost a minute.',q:[2,-4]},
  {l:'Ride it out',ok:'Hits and dropouts for a while.',q:[-7]}]},
 {id:'fb',t:'Feedback',at:'foh',stat:'AUD',diff:3,sev:.4,d:'A wedge starts ringing as the room goes quiet.',opts:[
  {l:'Notch the frequency',stat:'AUD',diff:3,ok:'Found it and pulled it out.',fail:'Took a few tries. Everyone heard it.',q:[4,-6]},
  {l:'Pull the fader down',ok:'Gone, and so was the audio for a bit.',q:[-4]}]},
 {id:'power',t:'Power blip',at:'power',stat:'TEC',diff:4,sev:.5,d:'The distro trips. Half the truck just went dark.',opts:[
  {l:'Reset the breaker and rebalance the load',stat:'TEC',diff:4,ok:'Load balanced. Back up fast.',fail:'Tripped again. Second try worked.',q:[3,-8]},
  {l:'Flip it and hope',stat:'TEC',diff:6,ok:'Lucky. It held.',fail:'Tripped again. Black on air.',q:[1,-12]}]},
 {id:'cable',t:'Camera cable damaged',at:'cam',stat:'TEC',diff:3,sev:.45,d:'A cart rolled over the SDI run. Picture is sparkling.',opts:[
  {l:'Run a spare cable',item:'sdi',stat:'TEC',diff:1,ok:'New run patched in.',fail:'Patched, but slow.',q:[4,-3]},
  {l:'Reseat the connectors and tape it down',item:'tape',stat:'TEC',diff:3,ok:'Reseated and taped. Holding.',fail:'Still sparkling.',q:[3,-6]},
  {l:'Lose that camera for now',ok:'Down one camera.',q:[-8]}]},
 {id:'comms',t:'Comms down',at:'ctrl',stat:'TEC',diff:3,sev:.35,d:'The party line just went quiet. Nobody can hear calls.',opts:[
  {l:'Trace the line',stat:'TEC',diff:3,ok:'Kicked connector. Fixed.',fail:'Took a while. Shots were late.',q:[3,-6]},
  {l:'Run it on hand signals',stat:'PPL',diff:3,ok:'Crew read you perfectly.',fail:'Missed a couple of cues.',q:[0,-6]}]},
 {id:'net',t:'Stream buffering',at:'ctrl',stat:'TEC',diff:4,sev:.4,d:'Venue upload speed fell off a cliff. Viewers see a spinner.',opts:[
  {l:'Restart the encoder on a lower bitrate',stat:'TEC',diff:3,ok:'Stream back, a bit softer.',fail:'Took three tries.',q:[2,-7]},
  {l:'Find venue IT for a hardline',stat:'PPL',diff:4,ok:'IT gave you a live port.',fail:'Nobody could find IT.',q:[4,-8]}]},
 {id:'lt',t:'Client wants a graphic',at:'client',stat:'VID',diff:3,sev:.2,d:'"Can we get the sponsor name up? Right now?"',opts:[
  {l:'Build the lower third',stat:'VID',diff:3,ok:'On screen in ninety seconds.',fail:'Typo. The client noticed.',q:[4,-5]},
  {l:'Promise it after the break',stat:'PPL',diff:2,ok:'The client is fine with that.',fail:'The client is not thrilled.',q:[1,-4]}]},
 {id:'break',t:'Camera op needs a break',at:'cam',stat:'CAM',diff:2,sev:.3,d:'Your op needs the restroom. Now.',opts:[
  {l:'Cover the camera yourself',stat:'CAM',diff:2,ok:'Clean cover. Nobody noticed.',fail:'Framing wandered a bit.',q:[3,-3]},
  {l:'Lock it off on a wide',ok:'Locked off for a while.',q:[-3]}]},
 {id:'rain',t:'Rain rolls in',at:'cam',stat:'HUS',diff:2,sev:.35,sports:true,d:'A sudden downpour. This camera is getting soaked.',opts:[
  {l:'Get a rain sleeve on it',item:'sleeve',stat:'HUS',diff:1,ok:'Covered in time.',fail:'Covered, lens fogged a bit.',q:[3,-3]},
  {l:'Towel it off and keep rolling',stat:'HUS',diff:4,ok:'It survived.',fail:'Camera went down for a while.',q:[1,-8]}]},
 {id:'lamp',t:'Light goes out',at:'stage',stat:'LGT',diff:3,sev:.3,stage:true,d:'A front light just died. The talker is half in shadow.',opts:[
  {l:'Re-focus a neighbor fixture',stat:'LGT',diff:3,ok:'Covered the gap. Looks good.',fail:'Still a shadow on one side.',q:[3,-4]},
  {l:'Leave it',ok:'Half lit for the rest of the segment.',q:[-5]}]},
 {id:'coach',t:'Unhappy client',at:'client',stat:'PPL',diff:3,sev:.2,d:'"The sound in the room is way too loud back here."',opts:[
  {l:'Listen, then walk it to FOH',stat:'PPL',diff:3,ok:'Turned it down a touch. Client is happy.',fail:'They are still annoyed.',q:[3,-4]},
  {l:'Explain the stream mix is separate',stat:'PPL',diff:5,ok:'They get it now.',fail:'That made it worse.',q:[2,-6]}]}
];
const MOMENTS={sports:['Touchdown','Interception','Long run','Field goal'],service:['Standing ovation','Big moment'],event:['Big chorus','Crowd goes wild'],corp:['Big announcement','Standing ovation']};

const STLABEL={desk:'Office computer',cage:'Gear cage',ramp:'Truck ramp',cab:'Truck cab',board:'Crew board',ctrl:'Truck side door (control)',power:'Power distro',craft:'Craft services',foh:'Front of house',stage:'Stage box',client:'Client',cam0:'Camera 1',cam1:'Camera 2',cam2:'Camera 3',cam3:'Camera 4',spot:'Followspot'};
const CASEDEF={cable:{n:'Cable trunk',c:'#5b7fa8',dest:'power',need:1},audio:{n:'Audio rack',c:'#7f9a7a',dest:'foh',need:2},switch:{n:'Switcher rack',c:'#a6a0c4',dest:'ctrl',need:3},comms:{n:'Comms case',c:'#b07a6a',dest:'ctrl',need:4},light:{n:'Lighting case',c:'#c9a865',dest:'spot',need:5},cam:{n:'Camera case',c:'#8d8a84',need:6}};
/* ================= CITY CONSTANTS ================= */
const P=96,RW=16,NN=7;
const VEN={
 shop:{name:'the shop',dock:[132,158,156,182],center:[144,138],st:{cage:[124,149]}},
 stadium:{name:'the stadium',dock:[298,396,332,436],center:[384,384],st:{power:[330,396],foh:[404,355],stage:[364,412],client:[412,413],craft:[310,372],cam0:[384,354],cam1:[328,384],cam2:[440,384],cam3:[388,413]}},
 theater:{name:'the performing arts center',dock:[110,461,144,490],center:[144,432],st:{power:[128,455],foh:[144,452],stage:[144,418],client:[160,419],craft:[171,457],cam0:[153,452],cam1:[116,432],cam2:[172,432],cam3:[117,408],spot:[163,454]}},
 rental:{name:'the rental house',st:{rental:[432,183]}},
 coffee:{name:'the coffee shop',st:{coffee:[240,173.4]}},
 diner:{name:'the Sunrise Diner',st:{diner:[336,173.4]}},
 pool:{name:'Pine Street Billiards',st:{pool:[336,269.4]}},
 academy:{name:'the ADV Media Academy',st:{academy:[144,269.4]}}
};
Object.assign(STLABEL,{rental:'Rental house counter',coffee:'Coffee shop',diner:'Sunrise Diner',pool:'Pine Street Billiards',academy:'ADV Media Academy',cage:'Gear cage',ramp:'Back of the truck',ctrl:'Truck side door'});
const GPSLIST=[['shop','The shop',[144,170]],['stadium','Stadium',[315,415]],['theater','Performing arts center',[127,472]],['rental','Rental house',[432,186]],['coffee','Coffee shop',[240,176]],['diner','Sunrise Diner',[336,176]],['pool','Pine Street Billiards',[336,272]],['academy','ADV Media Academy',[144,272]]];

/* ================= STATE ================= */
let G=null,W=null,OV=null,DLG=null;
const K={up:0,down:0,left:0,right:0,a:0,b:0,r:0,run:0,hb:0,horn:0},KP={};
const SAVEKEY='openroad4-v1';
function save(){try{localStorage.setItem(SAVEKEY,JSON.stringify(G))}catch(e){}}
function load(){try{const r=localStorage.getItem(SAVEKEY);if(r)G=JSON.parse(r)}catch(e){G=null}}
function lvlNeed(l){return Math.round(80*Math.pow(l,1.4))}
function rateNow(){if(G.mode==='owner'||G.role==='OWNER')return 0;const top={UTIL:400,CAM:750,A1:850,LD:650,DIR:900,EIC:1000}[G.role]||Math.round((RATE[G.role]||300)*1.6);return Math.min(top,RATE[G.role]+(G.mode==='class'?(G.level-1)*15:0))}
function stat(k){let v=G.stats[k];if(W&&W.p&&W.p.energy<25)v-=1;return v}
function newCrewNPC(r,lv){const sk={AUD:rnd(1,3),CAM:rnd(1,3),VID:rnd(1,3),LGT:rnd(1,3),TEC:rnd(2,4),HUS:rnd(2,4),PPL:rnd(1,4)};const m={UTIL:'TEC',CAM:'CAM',A1:'AUD',LD:'LGT',DIR:'VID',EIC:'TEC'}[r]||'TEC';sk[m]=clamp(lv+rnd(0,2),1,9);
 return {name:pick(FIRST)+' '+pick(LAST),role:r,sk,look:{skin:pick(SKINS),hair:pick(HAIRS),style:rnd(0,3),shirt:'#1d1e22'},rate:RATE[r]||275}}

/* ================= INPUT ================= */
const KEYMAP={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyE:'a',Enter:'a',KeyF:'a',Space:'hb',KeyQ:'b',Escape:'b',KeyR:'r',ShiftLeft:'run',ShiftRight:'run',KeyH:'horn'};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.code==='KeyP'){if(W&&W.ringing&&$('#phone').hidden){answerCall();return}togglePhone();return}const k=KEYMAP[e.code];if(k){e.preventDefault();if(!K[k])KP[k]=1;K[k]=1;if(k==='hb'&&!(W&&W.p.inTruck)){KP.a=1}}if(OV&&OV.key)OV.key(e.key);audioInit()});
addEventListener('keyup',e=>{const k=KEYMAP[e.code];if(k)K[k]=0});
function just(k){if(KP[k]){KP[k]=0;return true}return false}
const CAM={yaw:Math.PI,pitch:.32,dist:7.5,drag:null,auto:0};
const gl=$('#gl');
gl.addEventListener('pointerdown',e=>{audioInit();if(e.pointerType==='touch'&&e.clientX<innerWidth*.45)return;CAM.drag={id:e.pointerId,x:e.clientX,y:e.clientY};gl.setPointerCapture(e.pointerId)});
gl.addEventListener('pointermove',e=>{if(!CAM.drag||CAM.drag.id!==e.pointerId)return;const s=e.pointerType==='touch'?.008:.006;CAM.yaw-=(e.clientX-CAM.drag.x)*s;CAM.pitch=clamp(CAM.pitch+(e.clientY-CAM.drag.y)*s*.6,.08,1.15);CAM.drag.x=e.clientX;CAM.drag.y=e.clientY;CAM.auto=2.5});
const endDrag=e=>{if(CAM.drag&&CAM.drag.id===e.pointerId)CAM.drag=null};gl.addEventListener('pointerup',endDrag);gl.addEventListener('pointercancel',endDrag);
gl.addEventListener('wheel',e=>{CAM.dist=clamp(CAM.dist+e.deltaY*.01,4,16)},{passive:true});
const STICK={x:0,y:0,id:null};
function bindTouch(){
 const st=$('#stick'),knob=st.querySelector('i');
 const mv=e=>{const r=st.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=(e.clientX-cx)/(r.width/2),dy=(e.clientY-cy)/(r.height/2);const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}STICK.x=dx;STICK.y=dy;knob.style.transform=`translate(${dx*r.width*.3}px,${dy*r.height*.3}px)`};
 st.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();STICK.id=e.pointerId;st.setPointerCapture(e.pointerId);mv(e)});
 st.addEventListener('pointermove',e=>{if(STICK.id===e.pointerId)mv(e)});
 const up=e=>{if(STICK.id!==e.pointerId)return;STICK.id=null;STICK.x=STICK.y=0;knob.style.transform=''};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 document.querySelectorAll('#tbtns [data-k]').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();if(!K[k])KP[k]=1;K[k]=1});const off=e=>{K[k]=0};b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)});
}
function axes(){let x=(K.right?1:0)-(K.left?1:0)+STICK.x,y=(K.down?1:0)-(K.up?1:0)+STICK.y;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}return {x,y}}

/* ================= AUDIO ================= */
let AC=null,eng=null,engG=null,hornG=null,muted=false;
function audioInit(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();eng=AC.createOscillator();eng.type='sawtooth';const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;engG=AC.createGain();engG.gain.value=0;eng.connect(lp).connect(engG).connect(AC.destination);eng.start();
 hornG=AC.createGain();hornG.gain.value=0;[392,494].forEach(f=>{const o=AC.createOscillator();o.type='square';o.frequency.value=f;o.connect(hornG);o.start()});hornG.connect(AC.destination)}catch(e){AC=null}}
function beep(f,d,v=.08,type='sine'){if(!AC||muted)return;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.value=v;g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d)}
function roar(){if(!AC||muted)return;const n=AC.sampleRate*1.6,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n);const s=AC.createBufferSource();s.buffer=b;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=900;const g=AC.createGain();g.gain.value=.25;s.connect(f).connect(g).connect(AC.destination);s.start()}

/* ================= RENDERER ================= */
const GFX={q:(()=>{try{const v=localStorage.getItem('openroad4-gfx');if(v)return v==='ultra'?2:v==='high'?1:0}catch(e){}return TOUCH?1:2})(),get high(){return this.q>0}};
const renderer=new THREE.WebGLRenderer({canvas:gl,antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(60,1,.3,2000);
scene.fog=new THREE.Fog(0xbcd3e6,180,760);
const hemi=new THREE.HemisphereLight(0xdde8f5,0x50503f,.8);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1dc,3);scene.add(sun,sun.target);
sun.shadow.mapSize.set(2048,2048);{const sc=sun.shadow.camera;sc.left=-85;sc.right=85;sc.top=85;sc.bottom=-85;sc.near=20;sc.far=600}sun.shadow.bias=-.0003;sun.shadow.normalBias=.05;
const amb=new THREE.AmbientLight(0x8090b0,.08);scene.add(amb);
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
function applyGfx(){renderer.setPixelRatio(Math.min(devicePixelRatio,[1,1.5,2][GFX.q]));sun.castShadow=GFX.high;{const ms=GFX.q===2?4096:2048;if(sun.shadow.mapSize.x!==ms){sun.shadow.mapSize.set(ms,ms);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}}POST.on=GFX.q>0;if(POST.on&&!POST.composer)buildPost();if(POST.gtao)POST.gtao.enabled=GFX.q===2;postResize();scene.fog.near=GFX.q?70:180;BLOBS.forEach(b=>b.visible=!GFX.high);resize();try{localStorage.setItem('openroad4-gfx',['low','high','ultra'][GFX.q])}catch(e){}}
addEventListener('resize',resize);
const BLOBS=[];

/* sky dome */
const SKYU={top:{value:new THREE.Color(0x4f7fb8)},hor:{value:new THREE.Color(0xbcd3e6)},bot:{value:new THREE.Color(0x8a96a2)},sunDir:{value:new THREE.Vector3(.5,.6,.3)},sunCol:{value:new THREE.Color(0xfff0d0)},sunI:{value:1},stars:{value:0}};
const SKY=new THREE.Mesh(new THREE.SphereGeometry(1500,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:SKYU,
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top,hor,bot,sunCol,sunDir;uniform float sunI,stars;varying vec3 vP;float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}void main(){float y=vP.y;vec3 c=y>0.?mix(hor,top,pow(clamp(y,0.,1.),.55)):mix(hor,bot,pow(clamp(-y,0.,1.),.4));float s=max(dot(vP,normalize(sunDir)),0.);c+=sunCol*(pow(s,900.)*6.+pow(s,10.)*.22)*sunI;if(stars>0.&&y>0.05){vec3 q=floor(vP*420.);float r=h(q);if(r>.9982)c+=vec3(stars*(r-.9982)*500.);}gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
SKY.renderOrder=-10;SKY.frustumCulled=false;scene.add(SKY);
const pmrem=new THREE.PMREMGenerator(renderer);
function bakeEnv(){const s=new THREE.Scene();const d=new THREE.Mesh(SKY.geometry,SKY.material);s.add(d);const g=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x6a6c66}));g.position.y=-2;s.add(g);scene.environment=pmrem.fromScene(s,0,1,3000).texture}

/* ================= MATERIALS & TEXTURES ================= */
const MC={};function mc(c,r=.82,m=0){const k=c+r+m;return MC[k]||(MC[k]=new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}))}
const BOXG=new THREE.BoxGeometry(1,1,1);
function canvasTex(w,h,draw,rep,linear){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(!linear)t.colorSpace=THREE.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}t.anisotropy=8;return t}
function noiseTex(base,amt,extra,size=256){return canvasTex(size,size,(c)=>{c.fillStyle=base;c.fillRect(0,0,size,size);const id=c.getImageData(0,0,size,size),d=id.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*amt;d[i]+=n;d[i+1]+=n;d[i+2]+=n}c.putImageData(id,0,0);extra&&extra(c,size)},true)}
const LIT=[];for(let i=0;i<64;i++)LIT.push(Math.random()<.38);
function winTex(mode){return canvasTex(256,256,(c)=>{const bg=mode==='lit'?'#000':mode==='rough'?'#e6e6e6':'#d4cfc5';c.fillStyle=bg;c.fillRect(0,0,256,256);
 if(mode==='color'){const id=c.getImageData(0,0,256,256),d=id.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*14;d[i]+=n;d[i+1]+=n;d[i+2]+=n}c.putImageData(id,0,0)}
 for(let ty=0;ty<4;ty++)for(let tx=0;tx<4;tx++)for(let k=0;k<2;k++){const x=tx*64+8+k*28,y=ty*64+14,on=LIT[(ty*8+tx*2+k)%64];
  if(mode==='lit'){if(on){const g=c.createLinearGradient(x,y,x,y+34);g.addColorStop(0,'#ffe2a8');g.addColorStop(1,'#d9a060');c.fillStyle=g;c.fillRect(x,y,20,34)}}
  else if(mode==='rough'){c.fillStyle='#1a1a1a';c.fillRect(x,y,20,34)}
  else{const g=c.createLinearGradient(x,y,x+20,y+34);g.addColorStop(0,'#5c6c80');g.addColorStop(1,'#2a3442');c.fillStyle=g;c.fillRect(x,y,20,34);c.fillStyle='#9a958c';c.fillRect(x-1,y+34,22,3);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x+9,y,2,34)}}
 if(mode==='color'){c.fillStyle='rgba(0,0,0,.07)';for(let ty=0;ty<4;ty++)c.fillRect(0,ty*64+58,256,5)}},true,mode==='rough')}
const WT=winTex('color'),WE=winTex('lit'),WR=winTex('rough');
const FACADES=['#d6cdbf','#aeb3bb','#c2ab94','#929aa6','#dcd7cc','#a39684','#b9b2a6'].map(col=>new THREE.MeshStandardMaterial({color:col,map:WT,emissive:0xffffff,emissiveMap:WE,emissiveIntensity:0,roughnessMap:WR,roughness:1,metalness:0,envMapIntensity:1.2}));
const TX={
 asphalt:noiseTex('#3b3c40',26,(c,s)=>{c.strokeStyle='rgba(0,0,0,.25)';for(let i=0;i<5;i++){c.beginPath();let x=Math.random()*s,y=Math.random()*s;c.moveTo(x,y);for(let k=0;k<6;k++){x+=rnd(-20,20);y+=rnd(-20,20);c.lineTo(x,y)}c.stroke()}}),
 side:noiseTex('#a19f99',16,(c,s)=>{c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=2;for(let i=0;i<=s;i+=64){c.beginPath();c.moveTo(i,0);c.lineTo(i,s);c.stroke();c.beginPath();c.moveTo(0,i);c.lineTo(s,i);c.stroke()}}),
 grass:noiseTex('#55704a',34,(c,s)=>{for(let i=0;i<900;i++){c.fillStyle=Math.random()<.5?'rgba(40,70,35,.5)':'rgba(120,150,90,.35)';c.fillRect(Math.random()*s,Math.random()*s,2,3)}}),
 lot:noiseTex('#86857f',18),
 carpet:noiseTex('#3d3645',20),
 wood:noiseTex('#6e5139',18,(c,s)=>{c.fillStyle='rgba(0,0,0,.2)';for(let y=0;y<s;y+=24)c.fillRect(0,y,s,2)})
};
function tmat(t,col='#ffffff',r=.9){return new THREE.MeshStandardMaterial({map:t,color:col,roughness:r,metalness:0})}
const M={asphalt:tmat(TX.asphalt,'#ffffff',.92),side:tmat(TX.side),lot:tmat(TX.lot),grass:tmat(TX.grass,'#ffffff',1),line:mc('#e2dcc4',.6),yellow:mc('#d4b052',.6),pole:mc('#55585f',.45,.6),trunk:mc('#5a4632',.95),leaf:mc('#4c6e40',.9),leaf2:mc('#5c7a46',.9),leaf3:mc('#41613a',.9),wall:mc('#9a9184',.9),brick:mc('#8c5a48',.9),roof:mc('#3b3c40',.9),bench:mc('#8b9099',.35,.7),dark:mc('#1b1c20',.6),white:mc('#ece8df',.5),wood:tmat(TX.wood),seat:mc('#5a3f55',.85),carpet:tmat(TX.carpet,'#ffffff',1),shelf:mc('#5e626a',.4,.6),cardboard:mc('#a58257',.95),glass:new THREE.MeshStandardMaterial({color:0x1d2632,roughness:.08,metalness:.2,envMapIntensity:1.5}),concrete:mc('#a8a59e',.9),curtain:mc('#4a2a3a',.95),trim:mc('#c9c4ba',.7)};
const LAMP=new THREE.MeshStandardMaterial({color:0x888888,emissive:0xffe2a8,emissiveIntensity:0,roughness:.4});
const LPOLE=new THREE.MeshStandardMaterial({color:0x55585f,roughness:.45,metalness:.6}),SIGB=new THREE.MeshStandardMaterial({color:0x22242a,roughness:.6});
const PROPSPOT={corners:[],curbs:[]};
const TLX=new THREE.MeshStandardMaterial({color:0x222222,emissive:0x40ff70,emissiveIntensity:2});
const TLZ=new THREE.MeshStandardMaterial({color:0x222222,emissive:0xff3020,emissiveIntensity:2});
const MARK=new THREE.MeshBasicMaterial({color:0xd9a04a,transparent:true,opacity:.32,side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
const SHADOW=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.28,depthWrite:false});
const SHG=new THREE.CircleGeometry(.5,16).rotateX(-Math.PI/2);

/* ================= GEOMETRY HELPERS ================= */
const BATCH={};
function bAdd(mat,geo,opt={}){const k=mat.uuid+(opt.noShadow?'n':'');(BATCH[k]||(BATCH[k]={mat,geos:[],noShadow:opt.noShadow})).geos.push(geo)}
function bBox(mat,w,h,d,x,y,z,ry=0,uvs,world){const g=new THREE.BoxGeometry(w,h,d);if(uvs)scaleUV(g,w,h,d);if(ry)g.rotateY(ry);g.translate(x,y,z);if(world)worldUV(g,world);bAdd(mat,g,world?{noShadow:1}:{});return g}
function bGeo(mat,g,x,y,z,ry=0){if(ry)g.rotateY(ry);g.translate(x,y,z);bAdd(mat,g);return g}
function worldUV(g,s){const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/s,p.getZ(i)/s)}
function scaleUV(g,w,h,d){const uv=g.attributes.uv;for(let f=0;f<6;f++){const fw=f<2?d:w;for(let i=0;i<4;i++){const k=f*4+i;if(f===2||f===3){uv.setXY(k,.02,.98)}else uv.setXY(k,uv.getX(k)*fw/24,uv.getY(k)*h/16)}}}
function prep(g){if(!g.index){const n=g.attributes.position.count;g.setIndex([...Array(n).keys()])}if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));return g}
function mergeGeos(geos,withColor){geos.forEach(prep);let vc=0,ic=0;geos.forEach(g=>{vc+=g.attributes.position.count;ic+=g.index.count});
 const pos=new Float32Array(vc*3),nor=new Float32Array(vc*3),uv=new Float32Array(vc*2),idx=new Uint32Array(ic),colA=withColor?new Float32Array(vc*3):null;let vo=0,io=0;
 geos.forEach(g=>{pos.set(g.attributes.position.array,vo*3);nor.set(g.attributes.normal.array,vo*3);uv.set(g.attributes.uv.array,vo*2);if(colA)colA.set(g.attributes.color.array,vo*3);const ix=g.index.array;for(let i=0;i<ix.length;i++)idx[io+i]=ix[i]+vo;vo+=g.attributes.position.count;io+=ix.length});
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(pos,3));o.setAttribute('normal',new THREE.BufferAttribute(nor,3));o.setAttribute('uv',new THREE.BufferAttribute(uv,2));if(colA)o.setAttribute('color',new THREE.BufferAttribute(colA,3));o.setIndex(new THREE.BufferAttribute(idx,1));o.computeBoundingSphere();return o}
function flushBatch(){for(const k in BATCH){const b=BATCH[k];if(!b.geos.length)continue;const m=new THREE.Mesh(mergeGeos(b.geos,!!b.mat.vertexColors),b.mat);m.matrixAutoUpdate=false;m.receiveShadow=true;m.castShadow=!b.noShadow;scene.add(m);b.geos.forEach(g=>g.dispose());b.geos=[]}}
function colorize(g,col){prep(g);const c=new THREE.Color(col),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
function part(geo,col,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){const g=geo.clone();g.scale(sx,sy,sz);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);g.translate(x,y,z);return colorize(g,col)}
function roundedBox(w,h,d,r,seg=2){const g=new THREE.BoxGeometry(w,h,d,seg*2+1,seg*2+1,seg*2+1);const p=g.attributes.position,v=new THREE.Vector3(),hw=w/2-r,hh=h/2-r,hd=d/2-r;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const cx=clamp(v.x,-hw,hw),cy=clamp(v.y,-hh,hh),cz=clamp(v.z,-hd,hd);const dx=v.x-cx,dy=v.y-cy,dz=v.z-cz,l=Math.hypot(dx,dy,dz);if(l>1e-6)p.setXYZ(i,cx+dx/l*r,cy+dy/l*r,cz+dz/l*r)}g.computeVertexNormals();return g}
const VCM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0});
const VCM_SHINY=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.35,envMapIntensity:1.3});
function vmesh(parts,mat=VCM){const m=new THREE.Mesh(mergeGeos(parts,true),mat);m.castShadow=true;m.receiveShadow=true;return m}
const CAPG={};function cap(r,l){const k=r+'_'+l;return CAPG[k]||(CAPG[k]=new THREE.CapsuleGeometry(r,l,4,12))}
const SPH=new THREE.SphereGeometry(1,18,14),HAIRCAP=new THREE.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI*.56),CYL=new THREE.CylinderGeometry(1,1,1,18),BOXU=new THREE.BoxGeometry(1,1,1);

/* ================= CITY ================= */
const COL=[];
function col(x0,z0,x1,z1){COL.push({x0:Math.min(x0,x1),z0:Math.min(z0,z1),x1:Math.max(x0,x1),z1:Math.max(z0,z1)})}
const NODES=new Map();
const nk=(i,j)=>i+','+j;
const STADIUM_BLOCKS=new Set(['3,3','4,3','3,4','4,4']);
const ROOFS=[];
const LAMPPOS=[];
const nodeOK=(i,j)=>i>=0&&j>=0&&i<NN&&j<NN&&!(i===4&&j===4);
function buildCity(){
 const S=(NN-1)*P;
 TX.grass.repeat.set((S+800)/10,(S+800)/10);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(S+800,S+800).rotateX(-Math.PI/2),M.grass);ground.position.set(S/2,0,S/2);ground.receiveShadow=true;scene.add(ground);
 for(let i=0;i<NN;i++)for(let j=0;j<NN;j++)if(nodeOK(i,j))NODES.set(nk(i,j),{i,j,x:i*P,z:j*P,n:[]});
 NODES.forEach(nd=>{[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{if(nodeOK(nd.i+a,nd.j+b))nd.n.push(nk(nd.i+a,nd.j+b))})});
 NODES.forEach(nd=>{bBox(M.asphalt,RW,.06,RW,nd.x,.03,nd.z,0,0,12);
  [[0,1],[0,-1],[1,0],[-1,0]].forEach(([a,b])=>{if(!nd.n.length||nd.n.length<3)return;for(let k=-4;k<=4;k++){const along=k*1.4;bBox(M.line,a?2.6:.55,.02,a?.55:2.6,nd.x+(a?a*(RW/2-2):along),.07,nd.z+(b?b*(RW/2-2):along))}})});
 NODES.forEach(nd=>{nd.n.forEach(k=>{const o=NODES.get(k);if(o.i<nd.i||o.j<nd.j)return;const horiz=o.i!==nd.i,len=P-RW,cx=(nd.x+o.x)/2,cz=(nd.z+o.z)/2;
  bBox(M.asphalt,horiz?len:RW,.06,horiz?RW:len,cx,.03,cz,0,0,12);
  for(let s=-len/2+3;s<len/2-3;s+=7){bBox(M.line,horiz?3:.22,.02,horiz?.22:3,horiz?cx+s:cx,.07,horiz?cz:cz+s)}
  [-1,1].forEach(sd=>bBox(M.line,horiz?len:.15,.02,horiz?.15:len,horiz?cx:cx+sd*(RW/2-.6),.07,horiz?cz+sd*(RW/2-.6):cz));
 })});
 NODES.forEach(nd=>{[[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b],q)=>{const x=nd.x+a*(RW/2+1.6),z=nd.z+b*(RW/2+1.6);
  bGeo(LPOLE,new THREE.CylinderGeometry(.1,.16,7.2,10),x,3.6,z);bGeo(LPOLE,new THREE.CylinderGeometry(.06,.06,2.2,8).rotateX(Math.PI/2),x,7,z-b*1.1);
  bGeo(LAMP,new THREE.CylinderGeometry(.2,.42,.28,12),x,6.85,z-b*2.2);LAMPPOS.push([x,z-b*2.2]);
  PROPSPOT.corners.push({x,z,a,b,sig:nd.n.length>=3,nx:nd.x,nz:nd.z});if(nd.n.length>=3){bGeo(SIGB,roundedBox(.38,1,.38,.06,1),x-a*.4,4.2,z);bGeo(q%2?TLX:TLZ,new THREE.SphereGeometry(.13,10,8),x-a*.4,4.45,z+(b>0?-.2:.2));}})});
 for(let bi=0;bi<NN-1;bi++)for(let bj=0;bj<NN-1;bj++){
  const key=bi+','+bj,x0=bi*P+RW/2,z0=bj*P+RW/2,cx=x0+(P-RW)/2,cz=z0+(P-RW)/2,bs=P-RW;
  if(STADIUM_BLOCKS.has(key))continue;
  bGeo(M.side,roundedBox(bs,.24,bs,.1,1),cx,.1,cz);worldUV(BATCH[M.side.uuid].geos[BATCH[M.side.uuid].geos.length-1],8);
  if(key==='1,1'){buildShop();continue}
  if(key==='1,4'){buildTheater();continue}
  if(key==='2,2'){bBox(M.grass,bs-6,.26,bs-6,cx,.12,cz,0,0,10);grassField(cx,cz,bs-10,GFX.q?9000:2500);for(let t=0;t<16;t++)tree(cx+rnd(-33,33),cz+rnd(-33,33));for(let i=0;i<4;i++)bGeo(M.wood,roundedBox(3,.5,1,.15,1),cx+rnd(-25,25),.6,cz+rnd(-25,25));continue}
  let lots=[[-20,-20],[20,-20],[-20,20],[20,20]];
  if(key==='2,1'){buildStore(cx,cz+21,'COFFEE','#6b4a32');lots=[[-20,-20],[20,-20]]}
  if(key==='4,1'){buildStore(cx,cz+21,'RENTALS','#3d4a63',30);lots=[[-20,-20],[20,-20]]}
  if(key==='3,1'){buildStore(cx,cz+21,'DINER','#2f6f73',24);lots=[[-20,-20],[20,-20]]}
  if(key==='3,2'){buildStore(cx,cz+21,'BILLIARDS','#1f6b4a',26);lots=[[-20,-20],[20,-20]]}
  if(key==='1,2'){buildStore(cx,cz+21,'ACADEMY','#b8862f',30);lots=[[-20,-20],[20,-20]]}
  if(Math.random()<.25&&lots.length===4){const h=rnd(40,110),w=rnd(56,66);tower(cx,cz,w,w,h);continue}
  lots.forEach(([ox,oz])=>{const w=rnd(24,34),d=rnd(24,34),dist=Math.hypot(cx-288,cz-288),h=Math.max(10,rnd(12,64)-dist*.05);tower(cx+ox,cz+oz,w,d,h)});
  [[-36.5,-36.5],[36.5,36.5],[-36.5,36.5],[36.5,-36.5],[0,-36.5]].forEach(([ox,oz])=>{if(Math.random()<.7)tree(cx+ox,cz+oz,.8)});
 }
 buildStadium();
 const S2=(NN-1)*P;col(-60,-60,S2+60,-40);col(-60,S2+40,S2+60,S2+60);col(-60,-60,-40,S2+60);col(S2+40,-60,S2+60,S2+60);
 flushBatch();
}
function tower(x,z,w,d,h){
 const f=pick(FACADES);
 bBox(M.glass,w+.1,4.2,d+.1,x,2.3,z);
 bBox(f,w,h-4,d,x,4.2+(h-4)/2,z,0,true);
 bBox(M.trim,w+.4,.5,d+.4,x,4.35,z);
 [[0,d/2],[0,-d/2],[w/2,0],[-w/2,0]].forEach(([a,b])=>bBox(M.concrete,a?.4:w+.4,1,a?d+.4:.4,x+a,h+.7,z+b));
 bBox(M.roof,w,.2,d,x,h+.3,z);
 if(Math.random()<.5){const sw=w*.55,sd=d*.55,sh=rnd(6,18);bBox(f,sw,sh,sd,x,h+sh/2+.2,z,0,true);bBox(M.concrete,sw+.3,.6,sd+.3,x,h+sh+.5,z)}
 else for(let k=0;k<rnd(1,3);k++)bGeo(M.pole,roundedBox(rnd(2,4),1.6,rnd(2,4),.15,1),x+rnd(-w/3,w/3),h+1.1,z+rnd(-d/3,d/3));
 col(x-w/2,z-d/2,x+w/2,z+d/2);
}
function sign(text,bg){return new THREE.MeshStandardMaterial({map:canvasTex(512,128,(c)=>{c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle='#f2efe8';c.font='bold 74px system-ui';c.textAlign='center';c.fillText(text,256,92)}),emissive:0xffffff,emissiveMap:null,emissiveIntensity:.15,roughness:.6})}
function buildStore(cx,cz,label,col1,w=22){const d=14,h=6.5;bGeo(M.brick,roundedBox(w,h,d,.15,1),cx,h/2,cz);col(cx-w/2,cz-d/2,cx+w/2,cz+d/2);bBox(M.glass,w*.62,2.8,.12,cx,1.7,cz+d/2+.02);bBox(M.trim,w+.3,.4,d+.3,cx,h,cz);
 const aw=new THREE.Mesh(new THREE.CylinderGeometry(1,1,w*.7,16,1,false,0,Math.PI),mc(col1,.9));aw.rotation.z=Math.PI/2;aw.scale.set(1,1,.9);aw.position.set(cx,3.6,cz+d/2+.2);aw.castShadow=true;scene.add(aw);
 const s=new THREE.Mesh(new THREE.PlaneGeometry(8,2),sign(label,col1));s.position.set(cx,h-1.2,cz+d/2+.05);scene.add(s);
 const fz=cz+d/2;bBox(mc('#1d1d1f',.5,.4),1.9,2.75,.14,cx,1.62,fz+.09);bBox(mc('#9fb7c4',.1,.2),1.5,2.3,.05,cx,1.5,fz+.17);bBox(mc('#c9a865',.3,.8),.06,.5,.08,cx+.55,1.4,fz+.22);bBox(mc('#2a2a2e',.6),2.2,.12,1.2,cx,.3,fz+.65);
 const op=new THREE.Mesh(new THREE.PlaneGeometry(.9,.32),new THREE.MeshBasicMaterial({map:canvasTex(128,46,c=>{c.fillStyle='#120a0a';c.fillRect(0,0,128,46);c.fillStyle='#ff5a4a';c.font='bold 30px Arial';c.textAlign='center';c.fillText('OPEN',64,34)}),toneMapped:false}));op.position.set(cx-1.6,2.3,fz+.08);scene.add(op)}
function wallsBox(x0,z0,x1,z1,h,mat,doors){
 const t=.6;const seg=(ax,az,bx,bz)=>{const w=Math.abs(bx-ax)||t,d=Math.abs(bz-az)||t;bBox(mat,w,h,d,(ax+bx)/2,h/2,(az+bz)/2);col((ax+bx)/2-w/2,(az+bz)/2-d/2,(ax+bx)/2+w/2,(az+bz)/2+d/2)};
 seg(x0,z0,x1,z0);seg(x0,z0,x0,z1);seg(x1,z0,x1,z1);
 const dr=doors[0];seg(x0,z1,dr.a,z1);seg(dr.b,z1,x1,z1);bBox(mat,dr.b-dr.a,h*.25,t,(dr.a+dr.b)/2,h-h*.125,z1);
 bBox(M.trim,x1-x0+.8,.5,.8,(x0+x1)/2,h,z0);bBox(M.trim,x1-x0+.8,.5,.8,(x0+x1)/2,h,z1);bBox(M.trim,.8,.5,z1-z0,x0,h,(z0+z1)/2);bBox(M.trim,.8,.5,z1-z0,x1,h,(z0+z1)/2);
 const roof=new THREE.Mesh(BOXG,M.roof);roof.scale.set(x1-x0,.4,z1-z0);roof.position.set((x0+x1)/2,h+.2,(z0+z1)/2);roof.castShadow=true;scene.add(roof);ROOFS.push({m:roof,x0,z0,x1,z1});
}
function buildShop(){
 bBox(M.lot,80,.24,80,144,.12,144,0,0,10);
 const fl=new THREE.Mesh(BOXG,mc('#5d5f63',.85));fl.scale.set(48,.1,36);fl.position.set(144,.28,138);fl.receiveShadow=true;scene.add(fl);
 wallsBox(120,120,168,156,9,M.wall,[{a:132,b:156}]);
 for(let i=0;i<4;i++){const x=126+i*10;[0,1.1,2.2,3.2].forEach(y=>bBox(M.shelf,8,.1,1.6,x,y+.15,122.4));[-3.9,3.9].forEach(o=>bBox(M.shelf,.12,3.4,1.6,x+o,1.7,122.4));
  bGeo(M.cardboard,roundedBox(1.6,.9,1.2,.05,1),x-2,2.75,122.4);bGeo(mc('#3a3b42',.5),roundedBox(2,.8,1.2,.08,1),x+1.5,1.65,122.4);bGeo(M.cardboard,roundedBox(1.4,.9,1.1,.05,1),x,.65,122.4)}
 [[124,146,5,.1],[121.6,148.4,.1,5]].forEach(([x,z,w,d])=>{for(let k=0;k<=8;k++){const t=k/8;bBox(M.pole,.04,2.6,.04,w>1?x-2.5+t*5:x,1.3,w>1?z:z-2.5+t*5)}bBox(M.pole,w,.06,d||.06,x,2.6,z)});
 const s=new THREE.Mesh(new THREE.PlaneGeometry(4,1),sign('GEAR CAGE','#3d4a63'));s.position.set(124,3,146.15);scene.add(s);
 bGeo(M.wood,roundedBox(4,.9,1.6,.08,1),162,.75,126);
 const ns=new THREE.Mesh(new THREE.PlaneGeometry(14,2.4),sign('THE SHOP','#2b2c33'));ns.position.set(144,7.6,156.45);scene.add(ns);
 bBox(M.yellow,.3,.04,20,133,.26,170);bBox(M.yellow,.3,.04,20,155,.26,170);
 bBox(M.dark,24.4,.6,.8,144,9-1.2,156.3);
}
function buildTheater(){
 bBox(M.lot,80,.24,80,144,.12,432,0,0,10);
 const fl=new THREE.Mesh(BOXG,M.carpet);TX.carpet.repeat.set(8,8);fl.scale.set(64,.1,60);fl.position.set(144,.28,430);fl.receiveShadow=true;scene.add(fl);
 wallsBox(112,400,176,460,14,mc('#8a7564',.9),[{a:118,b:132}]);
 bBox(M.wood,48,1,12,144,.5,408);bBox(M.trim,48.4,.12,.3,144,1.02,414.1);
 bBox(M.dark,50,12,.4,144,6,401.5);
 [[120.5,0],[167.5,0]].forEach(([x])=>{bGeo(M.curtain,new THREE.CylinderGeometry(1.2,1.6,12,10),x,6,403)});bBox(M.curtain,46,2.4,.6,144,11,403);
 bBox(M.trim,52,1.2,1,144,12.6,402.6);[118.5,169.5].forEach(x=>bBox(M.trim,1.2,13,1,x,6.5,402.6));
 for(let r=0;r<11;r++){const z=424+r*2.1,y=.35+r*.03;for(let s=0;s<16;s++){[121+s*1.2,149+s*1.2].forEach(x=>{if(x>167)return;bGeo(M.seat,roundedBox(1,.5,.8,.1,1),x,y+.25,z);bGeo(M.seat,roundedBox(1,.9,.18,.06,1),x,y+.6,z+.42)})}}
 bGeo(M.dark,roundedBox(6,1.1,1.6,.1,1),144,.8,450.4);
 const ms=new THREE.Mesh(new THREE.PlaneGeometry(20,3),sign('PERFORMING ARTS','#4b3f55'));ms.position.set(144,11,460.45);scene.add(ms);
 THEATER_LIGHTS.forEach(l=>scene.add(l));
}
const THEATER_LIGHTS=[new THREE.SpotLight(0xfff0d0,0,70,.7,.5,0),new THREE.PointLight(0xe8d2b0,0,50,0),new THREE.PointLight(0xe8d2b0,0,50,0)];THEATER_LIGHTS[0].position.set(144,13,430);THEATER_LIGHTS[0].target.position.set(144,1,407);scene.add(THEATER_LIGHTS[0].target);THEATER_LIGHTS[1].position.set(130,10,442);THEATER_LIGHTS[2].position.set(158,10,442);
const STADIUM_LIGHTS=[new THREE.PointLight(0xf6f2ff,0,190,0),new THREE.PointLight(0xf6f2ff,0,190,0)];STADIUM_LIGHTS[0].position.set(354,40,384);STADIUM_LIGHTS[1].position.set(414,40,384);
function fieldTex(){return canvasTex(1160,480,(c)=>{const W=1160,H=480,u=W/116;for(let i=0;i<116;i+=5){c.fillStyle=(i/5)%2?'#3f6e3c':'#467a43';c.fillRect(i*u,0,5*u,H)}
 c.fillStyle='#2f5838';c.fillRect(0,0,8*u,H);c.fillRect(108*u,0,8*u,H);
 c.fillStyle='rgba(255,255,255,.85)';c.fillRect(0,0,W,4);c.fillRect(0,H-4,W,4);
 for(let y=0;y<=100;y+=10){const x=(8+y)*u;c.fillRect(x-2,0,4,H)}
 for(let y=1;y<100;y++){if(y%10===0)continue;const x=(8+y)*u;c.fillRect(x-1,8,2,14);c.fillRect(x-1,H-22,2,14);c.fillRect(x-1,H*.36,2,10);c.fillRect(x-1,H*.62,2,10)}
 c.font='bold 40px system-ui';c.textAlign='center';[10,20,30,40,50,40,30,20,10].forEach((n,i)=>{const x=(8+(i+1)*10)*u;c.fillText(String(n),x,72);c.save();c.translate(x,H-60);c.rotate(Math.PI);c.fillText(String(n),0,0);c.restore()});
 c.font='bold 64px system-ui';c.fillStyle='rgba(233,229,220,.8)';[[4,'HOME'],[112,'AWAY']].forEach(([x,t])=>{c.save();c.translate(x*u,H/2);c.rotate(x<50?-Math.PI/2:Math.PI/2);c.fillText(t,0,22);c.restore()});
 c.fillStyle='rgba(217,160,74,.65)';c.beginPath();c.arc(W/2,H/2,40,0,7);c.fill()})}
function buildStadium(){
 const x0=296,z0=296,x1=472,z1=472;bBox(M.side,x1-x0,.2,z1-z0,(x0+x1)/2,.1,(z0+z1)/2,0,0,8);bBox(M.lot,x1-x0-6,.22,z1-z0-6,(x0+x1)/2,.11,(z0+z1)/2,0,0,10);
 bBox(mc('#3c6a3a',1),124,.04,56,384,.23,384);
 const f=new THREE.Mesh(new THREE.PlaneGeometry(116,48),new THREE.MeshStandardMaterial({map:fieldTex(),roughness:.95}));f.rotation.x=-Math.PI/2;f.position.set(384,.26,384);f.receiveShadow=true;scene.add(f);
 [326,442].forEach(x=>{const gp=mc('#e0c45c',.5,.2);bGeo(gp,new THREE.CylinderGeometry(.15,.15,3.5,10),x,1.75,384);bGeo(gp,new THREE.CylinderGeometry(.1,.1,5.6,10).rotateX(Math.PI/2),x,3.5,384);[-2.8,2.8].forEach(o=>bGeo(gp,new THREE.CylinderGeometry(.09,.09,6,10),x,6.5,384+o))});
 for(let s=0;s<6;s++){const y=1+s*1.1;[[350-s*2.2],[418+s*2.2]].forEach(([z])=>{bBox(M.concrete,108,y,2.2,384,y/2,z);bBox(M.bench,108,.12,.5,384,y+.1,z+(z>384?-.6:.6))})}
 [[330,351],[438,351],[330,417],[438,417]].forEach(([x,z])=>bBox(M.pole,.1,1.1,.1,x,.6,z));bBox(M.pole,108,.06,.06,384,1.1,351.2);bBox(M.pole,108,.06,.06,384,1.1,416.8);
 col(330,336,438,351);col(330,417,438,432);
 bGeo(mc('#3a3b42',.6),roundedBox(26,6,8,.3,1),384,12,334);bBox(M.glass,24,2.2,.2,384,12.5,338.1);
 const pan=new THREE.MeshStandardMaterial({color:0x444444,emissive:0xffffff,emissiveIntensity:0,emissiveMap:canvasTex(64,32,(c)=>{c.fillStyle='#111';c.fillRect(0,0,64,32);c.fillStyle='#fff8e8';for(let y=0;y<4;y++)for(let x=0;x<8;x++){c.beginPath();c.arc(4+x*8,4+y*8,3,0,7);c.fill()}})});STADIUM_PANEL.m=pan;
 [[324,348],[444,348],[324,420],[444,420]].forEach(([x,z])=>{bGeo(M.pole,new THREE.CylinderGeometry(.35,.6,34,12),x,17,z);bGeo(M.pole,new THREE.BoxGeometry(7.4,3.4,.6),x,34.5,z+(z<384?.2:-.2));const pm=new THREE.Mesh(new THREE.PlaneGeometry(7,3),pan);pm.position.set(x,34.5,z+(z<384?.55:-.55));if(z>384)pm.rotation.y=Math.PI;scene.add(pm);col(x-.6,z-.6,x+.6,z+.6)});
 const sb=new THREE.Mesh(new THREE.PlaneGeometry(18,4),sign('HOME 0  AWAY 0','#14151a'));sb.position.set(470,8,384);sb.rotation.y=-Math.PI/2;scene.add(sb);SCOREBOARD.m=sb;bGeo(M.pole,new THREE.CylinderGeometry(.3,.3,6,10),471,3,384);
 STADIUM_LIGHTS.forEach(l=>scene.add(l));
}
const STADIUM_PANEL={m:null};
const SCOREBOARD={m:null,last:''};
function setScoreboard(t){if(!SCOREBOARD.m||SCOREBOARD.last===t)return;SCOREBOARD.last=t;SCOREBOARD.m.material=sign(t,'#14151a');SCOREBOARD.m.material.emissiveIntensity=.8}

/* ================= PEOPLE ================= */
/* ================= TRUCK & CARS ================= */
function truckSideTex(name){return new THREE.MeshStandardMaterial({map:canvasTex(1024,384,(c)=>{c.fillStyle='#ece9e1';c.fillRect(0,0,1024,384);c.fillStyle=ACC;c.fillRect(0,240,1024,34);c.fillStyle='#24252b';c.font='bold 108px system-ui';c.fillText(name.toUpperCase().slice(0,16),48,184);c.font='44px system-ui';c.fillStyle='#55575e';c.fillText('LIVE PRODUCTION',52,340)}),roughness:.45,metalness:.1})}
let TRUCK=null;
function wheelGeo(r,w){const t=part(new THREE.CylinderGeometry(r,r,w,22),'#141416',0,0,0,1,1,1,0,0,Math.PI/2),h=part(new THREE.CylinderGeometry(r*.58,r*.58,w+.04,16),'#9a9da3',0,0,0,1,1,1,0,0,Math.PI/2),cap2=part(new THREE.CylinderGeometry(r*.2,r*.2,w+.08,10),'#55585f',0,0,0,1,1,1,0,0,Math.PI/2);return [t,h,cap2]}
function moveG(list,x,y,z){list.forEach(g=>g.translate(x,y,z));return list}
function makeTruck(){
 const g=new THREE.Group(),white='#ece9e1';
 const parts=[part(BOXU,'#1c1d21',0,.78,0,2.2,.42,9)];
 parts.push(part(roundedBox(2.5,3.3,6.6,.14,2),white,0,2.68,-1.1));
 const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(2.35,0);sh.lineTo(2.35,1.05);sh.quadraticCurveTo(2.3,1.3,2.15,1.45);sh.lineTo(1.75,2.2);sh.quadraticCurveTo(1.6,2.32,1.3,2.32);sh.lineTo(0,2.32);sh.lineTo(0,0);
 const cab=new THREE.ExtrudeGeometry(sh,{depth:2.2,bevelEnabled:true,bevelThickness:.1,bevelSize:.1,bevelSegments:3,curveSegments:8});cab.rotateY(-Math.PI/2);cab.translate(1.1,.95,2.0);parts.push(colorize(cab,white));
 parts.push(part(BOXU,'#1c1d21',0,1.25,4.47,2.3,.55,.12),part(BOXU,'#2a2b30',0,1.85,4.45,1.6,.45,.06));
 parts.push(part(roundedBox(2.5,.3,.3,.1,1),'#2c2d32',0,.82,4.55));
 [-3.3,-2.2,3.25].forEach(z=>[-1.12,1.12].forEach(x=>parts.push(...moveG(wheelGeo(.52,.42),x,.52,z))));
 [-2.75,3.25].forEach(z=>[-1.25,1.25].forEach(x=>parts.push(part(new THREE.CylinderGeometry(.66,.66,.3,18,1,false,0,Math.PI),'#1c1d21',x,.6,z,1,1,1,0,0,Math.PI/2))));
 parts.push(part(BOXU,'#2c2d32',-1.4,2.2,3.5,.08,.5,.14),part(BOXU,'#2c2d32',1.4,2.2,3.5,.08,.5,.14));
 const body=vmesh(parts,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.15,envMapIntensity:1.2}));g.add(body);
 const glass=[];const ws=new THREE.Mesh(new THREE.PlaneGeometry(2.05,1.0),M.glass);ws.position.set(0,2.7,4.15);ws.rotation.x=-.49;g.add(ws);
 [-1,1].forEach(sd=>{const sw=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.85),M.glass);sw.position.set(sd*1.21,2.58,3.35);sw.rotation.y=sd*Math.PI/2;g.add(sw)});
 const side=truckSideTex(G.company||'Lone Star Live');
 const sl=new THREE.Mesh(new THREE.PlaneGeometry(6.3,2.4),side);sl.position.set(-1.262,2.7,-1.1);sl.rotation.y=-Math.PI/2;g.add(sl);
 const sr=new THREE.Mesh(new THREE.PlaneGeometry(6.3,2.4),side);sr.position.set(1.262,2.7,-1.1);sr.rotation.y=Math.PI/2;g.add(sr);
 const hl=new THREE.MeshStandardMaterial({color:0xdddddd,emissive:0xfff2c0,emissiveIntensity:.2,roughness:.2});[-.85,.85].forEach(x=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.08,16).rotateX(Math.PI/2),hl);m.position.set(x,1.42,4.56);g.add(m)});
 const tl=new THREE.MeshStandardMaterial({color:0x661010,emissive:0xff2a1a,emissiveIntensity:.3});[-1.05,1.05].forEach(x=>{const m=new THREE.Mesh(roundedBox(.32,.5,.08,.03,1),tl);m.position.set(x,1.3,-4.44);g.add(m)});
 const door=new THREE.Group();door.position.set(0,1,-4.42);g.add(door);const dm=new THREE.Mesh(roundedBox(2.4,3.2,.08,.03,1),mc('#d6d3cb',.5));dm.position.set(0,1.6,0);dm.castShadow=true;door.add(dm);for(let k=0;k<4;k++){const r=new THREE.Mesh(BOXG,mc('#bdb9b0',.5));r.scale.set(2.38,.04,.1);r.position.set(0,.5+k*.8,.04);door.add(r)}
 const ramp=new THREE.Mesh(roundedBox(1.6,.08,3,.03,1),mc('#9aa0a8',.35,.7));ramp.position.set(0,.5,-5.9);ramp.rotation.x=-.3;ramp.visible=false;g.add(ramp);
 const head=new THREE.SpotLight(0xfff2d0,0,80,.5,.6,0);head.position.set(0,1.5,4.6);head.target.position.set(0,0,22);g.add(head,head.target);
 const bs=new THREE.Mesh(new THREE.PlaneGeometry(3,10).rotateX(-Math.PI/2),SHADOW);bs.position.y=.05;bs.visible=!GFX.high;g.add(bs);BLOBS.push(bs);
 scene.add(g);
 return {g,door,ramp,hl,tl,head,side,x:144,z:168,yaw:0,v:0,steer:0};
}
function setTruckName(n){if(!TRUCK)return;const m=truckSideTex(n);TRUCK.g.children.forEach(c=>{if(c.material===TRUCK.side)c.material=m});TRUCK.side=m}
const fwd=(yaw)=>[Math.sin(yaw),Math.cos(yaw)];
function truckRear(){const [fx,fz]=fwd(TRUCK.yaw);return [TRUCK.x-fx*5.6,TRUCK.z-fz*5.6]}
function truckSide(){const [fx,fz]=fwd(TRUCK.yaw);return [TRUCK.x-fz*2.6-fx*1,TRUCK.z+fx*2.6-fz*1]}
function truckDoor(){const [fx,fz]=fwd(TRUCK.yaw);return [TRUCK.x+fx*3.2+fz*1.9,TRUCK.z+fz*3.2-fx*1.9]}
const CARCOL=['#7b8796','#9c8f80','#4d5560','#b5aea3','#6d7a6a','#8a6f63','#3e4652','#c8c4bc','#5b6f8c','#7a3f3a','#2f3a4a'];
let CARGEO=null;
function carGeos(){if(CARGEO)return CARGEO;
 const sh=new THREE.Shape();sh.moveTo(-2.2,.32);sh.lineTo(2.15,.32);sh.quadraticCurveTo(2.3,.35,2.28,.62);sh.lineTo(2.2,.8);sh.quadraticCurveTo(1.6,.92,1.15,.95);sh.lineTo(.62,1.4);sh.quadraticCurveTo(.5,1.48,.3,1.48);sh.lineTo(-.95,1.46);sh.quadraticCurveTo(-1.2,1.45,-1.35,1.32);sh.lineTo(-1.9,.98);sh.quadraticCurveTo(-2.2,.94,-2.25,.8);sh.lineTo(-2.25,.45);sh.quadraticCurveTo(-2.25,.32,-2.2,.32);
 const body=new THREE.ExtrudeGeometry(sh,{depth:1.62,bevelEnabled:true,bevelThickness:.09,bevelSize:.09,bevelSegments:3,curveSegments:10});body.rotateY(-Math.PI/2);body.translate(.81,0,0);
 const wsh=new THREE.Shape();wsh.moveTo(1.05,1.0);wsh.lineTo(.58,1.38);wsh.lineTo(-.92,1.4);wsh.lineTo(-1.3,1.3);wsh.lineTo(-1.75,1.02);wsh.lineTo(1.05,1.0);
 const win=new THREE.ExtrudeGeometry(wsh,{depth:1.84,bevelEnabled:false});win.rotateY(-Math.PI/2);win.translate(.92,0,0);
 const wheels=[];[-1.38,1.38].forEach(z=>[-.86,.86].forEach(x=>wheels.push(...moveG(wheelGeo(.36,.26),x,.36,z))));
 CARGEO={body,win,wheels};return CARGEO}
function makeCar(){const g=new THREE.Group(),cg=carGeos(),c=pick(CARCOL);
 const m=vmesh([colorize(cg.body.clone(),c)],VCM_SHINY);g.add(m);
 const w=new THREE.Mesh(cg.win,M.glass);g.add(w);
 g.add(vmesh(cg.wheels.map(x=>x.clone())));
 const lights=new THREE.Mesh(BOXG,new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff2c0,emissiveIntensity:.3}));lights.scale.set(1.4,.12,.05);lights.position.set(0,.68,2.32);g.add(lights);
 const bs=new THREE.Mesh(new THREE.PlaneGeometry(2.2,4.8).rotateX(-Math.PI/2),SHADOW);bs.position.y=.05;bs.visible=!GFX.high;g.add(bs);BLOBS.push(bs);scene.add(g);return g}
const CARS=[],PEDS=[];
function spawnTraffic(){
 const keys=[...NODES.keys()];
 for(let i=0;i<24;i++){const a=NODES.get(pick(keys)),b=NODES.get(pick(a.n));CARS.push({g:makeCar(),a,b,s:rnd(0,60),v:9,stop:0})}
 const blocks=[];for(let bi=0;bi<NN-1;bi++)for(let bj=0;bj<NN-1;bj++)if(!STADIUM_BLOCKS.has(bi+','+bj))blocks.push([bi,bj]);
 for(let i=0;i<0;i++){const [bi,bj]=pick(blocks),x0=bi*P+RW/2+1.5,z0=bj*P+RW/2+1.5,L=P-RW-3;const look={skin:pick(SKINS),hair:pick(HAIRS),style:rnd(0,3),shirt:pick(['#5b7fa8','#7f9a7a','#b07a6a','#a6a0c4','#c9a865','#8a9bb0','#d0c8b8'])};
  PEDS.push({m:person(look,{pants:pick(['#2c3a52','#3a3a3a','#5a4a3a']),cap:pick(['#3b3f4a','#5b7fa8','#7a3f3a'])}),x0,z0,L,t:Math.random()*4*L,dir:Math.random()<.5?1:-1,v:1.2+Math.random()*.6})}
}
function lightPhase(){return Math.floor(performance.now()/12000)%2}
function updateTraffic(dt){
 const ph=lightPhase();TLX.emissive.setHex(ph===0?0x40ff70:0xff3020);TLZ.emissive.setHex(ph===1?0x40ff70:0xff3020);propsSignal(ph);
 CARS.forEach((c,ci)=>{if(VEH.ready&&!c.real)vehSwapCar(c,ci);if(c.wreck)return;const dx=c.b.x-c.a.x,dz=c.b.z-c.a.z,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,rx=-uz,rz=ux;
  let target=10;const remain=L-c.s,axis=Math.abs(ux)>.5?0:1;
  if(c.b.n.length>=3&&remain<RW/2+6&&remain>RW/2-1&&axis!==ph)target=0;
  const px=c.a.x+ux*c.s+rx*3.8,pz=c.a.z+uz*c.s+rz*3.8;
  CARS.forEach(o=>{if(o===c)return;const ox=o.g.position.x-px,oz=o.g.position.z-pz,ahead=ox*ux+oz*uz,lat=Math.abs(ox*rx+oz*rz);if(ahead>0&&ahead<9&&lat<2.2)target=0});
  if(W&&W.p){const tx=(W.p.inTruck?TRUCK.x:W.p.x)-px,tz=(W.p.inTruck?TRUCK.z:W.p.z)-pz,ah=tx*ux+tz*uz,lt=Math.abs(tx*rx+tz*rz);if(ah>0&&ah<(W.p.inTruck?11:7)&&lt<(W.p.inTruck?3:2))target=0}
  c.v+=clamp(target-c.v,-14*dt,4*dt);c.s+=c.v*dt;
  if(c.s>=L){const opts=c.b.n.filter(k=>NODES.get(k)!==c.a);const nb=NODES.get(opts.length?pick(opts):pick(c.b.n));c.a=c.b;c.b=nb;c.s=0}
  const ty=Math.atan2(ux,uz);let d=ty-c.g.rotation.y;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;c.g.rotation.y+=d*Math.min(1,dt*8);
  c.g.position.set(px,0,pz)});
 PEDS.forEach(p=>{p.t=(p.t+p.v*dt*p.dir+4*p.L)%(4*p.L);const s=p.t,L=p.L;let x,z,dx=0,dz=0;
  if(s<L){x=p.x0+s;z=p.z0;dx=1}else if(s<2*L){x=p.x0+L;z=p.z0+s-L;dz=1}else if(s<3*L){x=p.x0+L-(s-2*L);z=p.z0+L;dx=-1}else{x=p.x0;z=p.z0+L-(s-3*L);dz=-1}
  pedDodge(p,x+(p.ox||0),z+(p.oz||0));p.m.g.position.set(x+(p.ox||0),.22,z+(p.oz||0));p.m.g.rotation.y=Math.atan2(dx*p.dir,dz*p.dir);animP(p.m,p.v,dt)});
}


/* ================= CITY LIFE: people with somewhere to be =================
   Walkers move along a sidewalk network of block corners and wait at the crosswalk for the light.
   Others stand in groups talking, check their phones, sit on benches, jog the park, walk dogs,
   or busk on the corner. They notice you when you get close. */
const LIFE={on:false,all:[],bub:[],t:0};
const LIFE_NAMES=['Ana','Ben','Cleo','Dmitri','Elena','Frank','Gia','Hank','Isa','Jamal','Kira','Leo','Mona','Nate','Olga','Paco','Quinn','Rae','Sam','Tia','Uri','Vic','Wes','Yara','Zeke'];
const LIFE_HI=['Hey there.','Morning.','How\'s it going?','Nice day for it.','You with a crew? I saw the truck.','Love that venue downtown.','Coffee shop is the move today.','Watch out, the light just changed.','Saw a show at the arts center last night. Sounded great.','You look busy.'];
const LIFE_TALK=[['Did you catch the game Friday?','The sound in that stadium is wild.'],['My cousin works the lights at the theater.','No way, the holiday show?'],['That pool hall has a band tonight.','Lou is going to hustle somebody again.'],['Diner\'s open all night, right?','Waffles at 3 AM. Every time.'],['They\'re setting up a stage downtown.','Trucks have been there since six.']];
function lifeLook(){return {skin:pick(SKINS),hair:pick(HAIRS),style:rnd(0,3),shirt:pick(['#5b7fa8','#7f9a7a','#b07a6a','#a6a0c4','#c9a865','#8a9bb0','#d0c8b8','#6b2f2a','#2f4a6b','#3a3a3a','#e2d6c2'])}}
function lifeP(opt={}){const P_=person(opt.look||lifeLook(),{pants:pick(['#2c3a52','#3a3a3a','#5a4a3a','#4a4f5a']),cap:pick(['#3b3f4a','#5b7fa8','#7a3f3a']),...opt});return P_}
/* sidewalk corner network */
const LN=new Map();
function lifeNet(){const ok=(bi,bj)=>bi>=0&&bj>=0&&bi<NN-1&&bj<NN-1&&!STADIUM_BLOCKS.has(bi+','+bj);const id=(bi,bj,c)=>bi+','+bj+','+c;
 for(let bi=0;bi<NN-1;bi++)for(let bj=0;bj<NN-1;bj++){if(!ok(bi,bj))continue;const x0=bi*P+RW/2+1.5,z0=bj*P+RW/2+1.5,x1=bi*P+P-RW/2-1.5,z1=bj*P+P-RW/2-1.5;
  [[x0,z0],[x1,z0],[x1,z1],[x0,z1]].forEach(([x,z],c)=>LN.set(id(bi,bj,c),{id:id(bi,bj,c),x,z,n:[]}))}
 const link=(a,b,ph)=>{const A=LN.get(a),B=LN.get(b);if(!A||!B)return;A.n.push({to:b,ph});B.n.push({to:a,ph})};
 for(let bi=0;bi<NN-1;bi++)for(let bj=0;bj<NN-1;bj++){if(!ok(bi,bj))continue;[[0,1],[1,2],[2,3],[3,0]].forEach(([a,b])=>link(id(bi,bj,a),id(bi,bj,b),-1));
  if(ok(bi+1,bj)){link(id(bi,bj,1),id(bi+1,bj,0),0);link(id(bi,bj,2),id(bi+1,bj,3),0)}
  if(ok(bi,bj+1)){link(id(bi,bj,3),id(bi,bj+1,0),1);link(id(bi,bj,2),id(bi,bj+1,1),1)}}}
function lifeSpawn(){if(LIFE.on)return;LIFE.on=true;lifeNet();const nodes=[...LN.values()];
 const walk=(n)=>{const a=pick(nodes);const P_=lifeP();const w={k:'walk',P:P_,name:pick(LIFE_NAMES),x:a.x,z:a.z,at:a,to:null,prev:null,v:1.15+Math.random()*.5,wait:0,phone:Math.random()<.15,side:(Math.random()-.5)*1.4};lifeNext(w);LIFE.all.push(w)};
 for(let i=0;i<[34,64,76][GFX.q|0];i++)walk();
 // groups talking outside the hangouts and around town
 const groups=[[234,179],[250,179],[330,179],[344,179],[328,275],[345,275],[425,179],[150,187],[214,214],[262,262],[118,300],[300,118]];
 groups.forEach(([gx,gz],gi)=>{const n=2+(gi%2);const L=LIFE_TALK[gi%LIFE_TALK.length];for(let k=0;k<n;k++){const a=k/n*Math.PI*2+gi,x=gx+Math.cos(a)*.75,z=gz+Math.sin(a)*.75;const P_=lifeP();P_.g.position.set(x,.22,z);P_.g.rotation.y=Math.atan2(gx-x,gz-z);P_.work=pick(['talk','talk2','talk3']);
  LIFE.all.push({k:'talk',P:P_,name:pick(LIFE_NAMES),x,z,yaw:P_.g.rotation.y,lines:L,li:k,gx,gz,gi})}});
 // on the phone by the storefronts
 [[226,181],[352,181],[440,181],[320,277],[160,300],[282,140]].forEach(([x,z])=>{const P_=lifeP();P_.g.position.set(x,.22,z);P_.g.rotation.y=Math.random()*6;P_.work='phone';LIFE.all.push({k:'phone',P:P_,name:pick(LIFE_NAMES),x,z,yaw:P_.g.rotation.y})});
 // the park: benches with people, joggers on the loop, dog walkers
 const pk=[240,240];[[-18,-30],[18,-30],[-30,0],[30,6],[0,30],[-14,22]].forEach(([dx,dz],i)=>{const x=pk[0]+dx,z=pk[1]+dz,yaw=Math.atan2(-dx,-dz);const b=new THREE.Group();b.position.set(x,.25,z);b.rotation.y=yaw;scene.add(b);
  [[0,.45,0,1.6,.06,.42],[0,.72,-.2,1.6,.4,.06]].forEach(([bx,by,bz,w,h,d])=>{const m=new THREE.Mesh(BOXU,mc('#6b4a32',.7));m.scale.set(w,h,d);m.position.set(bx,by,bz);m.castShadow=true;b.add(m)});[-.7,.7].forEach(lx=>{const m=new THREE.Mesh(BOXU,mc('#2a2a2e',.5,.6));m.scale.set(.06,.45,.4);m.position.set(lx,.22,0);b.add(m)});
  col(x-.9,z-.4,x+.9,z+.4);if(i<5){const P_=lifeP();const fx=Math.sin(yaw),fz=Math.cos(yaw);P_.g.position.set(x+fx*.12+(i%2?.35:-.35)*Math.cos(yaw),.22,z+fz*.12-(i%2?.35:-.35)*Math.sin(yaw));P_.g.rotation.y=yaw;P_.work=pick(['phone','talk','idle']);LIFE.all.push({k:'bench',P:P_,name:pick(LIFE_NAMES),x:P_.g.position.x,z:P_.g.position.z,yaw})}});
 for(let i=0;i<4;i++){const P_=lifeP({look:{...lifeLook(),shirt:pick(['#e46a1f','#1f4fb0','#c8312b','#1d6b3a'])}});LIFE.all.push({k:'jog',P:P_,name:pick(LIFE_NAMES),r:34,t:Math.random()*6.28,v:(3+Math.random())*(i%2?1:-1)})}
 for(let i=0;i<3;i++){const P_=lifeP();const dog=lifeDog();LIFE.all.push({k:'dog',P:P_,dog,name:pick(LIFE_NAMES),r:20+i*5,t:Math.random()*6.28,v:(.9+Math.random()*.3)*(i%2?1:-1),sniff:0})}
 // a busker on the park corner
 const bx=207,bz=207,B=person({skin:pick(SKINS),hair:pick(HAIRS),style:2,shirt:'#7a3f3a'},{keep:true,cap:'#2a2a2e'});B.g.position.set(bx,.22,bz);B.g.rotation.y=Math.PI*.25;
 const gb=new THREE.Mesh(new THREE.BoxGeometry(.36,.12,.06),mc('#a86a32',.5));gb.position.set(.03,1.05,.2);gb.rotation.z=.45;B.g.add(gb);const gn=new THREE.Mesh(new THREE.BoxGeometry(.5,.035,.03),mc('#3b2a1e',.6));gn.position.set(-.3,1.2,.2);gn.rotation.z=.45;B.g.add(gn);
 const case_=new THREE.Mesh(new THREE.BoxGeometry(.9,.1,.35),mc('#1d1d1f',.6));case_.position.set(bx+.7,.28,bz+.7);case_.rotation.y=Math.PI*.25;scene.add(case_);
 LIFE.all.push({k:'busk',P:B,name:'Street musician',x:bx,z:bz,yaw:B.g.rotation.y,stat:true})}
function lifeDog(){const g=new THREE.Group(),c=pick(['#8a5a32','#2a2420','#d9c3a0','#5b4a3a']),m=mc(c,.8);const box=(w,h,d,x,y,z)=>{const b=new THREE.Mesh(BOXU,m);b.scale.set(w,h,d);b.position.set(x,y,z);b.castShadow=true;g.add(b);return b};
 box(.18,.17,.5,0,.32,0);const head=box(.15,.15,.18,0,.42,.3);box(.07,.06,.1,0,.4,.42);const tail=box(.04,.04,.2,0,.4,-.3);tail.rotation.x=-.6;const legs=[[-.06,.14],[.06,.14],[-.06,-.17],[.06,-.17]].map(([x,z])=>box(.05,.22,.05,x,.12,z));
 const leash=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0x222222}));scene.add(leash);scene.add(g);return {g,legs,tail,head,leash,ph:0}}
function lifeNext(w){const A=w.at;const opts=A.n.filter(e=>e.to!==(w.prev&&w.prev.id));const e=pick(opts.length?opts:A.n);w.edge=e;w.to=LN.get(e.to);w.wait=e.ph>=0?.5+Math.random()*1.5:0}
function lifeUpdate(dt){if(!LIFE.on||!W)return;LIFE.t+=dt;
 /* keep the streets around you busy: far walkers come back on nearby blocks, out of view */
 LIFE.rc=(LIFE.rc||0)-dt;if(LIFE.rc<=0){LIFE.rc=.5;const px=W.p.inTruck?TRUCK.x:W.p.x,pz=W.p.inTruck?TRUCK.z:W.p.z;const nodes=[...LN.values()];
  LIFE.all.forEach(L=>{if(L.k!=='walk'||Math.hypot(L.x-px,L.z-pz)<115)return;for(let k=0;k<8;k++){const n=pick(nodes),d=Math.hypot(n.x-px,n.z-pz);if(d>30&&d<95){const v=new THREE.Vector3(n.x,1,n.z).project(camera);if(Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1&&v.z<1&&d<80)continue;L.x=n.x;L.z=n.z;L.at=n;L.prev=null;L.ox=L.oz=0;lifeNext(L);break}}})}const ph=lightPhase(),cam=camera.position,pp=W.p,inT=pp.inTruck,clk=W.clock%1440,late=clk<5*60||clk>23.5*60;
 const near=(x,z,r)=>Math.hypot(x-pp.x,z-pp.z)<r;
 for(let i=0;i<LIFE.all.length;i++){const L=LIFE.all[i],g=L.P.g;
  if(L.k==='walk'){if(late&&i%3){g.visible=false;continue}
   if(L.wait>0){const need=L.edge.ph;if(need<0||(ph===need&&(L.green=(L.green||0)+dt)>1.2)){L.wait-=dt}else{L.green=0;L.wait=Math.max(L.wait,.3)}}
   let spd=0;if(L.wait<=0){const dx=L.to.x-L.x,dz=L.to.z-L.z,d=Math.hypot(dx,dz);const crossing=L.edge.ph>=0;spd=L.v*(crossing?1.25:1);
    if(!inT&&near(L.x,L.z,.9)){spd*=.3}const st=Math.min(d,spd*dt);if(d<.05){L.prev=L.at;L.at=L.to;lifeNext(L)}else{L.x+=dx/d*st;L.z+=dz/d*st;L.yaw=Math.atan2(dx,dz)}}
   const sx=Math.cos(L.yaw||0)*L.side*.5,sz=-Math.sin(L.yaw||0)*L.side*.5;pedDodge(L,L.x+sx,L.z+sz);let px=L.x+sx+(L.ox||0),pz=L.z+sz+(L.oz||0);
   if(!inT){const dx=px-pp.x,dz=pz-pp.z,d=Math.hypot(dx,dz);if(d<.7&&d>0){L.ox=(L.ox||0)+dx/d*(.7-d);L.oz=(L.oz||0)+dz/d*(.7-d)}}
   g.position.set(px,.22,pz);let yw=L.yaw||0;let d0=yw-g.rotation.y;while(d0>Math.PI)d0-=6.283;while(d0<-Math.PI)d0+=6.283;g.rotation.y+=d0*Math.min(1,dt*8);
   const vis=cam.distanceToSquared(g.position)<110*110;g.visible=vis;if(vis){L.P.work=L.phone?'phone':L.P.work;animP(L.P,spd,dt,false,spd<.2);if(L.phone&&L.P.sk&&spd>.25){}}
   if(!inT&&!L.said&&near(px,pz,2.4)&&Math.random()<dt*.5){L.said=1;lifeSay(L,pick(LIFE_HI));setTimeout(()=>L.said=0,20000)}continue}
  if(L.k==='jog'||L.k==='dog'){L.t+=L.v*dt/L.r;const x=240+Math.cos(L.t)*L.r,z=240+Math.sin(L.t)*L.r*.9,yaw=Math.atan2(-Math.sin(L.t)*Math.sign(L.v),Math.cos(L.t)*.9*Math.sign(L.v));
   g.position.set(x,.22,z);g.rotation.y=yaw;const vis=cam.distanceToSquared(g.position)<110*110;g.visible=vis;
   if(L.k==='dog'){const D=L.dog;D.g.visible=D.leash.visible=vis;const a=L.t+(L.v>0?.06:-.06)*(30/L.r);const dx=240+Math.cos(a)*(L.r+.6),dz=240+Math.sin(a)*(L.r+.6)*.9;D.g.position.set(dx,.25,dz);D.g.rotation.y=yaw;D.ph+=dt*12;D.legs.forEach((l,k)=>l.rotation.x=Math.sin(D.ph+(k%2?0:3))*.5);D.tail.rotation.z=Math.sin(D.ph*1.5)*.6;
    const P2=D.leash.geometry.attributes.position;P2.setXYZ(0,x+Math.sin(yaw)*.15,1.05,z+Math.cos(yaw)*.15);P2.setXYZ(1,dx,.45,dz);P2.needsUpdate=true}
   if(vis)animP(L.P,L.k==='jog'?Math.abs(L.v):Math.abs(L.v),dt);if(!inT&&!L.said&&near(x,z,2.4)){L.said=1;lifeSay(L,L.k==='dog'?pick(['He\'s friendly!','Say hi, Biscuit.','Don\'t mind him, he loves everybody.']):pick(['On your left!','Morning!','Two more laps.']));setTimeout(()=>L.said=0,15000)}continue}
  // stationary: groups, phones, benches, the busker
  const vis=cam.distanceToSquared(g.position)<110*110;g.visible=vis;if(!vis)continue;
  const close=!inT&&near(L.x,L.z,3);let ty=L.yaw;if(close&&L.k!=='bench')ty=Math.atan2(pp.x-L.x,pp.z-L.z);let d0=ty-g.rotation.y;while(d0>Math.PI)d0-=6.283;while(d0<-Math.PI)d0+=6.283;g.rotation.y+=d0*Math.min(1,dt*3);
  if(L.k==='bench'){if(L.P.sk){L.P.sk.position.y=-.42}else{L.P.hipL.rotation.x=L.P.hipR.rotation.x=-1.45;L.P.kneeL.rotation.x=L.P.kneeR.rotation.x=1.5;g.position.y=.22-.42}animP(L.P,0,dt,false,L.P.work!=='idle');if(L.P.sk)pplPlay(L.P,'type')}
  else if(L.k==='busk'){const t=LIFE.t;L.P.shL.rotation.x=-.9;L.P.shR.rotation.x=-.55+Math.sin(t*8)*.18;L.P.elR.rotation.x=-.5;L.P.body.position.y=Math.abs(Math.sin(t*3.2))*.015}
  else animP(L.P,0,dt,false,true);
  if(L.k==='talk'&&L.li===0&&vis&&!close){L.tt=(L.tt||Math.random()*8)-dt;if(L.tt<0){L.tt=9+Math.random()*8;const mates=LIFE.all.filter(o=>o.gi===L.gi&&o.k==='talk');lifeSay(mates[0],L.lines[0]);if(mates[1])setTimeout(()=>lifeSay(mates[1],L.lines[1]),2300)}}}
 lifeBubbles(dt)}
function lifeSay(L,text){if(!L)return;LIFE.bub=LIFE.bub.filter(b=>b.L!==L);let host=$('#bubbles');if(!host){host=document.createElement('div');host.id='bubbles';document.body.appendChild(host)}const el=document.createElement('div');el.className='bubble';el.textContent=text;host.appendChild(el);LIFE.bub.push({L,el,t:3+text.length*.04})}
function lifeBubbles(dt){const v=new THREE.Vector3();const ovOn=!$('#overlay').hidden||(typeof CS!=='undefined'&&CS.on);const host=$('#bubbles');if(host)host.style.display=ovOn?'none':'';LIFE.bub=LIFE.bub.filter(b=>{b.t-=dt;if(b.t<=0||!b.L.P.g.visible){b.el.remove();return false}v.copy(b.L.P.g.position);v.y+=2.05;v.project(camera);if(v.z>1){b.el.style.display='none';return true}b.el.style.display='';b.el.style.left=((v.x+1)/2*innerWidth)+'px';b.el.style.top=((1-v.y)/2*innerHeight)+'px';b.el.style.opacity=Math.min(1,b.t*2);return true})}
function lifeNear(){if(!LIFE.on||!W||W.p.inTruck)return null;let best=null,bd=2.2;LIFE.all.forEach(L=>{if(!L.P.g.visible)return;const p=L.P.g.position,d=Math.hypot(p.x-W.p.x,p.z-W.p.z);if(d<bd){bd=d;best=L}});return best}
function lifeChat(L){const lines=L.k==='busk'?['Thanks for listening. Tips go in the case.','This one is an old standard. Sound guy at the diner taught it to me.']:L.k==='bench'?['Nice out here, huh?','I come here to get away from my phone. Mostly.']:L.k==='talk'?['Oh hey. We were just talking about that pool hall.','You work shows? Must be wild.']:LIFE_HI;
 lifeSay(L,pick(lines));if(L.k==='busk'&&!L.tipped){if(hangPay(1)){L.tipped=1;toast('You tossed a dollar in the case.');xp(1,'Supported a local musician')}}}

/* ================= COLLISION ================= */
function blocked(x,z,r){for(const c of COL){if(x+r>c.x0&&x-r<c.x1&&z+r>c.z0&&z-r<c.z1)return true}return false}
function truckBlocked(x,z,yaw){const [fx,fz]=fwd(yaw);for(const [a,b] of [[4.4,1.2],[4.4,-1.2],[-4.4,1.2],[-4.4,-1.2],[0,1.2],[0,-1.2],[2.2,1.2],[-2.2,-1.2],[2.2,-1.2],[-2.2,1.2]]){const px=x+fx*a+fz*b,pz=z+fz*a-fx*b;if(blocked(px,pz,.1))return true}return false}
function groundY(x,z){if(x>120&&x<168&&z>402&&z<414)return 1;return(x>296&&x<472&&z>296&&z<472)||(x>104&&x<184&&z>392&&z<472)||(x>104&&x<184&&z>104&&z<184)?.25:.2}

/* ================= MARKERS / CABLES / CROWD ================= */
const MARKERS=[];const MKG=new THREE.CylinderGeometry(1,1,1.6,32,1,true);const ARROWG=new THREE.ConeGeometry(.42,.9,16).rotateX(Math.PI);const RINGG=new THREE.RingGeometry(.85,1.05,40).rotateX(-Math.PI/2);
const ARM=new THREE.MeshBasicMaterial({color:0xe2a84f,toneMapped:false});const RINGM=new THREE.MeshBasicMaterial({color:0xe2a84f,transparent:true,opacity:.8,toneMapped:false,depthWrite:false});
function markerPool(n){while(MARKERS.length<n){const m=new THREE.Mesh(MKG,MARK);const a=new THREE.Mesh(ARROWG,ARM);const r=new THREE.Mesh(RINGG,RINGM);m.add(r);r.position.y=-.78;scene.add(m,a);MARKERS.push({m,a})}}
const BANG=new THREE.SpriteMaterial({map:canvasTex(128,128,(c)=>{c.fillStyle='#f4efe4';c.beginPath();c.arc(64,64,56,0,7);c.fill();c.lineWidth=6;c.strokeStyle='#d9a04a';c.stroke();c.fillStyle='#1a1307';c.font='bold 88px system-ui';c.textAlign='center';c.fillText('!',64,96)}),depthTest:false,toneMapped:false});
const DOTS=new THREE.SpriteMaterial({map:canvasTex(128,128,(c)=>{c.fillStyle='#f4efe4';c.beginPath();c.arc(64,64,56,0,7);c.fill();c.fillStyle='#1a1307';c.font='bold 80px system-ui';c.textAlign='center';c.fillText('…',64,80)}),depthTest:false,toneMapped:false});
const PSPR=[];
const CABLE_MAT=mc('#121214',.6);const CABLE_LIVE=new THREE.MeshStandardMaterial({color:0xd9a04a,emissive:0xd9a04a,emissiveIntensity:.4});
let CABLE_OBJS=[];
function tubeFor(pts,mat,r){const v=pts.map(([x,z])=>new THREE.Vector3(x,groundY(x,z)+r+.02,z));if(v.length<2)return null;const curve=new THREE.CatmullRomCurve3(v,false,'catmullrom',.2);const m=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(8,v.length*3),r,5,false),mat);m.castShadow=false;m.receiveShadow=true;scene.add(m);return m}
let CABLE_PLUGS=[];function drawCables(){CABLE_OBJS.forEach(o=>{scene.remove(o);o.geometry.dispose()});CABLE_OBJS=[];CABLE_PLUGS.forEach(o=>scene.remove(o));CABLE_PLUGS=[];(W.cables||[]).forEach(cb=>{const m=tubeFor(cb.pts,CABLE_MAT,.022);if(m)CABLE_OBJS.push(m);if(typeof GEAR!=='undefined'&&cb.pts.length>1)[cb.pts[0],cb.pts[cb.pts.length-1]].forEach(([x,z])=>{const pl=GEAR.xlrPlug();pl.rotation.z=Math.PI/2;pl.position.set(x,groundY(x,z)+.04,z);scene.add(pl);CABLE_PLUGS.push(pl)})})}
let LIVECABLE=null;function drawLiveCable(){if(LIVECABLE){scene.remove(LIVECABLE);LIVECABLE.geometry.dispose();LIVECABLE=null}const c=W.p.cable;if(!c)return;LIVECABLE=tubeFor(c.pts.concat([[W.p.x,W.p.z]]),CABLE_LIVE,.026)}
const CROWDCOL=['#c9a26b','#8a9bb0','#b07a6a','#7f9a7a','#a6a0c4','#d0c8b8','#5b7fa8','#d39a3a','#ece8df','#3e4652'];
function crowdMesh(spots){const grp=new THREE.Group();const body=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.2,.42,3,8),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85}),spots.length);const head=new THREE.InstancedMesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7}),spots.length);
 const c=new THREE.Color();spots.forEach((s,i)=>{c.set(pick(CROWDCOL));body.setColorAt(i,c);c.set(pick(SKINS));head.setColorAt(i,c)});body.castShadow=head.castShadow=true;grp.add(body,head);grp.userData.spots=spots;grp.visible=false;scene.add(grp);return grp}
const DUMMY=new THREE.Object3D();
function updCrowd(grp,t,jump){if(!grp.visible)return;const [body,head]=grp.children;grp.userData.spots.forEach((s,i)=>{const b=jump?Math.abs(Math.sin(t*9+i))*.5:Math.sin(t*2+i)*.03;DUMMY.position.set(s[0],s[1]+.42+b,s[2]);DUMMY.rotation.set(0,s[3]||0,0);DUMMY.updateMatrix();body.setMatrixAt(i,DUMMY.matrix);DUMMY.position.y+=.5;DUMMY.updateMatrix();head.setMatrixAt(i,DUMMY.matrix)});body.instanceMatrix.needsUpdate=head.instanceMatrix.needsUpdate=true}
let CROWD_ST=null,CROWD_TH=null,FIELD=[],BALL=null,PERFORMER=null;
function buildShowProps(){
 const sp=[];for(let s=0;s<6;s++)for(let x=332;x<436;x+=1.2){if(Math.random()<.7)sp.push([x,1+s*1.1,349.6-s*2.2,0]);if(Math.random()<.55)sp.push([x,1+s*1.1,418.4+s*2.2,Math.PI])}CROWD_ST=crowdMesh(sp);
 const tp=[];for(let r=0;r<11;r++)for(let s=0;s<16;s++){[121+s*1.2,149+s*1.2].forEach(x=>{if(x>167)return;if(Math.random()<.75)tp.push([x,.55+r*.03,424.1+r*2.1,Math.PI])})}CROWD_TH=crowdMesh(tp);
 for(let i=0;i<10;i++){const m=person({skin:pick(SKINS),hair:'#222',style:2,shirt:i%2?'#5b7fa8':'#d39a3a'},{cap:i%2?'#5b7fa8':'#d39a3a',pants:'#e8e4dc',keep:1});m.g.visible=false;FIELD.push({m,ox:rnd(-14,14),oz:rnd(-9,9),x:384,z:384})}
 BALL=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),mc('#7a4a2a',.6));BALL.scale.set(.13,.13,.21);BALL.castShadow=true;BALL.visible=false;scene.add(BALL);
 PERFORMER=person({skin:'#e3b58f',hair:'#2b2220',style:1,shirt:'#9c6b42'},{performer:1});PERFORMER.g.visible=false;
}
const RAIN=(()=>{const n=1400,g=new THREE.BufferGeometry(),a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=Math.random()*90-45;a[i*3+1]=Math.random()*30;a[i*3+2]=Math.random()*90-45}g.setAttribute('position',new THREE.BufferAttribute(a,3));const p=new THREE.Points(g,new THREE.PointsMaterial({color:0xb8c4d8,size:.1,transparent:true,opacity:.6}));p.visible=false;scene.add(p);return p})();
const STREET=[0,1,2,3,4,5].map(()=>{const l=new THREE.PointLight(0xffd9a0,0,26,1.6);scene.add(l);return l});

/* ================= SKY ================= */
const C={dayTop:new THREE.Color(0x3f74b4),dayHor:new THREE.Color(0xc4d8ea),duskTop:new THREE.Color(0x40507e),duskHor:new THREE.Color(0xf0a070),nightTop:new THREE.Color(0x03050c),nightHor:new THREE.Color(0x141b2e),dayBot:new THREE.Color(0x8a96a2),nightBot:new THREE.Color(0x07090f)};
const TMPC=new THREE.Color(),SUNOFF=new THREE.Vector3();
let envBaked=false;
function updateSky(){
 const h=(W.clock/60)%24;let d=h<5.5?0:h<7.5?(h-5.5)/2:h<17.5?1:h<20?1-(h-17.5)/2.5:0;const dusk=clamp((h>16.5&&h<20.8)?1-Math.abs(h-18.9)/1.9:(h>5&&h<8.2)?1-Math.abs(h-6.6)/1.6:0,0,1);
 SKYU.top.value.copy(C.nightTop).lerp(C.dayTop,d).lerp(C.duskTop,dusk*.6);SKYU.hor.value.copy(C.nightHor).lerp(C.dayHor,d).lerp(C.duskHor,dusk*.75);SKYU.bot.value.copy(C.nightBot).lerp(C.dayBot,d);
 const ang=clamp((h-6)/13,0,1)*Math.PI;SUNOFF.set(Math.cos(ang)*.8,Math.max(.08,Math.sin(ang)),.45).normalize();
 SKYU.sunDir.value.copy(SUNOFF);SKYU.sunI.value=d>0?1:0;SKYU.sunCol.value.setRGB(1,.75+.25*(1-dusk),.55+.45*(1-dusk));SKYU.stars.value=clamp(1-d*1.5,0,1);
 scene.fog.color.copy(SKYU.hor.value);
 const night=1-d;
 if(d>.02){sun.color.setRGB(1,.8+.2*(1-dusk),.62+.38*(1-dusk));sun.intensity=3.2*d;SUNOFF.multiplyScalar(260)}else{sun.color.setHex(0x8fa6d8);sun.intensity=.35;SUNOFF.set(-.4,.9,.2).normalize().multiplyScalar(260)}
 hemi.intensity=.18+.75*d;hemi.color.copy(SKYU.top.value).lerp(new THREE.Color(0xffffff),.5);amb.intensity=.08+.12*night;
 scene.environmentIntensity=.18+.82*d;renderer.toneMappingExposure=.95+.25*night;
 const pin=W.p&&!W.p.inTruck&&ROOFS.some(r=>W.p.x>r.x0&&W.p.x<r.x1&&W.p.z>r.z0&&W.p.z<r.z1);if(pin){hemi.intensity=Math.max(hemi.intensity,.55);amb.intensity=.22;scene.environmentIntensity=Math.max(scene.environmentIntensity,.45)}
 FACADES.forEach(m=>m.emissiveIntensity=night*1.4);LAMP.emissiveIntensity=night>.4?4:0;if(STADIUM_PANEL.m)STADIUM_PANEL.m.emissiveIntensity=0;
 if(TRUCK){TRUCK.hl.emissiveIntensity=night>.4?3:.15;TRUCK.head.intensity=night>.4&&W.p.inTruck?3:0;TRUCK.tl.emissiveIntensity=W.p.inTruck&&TRUCK.v<.5?2:.5}
 const showOn=W.phase==='show'||W.phase==='strike'||(W.phase==='setup'&&W.clock>18*60);
 const atSt=W.ven==='stadium'&&showOn,atTh=W.ven==='theater'&&showOn;
 STADIUM_LIGHTS.forEach(l=>l.intensity=atSt&&night>.3?2.6:0);if(STADIUM_PANEL.m)STADIUM_PANEL.m.emissiveIntensity=atSt&&night>.3?3:0;
 THEATER_LIGHTS.forEach((l,i)=>l.intensity=W.ven==='theater'&&['loadin','setup','show','strike','train'].includes(W.phase)?(i===0?(atTh?6:3):(atTh?.8:1.4)):0);
 if(night>.4&&W.f%15===0){const px=W.p.inTruck?TRUCK.x:W.p.x,pz=W.p.inTruck?TRUCK.z:W.p.z;LAMPPOS.map(l=>[l,(l[0]-px)**2+(l[1]-pz)**2]).sort((a,b)=>a[1]-b[1]).slice(0,STREET.length).forEach(([l],i)=>{STREET[i].position.set(l[0],6.4,l[1])})}
 STREET.forEach(l=>l.intensity=night>.4?14:0);
 return night;
}
function gfxFrame(px,pz){
 SKY.position.copy(camera.position);
 sun.position.set(px+SUNOFF.x,SUNOFF.y,pz+SUNOFF.z);sun.target.position.set(px,0,pz);sun.target.updateMatrixWorld();
 if(!envBaked&&GFX){envBaked=true;bakeEnv()}
}

/* ================= GAME START ================= */
let built=false;
function startGame(){
 $('#title').hidden=true;$('#loading').hidden=false;
 const tips=['Tip: load the truck in reverse. The last case in comes out first.','Tip: coil cable over-under so it lays flat next time.','Tip: in the control room, Space cuts and Enter dissolves.','Tip: hold a shot a few seconds. Cutting too fast hurts the show.','Tip: radio the crew with R when a problem is across the venue.','Tip: past 10 hours, overtime is time and a half.'];let ti=0;const tipT=setInterval(()=>{const el=$('#ltip');if(el)el.textContent=tips[ti++%tips.length]},2800);
 Promise.race([Promise.all([PPL_LOAD,VEH_LOAD,PROPS_LOAD]),new Promise(r=>setTimeout(r,45000))]).then(()=>setTimeout(()=>{
  if(!built){buildCity();buildShowProps();spawnTraffic();lifeSpawn();built=true;propsApply()}
  if(TRUCK){scene.remove(TRUCK.g)}TRUCK=makeTruck();vehSwapTruck(TRUCK);
  clearInterval(tipT);$('#loading').hidden=true;$('#ui').hidden=false;
  if(TOUCH)$('#touch').classList.add('on');
  newDay(true);
  if(!loopOn){loopOn=true;last=performance.now();requestAnimationFrame(loop)}
 },30));
}
function placeTruck(x,z,yaw){TRUCK.x=x;TRUCK.z=z;TRUCK.yaw=yaw;TRUCK.v=0;TRUCK.steer=0}
function newDay(first){
 if(W&&W.npcs)W.npcs.forEach(n=>scene.remove(n.m.g));
 if(W&&W.cases)W.cases.forEach(c=>c.mesh&&scene.remove(c.mesh));
 if(!PLAYER){PLAYER=person({...G.look,char:G.look.char||'ch31'},{lanyard:1,headset:1})}
 W={phase:'free',ven:'shop',clock:9*60,p:{x:144,z:146,y:.3,yaw:0,v:0,energy:100,carry:null,inTruck:false,cable:null},npcs:[],cases:[],load:[],cables:[],problems:[],q:70,f:0,jump:0,log:[],xpLog:[],done:{},tasks:[],coffee:0,ringAt:first?3:4,gps:null,texts:G.texts||[],inOrder:0,caught:0,moments:0,showT:0,secAcc:0};
 placeTruck(144,170,0);CAM.yaw=Math.PI;CAM.pitch=.32;TRUCK.door.rotation.x=0;TRUCK.ramp.visible=false;drawCables();
 PLAYER.g.visible=true;
 if(!G.inv){G.inv={};Object.entries(ITEMS).forEach(([k,v])=>G.inv[k]=v.max)}
 setTasks();hud(true);
 toast(G.mode==='owner'||G.role==='OWNER'?`${esc(G.company)}. Open your phone to book a show.`:`Morning. Your phone will ring with today's call.`);
}
let PLAYER=null;

/* ================= TASKS / OBJECTIVES ================= */
function setTasks(){
 const T=[],ph=W.phase,g=G.gig;
 if(ph==='free'&&orientLeft().length){T.push({t:'Go to orientation at the ADV Media Academy'});orientLeft().forEach(c=>T.push({t:'Class: '+certName(c)}))}
 else if(ph==='free'){T.push(G.mode==='owner'?{t:TOUCH?'Open Bookings on your phone':'Open Bookings on your phone (P)'}:{t:W.ringing?(TOUCH?'Answer your phone':'Answer your phone (P)'):'Wait for a call, or call '+bossFirst()+' from Contacts'})}
 if(ph==='prep'){T.push({t:'Restock at the gear cage',st:'cage',done:!!W.restocked});const n=W.cases.filter(c=>c.state==='truck').length;T.push({t:`Load the truck (${n}/${W.cases.length})`,done:n===W.cases.length,st:W.p.carry?'ramp':null,hint:'Whatever you need first at the venue goes in last'});if(n===W.cases.length)T.push({t:'Get in the truck',pos:truckDoor()})}
 if(ph==='drive'){if(g.rent&&!W.rented)T.push({t:`Pick up ${g.rent} rental camera${g.rent>1?'s':''}`,st:'rental'});T.push({t:`Drive to ${VEN[g.venue].name}. Call time 2:00 PM`,zone:VEN[g.venue].dock})}
 if(ph==='loadin'){const placed=W.cases.filter(c=>c.state==='placed').length;T.push({t:`Unload the truck (${placed}/${W.cases.length})`,done:placed===W.cases.length,st:W.p.carry?W.p.carry.dest:(W.load.length?'ramp':null),hint:'Take a case off the back, roll it to its spot'})}
 if(ph==='setup'){myTasks().forEach(t=>T.push({...t,done:!!W.done[t.id]}));T.push({t:'Comms check: talk to the crew',done:!!W.done.comms});if(T.every(t=>t.done))T.push({t:'Tell '+bossFirst()+' you are set',npc:'boss'})}
 if(ph==='show'){const j=ROLE[G.role].job;if(j)T.push({t:'Run your position: '+STLABEL[ROLE[G.role].st],st:ROLE[G.role].st,done:W.inJob});T.push({t:'Fix problems or radio crew (R)'});W.problems.filter(p=>!p.solved).forEach(p=>T.push({t:p.def.t+' at '+STLABEL[p.st],st:p.st}))}
 if(ph==='strike'){const left=W.cases.filter(c=>c.state!=='truck').length;T.push({t:`Strike and load the truck (${W.cases.length-left}/${W.cases.length})`,done:!left,st:W.p.carry?'ramp':null});if(typeof myStrike==='function')myStrike().forEach(t=>T.push({...t,done:!!W.done[t.id]}))}
 if(['loadin','setup','strike'].includes(ph)&&typeof gateTasks==='function')gateTasks(T);
 if(ph==='return')T.push({t:'Drive back to the shop and park at the dock',zone:VEN.shop.dock});
 if(ph==='train')trainTasks(T);
 if(ph==='garden')gardenTasks(T);
 if(W.inside){T.length=0;hangTasks(T)}
 W.tasks=T;renderTasks();
}
const setTasksVenue=()=>setTasks();
function bossFirst(){return G.boss?G.boss.name.split(' ')[0]:'the crew'}
function renderTasks(){const T=W.tasks||[];const title={free:'Morning at the shop',prep:'Prep at the shop',drive:'On the road',loadin:'Load-in',setup:'Setup · doors 6:30 PM',show:'Show',strike:'Strike',return:'Heading home',train:'Academy training stage',garden:'The Gardens'}[W.phase]||'';
 $('#obj').innerHTML=T.length?`<b>${title}</b>${T.map(t=>`<div class="${t.done?'d':''}">${t.done?'✓':'·'} ${esc(t.t)}${t.hint&&!t.done?`<div style="opacity:.6;font-size:12px;margin-left:10px">${esc(t.hint)}</div>`:''}</div>`).join('')}`:''}
function myTasks(){
 const r=G.role,g=G.gig,cams=[...Array(g.cams).keys()],L=[];
 if(SOP_TASKS[r])L.push(...SOP_TASKS[r]);
 if(r==='UTIL'||r==='LOAD'||r==='GAV'){cams.forEach(i=>L.push({id:'cable'+i,t:'Run cable to Camera '+(i+1),st:'cam'+i,kind:'cable',cam:i}));L.push({id:'tiein',t:'Tie in power at the distro',st:'power',kind:'mg',mg:'Tie in power',stat:'TEC'})}
 if(r==='CAM'){L.push({id:'cable0',t:'Run cable to Camera 1',st:'cam0',kind:'cable',cam:0});L.push({id:'wb',t:'White balance Camera 1',st:'cam0',kind:'mg',mg:'White balance',stat:'CAM'})}
 if(r==='A1'){L.push({id:'line',t:'Line check at the stage box',st:'stage',kind:'mg',mg:'Line check',stat:'AUD'});L.push({id:'ring',t:'Ring out the room at FOH',st:'foh',kind:'mg',mg:'Ring out',stat:'AUD'})}
 if(r==='LD'){L.push({id:'focus',t:'Focus the front lights',st:'stage',kind:'mg',mg:'Focus lights',stat:'LGT'});L.push({id:'spotchk',t:'Check the followspot',st:'spot',kind:'mg',mg:'Spot check',stat:'LGT'})}
 if(r==='DIR'){L.push({id:'build',t:'Build the show in the switcher',st:'ctrl',kind:'mg',mg:'Build show',stat:'VID'});L.push({id:'gfx',t:'Load graphics',st:'ctrl',kind:'mg',mg:'Graphics check',stat:'VID'})}
 if(r==='EIC'||r==='OWNER'){['power','foh','ctrl'].concat(cams.map(i=>'cam'+i)).forEach(s=>L.push({id:'walk_'+s,t:'Sign off '+STLABEL[s],st:s,kind:'sign'}))}
 return L;
}
function stPos(id){if(id==='ramp')return truckRear();if(id==='ctrl'&&W.ven!=='shop')return truckSide();const v=VEN[W.ven];if(v&&v.st[id])return v.st[id];for(const k in VEN)if(VEN[k].st[id])return VEN[k].st[id];return null}
function dist2(a,x,z){return Math.hypot(a[0]-x,a[1]-z)}
function inZone(z,x,y){return x>z[0]&&x<z[2]&&y>z[1]&&y<z[3]}

/* ================= GIGS ================= */
function crewOffers(){let pool=GIGS.filter(g=>g.diff<=1+Math.floor(G.level/2));if(G.role==='LD')pool=pool.filter(g=>g.type!=='sports');return pool.sort(()=>Math.random()-.5).slice(0,3).map(g=>({...g,venue:g.type==='sports'?'stadium':'theater'}))}
function acceptGig(o){
 G.gig={...o};G.gig.rent=G.mode==='owner'?Math.max(0,o.cams-2):(o.cams>2?o.cams-2:0);
 W.phase='prep';W.ringing=false;
 spawnCases();
 const txt=`Call sheet: ${o.n} at ${VEN[G.gig.venue].name}. Call time 2:00 PM, doors 6:30. ${o.cams} cameras.${G.gig.rent?` Grab ${G.gig.rent} rental camera${G.gig.rent>1?'s':''} on the way.`:''} You are on as ${ROLE[G.role].n}.`;
 addText(G.mode==='owner'?'Office':G.boss.name,txt);
 setTasks();save();toast('Call sheet is in your texts. Restock and load the truck.');
}
function spawnCases(){
 W.cases.forEach(c=>c.mesh&&scene.remove(c.mesh));
 const L=[{k:'cable'},{k:'audio'},{k:'switch'},{k:'comms'}];if(G.gig.venue==='theater')L.push({k:'light'});const own=G.gig.cams-G.gig.rent;for(let i=0;i<own;i++)L.push({k:'cam',cam:i});
 W.cases=L.map((c,i)=>mkCase(c,i));
 W.cases.forEach((c,i)=>{c.x=126+(i%7)*5.5;c.z=127+Math.floor(i/7)*4;c.state='shelf';placeCaseMesh(c)});W.load=[];G.gig.loadOrder=[];
}
function mkCase(c,i){const d=CASEDEF[c.k];const cs={id:i,k:c.k,n:c.k==='cam'?'Camera '+(c.cam+1)+' case':d.n,c:d.c,dest:c.k==='cam'?'cam'+c.cam:d.dest,need:c.k==='cam'?d.need+c.cam:d.need,state:'shelf',x:0,z:0};
 const m=new THREE.Group(),rc=GEAR.bake(GEAR.roadCase(.8,.68,1,cs.c));rc.position.y=-.38;m.add(rc);scene.add(m);cs.mesh=m;return cs}
const CASEG=roundedBox(.8,.75,1,.07,2),CASEBAND=roundedBox(.83,.06,1.03,.02,1),CASEH=roundedBox(.04,.08,.3,.02,1),CASEL=roundedBox(.12,.1,.04,.02,1);
function placeCaseMesh(c){if(c.state==='truck'||c.state==='gone'){c.mesh.visible=false;return}c.mesh.visible=true;if(c.state==='shelf'||c.state==='placed'){c.mesh.position.set(c.x,groundY(c.x,c.z)+.38,c.z);c.mesh.rotation.y=0}}

/* ================= PHONE ================= */
let phoneView='home';
function addText(from,text){W.texts.unshift({from,text,t:fmtClock(W.clock),new:1});G.texts=W.texts.slice(0,12);if(typeof tickerPush==='function')tickerPush(`<b>💬 ${esc(from)}</b> ${esc(text)}`);if(!$('#phone').hidden)renderPhone()}
function togglePhone(force){const p=$('#phone');const open=force!==undefined?force:p.hidden;p.hidden=!open;if(open){if(W&&W.ringing)phoneView='call';renderPhone()}}
$('#phoneBtn').onclick=()=>{audioInit();togglePhone()};
function renderPhone(){
 const p=$('#phone');if(p.hidden)return;
 const unread=W.texts.filter(t=>t.new).length;
 const top=`<div class="bar"><span>${fmtClock(W.clock)}</span><span>${esc(G.company)}</span></div>`;
 let s='';
 const back='<button class="back" data-ph="home">‹ Home</button>';
 if(phoneView==='call'&&W.ringing){s=`<div class="call"><div style="font-size:13px;opacity:.7">Incoming call</div><div style="font-size:24px;font-weight:700">${esc(G.boss?G.boss.name:'Office')}</div><div style="font-size:40px">📞</div><button class="primary" data-ph="answer" style="width:80%">Answer</button><button data-ph="decline" style="width:80%">Decline</button></div>`}
 else if(phoneView==='home'){const apps=[['msg','💬','Messages',unread],['contacts','👥','Contacts'],['jobs','📋',G.mode==='owner'?'Bookings':'Call sheet'],['gps','🧭','GPS'],['radio','📻','Radio'],['academy','🎓','Academy'],['garden','🌸','Gardens'],['me','⭐','Profile']];if(G.mode==='owner')apps.push(['crew','🎧','Crew'],['money','💵','Finances'],['rivals','🏆','Standings']);apps.push(['settings','⚙️','Settings']);
  s=`<div class="apps">${apps.map(([k,ic,n,b])=>`<button class="app" data-ph="${k}"><i>${ic}</i>${b?'<span class="dot"></span>':''}${n}</button>`).join('')}</div>`}
 else if(phoneView==='msg'){W.texts.forEach(t=>t.new=0);s=back+`<h3>Messages</h3>`+(W.texts.length?W.texts.map(t=>`<div class="it"><b>${esc(t.from)} · ${t.t}</b>${esc(t.text)}</div>`).join(''):'<p class="small muted">No messages.</p>')}
 else if(phoneView==='contacts'){const c=[];if(G.boss)c.push(['boss',G.boss.name,'Your EIC']);c.push(['rental','Rental house','Camera rentals']);c.push(['coffee','Coffee shop','Open until 10 PM']);s=back+`<h3>Contacts</h3>`+c.map(([k,n,d])=>`<div class="it"><b>${esc(n)}</b><span class="small muted">${d}</span>${k==='boss'?`<button data-ph="callboss">Call</button>`:`<button data-ph="gps:${k}">Get directions</button>`}</div>`).join('')}
 else if(phoneView==='jobs'){
  if(G.mode==='owner'){if(G.gig){s=back+`<h3>Booked</h3><div class="it"><b>${esc(G.gig.n)}</b>${esc(G.gig.client)} · fee ${money(G.gig.feeAmt)}</div>`}else{if(!W.offers)W.offers=GIGS.filter(g=>g.rep<=G.rep+10).sort(()=>Math.random()-.5).slice(0,3).map(g=>({...g,venue:g.type==='sports'?'stadium':'theater',feeAmt:Math.round(rnd(g.fee[0],g.fee[1])/50)*50}));
   s=back+`<h3>Bookings</h3>`+W.offers.map((o,i)=>{const crew=crewFor(o),cost=crew.reduce((a,c)=>a+c.rate,0),rent=Math.max(0,o.cams-2)*RENT_CAM,lk=o.rep>G.rep;return `<div class="it" style="${lk?'opacity:.5':''}"><b>${esc(o.n)}</b>${esc(o.client)} · ${o.venue==='stadium'?'stadium':'theater'}<br>Fee ${money(o.feeAmt)} · crew ${money(cost)}${rent?` · rentals ${money(rent)}`:''}<br>${o.cams} cameras · difficulty ${o.diff}${lk?`<br>Needs ${o.rep} reputation`:rivalBidRow(o,i)}</div>`}).join('')+rivalNote()}}
  else s=back+`<h3>Call sheet</h3>`+(G.gig?`<div class="it"><b>${esc(G.gig.n)}</b>${VEN[G.gig.venue].name} · call 2:00 PM · doors 6:30<br>${G.gig.cams} cameras · you are ${ROLE[G.role].n} · ${money(rateNow())}/day</div>`:`<p class="small muted">No call yet today. Call ${esc(bossFirst())} from Contacts.</p>`)}
 else if(phoneView==='radio'){s=radioPhone(back)}
 else if(phoneView==='gps'){s=back+`<h3>GPS</h3>`+GPSLIST.map(([k,n])=>`<div class="it"><b>${n}</b><button data-ph="gps:${k}">${W.gps&&W.gps.k===k?'Navigating':'Set route'}</button></div>`).join('')+(W.gps?`<button data-ph="gpsoff" style="width:100%">Clear route</button>`:'')}
 else if(phoneView==='me'){const nx=G.mode==='career'?ladderNext():null;s=back+`<h3>${esc(G.name)}</h3><div class="it">${ROLE[G.role].n} · level ${G.level}<br>${G.xp}/${lvlNeed(G.level)} XP${nx?`<br>Next promotion: ${ROLE[nx.r].n} at ${nx.xp} total XP (you have ${G.totalXp})`:''}</div><div class="it">${Object.keys(STATN).map(k=>`${STATN[k]} <b style="display:inline;color:#d9a04a">${G.stats[k]}</b>`).join(' · ')}</div><div class="it"><b>Kit</b>${Object.entries(ITEMS).map(([k,v])=>`${v.n}: ${G.inv[k]||0}`).join('<br>')}</div><div class="it"><b>Recent shows</b>${G.history.slice(-5).reverse().map(h=>`${esc(h.n)} ${'★'.repeat(h.stars)}`).join('<br>')||'None yet'}</div>`}
 else if(phoneView==='crew'){if(!W.pool)W.pool=[0,1,2].map(()=>newCrewNPC(pick(['CAM','CAM','A1','UTIL','DIR','LD']),rnd(3,6)));const card=(c,a,i)=>`<div class="it"><b>${esc(c.name)} · ${ROLE[c.role].n}</b>${Object.keys(STATN).map(k=>k+' '+c.sk[k]).join(' · ')}<br>Day rate ${money(c.rate)}<button data-ph="${a}:${i}">${a==='hire'?'Add to call list':'Remove'}</button></div>`;
  s=back+`<h3>Crew board</h3><p class="small muted">Roles you have nobody for get a freelancer at 25% more.</p>${W.pool.map((c,i)=>card(c,'hire',i)).join('')}<h3>Your call list</h3>${G.roster.map((c,i)=>card(c,'drop',i)).join('')}`}
 else if(phoneView==='money'){s=back+`<h3>Finances</h3><div class="it">Cash <b style="display:inline">${money(G.cash)}</b></div><div class="it"><b>Invoices out</b>${G.ar.length?G.ar.map(a=>`${esc(a.client)}: ${money(a.amt)}, pays week ${a.due}`).join('<br>'):'None'}</div><div class="it">Reputation ${G.rep}</div>`}
 else if(phoneView==='credits'){s=back+creditsHTML()}
 else if(phoneView==='academy'){s=academyPhone(back)}
 else if(phoneView==='rivals'){s=rivalsPhone(back)}
 else if(phoneView==='garden'){s=gardenPhone(back)}
 else if(phoneView==='settings'){s=back+`<h3>Settings</h3><div class="it"><b>Graphics</b><button data-ph="gfx">${['Low: fastest, no shadows','High: shadows, bloom, color grade','Ultra: adds ambient occlusion'][GFX.q]}</button></div><div class="it"><button data-ph="mute">${muted?'Sound off':'Sound on'}</button></div><div class="it"><button data-ph="titlescreen">Save and go to title</button></div><div class="it"><button data-ph="credits">Credits</button></div>${installEvt?'<div class="it"><button data-ph="install">Install app</button></div>':''}<p class="small muted">Day rates for camera ops and A1s sit inside real posted ranges. Other rates, odds and skill effects are game estimates.</p>`}
 p.innerHTML=top+`<div class="scr">${s}</div>`;
 $('#phoneBtn').classList.toggle('ring',!!W.ringing);
}
$('#phone').addEventListener('click',e=>{const b=e.target.closest('[data-ph]');if(!b)return;const [a,v]=b.dataset.ph.split(':');
 if(radioPhoneClick(a,v))return;
 if(['home','msg','contacts','jobs','gps','me','crew','money','settings','radio','credits','academy','rivals','garden'].includes(a)){phoneView=a;renderPhone();return}
 if(a==='course'){if(!(HG.inside==='academy')){setGPS('academy');toast('Classes are taught at the ADV Media Academy, the block below the shop. GPS is set.');renderPhone();return}togglePhone(false);if(!HG.seated)acadSit();setTimeout(()=>{if(HG.seated){HG.seated.phase='class';startCourse(v)}},1300);return}
 if(a==='train'){startTraining(v);return}
 if(a==='trainexit'){togglePhone(false);trainLeave();return}
 if(a==='answer'){answerCall();return}
 if(a==='decline'){W.ringing=false;W.ringAt=W.secs+40;phoneView='home';renderPhone();setTasks();return}
 if(a==='callboss'){togglePhone(false);bossCall();return}
 if(a==='gps'){setGPS(v);renderPhone();return}
 if(a==='gpsoff'){W.gps=null;renderPhone();return}
 if(a==='advsign'){advInit();return}
 if(a==='advout'){advSignOut();return}
 if(a==='genter'){enterGarden();return}
 if(a==='gleave'){togglePhone(false);leaveGarden();return}
 if(a==='gdrift'){togglePhone(false);startDrift();return}
 if(a==='track'){const [t,r]=v.split('.');G.track=G.track||{};G.track[+t]=r;save();renderPhone();return}
 if(a==='bid'){const [i,lvl]=v.split('.');rivalBid(+i,+lvl);return}
 if(a==='book'){const o=W.offers[+v];o.crew=crewFor(o);W.offers=null;togglePhone(false);acceptGig(o);return}
 if(a==='hire'){G.roster.push(W.pool.splice(+v,1)[0]);save();renderPhone();return}
 if(a==='drop'){G.roster.splice(+v,1);save();renderPhone();return}
 if(a==='gfx'){GFX.q=(GFX.q+1)%3;FPSW.done=true;applyGfx();renderPhone();return}
 if(a==='mute'){muted=!muted;if(AC){engG.gain.value=0}renderPhone();return}
 if(a==='titlescreen'){save();location.reload();return}
 if(a==='install'&&installEvt){installEvt.prompt();installEvt=null}
});
function bossCall(){
 if(G.mode==='owner'){callSay([{who:G.boss?G.boss.name:'Office',text:'You run your own shop now. Book shows from the Bookings app.'}]);return}
 const n=G.boss.name;
 if(G.gig){callSay([{who:n,text:`You have the ${G.gig.n} call. Get the truck loaded and get over there. Call time is 2:00.`}]);return}
 if(W.phase!=='free'){callSay([{who:n,text:'Go home and get some sleep.'}]);return}
 if(orientLeft().length){callSay([{who:n,text:`Before I can put you on a site, you need orientation at the ADV Media Academy. It's the block right below the shop. ${orientLeft().map(certName).join(' and ')}. I set it in your GPS. Call me when you're done.`}],()=>{setGPS('academy');W.ringAt=W.secs+1e6;setTasks()});return}
 const offers=crewOffers();
 callSay([{who:n,text:G.shows===0?`Morning. Welcome to ${G.company}. You are on as ${ROLE[G.role].n}. I have a few calls today. Which one do you want?`:'Got a few calls today. Which one?',ch:offers.map(o=>({t:`${o.n} · ${o.venue==='stadium'?'stadium':'theater'}`,sub:`${o.client} · ${o.cams} cameras · difficulty ${o.diff} · ${money(rateNow())}/day`,fn:()=>{acceptGig(o);callSay([{who:n,text:`${o.n}. I texted you the call sheet. Restock at the cage, load the truck, and drive it over. Whatever we need first goes in the truck last.`}])}})).concat([{t:'Call me back later',fn:()=>{W.ringAt=W.secs+40;setTasks()}}])}]);
}
const RENT_CAM=650;
function crewFor(o){const need=['A1'];for(let i=0;i<o.cams;i++)need.push('CAM');if(o.diff>=2)need.push('DIR');if(o.cams>=3)need.push('UTIL');if(o.venue==='theater'&&o.diff>=2)need.push('LD');
 const pool=G.roster.slice(),out=[];need.forEach(r=>{let i=pool.findIndex(c=>c.role===r);let c;if(i>=0)c=pool.splice(i,1)[0];else{c={...newCrewNPC(r,3),freelance:1};c.rate=Math.round(c.rate*1.25/25)*25}out.push(c)});return out}
function setGPS(k){const e=GPSLIST.find(x=>x[0]===k);if(!e)return;W.gps={k,name:e[1],x:e[2][0],z:e[2][1]};W.route=null;W.routeT=0;toast('GPS: '+e[1])}

/* ================= ROUTE / MINIMAP ================= */
function nearestNode(x,z){let b=null,bd=1e9;NODES.forEach(n=>{const d=Math.hypot(n.x-x,n.z-z);if(d<bd){bd=d;b=n}});return b}
function route(x,z,tx,tz){const a=nearestNode(x,z),b=nearestNode(tx,tz),prev=new Map([[nk(a.i,a.j),null]]),q=[a];while(q.length){const n=q.shift();if(n===b)break;n.n.forEach(k=>{if(!prev.has(k)){prev.set(k,n);q.push(NODES.get(k))}})}const out=[[tx,tz]];let n=b;while(n){out.unshift([n.x,n.z]);n=prev.get(nk(n.i,n.j))}out.unshift([x,z]);return out}
const mini=$('#mini'),mx=mini.getContext('2d');
function drawMinimap(px,pz,heading){
 const R=170,sc=.9;mx.save();mx.clearRect(0,0,340,340);mx.beginPath();mx.arc(R,R,R,0,7);mx.clip();
 mx.fillStyle='#3d4a3a';mx.fillRect(0,0,340,340);
 mx.translate(R,R);mx.rotate(heading+Math.PI);mx.scale(sc,sc);mx.translate(-px,-pz);
 mx.fillStyle='#6d6c68';for(let bi=0;bi<NN-1;bi++)for(let bj=0;bj<NN-1;bj++){if(STADIUM_BLOCKS.has(bi+','+bj))continue;mx.fillRect(bi*P+RW/2,bj*P+RW/2,P-RW,P-RW)}
 mx.fillStyle='#4f7a4a';mx.fillRect(296,296,176,176);mx.fillStyle='#5b8a55';mx.fillRect(334,360,100,48);
 mx.fillStyle='#24252a';NODES.forEach(n=>{n.n.forEach(k=>{const o=NODES.get(k);mx.fillRect(Math.min(n.x,o.x)-RW/2,Math.min(n.z,o.z)-RW/2,Math.abs(o.x-n.x)+RW,Math.abs(o.z-n.z)+RW)})});
 if(W.routePts){mx.strokeStyle='#d9a04a';mx.lineWidth=6;mx.lineJoin='round';mx.beginPath();W.routePts.forEach(([x,z],i)=>i?mx.lineTo(x,z):mx.moveTo(x,z));mx.stroke()}
 const blip=(x,z,t,c)=>{mx.save();mx.translate(x,z);mx.rotate(-(heading+Math.PI));mx.fillStyle=c;mx.beginPath();mx.arc(0,0,11,0,7);mx.fill();mx.fillStyle='#111';mx.font='bold 14px system-ui';mx.textAlign='center';mx.fillText(t,0,5);mx.restore()};
 blip(144,150,'S','#e9e5dc');blip(432,183,'R','#a6a0c4');blip(240,183,'C','#c9a865');blip(336,183,'D','#e3a35a');blip(384,384,'⚑','#82ad8b');blip(144,432,'T','#b07a6a');
 if(W.gps)blip(W.gps.x,W.gps.z,'●','#d9a04a');
 if(!W.p.inTruck){mx.save();mx.translate(TRUCK.x,TRUCK.z);mx.rotate(-TRUCK.yaw);mx.fillStyle='#e6e3db';mx.fillRect(-2.5,-5,5,10);mx.restore()}
 mx.restore();
 mx.fillStyle='#d9a04a';mx.beginPath();mx.moveTo(R,R-12);mx.lineTo(R+8,R+9);mx.lineTo(R,R+4);mx.lineTo(R-8,R+9);mx.closePath();mx.fill();
}

/* ================= HUD ================= */
let hudSig='';
function hud(force){
 if(!G||!W)return;
 const sig=[G.role,G.level,G.xp,W.phase,Math.floor(W.clock),Math.round(W.p.energy/4),Math.round(W.q),G.cash,G.money,G.rep].join('|');if(sig===hudSig&&!force)return;hudSig=sig;
 const m=G.mode==='owner'?money(G.cash):money(G.money);
 $('#topR').innerHTML=`<div class="clk">${fmtClock(W.clock)}</div><div class="money">${m}</div><div class="meta">${esc(G.name)} · ${ROLE[G.role].n} · Lv ${G.level}</div><div class="meta">Energy<span class="en"><i style="width:${W.p.energy}%;background:${W.p.energy<25?'var(--low)':W.p.energy<50?'var(--mid)':'var(--good)'}"></i></span></div>${W.phase==='show'?`<div class="meta">Show ${Math.round(W.q)}</div>`:''}`;
}
function fmtClock(m){m=Math.floor(m);let h=Math.floor(m/60)%24;const mm=m%60,ap=h>=12?'PM':'AM';h=h%12||12;return `${h}:${String(mm).padStart(2,'0')} ${ap}`}

/* ================= NPCs ================= */
function addNPC(c,x,z,extra={}){const n={...c,...extra,x,z,yaw:0,target:null,task:null,carry:null,wait:0,m:person(c.look,{headset:!extra.client,client:!!extra.client,who:c.name})};n.m.g.position.set(x,.25,z);W.npcs.push(n);return n}
function npcGo(n,st){const p=Array.isArray(st)?st:stPos(st);if(!p){n.target=null;return}const a=Math.random()*6.28;n.target=[p[0]+Math.cos(a)*.9,p[1]+Math.sin(a)*.9];n.stTarget=st}
function npcUpdate(n,dt){
 if(n.target){const dx=n.target[0]-n.x,dz=n.target[1]-n.z,d=Math.hypot(dx,dz),sp=3.4*dt;
  if(d<=sp+.05){n.x=n.target[0];n.z=n.target[1];n.target=null;npcArrive(n)}else{n.x+=dx/d*sp;n.z+=dz/d*sp;n.yaw=Math.atan2(dx,dz)}
  animP(n.m,3.4,dt,!!n.carry)}
 else{animP(n.m,0,dt,!!n.carry,n.wait>0||(W.phase==='show'&&n.postSt));if(n.wait>0){n.wait-=dt*1000;if(n.wait<=0)npcArrive(n,true)}else if(!n.fixed&&!n.client)npcThink(n)}
 n.m.g.position.set(n.x,groundY(n.x,n.z),n.z);n.m.g.rotation.y=n.yaw;
 if(n.carry){const [fx,fz]=fwd(n.yaw);n.carry.mesh.visible=true;n.carry.mesh.position.set(n.x+fx*.7,groundY(n.x,n.z)+.9,n.z+fz*.7);n.carry.mesh.rotation.y=n.yaw}
}
function npcThink(n){
 const ph=W.phase;
 if(ph==='loadin'&&!n.carry&&W.load.length&&!n.task){if(Math.random()<.02){n.task={k:'fetch'};npcGo(n,'ramp')}return}
 if(ph==='strike'&&!n.carry&&!n.task){const c=W.cases.find(c=>c.state==='placed'&&!c.claim);if(c){c.claim=n;n.task={k:'strike',c};npcGo(n,[c.x,c.z])}return}
 if((ph==='setup'||ph==='show')&&!n.task&&!n.posted){n.posted=true;const s=npcPost(n);if(s){n.task={k:'post'};npcGo(n,s)}}
}
function npcPost(n){const r=n.role;if(r==='CAM'){const used=W.npcs.filter(x=>x.postSt).map(x=>x.postSt);for(let i=0;i<G.gig.cams;i++){const s='cam'+i;if(!used.includes(s)&&!(G.role==='CAM'&&s==='cam0')){n.postSt=s;return s}}return null}
 const s={A1:'foh',DIR:'ctrl',LD:'spot',UTIL:'power',EIC:'ctrl'}[r];if(s&&stPos(s)){n.postSt=s;return s}return null}
function npcArrive(n,afterWait){
 const t=n.task;if(!t)return;
 if(t.k==='fetch'){if(W.load.length){n.carry=W.load.pop();n.carry.state='carried';checkOrder(n.carry,false);n.task={k:'deliver'};npcGo(n,n.carry.dest)}else n.task=null;return}
 if(t.k==='deliver'){placeCase(n.carry);n.carry=null;n.task=null;return}
 if(t.k==='strike'){n.carry=t.c;t.c.state='carried';if(t.c.k==='cam'){W.cables=W.cables.filter(x=>x.cam!==+t.c.dest.slice(3));drawCables()}n.task={k:'stow'};npcGo(n,'ramp');return}
 if(t.k==='stow'){n.carry.state='truck';n.carry.mesh.visible=false;W.load.push(n.carry);n.carry=null;n.task=null;checkStrike();return}
 if(t.k==='post'){n.task=null;const p=stPos(n.postSt);if(p)n.yaw=Math.atan2(384-n.x,384-n.z);return}
 if(t.k==='fix'){if(!afterWait){n.wait=1800;return}resolveRadio(n,t.p);n.task=null;n.posted=false;return}
 if(t.k==='leave'){scene.remove(n.m.g);n.gone=true;return}
}

/* ================= ACTIONS ================= */
function near(id,r=2.8){const p=stPos(id);return p&&dist2(p,W.p.x,W.p.z)<r}
function nearNPC(){let best=null,bd=1e9;W.npcs.forEach(n=>{if(n.gone)return;let d=Math.hypot(n.x-W.p.x,n.z-W.p.z);if(d>2.6)return;if(W.phase==='setup'&&!n.client&&!W.done['c_'+n.name])d-=3;if(d<bd){bd=d;best=n}});return best}
function nearStation(){let best=null,bd=2.8;const ids=Object.keys(VEN[W.ven]?.st||{}).concat(['ramp','ctrl','cage','rental','coffee','diner','pool','academy']);ids.forEach(id=>{const p=stPos(id);if(!p)return;const d=dist2(p,W.p.x,W.p.z);if(d<bd){bd=d;best=id}});return best}
function action(){
 const p=W.p,ph=W.phase,g=G.gig;
 if(p.inTruck){
  if(ph==='drive'&&inZone(VEN[g.venue].dock,TRUCK.x,TRUCK.z)&&Math.abs(TRUCK.v)<1.5)return {l:'Park here and start load-in',fn:startLoadin};
  if(ph==='return'&&inZone(VEN.shop.dock,TRUCK.x,TRUCK.z)&&Math.abs(TRUCK.v)<1.5)return {l:'Park and clock out',fn:clockOut};
  if(Math.abs(TRUCK.v)<2)return {l:'Get out',fn:exitTruck};return null}
 if(W.inside)return hangAction();
 if(ph==='train')return trainAction();
 if(ph==='garden')return {l:'Drift (ambient mode)',fn:startDrift};
 const st=nearStation(),npc=nearNPC();
 const prob=st&&W.problems.find(q=>!q.solved&&q.st===st&&!q.radioed);
 if(prob)return {l:'Fix: '+prob.def.t,fn:()=>encounter(prob)};
 if(typeof gateAction==='function'&&['loadin','setup','strike'].includes(ph)){const ga=gateAction(st);if(ga)return ga}
 if(dist2(truckDoor(),p.x,p.z)<3.2&&['free','prep','drive','return'].includes(ph))return {l:'Get in the truck',fn:enterTruck};
 if(st==='coffee'&&!p.inTruck)return {l:'Go inside the coffee shop',fn:()=>hangEnter('coffee')};
 if(st==='diner'&&!p.inTruck)return {l:'Go inside the Sunrise Diner',fn:()=>hangEnter('diner')};
 if(st==='pool'&&!p.inTruck)return {l:'Go inside Pine Street Billiards',fn:()=>hangEnter('pool')};
 if(st==='academy'&&!p.inTruck)return {l:orientLeft().length?'Go to class at the Academy':'Go inside the Academy',fn:()=>hangEnter('academy')};
 if(st==='coffee')return {l:'Grab a coffee',fn:()=>{if(W.clock>22*60){toast('The coffee shop is closed.');return}p.energy=Math.min(100,p.energy+40);toast('Large coffee. Energy up.');beep(660,.15)}};
 if(st==='rental'&&g&&g.rent&&!W.rented&&ph==='drive')return {l:`Pick up ${g.rent} rental camera${g.rent>1?'s':''}`,fn:pickupRental};
 if(ph==='prep'){
  const cs=W.cases.find(c=>c.state==='shelf'&&Math.hypot(c.x-p.x,c.z-p.z)<2);
  if(cs&&!p.carry)return {l:'Pick up '+cs.n,fn:()=>{p.carry=cs;cs.state='carried'}};
  if(st==='ramp'&&p.carry)return {l:'Load '+p.carry.n+' into the truck',fn:loadCase};
  if(st==='cage')return {l:'Restock at the gear cage',fn:restock};
 }
 if(ph==='loadin'){
  if(st==='ramp'&&!p.carry&&W.load.length)return {l:'Take '+W.load[W.load.length-1].n+' off the truck',fn:()=>{p.carry=W.load.pop();p.carry.state='carried';checkOrder(p.carry,true);setTasks()}};
  if(p.carry&&near(p.carry.dest))return {l:'Place '+p.carry.n,fn:()=>{placeCase(p.carry);p.carry=null;xp(5,'Cases placed')}};
 }
 if(ph==='setup'){
  const tk=myTasks().find(t=>!W.done[t.id]&&t.st===st);
  if(st==='ramp'&&!p.cable&&myTasks().some(t=>t.kind==='cable'&&!W.done[t.id]))return {l:'Grab a cable reel',fn:()=>{p.cable={pts:[[p.x,p.z]]};toast('Walk the cable to the camera. Keep it out of walkways.')}};
  if(tk&&tk.kind==='cable'&&p.cable)return {l:'Connect cable to '+STLABEL[st],fn:()=>{W.cables.push({pts:p.cable.pts.concat([stPos(st)]),cam:tk.cam});p.cable=null;drawCables();drawLiveCable();doneTask(tk.id,10,'Cable runs')}};
  if(tk&&tk.kind==='gate')return {l:tk.t,fn:()=>gateAsk({...GATES[tk.g],id:tk.id},ok=>doneTask(tk.id,ok?14:4,'Setup'))};
  if(tk&&tk.kind==='mg')return {l:tk.t,fn:()=>mgTiming(tk.mg,tk.stat,res=>{W.res&&(W.res[tk.id]=res==='ok'?'ok':'meh');doneTask(tk.id,res==='ok'?15:6,'Setup');toast(res==='ok'?tk.mg+': nailed it.':tk.mg+': good enough.')})};
  if(tk&&tk.kind==='sign')return {l:'Sign off '+STLABEL[st],fn:()=>{doneTask(tk.id,6,'Walkthrough');toast(STLABEL[st]+' looks good.')}};
  if(npc&&npc.boss&&setupReady())return {l:'Tell '+npc.name.split(' ')[0]+' you are set',fn:()=>say([{who:npc.name,text:'Nice work. Grab a coffee at craft services. Doors at 6:30.',ch:[{t:'Skip ahead to doors',fn:()=>{W.clock=18*60+30;doorsOpen()}},{t:'Keep looking around'}]}])};
  if(npc&&!npc.client&&!W.done['c_'+npc.name])return {l:'Comms check with '+npc.name.split(' ')[0],fn:()=>{W.done['c_'+npc.name]=1;say([{who:npc.name,text:pick(['Loud and clear.','Got you five by five.','Hearing you fine.','Copy. Good on comms.'])}]);if(W.npcs.filter(n=>!n.client&&!n.gone).every(n=>W.done['c_'+n.name]))doneTask('comms',8,'Comms check')}};
 }
 if(ph==='show'){const j=ROLE[G.role];if(j.job&&st===j.st)return {l:'Take your position',fn:startJob}}
 if(ph==='strike'){
  const sk=typeof myStrike==='function'&&myStrike().find(t=>!W.done[t.id]&&t.st===st);if(sk)return {l:sk.t,fn:()=>{doneTask(sk.id,6,'Strike protocol');toast(sk.t+': done.')}};
  const c=W.cases.find(c=>c.state==='placed'&&!c.claim&&Math.hypot(c.x-p.x,c.z-p.z)<2.2);
  if(c&&!p.carry)return {l:'Pack up '+c.n,fn:()=>{p.carry=c;c.state='carried';c.claim=p;if(c.k==='cam'){W.cables=W.cables.filter(x=>x.cam!==+c.dest.slice(3));drawCables()}setTasks()}};
  if(st==='ramp'&&p.carry)return {l:'Load '+p.carry.n,fn:()=>{p.carry.state='truck';p.carry.mesh.visible=false;W.load.push(p.carry);p.carry=null;xp(4,'Strike');checkStrike()}};
 }
 if(st==='craft'&&['loadin','setup','show','strike'].includes(ph))return {l:'Grab a coffee',fn:()=>{if(W.coffee>=3){toast('Craft services is out of coffee.');return}W.coffee++;p.energy=Math.min(100,p.energy+35);toast('Coffee. Energy up.')}};
 if(npc)return {l:'Talk to '+npc.name.split(' ')[0],fn:()=>chat(npc)};
 {const lp=lifeNear();if(lp)return {l:lp.k==='busk'?'Listen to the street musician':'Say hi to '+lp.name,fn:()=>lifeChat(lp)}}
 return null;
}
function chat(n){const lines={client:['Thanks for being here. This one matters to us.','Is everything going okay?'],EIC:['Stay off the field during play.','Tape down anything people can trip on.'],UTIL:['Over-under. Every cable, every time.','I always pack an extra roll of gaff.'],CAM:['Watch the ball, not the players.','Lean back from the eyepiece, see the whole field.'],A1:['Ring out the room before the talent shows up.','Batteries are cheap. Bad audio is not.'],DIR:['Ready two, take two.','Call it early, cut it clean.'],LD:['Focus on the face, not the podium.']};say([{who:n.name,text:pick(lines[n.client?'client':n.role]||['Hey.'])}])}
function enterTruck(){if(W.p.carry){toast('Put the case down first.');return}W.p.inTruck=true;PLAYER.g.visible=false;CAM.yaw=TRUCK.yaw+Math.PI;if(G.gig&&W.phase==='prep'&&W.cases.every(c=>c.state==='truck')){W.phase='drive';if(G.gig.rent)setGPS('rental');else setGPS(G.gig.venue);toast(G.gig.rent?'GPS set to the rental house.':'GPS set. Call time 2:00 PM.');setTasks()}beep(220,.2,.05)}
function exitTruck(){const [dx,dz]=truckDoor();if(blocked(dx,dz,.3)){toast('No room to get out here.');return}W.p.inTruck=false;W.p.x=dx;W.p.z=dz;PLAYER.g.visible=true;if(AC)engG.gain.value=0}
function restock(){G.inv={};Object.entries(ITEMS).forEach(([k,v])=>G.inv[k]=v.max);W.restocked=true;setTasks();say([{who:'Cage manager',text:'Gaff, batteries, spare XLR, spare SDI and rain sleeves. Bring back what you do not use.'}])}
function loadCase(){const p=W.p;p.carry.state='truck';p.carry.mesh.visible=false;W.load.push(p.carry);G.gig.loadOrder.push(p.carry.need);p.carry=null;setTasks();
 if(W.cases.every(c=>c.state==='truck')){const o=G.gig.loadOrder,good=o.every((v,i)=>i===0||v<=o[i-1]);G.gig.packedWell=good;toast(good?'Packed in the right order. What comes off first went on last.':'Truck is loaded. Next time: the first thing you need goes in last.');TRUCK.door.rotation.x=0}}
function pickupRental(){if(Math.hypot(TRUCK.x-W.p.x,TRUCK.z-W.p.z)>45){toast('Bring the truck closer. They load it for you.');return}
 const own=G.gig.cams-G.gig.rent;for(let i=0;i<G.gig.rent;i++){const c=mkCase({k:'cam',cam:own+i},W.cases.length);c.n='Camera '+(own+i+1)+' case (rental)';c.state='truck';c.mesh.visible=false;W.cases.push(c);W.load.push(c)}
 W.rented=true;if(G.mode==='owner'){G.cash-=G.gig.rent*RENT_CAM;toast(`Rental: ${money(G.gig.rent*RENT_CAM)} charged.`)}setGPS(G.gig.venue);setTasks();say([{who:'Rental counter',text:'Cameras are on your truck. Bring them back clean.'}])}
function checkOrder(c,mine){const left=W.cases.filter(x=>x.state==='truck').map(x=>x.need).concat([c.need]);if(c.need<=Math.min(...left)){W.inOrder++;if(mine)xp(3,'Unloaded in order')}}
function placeCase(c){c.state='placed';const [x,z]=stPos(c.dest);const n=W.cases.filter(o=>o.state==='placed'&&o.dest===c.dest).length;c.x=x+1.2+(n-1)*1.1;c.z=z+.6;placeCaseMesh(c);setTasks();if(W.cases.every(o=>o.state==='placed'))startSetup()}
function doneTask(id,n,why){W.done[id]=1;xp(n,why);setTasks();hud(true)}
function setupReady(){return myTasks().every(t=>W.done[t.id])&&W.done.comms}
function checkStrike(){setTasks();if(W.cases.every(c=>c.state==='truck')){W.phase='return';TRUCK.door.rotation.x=0;TRUCK.ramp.visible=false;setGPS('shop');toast('Truck is packed. Drive it back to the shop.');W.npcs.forEach(n=>{if(!n.client){n.task={k:'leave'};npcGo(n,[n.x+rnd(-40,40),n.z+60])}});setTasks()}}

/* ================= PHASES ================= */
function startLoadin(){
 const g=G.gig,v=VEN[g.venue];if(g.rent&&!W.rented){toast('Pick up the rental cameras first. Check your GPS.');return}W.ven=g.venue;TRUCK.v=0;exitTruck();if(W.p.inTruck){W.p.inTruck=false;W.p.x=TRUCK.x+3;W.p.z=TRUCK.z}
 W.phase='loadin';W.gps=null;W.routePts=null;TRUCK.door.rotation.x=-1.5;TRUCK.ramp.visible=true;
 const late=Math.max(0,W.clock-14*60);W.late=late;if(late>0)toast(`Arrived ${Math.round(late)} minutes after call time. The crew started without you.`);else toast('Made call time.');
 const crew=G.mode==='owner'?G.gig.crew.map(c=>({...c})):careerCrew(g);W.crew=crew;
 const [rx,rz]=truckRear();crew.forEach((c,i)=>{const n=addNPC(c,rx+rnd(-5,5),rz+rnd(-3,3),c.boss?{boss:1}:{});n.yaw=rnd(0,6)});
 const cp=v.st.client;addNPC({name:g.type==='sports'?'Coach Hill':'Dana',role:'client',look:{skin:pick(SKINS),hair:pick(HAIRS),style:rnd(0,3),shirt:g.type==='sports'?'#5b7fa8':'#3d4a63'},sk:{}},cp[0],cp[1],{client:1,fixed:1});
 W.load.forEach(c=>c.state='truck');W.done={};sopShowInit();
 banner('LOAD-IN');setTasks();roar&&beep(520,.2);
}
function careerCrew(g){const need=[];if(G.role!=='EIC')need.push('EIC');need.push('UTIL','A1','DIR');for(let i=0;i<g.cams;i++)need.push('CAM');if(g.venue==='theater')need.push('LD');const mine=need.indexOf(G.role);if(mine>=0)need.splice(mine,1);
 return need.slice(0,7).map(r=>r==='EIC'?{name:G.boss.name,role:'EIC',look:G.boss.look,sk:{AUD:5,CAM:5,VID:6,LGT:4,TEC:6,HUS:4,PPL:6},boss:1}:newCrewNPC(r,3))}
function startSetup(){W.phase='setup';banner('SETUP');toast('Everything is placed. Set up your position.');W.npcs.forEach(n=>{n.posted=false;n.task=null});
 setTimeout(()=>{if(!W||!G.gig)return;for(let i=0;i<G.gig.cams;i++){if(!myTasks().some(t=>t.id==='cable'+i)&&!W.cables.some(c=>c.cam===i)){const a=truckRear(),b=stPos('cam'+i);W.cables.push({pts:[a,[a[0],b[1]],b],cam:i})}}drawCables()},9000);setTasks()}
function doorsOpen(){
 if(W.phase==='show')return;
 const missed=W.phase==='setup'?myTasks().filter(t=>!W.done[t.id]).length:3;
 W.phase='show';W.clock=19*60;W.q=70-missed*6-Math.min(12,Math.floor((W.late||0)/15)*2);W.showT=0;W.showLen=150;
 if(missed)toast(`${missed} setup task${missed>1?'s':''} not done at doors. The show starts a little behind.`);
 const pool=PROBLEMS.filter(p=>(!p.sports||G.gig.venue==='stadium')&&(!p.stage||G.gig.venue==='theater')).sort(()=>Math.random()-.5);
 const n=clamp(G.gig.diff+2,2,6);const times=[...Array(n)].map(()=>rnd(10,W.showLen-15)).sort((a,b)=>a-b);for(let i=1;i<n;i++)if(times[i]-times[i-1]<12)times[i]=times[i-1]+12;
 W.sched=times.filter(t=>t<W.showLen-6).map((t,i)=>({t,def:pool[i%pool.length]}));W.momentAt=rnd(18,30);
 W.p.cable=null;drawLiveCable();banner('WE ARE LIVE');
 W.npcs.forEach(n=>{if(!n.posted&&!n.fixed&&!n.client){n.posted=true;const s=npcPost(n);if(s){n.task={k:'post'};npcGo(n,s)}}});
 (G.gig.venue==='stadium'?CROWD_ST:CROWD_TH).visible=true;
 if(G.gig.venue==='stadium'){FIELD.forEach(f=>f.m.g.visible=true);BALL.visible=true;W.score=[0,0];W.ball={x:384,z:384,tx:384,tz:384}}else{pplSetChar(PERFORMER,/Concert/.test(G.gig.n)?'medea':G.gig.type==='corp'?'ch33':'ch21');PERFORMER.g.visible=true}
 if(ROLE[G.role].job)toast('Get to your position: '+STLABEL[ROLE[G.role].st]+'.');sopDoors();setTasks();
}
function spawnProblem(s){const def=s.def;let st=def.at;if(st==='cam')st='cam'+rnd(0,G.gig.cams-1);const p={def,st,solved:false};W.problems.push(p);if(def.id==='rain'){W.raining=true;RAIN.visible=true}toast(`<b>${def.t}</b> at ${STLABEL[st]}. Go fix it, or radio crew (R).`);beep(880,.12);setTimeout(()=>beep(880,.12),180);setTasks()}
function moment(){const g=G.gig,name=pick(MOMENTS[g.type]||MOMENTS.event);W.jump=2.5;W.moments++;roar();const j=ROLE[G.role].job;
 if(j&&W.inJob&&W.jobPerf>.6){W.caught++;xp(8,'Big moments caught');toast(`<b>${name}.</b> You got it.`)}else if(j)toast(`<b>${name}.</b> ${W.inJob?'Your shot was off.':'You were away from your position.'}`);else toast(`<b>${name}.</b> The crowd goes wild.`);
 if(g.type==='sports'){W.score[rnd(0,1)]+=name==='Field goal'?3:name==='Touchdown'?7:0;setScoreboard(`HOME ${W.score[0]}  AWAY ${W.score[1]}`)}}
function endShow(){if(OV&&OV.live)closeOV();W.phase='strike';W.inJob=false;W.problems.forEach(p=>p.solved=true);banner("THAT'S A WRAP");W.stars=W.q>=86?5:W.q>=74?4:W.q>=60?3:W.q>=46?2:1;
 W.npcs.forEach(n=>{n.task=null;n.posted=false;n.target=null;n.postSt=null});CROWD_ST.visible=CROWD_TH.visible=false;FIELD.forEach(f=>f.m.g.visible=false);BALL.visible=false;PERFORMER.g.visible=false;W.raining=false;RAIN.visible=false;setScoreboard('HOME 0  AWAY 0');
 toast('Strike. Pack every case back into the truck.');setTasks()}
function clockOut(){exitTruck();W.p.inTruck=false;PLAYER.g.visible=true;payday()}
function payday(){
 const g=G.gig,stars=W.stars||3,hrs=(W.clock-14*60)/60,ot=Math.max(0,hrs-10);
 xp(stars*20,'Show rating');if(g.packedWell)xp(15,'Packed the truck right');
 let body='';
 if(G.mode==='owner'){const crew=W.crew,base=crew.reduce((a,c)=>a+c.rate,0),otc=Math.round(crew.reduce((a,c)=>a+c.rate/10*1.5*ot,0));G.cash-=base+otc;G.ar.push({amt:g.feeAmt,due:G.week+4,client:g.client});const rd=Math.round((stars-2)*g.diff*1.5+(stars>=3?1:0));G.rep=Math.max(0,G.rep+rd);G.sp=(G.sp||0)+g.feeAmt-base-otc-(g.rent||0)*RENT_CAM;G.sStars=(G.sStars||[]).concat([stars]);G.sShows=(G.sShows||0)+1;
  const dc=(W.dayCosts||[]);const rp=TRUCK&&TRUCK.dmg>=1?repairCost(TRUCK.dmg):0;if(rp){G.cash-=rp;dc.push(['Body shop, truck repair',rp])}if(TRUCK)truckRepair();
  body=dc.map(([n,a])=>`<div class="row"><span>${n} (paid)</span><b>${money(-a)}</b></div>`).join('')+(W.wrecks?`<div class="row"><span>At-fault claims today: ${W.wrecks}. Expect higher premiums.</span><b></b></div>`:'')+`<div class="row"><span>Crew day rates (${crew.length})</span><b>${money(-base)}</b></div>${otc?`<div class="row"><span>Overtime (${ot.toFixed(1)} hrs at time and a half)</span><b>${money(-otc)}</b></div>`:''}${g.rent?`<div class="row"><span>Camera rentals (paid at pickup)</span><b>${money(-g.rent*RENT_CAM)}</b></div>`:''}<div class="row"><span>Invoice to ${esc(g.client)}, paid in 4 weeks</span><b>${money(g.feeAmt)}</b></div><div class="row"><span>Show margin</span><b>${money(g.feeAmt-base-otc-g.rent*RENT_CAM)}</b></div><div class="row"><span>Reputation</span><b>${rd>=0?'+':''}${rd}</b></div>`}
 else{const r=rateNow(),otp=Math.round(r/10*1.5*ot);G.money+=r+otp;if(TRUCK)truckRepair();body=(W.wrecks?`<div class="row"><span>Accidents on your record today</span><b>${W.wrecks}</b></div>`:'')+`<div class="row"><span>Day rate, ${ROLE[G.role].n}</span><b>${money(r)}</b></div>${otp?`<div class="row"><span>Overtime (${ot.toFixed(1)} hrs at time and a half)</span><b>${money(otp)}</b></div>`:''}<div class="row"><span>Crew clock</span><b>${hrs.toFixed(1)} hrs</b></div>`}
 const xl={};W.xpLog.forEach(([w,n])=>xl[w]=(xl[w]||0)+n);G.shows++;G.history.push({n:g.n,stars,week:G.week});
 const quote={5:'Flawless. They want us back.',4:'Really solid show.',3:'It got done. Some rough spots.',2:'We heard about a few misses.',1:'That one was a struggle.'}[stars];
 OV={live:false};$('#overlay').hidden=false;
 $('#overlay').innerHTML=`<h2>Payday · ${esc(g.n)}</h2><div style="font-size:34px;color:#d9a04a;letter-spacing:3px">${'★'.repeat(stars)}${'☆'.repeat(5-stars)}</div><p style="font-style:italic;margin:4px 0 10px">"${quote}"</p><div class="cards"><div class="card"><h3>Money</h3>${body}</div><div class="card"><h3>Experience</h3>${Object.entries(xl).map(([k,v])=>`<div class="row"><span>${esc(k)}</span><b>+${v}</b></div>`).join('')}<div class="row"><span>Big moments caught</span><b>${W.caught} of ${W.moments}</b></div></div><div class="card"><h3>What happened</h3>${W.log.length?W.log.map(l=>`<div class="small" style="margin:4px 0">${l}</div>`).join(''):'<div class="small" style="opacity:.7">No problems logged.</div>'}</div></div><button class="primary" style="width:100%;margin-top:12px" id="pdok">Go home and sleep</button>`;
 $('#pdok').onclick=()=>{closeOV();afterPayday()};
}
function afterPayday(){
 G.gig=null;G.week++;W.cases.forEach(c=>{scene.remove(c.mesh)});W.cases=[];
 const steps=[];while(G.xp>=lvlNeed(G.level)){G.xp-=lvlNeed(G.level);G.level++;G.pts+=2;steps.push('level')}
 const msgs=[];
 if(G.mode==='career'){const nx=ladderNext();if(nx&&G.totalXp>=nx.xp){const miss=certsMissing(nx.r);if(miss.length)msgs.push(`${esc(G.boss.name)}: You have the hours for ${ROLE[nx.r].n}. Get certified first in Academy: ${miss.map(certName).join(', ')}.`);else steps.push('promo')}}if(G.mode==='owner'){rivalsWeek(msgs);const due=G.ar.filter(a=>a.due<=G.week);G.ar=G.ar.filter(a=>a.due>G.week);due.forEach(a=>{G.cash+=a.amt;msgs.push(`Payment from ${esc(a.client)}: ${money(a.amt)}`)})}
 save();fadeTo('Next morning',()=>{newDay(false);msgs.forEach(toast);const run=()=>{const s=steps.shift();if(!s){save();hud(true);return}if(s==='level')levelUp(run);else promotion(run)};run()});
}
function fadeTo(text,fn){OV={live:false};$('#overlay').hidden=false;$('#overlay').innerHTML=`<div style="display:flex;height:100%;align-items:center;justify-content:center;font-size:26px;opacity:.85">${text}</div>`;setTimeout(()=>{closeOV();fn()},1100)}
function levelUp(next){OV={live:false};$('#overlay').hidden=false;const draw=()=>{$('#overlay').innerHTML=`<h2>Level ${G.level}</h2><p>You have <b>${G.pts}</b> skill point${G.pts===1?'':'s'} to spend.</p>${Object.keys(STATN).map(k=>`<div class="statrow"><b>${STATN[k]}</b><span class="small" style="opacity:.7">${STATD[k]}</span><span class="pips">${G.stats[k]}</span><button data-s="${k}" ${G.pts&&G.stats[k]<10?'':'disabled'}>+</button></div>`).join('')}<button class="primary" style="width:100%;margin-top:12px" id="lvok" ${G.pts?'disabled':''}>Done</button>`;
 $('#overlay').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{G.stats[b.dataset.s]++;G.pts--;draw()});$('#lvok').onclick=()=>{closeOV();save();next()}};draw()}
function promotion(next){const nx=ladderNext().r,boss=G.boss.name;
 const lines=nx==='OWNER'?[{who:boss,text:'You have run more shows than half the people I know. Time you opened your own shop.'},{who:boss,text:'I will send you my overflow work. Put your own name on that truck.'}]:[{who:boss,text:'I have watched your last few shows. You are ready.'},{who:boss,text:`Starting today you are on as ${ROLE[nx].n}. Day rate goes to ${money(RATE[nx])}.`}];
 say(lines,()=>{G.role=nx;const bump={CAM:'CAM',A1:'AUD',DIR:'VID',EIC:'TEC',A2:'AUD',V1:'CAM',GFX:'VID',REPLAY:'VID',SM:'PPL',PROD:'PPL',CALLER:'PPL',GAV:'TEC',UTIL:'TEC'}[nx];if(bump)G.stats[bump]+=2;
  if(nx==='OWNER'){G.mode='owner';G.company=G.name.split(' ')[0]+' Productions';G.cash=Math.max(3000,Math.round(G.money*.5));G.rep=10;G.ar=[];G.roster=[newCrewNPC('CAM',4),newCrewNPC('CAM',3),newCrewNPC('A1',4),newCrewNPC('UTIL',3),newCrewNPC('DIR',4)];setTruckName(G.company);toast(`You opened ${esc(G.company)}. Half your savings went in as starting cash.`)}
  banner(ROLE[nx].n.toUpperCase());save();setTasks();hud(true);next()})}

/* ================= MAIN LOOP ================= */
let loopOn=false,last=0;
function loop(t){
 const dt=Math.min(.05,(t-last)/1000||.016);last=t;
 /* the console covers the screen: skip the 3D world so the band and meters get the CPU */
 if(typeof CS!=='undefined'&&CS.on){if(OV&&OV.update)OV.update(dt*1000);requestAnimationFrame(loop);return}
 if(W){
  if((DLG&&!DLG.call)||OV)$('#prompt').textContent='';
  if(OV&&OV.update)OV.update(dt*1000);
  if(DLG&&DLG.call)callUpdate(dt);
  if(DLG&&!DLG.call)dlgUpdate();
  else if(!OV)play(dt);
  else if(OV.live){tick(dt);if(just('b')&&OV&&OV.exit)OV.exit();if(just('r'))radioMenu()}
  ambient(dt);
  crashFrame(dt);propsRigFrame();if(BC.on){const vc=VEN[G.gig.venue].center;propsCull(vc[0],vc[1])}else propsCull(camera.position.x,camera.position.z);
  radioFrame();
  render3d(dt);
 }
 for(const k in KP)if(!K[k])KP[k]=0;
 requestAnimationFrame(loop);
}
function play(dt){
 const p=W.p,ax=axes();
 if(p.inTruck)drive(dt,ax);else walk(dt,ax);
 tick(dt);
 const a=action();$('#prompt').innerHTML=a?`<kbd>${TOUCH?'A':'E'}</kbd>${esc(a.l)}`:'';
 if(just('a')&&a)a.fn();
 if(just('r'))radioMenu();
 just('b');
 if(K.horn&&AC&&!muted)hornG.gain.value=.05;else if(hornG)hornG.gain.value=0;
}
function walk(dt,ax){
 const p=W.p,run=K.run&&!p.carry&&p.energy>10;
 const sp=(3.6+stat('HUS')*.12)*(run?1.7:1)*(p.energy<25?.75:1)*(p.carry?.85:1);
 const m=Math.hypot(ax.x,ax.y);p.v=m*sp;
 if(m>.05){const fx=-Math.sin(CAM.yaw),fz=-Math.cos(CAM.yaw),rx=-fz,rz=fx;
  let mx=fx*(-ax.y)+rx*ax.x,mz=fz*(-ax.y)+rz*ax.x;
  const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;
  const nx=p.x+mx*p.v*dt,nz=p.z+mz*p.v*dt;
  if(!blocked(nx,p.z,.35)&&!truckHit(nx,p.z))p.x=nx;if(!blocked(p.x,nz,.35)&&!truckHit(p.x,nz))p.z=nz;
  const ty=Math.atan2(mx,mz);let d=ty-p.yaw;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;p.yaw+=d*Math.min(1,dt*12);
  p.energy=Math.max(0,p.energy-(p.carry?.5:run?.6:.12)*dt*((p.fed||0)>0?.5:1));if(p.fed>0)p.fed-=dt;
  if(p.cable){const L=p.cable.pts,lp=L[L.length-1];if(Math.hypot(lp[0]-p.x,lp[1]-p.z)>1.2)L.push([p.x,p.z]);if(W.f%6===0)drawLiveCable()}
 }
 animP(PLAYER,p.v,dt,!!p.carry);
}
function camTruck(x,z){const [fx,fz]=fwd(TRUCK.yaw),dx=x-TRUCK.x,dz=z-TRUCK.z,a=dx*fx+dz*fz,b=dx*fz-dz*fx;return Math.abs(a)<5.6&&Math.abs(b)<2.3}
function truckHit(x,z){const [fx,fz]=fwd(TRUCK.yaw),dx=x-TRUCK.x,dz=z-TRUCK.z,a=dx*fx+dz*fz,b=dx*fz-dz*fx;return Math.abs(a)<4.8&&Math.abs(b)<1.55}
function drive(dt,ax){
 const T=TRUCK,thr=-ax.y,steerIn=-ax.x;
 T.steer+=(steerIn*.55-T.steer)*Math.min(1,dt*5);
 if(thr>0)T.v+=(T.v<0?16:7.5)*thr*dt;else if(thr<0)T.v+=(T.v>0?-16:-4)*-thr*dt;else T.v*=Math.pow(.6,dt);
 if(K.hb)T.v*=Math.pow(.05,dt);
 T.v=clamp(T.v,-6,24);if(Math.abs(T.v)<.05&&!thr)T.v=0;
 if(T.disabled){T.v*=Math.pow(.2,dt)}
 if((T.dmg||0)>70){T.v=clamp(T.v,-4,13);T.steer+=.04*dt*60*.01}
 if(!T.slide)T.slide=[0,0];
 const ny=T.yaw+T.v*Math.tan(T.steer)/5.6*dt;const [fx,fz]=fwd(ny);const nx=T.x+(fx*T.v+T.slide[0])*dt,nz=T.z+(fz*T.v+T.slide[1])*dt;
 T.slide[0]*=Math.pow(.02,dt);T.slide[1]*=Math.pow(.02,dt);
 if(truckBlocked(nx,nz,ny)){const sev=Math.abs(T.v)+Math.hypot(T.slide[0],T.slide[1]);if(sev>1.2)staticHit(sev,T.v>=0);else{}T.v*=-.18;T.slide=[-T.slide[0]*.2,-T.slide[1]*.2]}else{T.x=nx;T.z=nz;T.yaw=ny}
 truckCollide(dt);
 W.p.x=T.x;W.p.z=T.z;W.p.energy=Math.max(0,W.p.energy-.04*dt);
 if(AC&&!muted){engG.gain.value=.035;eng.frequency.value=38+Math.abs(T.v)*5.5}
}
function tick(dt){
 W.f++;
 W.npcs.forEach(n=>{if(!n.gone)npcUpdate(n,dt)});
 W.secAcc+=dt;W.secs=(W.secs||0);
 while(W.secAcc>=1){W.secAcc-=1;W.secs++;second()}
 if(W.jump>0)W.jump-=dt;
 if(W.f%20===0)hud()
}
function second(){
 const rate={free:1,prep:1,drive:1,loadin:1,setup:1,show:1.2,strike:1.2,return:1}[W.phase]||1;W.clock+=rate;
 if(W.phase==='free'&&G.mode!=='owner'&&!W.ringing&&!(DLG&&DLG.call)&&W.secs>=W.ringAt){W.ringing=true;if(!$('#phone').hidden){phoneView='call';renderPhone()}beep(880,.3);setTimeout(()=>beep(990,.3),350);tickerPush(`<b>📞 ${esc(G.boss?G.boss.name:'Office')} is calling.</b> ${TOUCH?'Tap here to answer.':'Click here or press P to answer.'} You can keep driving.`,answerCall);setTasks()}
 $('#phoneBtn').classList.toggle('ring',!!W.ringing);if(W.ringing&&W.secs%2===0)beep(880,.2,.05);
 if((W.phase==='setup'||W.phase==='loadin')&&W.clock>=18*60+30)doorsOpen();
 if(W.phase==='show'){
  W.showT++;sopTick();const j=ROLE[G.role].job;let target=74;if(j)target=W.inJob?52+W.jobPerf*48:66;W.q+=(target-W.q)*.06;W.problems.filter(p=>!p.solved).forEach(p=>W.q-=p.def.sev);W.q=clamp(W.q,0,100);
  if(W.sched.length&&W.showT>=W.sched[0].t)spawnProblem(W.sched.shift());
  if(W.momentAt&&W.showT>=W.momentAt){moment();W.momentAt=W.showT+rnd(22,36)}
  if(W.showT>=W.showLen)endShow();
 }
 if(W.gps&&(!W.routePts||W.secs%2===0)){const x=W.p.inTruck?TRUCK.x:W.p.x,z=W.p.inTruck?TRUCK.z:W.p.z;W.routePts=route(x,z,W.gps.x,W.gps.z);const d=Math.hypot(W.gps.x-x,W.gps.z-z);if(d<14&&!['drive','return'].includes(W.phase)){}$('#gps').textContent=`GPS · ${W.gps.name} · ${(d/1609).toFixed(2)} mi`}else if(!W.gps){W.routePts=null;$('#gps').textContent=''}
}
function ambient(dt){updateTraffic(dt);lifeUpdate(dt);walkIn(dt)}
function walkIn(dt){if(!W||W.inside||W.p.inTruck||OV||DLG||!built)return;W.wiCD=Math.max(0,(W.wiCD||0)-dt);if(W.wiCD>0)return;const ax=axes();if(Math.hypot(ax.x,ax.y)<.3)return;
 for(const id of ['coffee','diner','pool','academy']){const H=HANG[id];if(!H)continue;const d=H.door;if(Math.hypot(W.p.x-d[0],W.p.z-(d[1]-.9))<1.1){W.wiCD=4;hangEnter(id);return}}}
const tmpV=new THREE.Vector3();
function render3d(dt){
 const p=W.p,T=TRUCK,night=updateSky();
 T.g.position.set(T.x,0,T.z);T.g.rotation.y=T.yaw;
 if(!p.inTruck){PLAYER.g.position.set(p.x,groundY(p.x,p.z),p.z);PLAYER.g.rotation.y=p.yaw;
  if(p.carry){const [fx,fz]=fwd(p.yaw);p.carry.mesh.visible=true;p.carry.mesh.position.set(p.x+fx*.7,groundY(p.x,p.z)+.9,p.z+fz*.7);p.carry.mesh.rotation.y=p.yaw}}
 // camera
 if(CAM.auto>0)CAM.auto-=dt;
 let tx,ty,tz,dist,pitch;
 if(p.inTruck){if(CAM.auto<=0){let d=(T.yaw+Math.PI)-CAM.yaw;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;CAM.yaw+=d*Math.min(1,dt*3)}tx=T.x;ty=2.6;tz=T.z;dist=15;pitch=.28}
 else{const inside=ROOFS.some(r=>p.x>r.x0&&p.x<r.x1&&p.z>r.z0&&p.z<r.z1);tx=p.x;ty=groundY(p.x,p.z)+1.6;tz=p.z;dist=inside?Math.min(CAM.dist,5.5):CAM.dist;pitch=inside?Math.max(CAM.pitch,.6):CAM.pitch}
 if(!p.inTruck){for(let k=0;k<8;k++){const qx=tx+Math.sin(CAM.yaw)*Math.cos(pitch)*dist,qz=tz+Math.cos(CAM.yaw)*Math.cos(pitch)*dist;if(!blocked(qx,qz,.4)&&!camTruck(qx,qz))break;dist*=.75}dist=Math.max(dist,1.6)}
 W.camDist=(W.camDist||dist)+(dist-(W.camDist||dist))*(dist<(W.camDist||dist)?1:Math.min(1,dt*3));dist=W.camDist;
 const cx=tx+Math.sin(CAM.yaw)*Math.cos(pitch)*dist,cz=tz+Math.cos(CAM.yaw)*Math.cos(pitch)*dist,cy=ty+Math.sin(pitch)*dist;
 let shx=0,shy=0;if(CAM.shake>0){CAM.shake-=dt;shx=(Math.random()-.5)*CAM.shake;shy=(Math.random()-.5)*CAM.shake}
 camera.position.set(cx+shx,Math.max(cy,1)+shy,cz);camera.lookAt(tx,ty,tz);
 if(GD.on)gardenFrame(dt);
 if(W&&W.inside)hangFrame(dt);
 if(typeof LX!=='undefined'&&LX.built&&W&&W.phase==='train')lxFrame(dt);
 if(typeof CO!=='undefined'&&CO.on)coFrame(dt);
 if(window.__CAMOVR){const o=window.__CAMOVR;camera.position.set(...o.p);camera.lookAt(...o.l)}
 ROOFS.forEach(r=>{r.m.visible=!(p.x>r.x0-2&&p.x<r.x1+2&&p.z>r.z0-2&&p.z<r.z1+2&&!p.inTruck)});
 // markers
 const marks=[];
 (W.tasks||[]).forEach(t=>{if(t.done)return;if(t.st){const s=stPos(t.st);if(s)marks.push(s)}if(t.pos)marks.push(t.pos);if(t.zone)marks.push([(t.zone[0]+t.zone[2])/2,(t.zone[1]+t.zone[3])/2,4]);if(t.npc==='boss'){const b=W.npcs.find(n=>n.boss);if(b)marks.push([b.x,b.z])}});
 if(W.phase==='prep'&&!p.carry)W.cases.filter(c=>c.state==='shelf').forEach(c=>marks.push([c.x,c.z,.7]));
 if(W.phase==='strike'&&!p.carry)W.cases.filter(c=>c.state==='placed'&&!c.claim).forEach(c=>marks.push([c.x,c.z,.7]));
 if(W.phase==='setup'&&p.cable)myTasks().filter(t=>t.kind==='cable'&&!W.done[t.id]).forEach(t=>marks.push(stPos(t.st)));
 markerPool(marks.length);const pulse=1+Math.sin(performance.now()/300)*.08;
 MARKERS.forEach((mk,i)=>{const m=marks[i];mk.m.visible=mk.a.visible=!!m;if(!m)return;const r=(m[2]||1.1)*pulse,gy=groundY(m[0],m[1]);mk.m.position.set(m[0],gy+.8,m[1]);mk.m.scale.set(r,1,r);mk.a.position.set(m[0],gy+3.2+Math.sin(performance.now()/250)*.25,m[1]);mk.a.rotation.y+=dt*2});
 // problem sprites
 const probs=W.problems.filter(q=>!q.solved);while(PSPR.length<probs.length){const s=new THREE.Sprite(BANG);s.scale.set(1.4,1.4,1);scene.add(s);PSPR.push(s)}
 PSPR.forEach((s,i)=>{const q=probs[i];s.visible=!!q;if(!q)return;const pp=stPos(q.st);s.material=q.radioed?DOTS:BANG;s.position.set(pp[0],groundY(pp[0],pp[1])+3.4+Math.sin(performance.now()/200)*.2,pp[1])});
 // show props
 const tt=performance.now()/1000;
 if(CROWD_ST.visible&&W.f%2===0)updCrowd(CROWD_ST,tt,W.jump>0);if(CROWD_TH.visible&&W.f%2===0)updCrowd(CROWD_TH,tt,W.jump>0);
 if(BALL.visible){const b=W.ball;if(W.f%150===0){b.tx=rnd(340,428);b.tz=rnd(364,404)}b.x+=(b.tx-b.x)*dt*.8;b.z+=(b.tz-b.z)*dt*.8;BALL.position.set(b.x,.6,b.z);FIELD.forEach(f=>{const gx=b.x+f.ox,gz=clamp(b.z+f.oz,362,406),dx=gx-f.x,dz=gz-f.z,d=Math.hypot(dx,dz);const sp=Math.min(d,5*dt);if(d>.1){f.x+=dx/d*sp;f.z+=dz/d*sp;f.m.g.rotation.y=Math.atan2(dx,dz)}f.m.g.position.set(f.x,.25,f.z);animP(f.m,d>.3?4:0,dt)})}
 if(PERFORMER.g.visible){const x=144+Math.sin(tt*.2)*11;PERFORMER.g.position.set(x,1,410.5);{const vx=Math.cos(tt*.2);const want=Math.abs(vx)>.35?(vx>0?Math.PI/2:-Math.PI/2):0;PERFORMER.g.rotation.y+=(want-PERFORMER.g.rotation.y)*Math.min(1,dt*4)}animP(PERFORMER,Math.abs(Math.cos(tt*.2))*2.2,dt,false,G.gig&&G.gig.type!=='corp')}
 if(RAIN.visible){RAIN.position.set(camera.position.x,0,camera.position.z);const a=RAIN.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-30*dt;if(y<0)y+=30;a.setY(i,y)}a.needsUpdate=true}
 if(BC.on){const vc=VEN[G.gig.venue].center;gfxFrame(vc[0],vc[1])}else gfxFrame(p.inTruck?T.x:p.x,p.inTruck?T.z:p.z);surfaceTime(night);if(BC.on)bcRender();else renderFrame(night);fpsWatch(dt);
 drawMinimap(p.inTruck?T.x:p.x,p.inTruck?T.z:p.z,CAM.yaw);
 $('#speed').innerHTML=p.inTruck?`${Math.round(Math.abs(T.v)*2.237)} mph${(T.dmg||0)>=1?`<small style="display:block;font-size:12px;font-weight:600;opacity:.85">Truck damage ${Math.round(T.dmg)}%${T.disabled?' · not drivable':''}</small>`:''}`:'';
}

/* ================= TITLE ================= */
let NEW={mode:'career',cls:'CAM',name:'',company:'',skin:SKINS[1],hair:HAIRS[0],style:0,char:'ch31'};
const LOOKS=[['ch31','Production blacks'],['remy','Tee and cargo shorts'],['ch08','Track suit'],['ch21','Button-up and khakis'],['ch22','Tee and jeans'],['ch33','Suit and tie']];
function renderTitle(){
 const has=!!G;$('#title').hidden=false;
 $('#title').innerHTML=`<div class="in"><div class="small muted" style="letter-spacing:1px;text-transform:uppercase">ADV Media Academy · Version 4</div><h1>Show Day: Open Road HD</h1><p class="muted">Get the call on your phone. Load the truck. Drive it across the city. Run the show. Get everyone home.</p>
 ${has?`<div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><button class="primary" data-t="cont">Continue as ${esc(G.name)} · ${esc((ROLE[G.role]||{n:G.role}).n)}, level ${G.level}</button><button data-t="fresh">New game</button></div>`:''}
 <div id="creator" ${has?'hidden':''}>
 <h3 style="margin:18px 0 0">How do you want to play?</h3>
 <div class="modes">
  <button class="mode ${NEW.mode==='career'?'on':''}" data-t="mode" data-v="career"><h3>Career</h3><div class="small muted">Start as a truck loader. Pass ADV Media Academy courses and put in the hours to climb the real crew ladder: Stagehand, GAV, A2, Camera Op, Clips/CG, Replay, V1, A1, Stage Manager, Director, Producer, Show Caller, EIC, then open your own company.</div></button>
  <button class="mode ${NEW.mode==='class'?'on':''}" data-t="mode" data-v="class"><h3>Pick a class</h3><div class="small muted">Choose your specialty and level it up with its own job, skills and gigs.</div></button>
  <button class="mode ${NEW.mode==='owner'?'on':''}" data-t="mode" data-v="owner"><h3>Company owner</h3><div class="small muted">Book shows and hire crew from your phone. Bid against rival production companies for every gig. Win the season.</div></button>
 </div>
 ${NEW.mode==='class'?`<div class="lbl">Your class</div><div class="sw txt">${Object.entries(CLASSES).map(([k,c])=>`<button class="${NEW.cls===k?'on':''}" data-t="cls" data-v="${k}">${c.n}</button>`).join('')}</div><p class="small muted" style="margin-top:-4px">${CLASSES[NEW.cls].d} You start as a stagehand until you pass this class's Academy courses.</p>`:''}
 <div class="creator"><div>
  <div class="lbl">Your name</div><input id="nm" maxlength="20" placeholder="Name" value="${esc(NEW.name)}">
  ${NEW.mode==='owner'?`<div class="lbl">Company name</div><input id="co" maxlength="30" placeholder="Night Shift Productions" value="${esc(NEW.company)}">`:''}
  <div class="lbl">Your character</div><div class="looks">${LOOKS.map(([k,n])=>`<button class="look ${NEW.char===k?'on':''}" data-t="char" data-v="${k}" aria-label="${n}"><img src="img/head-${k}.webp" alt=""></button>`).join('')}</div>
  <p class="small muted" style="margin:6px 0 0">You get a headset and a lanyard on the job.</p>
 </div><div class="hero"><img src="img/full-${NEW.char}.webp" alt=""><div class="small muted" style="text-align:center">${(LOOKS.find(l=>l[0]===NEW.char)||LOOKS[0])[1]}</div></div></div>
 <button class="primary" style="width:100%;margin-top:16px" data-t="start">Start the day</button>
 <p class="small muted" style="margin-top:16px">Controls: WASD or arrows to walk and drive, mouse drag to look, E to act or enter the truck, Space to brake, Shift to run, H for the horn, P for your phone, R to radio crew, comma and period to change music stations. On a phone, use the stick, drag to look, and the A button.</p>
 </div></div>`;
}
$('#title').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;const t=b.dataset.t,v=b.dataset.v;const nm=$('#nm');if(nm)NEW.name=nm.value;const co=$('#co');if(co)NEW.company=co.value;
 if(t==='cont'){audioInit();startGame();return}
 if(t==='fresh'){$('#creator').hidden=false;b.parentNode.remove();return}
 if(t==='mode')NEW.mode=v;if(t==='cls')NEW.cls=v;if(t==='skin')NEW.skin=v;if(t==='hair')NEW.hair=v;if(t==='style')NEW.style=+v;if(t==='char')NEW.char=v;
 if(t==='start'){audioInit();createProfile();startGame();return}
 const had=G;G=null;renderTitle();G=had});
function createProfile(){const m=NEW.mode;
 G={v:1,name:(NEW.name||'Rookie').trim(),mode:m,look:{skin:NEW.skin,hair:NEW.hair,style:NEW.style,shirt:'#1d1e22',char:NEW.char},role:m==='owner'?'OWNER':m==='career'?'LOAD':'UTIL',needOrient:m!=='owner',goal:m==='class'?NEW.cls:null,stats:{...(m==='class'?CLASSES[NEW.cls].stats:m==='owner'?OWNER_STATS:BASE_STATS)},level:1,xp:0,totalXp:0,pts:0,money:0,week:1,shows:0,history:[],gig:null};
 if(m==='owner'){G.company=(NEW.company||'Night Shift Productions').trim();G.cash=6000;G.rep=0;G.ar=[];G.roster=[newCrewNPC('CAM',3),newCrewNPC('CAM',3),newCrewNPC('A1',3),newCrewNPC('UTIL',3),newCrewNPC('DIR',3)]}
 else{G.boss={name:'Rosa Vega',look:{skin:SKINS[2],hair:HAIRS[0],style:1,shirt:'#1d1e22'}};G.company='Lone Star Live'}
 if(PLAYER){scene.remove(PLAYER.g);PLAYER=null}save()}

/* ================= BOOT ================= */
queueMicrotask(applyGfx);
let installEvt=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e});
bindTouch();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
load();if(G&&G.gig){G.gig=null;save()}
/* draw the title only after every section of this file has run, so roles and courses added further down exist */
setTimeout(renderTitle,0);
window.__g={get R(){return renderer},get S(){return scene},get W(){return W},get G(){return G},get TRUCK(){return TRUCK},action:()=>action(),interact:()=>{const a=action();if(a)a.fn()},stPos,acceptGig,crewOffers,enterTruck,exitTruck,startLoadin,doorsOpen,chooseDlg:i=>chooseDlg(i),advanceDlg:()=>advanceDlg(),get DLG(){return DLG},get OV(){return OV},KP,K,myTasks,setupReady,closeOV:()=>closeOV(),truckRear,truckDoor,clockOut,togglePhone,setGPS,CAM,route,renderer};

/* ================= RADIO =================
   Two kinds of stations:
   gen  = original music written live by the game with Web Audio. Works offline.
   live = real internet radio streams (SomaFM, plus anything found through the Radio Browser directory).
*/
const RKEY='openroad4-radio';
const RADIO={i:0,vol:.8,ear:false,saved:[]};
try{Object.assign(RADIO,JSON.parse(localStorage.getItem(RKEY)||'{}'))}catch(e){}
function radioSave(){try{localStorage.setItem(RKEY,JSON.stringify({i:RADIO.i,vol:RADIO.vol,ear:RADIO.ear,saved:RADIO.saved}))}catch(e){}}

const SOMA=(id,name,tag)=>({kind:'live',id:'soma-'+id,soma:id,name,tag,src:'SomaFM',urls:['https://ice1.somafm.com/'+id+'-128-mp3','https://ice2.somafm.com/'+id+'-128-mp3','https://ice4.somafm.com/'+id+'-128-mp3','https://ice6.somafm.com/'+id+'-128-mp3']});
const BASE_ST=[
 {kind:'gen',id:'klod',style:'lofi',name:'KLOD 88.1',tag:'Load-In Lo-Fi',dj:'Joanie Gaff'},
 {kind:'gen',id:'nite',style:'synth',name:'Night Drive 94.7',tag:'Synthwave for the long haul',dj:'Rex Halo'},
 {kind:'gen',id:'dock',style:'house',name:'Loading Dock 101.9',tag:'House and disco',dj:'DJ Ground Lift'},
 {kind:'gen',id:'grn',style:'amb',name:'The Green Room 106.3',tag:'Ambient and chill',dj:'Wren'},
 {kind:'talk',id:'crew',name:'The Crew Call 1190',tag:'Production talk and listener calls',hosts:['Big Lou','Marisol','Caller']},
 {kind:'talk',id:'side',name:'Sideline 1440',tag:'High school sports talk',hosts:['Coach Dee','Tank','Caller']},
 {kind:'talk',id:'news',name:'City News 740',tag:'News, traffic and weather',hosts:['Dana Reyes','Field reporter']},
 SOMA('bootliquor','Boot Liquor','Americana and country'),
 SOMA('groovesalad','Groove Salad','Ambient downtempo'),
 SOMA('fluid','Fluid','Instrumental hip hop'),
 SOMA('indiepop','Indie Pop Rocks','Indie pop'),
 SOMA('bagel','BAGeL Radio','Alternative rock'),
 SOMA('7soul','Seven Inch Soul','Vintage soul 45s'),
 SOMA('u80s','Underground 80s','80s new wave'),
 SOMA('secretagent','Secret Agent','Lounge and spy jazz'),
 SOMA('beatblender','Beat Blender','Deep house'),
];
function stations(){return BASE_ST.concat(RADIO.saved.map(s=>({kind:'live',id:'rb-'+s.u,name:s.n,tag:s.t||'Saved station',src:'Radio Browser',urls:[s.url],saved:1})))}
function curStation(){const L=stations();if(RADIO.i<0)return null;if(RADIO.i>=L.length)RADIO.i=0;return L[RADIO.i]}

/* ---------- audio graph ---------- */
let RB=null,NOISE=null;
function noiseBuf(){if(NOISE)return NOISE;const n=AC.sampleRate*2,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return NOISE=b}
function impulse(sec){const n=Math.floor(AC.sampleRate*sec),b=AC.createBuffer(2,n,AC.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3)}return b}
function radioBus(){
 if(RB||!AC)return RB;
 const out=AC.createGain();out.gain.value=0;
 const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=20000;lp.Q.value=.5;
 const comp=AC.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=4;comp.attack.value=.005;comp.release.value=.2;
 const music=AC.createGain();music.gain.value=.9;
 const rev=AC.createConvolver();rev.buffer=impulse(2.4);const send=AC.createGain();send.gain.value=1;const ret=AC.createGain();ret.gain.value=.32;
 music.connect(comp);send.connect(rev).connect(ret).connect(comp);
 comp.connect(lp).connect(out).connect(AC.destination);
 RB={out,lp,music,send};return RB;
}
const mtof=m=>440*Math.pow(2,(m-69)/12);
function env(g,t,a,peak,d,sus,r,end){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.setTargetAtTime(peak*sus,t+a,d);g.gain.setTargetAtTime(0,end,r)}
function voice(type,f,t,dur,v,{a=.005,d=.1,s=.6,r=.08,cut=0,q=1,cutEnv=0,det=0,wet=0}={}){
 const o=AC.createOscillator();o.type=type;o.frequency.value=f;if(det)o.detune.value=det;
 const g=AC.createGain();let node=o;
 if(cut){const fl=AC.createBiquadFilter();fl.type='lowpass';fl.Q.value=q;fl.frequency.setValueAtTime(cut+cutEnv,t);if(cutEnv)fl.frequency.setTargetAtTime(cut,t,.08);node.connect(fl);node=fl}
 node.connect(g);g.connect(RB.music);if(wet){const w=AC.createGain();w.gain.value=wet;g.connect(w).connect(RB.send)}
 env(g,t,a,v,d,s,r,t+dur);o.start(t);o.stop(t+dur+r*6+.05);
}
function noiseHit(t,v,{type='highpass',f=7000,q=.7,dec=.05,wet=0}={}){
 const s=AC.createBufferSource();s.buffer=noiseBuf();const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=AC.createGain();
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+dec);s.connect(fl).connect(g).connect(RB.music);if(wet){const w=AC.createGain();w.gain.value=wet;g.connect(w).connect(RB.send)}
 s.start(t,Math.random()*1.5);s.stop(t+dec+.02);
}
const DR={
 kick(t,v=.9,hard){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(hard?165:130,t);o.frequency.exponentialRampToValueAtTime(42,t+.11);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+(hard?.42:.32));o.connect(g).connect(RB.music);o.start(t);o.stop(t+.5)},
 snare(t,v=.45,wet=.15,tone=185){noiseHit(t,v,{type:'bandpass',f:1900,q:.6,dec:.2,wet});voice('triangle',tone,t,.04,v*.6,{d:.05,s:0,r:.04})},
 clap(t,v=.4){[0,.011,.023].forEach(o=>noiseHit(t+o,v,{type:'bandpass',f:1300,q:1.2,dec:o==.023?.16:.02,wet:.25}))},
 hat(t,v=.12,open){noiseHit(t,v,{f:7500,dec:open?.22:.04})},
 shaker(t,v=.05){noiseHit(t,v,{type:'bandpass',f:6000,q:2,dec:.07})},
};
function rhodes(f,t,dur,v){ // two-operator FM electric piano
 const c=AC.createOscillator(),m=AC.createOscillator(),mg=AC.createGain(),g=AC.createGain();
 c.frequency.value=f;m.frequency.value=f;mg.gain.setValueAtTime(f*1.6,t);mg.gain.exponentialRampToValueAtTime(f*.15,t+.6);
 m.connect(mg).connect(c.frequency);c.connect(g);g.connect(RB.music);const w=AC.createGain();w.gain.value=.25;g.connect(w).connect(RB.send);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.setTargetAtTime(v*.4,t+.01,.5);g.gain.setTargetAtTime(0,t+dur,.12);
 c.start(t);m.start(t);c.stop(t+dur+.8);m.stop(t+dur+.8);
}
function bell(f,t,v){const c=AC.createOscillator(),m=AC.createOscillator(),mg=AC.createGain(),g=AC.createGain();c.frequency.value=f;m.frequency.value=f*3.5;mg.gain.setValueAtTime(f*2,t);mg.gain.exponentialRampToValueAtTime(1,t+1.5);m.connect(mg).connect(c.frequency);c.connect(g);g.connect(RB.music);const w=AC.createGain();w.gain.value=.7;g.connect(w).connect(RB.send);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0005,t+2.4);c.start(t);m.start(t);c.stop(t+2.5);m.stop(t+2.5)}
function pad(fs,t,dur,v,cut=1400,a=.35){fs.forEach(f=>[-9,9].forEach(dt=>voice('sawtooth',f,t,dur,v/fs.length,{a,d:.5,s:.85,r:.7,cut,q:.4,det:dt,wet:.6})))}

/* ---------- songwriting ---------- */
const MINOR=[0,2,3,5,7,8,10],MAJOR=[0,2,4,5,7,9,11];
const PROGS={
 lofi:[[1,4,0,5],[3,2,1,4],[0,5,3,4],[3,4,2,5],[5,3,1,4]],
 synth:[[0,5,2,6],[0,3,5,4],[0,6,5,6],[5,3,0,4]],
 house:[[0,3],[0,5,3,4],[1,4],[0,6,5,6]],
 amb:[[0,3],[0,4,5,3],[3,0],[0,5]],
};
const TW1=['Golden','Last','Tally','Night','Wide','Slow','Low','Late','Blue','Soft','Second','Quiet','Long','Rack','Dead','Open','Neon','Back','Paper','Silver'];
const TW2=['Hour','Call','Light','Shift','Shot','Fade','Third','Drive','Focus','Air','Line','Roads','Room','Dock','Signal','Static','Cue','Mile','Lights','Weather'];
const ARTISTS=['Patchbay','The Gaffers','Kid Tally','Mono Sum','Lavalier','Mara Vance','Cable Ties','Juno Park','XLR Kids','Phantom 48','Velvet Fader','Night Crew','Room Tone','June Okafor','The Downstage','Sola Reyes','Headroom','Lens & Lacey'];
function songTitle(){return Math.random()<.25?pick(['Load Out','Comms Check','Roll Tape','Fade to Black','Dock Door 4','Overtime','Signal Flow','Crossfade','Doors at 6:30','Strike Night','Rain Delay','Halftime']):pick(TW1)+' '+pick(TW2)}
function newSong(style){
 const minor=style==='amb'?Math.random()<.3:style==='synth'?true:Math.random()<.65;
 const scale=minor?MINOR:MAJOR,progs=PROGS[style];let prog=pick(progs);
 const bpm={lofi:rnd(72,88),synth:rnd(96,108),house:rnd(120,124),amb:rnd(62,70)}[style];
 const root={lofi:rnd(48,55),synth:rnd(45,52),house:rnd(45,52),amb:rnd(50,57)}[style];
 const bars=style==='amb'?32:style==='house'?48:40;
 const pent=minor?[0,3,5,7,10]:[0,2,4,7,9];
 const mel=[];for(let i=0;i<32;i++)mel.push(Math.random()<(style==='amb'?.12:.28)?pent[rnd(0,4)]+12*rnd(0,1):null);
 const stab=pick([[0,3,6,10],[2,6,10,14],[0,6,8,14],[3,6,11]]);
 return {style,bpm,root,scale,minor,prog,bars,pent,mel,stab,kick7:Math.random()<.5,swing:style==='lofi'?.16:style==='house'?.06:0,title:songTitle(),artist:pick(ARTISTS)};
}
function chord(S,deg,n=4,oct=0){const out=[];for(let k=0;k<n;k++){const st=deg+k*2,o=Math.floor(st/7);out.push(S.root+12*oct+S.scale[st%7]+12*o)}return out}
function section(S,bar){const b=S.bars;if(bar<4)return 'intro';if(bar>=b-4)return 'outro';if(bar>=Math.floor(b/2)-2&&bar<Math.floor(b/2)+2)return 'break';return bar<b/2?'a':'b'}

function playStep(S,step,t,spb){
 const bar=Math.floor(step/16),s=step%16,sec=section(S,bar),deg=S.prog[bar%S.prog.length],full=sec==='a'||sec==='b';
 const ch=chord(S,deg,4),bassN=S.root-12+S.scale[deg%7];
 if(S.style==='lofi'){
  if(full){if(s===0||s===10||(S.kick7&&s===7))DR.kick(t,.75);if(s===4||s===12)DR.snare(t,.32,.2,175);}
  if(sec!=='break'&&s%2===0)DR.hat(t,.05+Math.random()*.03);
  if(s===0)ch.forEach((f,i)=>rhodes(mtof(f+12),t+i*.012,spb*14,.075));
  if(s===10&&Math.random()<.45)ch.slice(1).forEach(f=>rhodes(mtof(f+12),t,spb*4,.05));
  if(full&&s===0)voice('sine',mtof(bassN),t,spb*6,.32,{a:.01,d:.3,s:.7,r:.1});
  if(full&&s===10)voice('sine',mtof(bassN+(Math.random()<.5?7:12)),t,spb*4,.26,{a:.01,d:.3,s:.7,r:.1});
  if(sec==='b'&&s%2===0){const m=S.mel[(bar%2)*16+s];if(m!=null)bell(mtof(S.root+24+m),t,.06)}
 }
 else if(S.style==='synth'){
  if(full||sec==='outro'){if(s%4===0)DR.kick(t,.8,1);if(s===4||s===12)DR.snare(t,.42,.55,200);if(s%4===2)DR.hat(t,.07,true)}
  if(sec!=='intro'&&sec!=='break'&&s%2===0)voice('sawtooth',mtof(bassN+(s%4===2?12:0)),t,spb*1.6,.17,{d:.08,s:.5,r:.05,cut:420,cutEnv:900,q:3});
  if(s===0)pad(ch.slice(0,3).map(m=>mtof(m+12)),t,spb*15.5,.16,1100);
  if(sec!=='intro'){const ar=chord(S,deg,3,1);const n=ar[s%3]+(Math.floor(s/3)%2?12:0);voice('square',mtof(n),t,spb*.7,.035,{d:.06,s:.3,r:.05,cut:2400,q:2,wet:.35})}
  if(sec==='b'&&s%2===0){const m=S.mel[(bar%2)*16+s];if(m!=null)voice('sawtooth',mtof(S.root+24+m),t,spb*3,.05,{a:.02,d:.2,s:.7,r:.2,cut:2600,wet:.5,det:6})}
 }
 else if(S.style==='house'){
  if(sec!=='break'&&s%4===0)DR.kick(t,.9,1);
  if(full&&(s===4||s===12))DR.clap(t,.32);
  if(sec!=='intro'&&s%4===2)DR.hat(t,.09,true);
  if(full&&s%2===1)DR.hat(t,.03);
  if(sec!=='intro'&&s%4===2)voice('sawtooth',mtof(bassN),t,spb*1.5,.22,{d:.1,s:.4,r:.05,cut:300,cutEnv:500,q:4});
  if((full||sec==='break')&&S.stab.includes(s))ch.forEach(f=>voice('square',mtof(f+12),t,spb*.9,.03,{d:.08,s:.2,r:.06,cut:1800,q:1.5,wet:.3}));
  if(sec==='break'&&s===0)pad(ch.map(m=>mtof(m+12)),t,spb*15,.2,900,.8);
 }
 else { // ambient
  if(s===0&&bar%2===0){pad(ch.map(m=>mtof(m+12)),t,spb*31,.2,900,2.5);voice('sine',mtof(bassN),t,spb*30,.22,{a:1.5,d:1,s:.9,r:1.5})}
  if(s%2===0&&bar>=2){const m=S.mel[(bar%2)*16+s];if(m!=null)bell(mtof(S.root+24+m),t,.07)}
  if(full&&s%4===2)DR.shaker(t,.03);
 }
}

/* ---------- DJ ---------- */
const ADS=[
 'This hour is brought to you by Gaff Tape Galaxy. If it moves and it should not, tape it. If it does not move and it should, call us.',
 'Big Rig Rentals. Cameras, lenses, and a truck to carry them. Open early, closed never.',
 'Feeling tired on a fourteen hour day? Crew Fuel energy chews. Ask your doctor if Crew Fuel is right for your overtime.',
 'Coil It Right Cable Company. Over under, every time. Your A1 will thank you.',
 'Dock Door Diner on the east side. Breakfast all day, because your day started at four A M.',
];
const DJ={
 lofi:['That was {s} by {a}. You are locked into K L O D, eighty eight point one. Load-in beats all afternoon.','K L O D. Slow down, coil your cables, sip your coffee. Here is more.','Rolling the truck across town? Keep it easy. This is K L O D.'],
 synth:['Night Drive, ninety four point seven. That was {a} with {s}. Headlights on, city lights up.','You are cruising with Rex Halo on Night Drive. Keep your eyes on the road and your tally lights on red.','Ninety four point seven. More synths for the long haul.'],
 house:['Loading Dock one oh one point nine. That was {s} from {a}. Keep the four on the floor.','D J Ground Lift on the Loading Dock. If your rig hums, lift the ground. If your feet move, that is the music.','One oh one nine. We do not stop. Neither does the strike crew.'],
 amb:['You are in the Green Room, one oh six point three. That was {s} by {a}. Breathe. Doors are not open yet.','The Green Room. Take five. Then take your position.','One oh six three, the Green Room. Calm before the show.'],
};
function djLine(S,st){let l=Math.random()<.3?pick(ADS):pick(DJ[S.style]).replace('{s}',S.title).replace('{a}',S.artist);if(W&&Math.random()<.4)l+=' It is '+fmtClock(W.clock).replace(/^0/,'')+' in the city.';return l}

/* ---------- player ---------- */
const RS={st:null,song:null,step:0,next:0,timer:null,mode:'song',crack:null,live:'',a:null,volRO:null,meta:'',metaTry:{},level:0};
function genStart(st){RS.mode='song';RS.song=newSong(st.style);RS.step=0;RS.next=AC.currentTime+.08;if(!RS.timer)RS.timer=setInterval(genPump,40);if(st.style==='lofi')crackle(true);radioBanner(true)}
function genStop(){clearInterval(RS.timer);RS.timer=null;crackle(false);try{speechSynthesis.cancel()}catch(e){}}
function genPump(){
 if(!AC||!RS.st||RS.st.kind!=='gen'||!RB)return;
 const S=RS.song,spb=60/S.bpm/4;
 if(RS.next<AC.currentTime-.2)RS.next=AC.currentTime+.05; // came back from a stall
 while(RS.next<AC.currentTime+.6){
  if(RS.mode==='song'){
   if(RS.step>=S.bars*16){djBreak();return}
   playStep(S,RS.step,RS.next,spb);
  }else{ // a quiet bed under the DJ
   if(RS.step%32===0)pad(chord(S,0,3,1).map(mtof),RS.next,spb*30,.07,700,1);
  }
  const sw=S.swing?(RS.step%2?1-S.swing:1+S.swing):1;RS.next+=spb*sw;RS.step++;
 }
}
function djBreak(){
 RS.mode='dj';RS.step=0;const st=RS.st,S=RS.song;
 const next=()=>{if(RS.st===st&&RS.mode==='dj'){RS.song=newSong(st.style);RS.mode='song';RS.step=0;radioBanner(true)}};
 jingle(RS.next);
 const line=djLine(S,st);
 let spoke=false;
 if(window.speechSynthesis&&RS.level>.25&&!muted&&!acTalking&&!$('#acc')){spoke=true;let fired=false;const nx=()=>{if(fired)return;fired=true;setTimeout(next,600)};setTimeout(()=>speakLine(line,{voice:hostVoice(st.id,0),volume:Math.min(1,RS.level*1.1),pitch:st.style==='synth'?.92:1},nx),900);setTimeout(nx,22000)}
 if(!spoke)setTimeout(next,3500);
 radioBanner(true,'🎙 '+st.dj+': '+line);
}
function jingle(t){const r=RS.song.root+12;[0,4,7,12].forEach((n,i)=>bell(mtof(r+n+12),t+i*.14,.07))}
function crackle(on){
 if(RS.crack){try{RS.crack.stop()}catch(e){}RS.crack=null}
 if(!on||!AC)return;
 const n=AC.sampleRate*3,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<n;i++)d[i]=(Math.random()<.0009?(Math.random()*2-1)*.9:0)+(Math.random()*2-1)*.012;
 const s=AC.createBufferSource();s.buffer=b;s.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=3000;f.Q.value=.4;const g=AC.createGain();g.gain.value=.5;
 s.connect(f).connect(g).connect(RB.music);s.start();RS.crack=s;
}
function tuneStatic(){if(!AC||muted||!radioBus())return;const t=AC.currentTime;const s=AC.createBufferSource();s.buffer=noiseBuf();const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=2200;f.Q.value=.8;const g=AC.createGain();g.gain.setValueAtTime(.18*RADIO.vol,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);s.connect(f).connect(g).connect(AC.destination);s.start(t);s.stop(t+.4)}

function streamEl(){
 if(RS.a)return RS.a;
 const a=new Audio();a.preload='none';
 a.addEventListener('playing',()=>{RS.live='on';radioBanner()});
 a.addEventListener('waiting',()=>{RS.live='buffering';radioBanner()});
 a.addEventListener('error',()=>{const st=RS.st;if(!st||st.kind!=='live'||!a.getAttribute('src'))return;st._u=(st._u||0)+1;if(st._u<st.urls.length){a.src=st.urls[st._u];a.play().catch(()=>{})}else{RS.live='down';radioBanner();toast(esc(st.name)+' is not reachable right now. Try another station.')}});
 if(RS.volRO===null){a.volume=.5;RS.volRO=a.volume!==.5;a.volume=1} // iPhone ignores volume
 return RS.a=a;
}
function streamStart(st){const a=streamEl();st._u=0;RS.live='tuning';a.src=st.urls[0];a.volume=0;a.play().catch(e=>{if(e&&e.name==='NotAllowedError'){RS.live='tap';radioBanner()}});RS.meta='';somaMeta(st);radioBanner(true);setTimeout(()=>{if(RS.st===st&&RS.live!=='on'&&RS.live!=='down'&&RS.live!=='tap'){if(!a.error&&a.paused){RS.live='tap';radioBanner(true)}else{RS.live='down';radioBanner(true);toast(esc(st.name)+' is not reachable right now. Try another station.')}}},20000)}
function streamStop(){if(!RS.a)return;RS.a.pause();RS.a.removeAttribute('src');RS.a.load();RS.live=''}
function somaMeta(st){
 if(!st.soma||RS.metaTry.blocked)return;
 fetch('https://somafm.com/songs/'+st.soma+'.json').then(r=>r.json()).then(j=>{const s=j&&j.songs&&j.songs[0];if(s&&RS.st===st){RS.meta=s.title+' · '+s.artist;radioBanner()}}).catch(()=>{RS.metaTry.blocked=1});
}

function radioStart(st){radioStop();RS.st=st;if(!st)return;if(st.kind==='talk'){talkStart(st);return}if(st.kind==='gen'){if(!radioBus())return;genStart(st)}else streamStart(st)}
function radioStop(){if(!RS.st)return;if(RS.st.kind==='talk')talkStop();else if(RS.st.kind==='gen')genStop();else streamStop();RS.st=null}

/* how loud the radio should be right now: full in the cab or on earbuds, fading with distance from the truck otherwise */
function radioLevel(){
 if(!W||!G||muted||RADIO.i<0)return {lv:0,out:false};
 if(W.p.inTruck)return {lv:1,out:false};
 if(RADIO.ear)return {lv:.85,out:false};
 if(typeof TRUCK==='undefined')return {lv:0,out:true};
 const d=Math.hypot(W.p.x-TRUCK.x,W.p.z-TRUCK.z);
 return {lv:clamp(1-(d-3)/20,0,1)*.5,out:true};
}
let radioWasOut=null;
function radioFrame(){
 if(W&&!$('#radioBtn').innerHTML)radioChip();
 const {lv,out}=radioLevel(),st=curStation();
 let L=lv*RADIO.vol*((DLG||(W&&W.ringing))?.35:1);
 RS.level=lv;
 const want=L>.005?st:null,wid=want?want.id:null,cid=RS.st?RS.st.id:null;
 if(wid!==cid){if(want&&RS.st)tuneStatic();radioStart(want)}
 if(!RS.st)return;
 if(RS.st.kind==='talk'){TK.vol=L}
 else if(RS.st.kind==='gen'&&RB){genPump();RB.out.gain.setTargetAtTime(L,AC.currentTime,.15);if(out!==radioWasOut){RB.lp.frequency.setTargetAtTime(out?1400:20000,AC.currentTime,.2);radioWasOut=out}}
 else if(RS.a){if(RS.volRO){if(L<.15&&!RS.a.paused)RS.a.pause();else if(L>=.15&&RS.a.paused&&RS.live!=='down')RS.a.play().catch(()=>{})}else RS.a.volume=clamp(L,0,1)}
}
function radioSet(i,quiet){const n=stations().length;RADIO.i=i<-1?n-1:i>=n?-1:i;radioSave();if(!quiet)radioBanner(true);if(RADIO.i<0){radioStop();radioChip()}if(W&&!W.p.inTruck&&!RADIO.ear&&RADIO.i>=0&&!quiet)toast('Radio plays in the truck. Turn on earbuds in the Radio app to hear it anywhere.');if(!quiet)try{radioFrame()}catch(e){}}
function radioNext(d=1){if(AC)radioBus();radioSet(RADIO.i+d)}

/* ---------- HUD ---------- */
let banT=0;
function radioBanner(show,line){
 radioChip();
 const el=$('#rban');if(!el)return;const st=RS.st||curStation();
 if(!show&&el.hidden)return;
 if(!st){el.innerHTML='<b>Radio off</b>';}
 else{
  let sub=line||'';
  if(!sub){if(st.kind==='gen'&&RS.song)sub=`${esc(RS.song.title)} · ${esc(RS.song.artist)}`;else if(st.kind==='live')sub=RS.live==='down'?'Station not reachable':RS.live==='tap'?'Tap the radio to start':RS.live==='tuning'||RS.live==='buffering'?'Tuning in…':RS.meta?esc(RS.meta):esc(st.tag)}
  else sub=esc(sub);
  el.innerHTML=`<b>${esc(st.name)}</b>${st.kind==='live'?'<span class="live">LIVE</span>':''}<div>${sub}</div>`;
 }
 el.hidden=false;clearTimeout(banT);banT=setTimeout(()=>{el.hidden=true},line?9000:4200);
}
function radioChip(){const c=$('#radioBtn');if(!c)return;const st=curStation();c.innerHTML=`<span>📻</span>${st?esc(st.name):'Radio off'}`;c.classList.toggle('off',!st)}

/* ---------- phone app ---------- */
const RQ={res:null,busy:false,err:''};
const RB_HOSTS=['https://de2.api.radio-browser.info','https://fi1.api.radio-browser.info','https://api.radio-browser.info','https://de1.api.radio-browser.info','https://nl1.api.radio-browser.info','https://at1.api.radio-browser.info'];
async function radioFind(params){
 RQ.busy=true;RQ.err='';RQ.res=null;renderPhone();
 const q=new URLSearchParams({hidebroken:'true',order:'clickcount',reverse:'true',limit:'40',...params});
 for(const h of RB_HOSTS){try{const r=await fetch(h+'/json/stations/search?'+q);if(!r.ok)continue;const j=await r.json();
  RQ.res=j.filter(s=>/^https:/.test(s.url_resolved||'')&&s.codec!=='UNKNOWN').slice(0,20).map(s=>({u:s.stationuuid,n:(s.name||'').trim().slice(0,40),t:[s.state,s.countrycode,(s.tags||'').split(',').slice(0,2).join(', ')].filter(Boolean).join(' · ').slice(0,60),url:s.url_resolved}));break}catch(e){}}
 if(!RQ.res){RQ.res=[];RQ.err='Could not reach the station directory. Check your connection.'}
 RQ.busy=false;if(phoneView==='radio')renderPhone();
}
function radioPhone(back){
 const L=stations(),cur=RADIO.i;
 const row=(s,i)=>`<div class="it ${i===cur?'on':''}" style="${i===cur?'border-color:var(--accent)':''}"><b>${esc(s.name)}${s.kind==='live'?' <span class="small" style="color:#e07a6a">● LIVE</span>':''}</b><span class="small muted">${esc(s.tag)}${s.kind==='gen'||s.kind==='talk'?' · made in game':s.src?' · '+s.src:''}</span><button data-ph="rst:${i}">${i===cur?'Playing':'Tune in'}</button>${s.saved?`<button data-ph="rdel:${i}">Remove</button>`:''}</div>`;
 const chips=[['Country','tag=country'],['Hip hop','tag=hip hop'],['Rock','tag=rock'],['Jazz','tag=jazz'],['Top 40','tag=top 40'],['Lo-fi','tag=lofi'],['Texas','state=Texas'],['News','tag=news'],['Talk','tag=talk'],['Sports talk','tag=sports talk'],['Public radio','tag=public radio'],['Comedy','tag=comedy']];
 let s=back+`<h3>Radio</h3>
 <div class="it"><b>${curStation()?esc(curStation().name):'Radio off'}</b><span class="small muted">${RS.st&&RS.st.kind==='gen'&&RS.song?esc(RS.song.title+' · '+RS.song.artist):RS.meta?esc(RS.meta):''}</span>
 <div style="display:flex;gap:6px;margin-top:6px"><button data-ph="rprev" style="flex:1">◀</button><button data-ph="roff" style="flex:1">${cur<0?'Off':'Turn off'}</button><button data-ph="rnext" style="flex:1">▶</button></div>
 <div style="display:flex;gap:6px;align-items:center;margin-top:6px"><button data-ph="rvol:-" style="flex:1">−</button><span class="small" style="flex:1;text-align:center">Volume ${Math.round(RADIO.vol*10)}</span><button data-ph="rvol:+" style="flex:1">+</button></div>
 <button data-ph="rear">${RADIO.ear?'Earbuds in: plays everywhere':'Earbuds out: plays from the truck'}</button></div>
 <h3>Stations</h3>${L.map(row).join('')}
 <h3>Find more stations</h3><p class="small muted">Search thousands of real stations from the Radio Browser directory.</p>
 <div style="display:flex;gap:6px"><input id="rsearch" placeholder="Station name" style="flex:1;min-width:0"><button data-ph="rfind">Go</button></div>
 <div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">${chips.map(([n,q])=>`<button data-ph="rq:${q}" style="padding:5px 9px;font-size:13px">${n}</button>`).join('')}</div>`;
 if(RQ.busy)s+='<p class="small muted">Searching…</p>';
 else if(RQ.res){s+=RQ.err?`<p class="small muted">${RQ.err}</p>`:RQ.res.length?RQ.res.map((r,i)=>`<div class="it"><b>${esc(r.n)}</b><span class="small muted">${esc(r.t)}</span><button data-ph="rplay:${i}">Play</button>${RADIO.saved.some(x=>x.u===r.u)?'':`<button data-ph="radd:${i}">Save to my stations</button>`}</div>`).join(''):'<p class="small muted">No stations found.</p>'}
 s+=`<p class="small muted">Live stations stream from the internet and need a connection. SomaFM is listener supported: somafm.com/support. The made in game music and talk stations work offline. Search Talk, Sports talk or Public radio to find real talk stations.</p>`;
 return s;
}
function radioPhoneClick(a,v){
 if(a==='rst'){if(AC)radioBus();radioSet(+v);renderPhone();return true}
 if(a==='rnext'){radioNext(1);renderPhone();return true}
 if(a==='rprev'){radioNext(-1);renderPhone();return true}
 if(a==='roff'){radioSet(-1);renderPhone();return true}
 if(a==='rvol'){RADIO.vol=clamp(Math.round((RADIO.vol+(v==='+'?.1:-.1))*10)/10,0,1);radioSave();renderPhone();return true}
 if(a==='rear'){RADIO.ear=!RADIO.ear;radioSave();renderPhone();return true}
 if(a==='rq'){const [k,...rest]=v.split('=');radioFind({[k]:rest.join('=')});return true}
 if(a==='rfind'){const q=($('#rsearch').value||'').trim();if(q)radioFind({name:q});return true}
 if(a==='rplay'||a==='radd'){const r=RQ.res[+v];if(!RADIO.saved.some(x=>x.u===r.u))RADIO.saved.push(r);radioSave();if(a==='rplay'){radioSet(stations().findIndex(s=>s.id==='rb-'+r.u))}else toast('Saved '+esc(r.n));renderPhone();return true}
 if(a==='rdel'){const s=stations()[+v];RADIO.saved=RADIO.saved.filter(x=>'rb-'+x.u!==s.id);if(RADIO.i>=stations().length)RADIO.i=0;radioSave();renderPhone();return true}
 return false;
}
document.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'){if(e.key==='Enter'&&e.target.id==='rsearch'){const q=e.target.value.trim();if(q)radioFind({name:q})}return}if(!W)return;if(e.code==='Period'||e.code==='KeyN'){radioNext(1)}else if(e.code==='Comma'){radioNext(-1)}});

document.addEventListener('click',e=>{if(!e.target.closest('#radioBtn'))return;audioInit();if(AC)radioBus();if(RS.st&&RS.st.kind==='live'&&RS.a&&(RS.live==='tap'||RS.a.paused)&&RS.live!=='down'){RS.a.play().then(()=>{RS.live='on';radioBanner(true)}).catch(()=>{});return}radioNext(1)});
window.__r={RS,RADIO,stations,radioNext,get RB(){return RB},radioLevel};

/* ================= GFX 2: post-processing, surface detail, people, trees ================= */
/* Quality tiers. 0 Low: no shadows or post. 1 High: shadows, bloom, color grade, SMAA. 2 Ultra: adds ambient occlusion and sharper shadows. */
const POST={on:false,composer:null,gtao:null,bloom:null,grade:null,smaa:null};
const GRADE={uniforms:{tDiffuse:{value:null},con:{value:1.08},sat:{value:1.06},vig:{value:.32},tone:{value:1},grain:{value:.018},time:{value:0},night:{value:0}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float con,sat,vig,tone,grain,time,night;varying vec2 vUv;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
  c=(c-.5)*con+.5;
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(l),c,sat);
  vec3 sh=mix(vec3(-.012,.0,.022),vec3(-.03,-.01,.05),night),hi=mix(vec3(.025,.012,-.018),vec3(.02,.01,-.02),night);
  c+=mix(sh,hi,smoothstep(.15,.85,l))*tone;
  vec2 d=vUv-.5;c*=1.-vig*smoothstep(.15,.75,length(d*vec2(1.25,1.)));
  c+=(h(vUv*vec2(1931.,1013.)+time)-.5)*grain;
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`};
function buildPost(){
 const w=innerWidth,h=innerHeight;
 const comp=new EffectComposer(renderer);
 comp.addPass(new RenderPass(scene,camera));
 const gt=new GTAOPass(scene,camera,w,h);gt.output=GTAOPass.OUTPUT.Default;gt.blendIntensity=1;
 gt.updateGtaoMaterial({radius:.75,distanceExponent:1.2,thickness:1,scale:1,samples:12,distanceFallOff:1});
 gt.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:5,rings:2,samples:12});
 comp.addPass(gt);
 const bl=new UnrealBloomPass(new THREE.Vector2(w,h),.32,.55,.92);comp.addPass(bl);
 comp.addPass(new OutputPass());
 const gr=new ShaderPass(GRADE);comp.addPass(gr);
 const sm=new SMAAPass(w*renderer.getPixelRatio(),h*renderer.getPixelRatio());comp.addPass(sm);
 Object.assign(POST,{composer:comp,gtao:gt,bloom:bl,grade:gr,smaa:sm});
}
function postResize(){if(!POST.composer)return;POST.composer.setPixelRatio(renderer.getPixelRatio());POST.composer.setSize(innerWidth,innerHeight)}
addEventListener('resize',postResize);
function renderFrame(night){
 if(!POST.on){renderer.render(scene,camera);return}
 const g=POST.grade.uniforms;g.time.value=(performance.now()%10000)/1000;g.night.value=night;g.vig.value=.28+.18*night;g.sat.value=1.06-.1*night;
 POST.bloom.strength=.28+.55*night;POST.bloom.threshold=night>.4?.75:.95;POST.bloom.radius=.55;
 if(typeof GD!=='undefined'&&GD.on){const b=GD.b[0];POST.bloom.strength=.6+b*.3;POST.bloom.threshold=.5;POST.bloom.radius=.6;g.sat.value=1.18;g.vig.value=.42;g.con.value=1.1}else g.con.value=1.08;
 POST.composer.render();
}
/* frame-rate watch: if the game runs slow for a few seconds, step the quality down once */
const FPSW={t:0,n:0,done:false};
function fpsWatch(dt){
 if(FPSW.done||!W||GFX.q===0||window.__FPSOFF)return;FPSW.t+=dt;FPSW.n++;
 if(FPSW.t>6){const fps=FPSW.n/FPSW.t;FPSW.t=0;FPSW.n=0;if(fps<26){GFX.q--;applyGfx();toast(`Graphics set to ${GFX_NAMES[GFX.q]} so it runs smoother. Change it in Settings.`);if(GFX.q===0)FPSW.done=true}else FPSW.done=true}
}
const GFX_NAMES=['Low','High','Ultra'];

/* ---------- normal maps drawn from height maps ---------- */
function heightCanvas(size,draw){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');draw(x,size);return c}
function normalTex(hc,str){
 const s=hc.width,d=hc.getContext('2d').getImageData(0,0,s,s).data,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d'),o=x.createImageData(s,s),od=o.data;
 const H=(i,j)=>d[((((j%s)+s)%s)*s+(((i%s)+s)%s))*4]/255;
 for(let j=0;j<s;j++)for(let i=0;i<s;i++){let nx=(H(i-1,j)-H(i+1,j))*str,ny=(H(i,j+1)-H(i,j-1))*str,nz=1;const l=Math.hypot(nx,ny,nz);const k=(j*s+i)*4;od[k]=(nx/l*.5+.5)*255;od[k+1]=(ny/l*.5+.5)*255;od[k+2]=(nz/l*.5+.5)*255;od[k+3]=255}
 x.putImageData(o,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;
}
function blurNoise(x,s,count,rmin,rmax,a0,a1){for(let i=0;i<count;i++){const r=rmin+Math.random()*(rmax-rmin);x.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${a0+Math.random()*(a1-a0)})`;const px=Math.random()*s,py=Math.random()*s;for(const ox of [-s,0,s])for(const oy of [-s,0,s]){x.beginPath();x.arc(px+ox,py+oy,r,0,7);x.fill()}}}
function texFromCanvas(c,srgb){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
(function upgradeSurfaces(){
 // asphalt: richer color, aggregate bumps, cracks, glossy patches that read as damp spots at night
 const S=512,cracks=[];for(let i=0;i<7;i++){let x=Math.random()*S,y=Math.random()*S;const p=[[x,y]];for(let k=0;k<9;k++){x+=rnd(-26,26);y+=rnd(-26,26);p.push([x,y])}cracks.push(p)}
 const stroke=(x,p)=>{x.beginPath();x.moveTo(p[0][0],p[0][1]);p.forEach(q=>x.lineTo(q[0],q[1]));x.stroke()};
 const col=heightCanvas(S,(x,s)=>{x.fillStyle='#57585b';x.fillRect(0,0,s,s);blurNoise(x,s,900,6,40,.015,.05);const id=x.getImageData(0,0,s,s),d=id.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*30;d[i]+=n;d[i+1]+=n;d[i+2]+=n*1.05}x.putImageData(id,0,0);
  for(let i=0;i<14;i++){x.fillStyle='rgba(15,14,12,.12)';x.beginPath();x.ellipse(Math.random()*s,Math.random()*s,rnd(10,40),rnd(6,20),Math.random()*3,0,7);x.fill()}
  x.strokeStyle='rgba(10,10,10,.28)';x.lineWidth=1.1;cracks.forEach(p=>stroke(x,p))});
 const hgt=heightCanvas(S,(x,s)=>{x.fillStyle='#808080';x.fillRect(0,0,s,s);const id=x.getImageData(0,0,s,s),d=id.data;for(let i=0;i<d.length;i+=4){const n=Math.random()<.35?(Math.random()*90):(Math.random()-.5)*20;d[i]+=n;d[i+1]+=n;d[i+2]+=n}x.putImageData(id,0,0);x.strokeStyle='#505050';x.lineWidth=1.5;cracks.forEach(p=>stroke(x,p))});
 const rough=heightCanvas(S,(x,s)=>{x.fillStyle='#ececec';x.fillRect(0,0,s,s);for(let i=0;i<10;i++){const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(120,120,120,.85)');g.addColorStop(1,'rgba(120,120,120,0)');x.save();x.translate(Math.random()*s,Math.random()*s);x.scale(rnd(30,80),rnd(18,40));x.fillStyle=g;x.beginPath();x.arc(0,0,1,0,7);x.fill();x.restore()}});
 const rep=TX.asphalt.repeat.clone();
 M.asphalt.map=texFromCanvas(col,true);M.asphalt.normalMap=normalTex(hgt,2.2);M.asphalt.roughnessMap=texFromCanvas(rough);M.asphalt.roughness=1;M.asphalt.normalScale.set(.7,.7);M.asphalt.envMapIntensity=.35;M.asphalt.color.set('#e2ded6');
 [M.asphalt.map,M.asphalt.normalMap,M.asphalt.roughnessMap].forEach(t=>t.repeat.copy(rep));M.asphalt.needsUpdate=true;
 // sidewalk: slabs with grooves and worn edges
 const sc=heightCanvas(S,(x,s)=>{x.fillStyle='#a6a39c';x.fillRect(0,0,s,s);for(let a=0;a<4;a++)for(let b=0;b<4;b++){const v=rnd(-10,10);x.fillStyle=`rgb(${166+v},${163+v},${156+v})`;x.fillRect(a*128+2,b*128+2,124,124)}blurNoise(x,s,500,3,24,.02,.06);const id=x.getImageData(0,0,s,s),d=id.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*18;d[i]+=n;d[i+1]+=n;d[i+2]+=n}x.putImageData(id,0,0);x.fillStyle='rgba(40,38,34,.45)';for(let i=0;i<=s;i+=128){x.fillRect(i-1.5,0,3,s);x.fillRect(0,i-1.5,s,3)}});
 const sh=heightCanvas(S,(x,s)=>{x.fillStyle='#909090';x.fillRect(0,0,s,s);blurNoise(x,s,600,2,10,.05,.12);x.fillStyle='#202020';for(let i=0;i<=s;i+=128){x.fillRect(i-2,0,4,s);x.fillRect(0,i-2,s,4)}});
 const srep=TX.side.repeat.clone().multiplyScalar(.5);
 M.side.map=texFromCanvas(sc,true);M.side.normalMap=normalTex(sh,3);M.side.map.repeat.copy(srep);M.side.normalMap.repeat.copy(srep);M.side.roughness=.88;M.side.needsUpdate=true;
 // grass: clumpy bump
 const gh=heightCanvas(256,(x,s)=>{x.fillStyle='#808080';x.fillRect(0,0,s,s);blurNoise(x,s,1400,1,4,.15,.4)});
 M.grass.normalMap=normalTex(gh,4);M.grass.color.set('#b9c29a');M.grass.normalMap.repeat.copy(TX.grass.repeat);M.grass.needsUpdate=true;
 // facades: recessed windows, sills, floor bands. Same layout as the window color texture.
 const fh=heightCanvas(256,(x)=>{x.fillStyle='#b0b0b0';x.fillRect(0,0,256,256);blurNoise(x,256,300,1,5,.03,.08);
  for(let ty=0;ty<4;ty++){x.fillStyle='#8a8a8a';x.fillRect(0,ty*64+58,256,5);for(let tx=0;tx<4;tx++)for(let k=0;k<2;k++){const X=tx*64+8+k*28,Y=ty*64+14;x.fillStyle='#d8d8d8';x.fillRect(X-3,Y-3,26,40);x.fillStyle='#303030';x.fillRect(X,Y,20,34);x.fillStyle='#f0f0f0';x.fillRect(X-2,Y+34,24,4);x.fillStyle='#585858';x.fillRect(X+9,Y,2,34)}}});
 const fn=normalTex(fh,5);FACADES.forEach(m=>{m.normalMap=fn;m.normalScale.set(1,1);m.needsUpdate=true});
 // glass at street level: slightly glossier and reflective
 })();
/* wet-looking roads after dark: lower the roughness so street lights reflect */
function surfaceTime(night){glassTime(night);cloudFrame(night);M.asphalt.roughness=1-.38*night;M.side.roughness=.88-.2*night}

/* ---------- trees: layered, lumpy canopies with color variation ---------- */
const LEAFM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0});
const BARKM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0});
const LEAF_BASE=['#3f6236','#4a6e3c','#56783f','#3a5a33','#5f7f45'];
function blob(r,seed){const g=new THREE.IcosahedronGeometry(r,1),p=g.attributes.position,n=g.attributes.normal,v=new THREE.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const u=v.clone().normalize();const k=1+.22*Math.sin(u.x*5.1+seed)*Math.sin(u.y*4.3+seed*1.7)*Math.sin(u.z*5.7+seed*.6)+.1*Math.sin(u.x*11+u.z*9+seed);v.copy(u).multiplyScalar(r*k);p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,u.x,u.y,u.z)}
 return g}
function shadeLeaves(g,base){prep(g);const c=new THREE.Color(base),p=g.attributes.position,a=new Float32Array(p.count*3);let y0=1e9,y1=-1e9;for(let i=0;i<p.count;i++){y0=Math.min(y0,p.getY(i));y1=Math.max(y1,p.getY(i))}
 for(let i=0;i<p.count;i++){const t=(p.getY(i)-y0)/(y1-y0||1),j=.9+Math.random()*.16,s=(.55+.55*t)*j;a[i*3]=c.r*s*(1+.05*t);a[i*3+1]=c.g*s;a[i*3+2]=c.b*s*(1-.08*t)}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
function tree(x,z,s=1){
 const base=pick(LEAF_BASE),bark='#4e3d2c';
 const trunk=new THREE.CylinderGeometry(.14*s,.3*s,3.6*s,9,3);{const p=trunk.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)+Math.sin(y*1.3)*.06*s)}}
 bGeo(BARKM,colorize(trunk,bark),x,1.8*s,z);
 for(let b=0;b<3;b++){const a=Math.random()*6.28,br=new THREE.CylinderGeometry(.05*s,.1*s,1.6*s,6);br.translate(0,.8*s,0);br.rotateZ(.75);br.rotateY(a);bGeo(BARKM,colorize(br,bark),x,(2.6+b*.35)*s,z)}
 const n=rnd(10,13),H=3.9*s;
 for(let k=0;k<n;k++){const a=k/n*6.28*2.3+Math.random(),rr=(k<2?Math.random()*.4:(.8+Math.random()*.9))*s,r=(k<2?1.5:.75+Math.random()*.5)*s,y=H+(k<2?.6*s+k*.5*s:Math.random()*1.8*s-.3*s);
  bGeo(LEAFM,shadeLeaves(blob(r,Math.random()*10),base),x+Math.cos(a)*rr,y,z+Math.sin(a)*rr)}
 col(x-.4,z-.4,x+.4,z+.4);
}
/* grass tufts for the park */
function grassField(cx,cz,size,count){
 const blade=[];for(let b=0;b<6;b++){const a=b/6*Math.PI+Math.random()*.4,h=.2+Math.random()*.16,w=.035,lean=(Math.random()-.5)*.25;const c=Math.cos(a),s=Math.sin(a);
  blade.push(-c*w,0,-s*w, c*w,0,s*w, lean*c+(Math.random()-.5)*.04,h,lean*s)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(blade,3));
 const col=[];for(let i=0;i<blade.length/3;i++){const top=blade[i*3+1]>0;col.push(...(top?[.16,.27,.07]:[.035,.07,.02]))}g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 const nrm=[];for(let i=0;i<blade.length/3;i++)nrm.push(0,1,0);g.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));
 const m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide}),count);
 const o=new THREE.Object3D();for(let i=0;i<count;i++){o.position.set(cx+(Math.random()-.5)*size,.24,cz+(Math.random()-.5)*size);o.rotation.y=Math.random()*6.28;const k=.7+Math.random()*.8;o.scale.set(k,k*(.8+Math.random()*.6),k);o.updateMatrix();m.setMatrixAt(i,o.matrix)}
 m.receiveShadow=true;m.frustumCulled=true;m.computeBoundingSphere();scene.add(m);
}

/* ---------- people: jointed limbs, real proportions, faces ---------- */
const LATHE_CACHE={};
function lathe(key,pts,seg=20){return LATHE_CACHE[key]||(LATHE_CACHE[key]=new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg))}
const SHIRT_PTS=[[.0,1.55],[.06,1.545],[.13,1.505],[.19,1.45],[.192,1.38],[.178,1.28],[.158,1.16],[.152,1.06],[.162,.98],[.0,.975]];
const PANTS_PTS=[[.0,1.07],[.15,1.065],[.162,1.0],[.168,.93],[.15,.86],[.0,.85]];
function shade(c,k){const o=new THREE.Color(c);o.multiplyScalar(k);return '#'+o.getHexString()}
function person(look,opt={}){
 const g=new THREE.Group(),skin=look.skin,shirt=look.shirt||'#1d1e22',pants=opt.pants||'#26272d',hair=look.hair,dark='#17171b',lip=shade(skin,.78);
 const D=.64; // chest depth relative to width
 const core=[
  part(lathe('shirt',SHIRT_PTS),shirt,0,0,0,1,1,D),
  part(lathe('pants',PANTS_PTS),pants,0,0,0,1,1,D*1.05),
  part(CYL,dark,0,1.035,0,.158,.035,.158*D*1.06), // belt
  part(new THREE.TorusGeometry(.06,.014,6,16),shirt,0,1.535,.0,1,1,.9,Math.PI/2), // collar
  part(SPH,shirt,-.19,1.43,0,.078,.072,.078),part(SPH,shirt,.19,1.43,0,.078,.072,.078), // shoulders
  part(CYL,skin,0,1.58,0,.052,.1,.05),
  // head
  part(SPH,skin,0,1.68,0,.096,.118,.106),
  part(SPH,skin,0,1.62,.02,.078,.06,.082), // jaw
  part(cap(.016,.03),skin,0,1.665,.103,1,1,1,.35), // nose
  part(SPH,'#f1eee8',-.035,1.688,.088,.017,.012,.01),part(SPH,'#f1eee8',.035,1.688,.088,.017,.012,.01),
  part(SPH,'#2a2420',-.035,1.688,.096,.008,.009,.004),part(SPH,'#2a2420',.035,1.688,.096,.008,.009,.004),
  part(BOXU,hair,-.037,1.71,.097,.036,.008,.01,0,0,.08),part(BOXU,hair,.037,1.71,.097,.036,.008,.01,0,0,-.08),
  part(BOXU,lip,0,1.62,.1,.034,.007,.008),
  part(SPH,skin,-.097,1.675,-.005,.014,.032,.022),part(SPH,skin,.097,1.675,-.005,.014,.032,.022),
 ];
 const s=look.style;
 if(s===0)core.push(part(HAIRCAP,hair,0,1.69,-.01,.104,.118,.114));
 else if(s===1)core.push(part(HAIRCAP,hair,0,1.69,-.012,.108,.124,.118),part(cap(.075,.16),hair,0,1.58,-.07,1.35,1,.7));
 else if(s===2){const cc=opt.cap||'#3b3f4a';core.push(part(HAIRCAP,hair,0,1.68,-.01,.102,.11,.11),part(HAIRCAP,cc,0,1.71,0,.108,.1,.116),part(CYL,cc,0,1.722,.1,.09,.008,.07))}
 else core.push(part(HAIRCAP,hair,0,1.69,-.006,.1,.115,.11));
 if(opt.headset)core.push(part(new THREE.TorusGeometry(.115,.01,6,20,Math.PI),dark,0,1.685,0),part(CYL,dark,-.108,1.67,0,.038,.03,.038,0,0,Math.PI/2),part(CYL,dark,.108,1.67,0,.038,.03,.038,0,0,Math.PI/2),part(cap(.006,.1),dark,-.085,1.625,.07,1,1,1,1.1));
 if(opt.lanyard)core.push(part(BOXU,ACC,-.045,1.4,.112,.018,.2,.006,0,0,.25),part(BOXU,ACC,.045,1.4,.112,.018,.2,.006,0,0,-.25),part(BOXU,'#ece8df',0,1.27,.118,.07,.095,.008));
 const body=vmesh(core);g.add(body);
 const joint=(parent,x,y)=>{const p=new THREE.Group();p.position.set(x,y,0);parent.add(p);return p};
 const leg=x=>{const hip=joint(g,x,.93);hip.add(vmesh([part(cap(.074,.3),pants,0,-.21,0)]));const knee=joint(hip,0,-.44);
  knee.add(vmesh([part(cap(.062,.3),pants,0,-.2,0),part(roundedBox(.105,.075,.255,.03,1),dark,0,-.445,.045),part(BOXU,'#d9d6cf',0,-.478,.045,.1,.012,.25)]));return [hip,knee]};
 const arm=x=>{const sh=joint(g,x,1.43);sh.add(vmesh([part(cap(.056,.2),shirt,0,-.14,0)]));const el=joint(sh,0,-.29);
  el.add(vmesh([part(cap(.043,.19),skin,0,-.12,0),part(SPH,skin,0,-.29,.005,.042,.058,.024),part(cap(.013,.035),skin,x<0?.035:-.035,-.27,.02,1,1,1,0,0,x<0?-.6:.6)]));return [sh,el]};
 const [hipL,kneeL]=leg(-.088),[hipR,kneeR]=leg(.088),[shL,elL]=arm(-.215),[shR,elR]=arm(.215);
 const sh=new THREE.Mesh(SHG,SHADOW);sh.position.y=.04;sh.visible=!GFX.high;g.add(sh);BLOBS.push(sh);
 scene.add(g);const Pm={g,body,hipL,hipR,shL,shR,kneeL,kneeR,elL,elR,ph:Math.random()*6,br:Math.random()*6,look,opt,who:opt.who||'',noUpgrade:!!opt.keep,performer:!!opt.performer};
 if(!Pm.noUpgrade){PPL.all.push(Pm);if(PPL.ready)pplUpgrade(Pm)}return Pm;
}
function animP(Pm,spd,dt,carry,work){
 if(Pm.sk){pplAnim(Pm,spd,dt,carry,work);return}
 Pm.ph+=spd*dt*3.4;Pm.br+=dt*1.6;
 const amp=Math.min(.62,spd*.24),a=Math.sin(Pm.ph)*amp,c=Math.cos(Pm.ph);
 Pm.hipL.rotation.x=a;Pm.hipR.rotation.x=-a;
 if(Pm.kneeL){Pm.kneeL.rotation.x=Math.max(0,-c)*amp*1.6+.04;Pm.kneeR.rotation.x=Math.max(0,c)*amp*1.6+.04}
 if(carry){Pm.shL.rotation.x=Pm.shR.rotation.x=-1.15;if(Pm.elL){Pm.elL.rotation.x=Pm.elR.rotation.x=-.35}}
 else if(work){const w=Math.sin(performance.now()/180)*.3;Pm.shL.rotation.x=-.8+w;Pm.shR.rotation.x=-.6-w;if(Pm.elL){Pm.elL.rotation.x=-.7;Pm.elR.rotation.x=-.8}}
 else{Pm.shL.rotation.x=-a*.85;Pm.shR.rotation.x=a*.85;if(Pm.elL){Pm.elL.rotation.x=-.18-Math.max(0,a)*.5;Pm.elR.rotation.x=-.18-Math.max(0,-a)*.5}}
 if(Pm.shL){Pm.shL.rotation.z=-.06;Pm.shR.rotation.z=.06}
 const bob=Math.abs(Math.sin(Pm.ph))*.028*Math.min(1,spd),breath=Math.sin(Pm.br)*.004*(spd<.2?1:0);
 Pm.body.position.y=bob+breath;Pm.body.rotation.y=Math.sin(Pm.ph)*.06*Math.min(1,spd);
 [Pm.hipL,Pm.hipR].forEach(h=>h.position.y=.93+bob);[Pm.shL,Pm.shR].forEach(s=>s.position.y=1.43+bob+breath);
}

/* ---------- storefront glass: mullions, doors and a glimpse of a lit interior ---------- */
(function storefronts(){
 if(!M.glass)return;
 const c=heightCanvas(512,(x,s)=>{const g=x.createLinearGradient(0,0,0,s);g.addColorStop(0,'#1c2530');g.addColorStop(1,'#2e3a44');x.fillStyle=g;x.fillRect(0,0,s,s);
  for(let i=0;i<6;i++){x.fillStyle=`rgba(${rnd(150,230)},${rnd(130,200)},${rnd(90,150)},.18)`;x.fillRect(rnd(0,s-120),rnd(s*.35,s*.7),rnd(60,140),rnd(40,120))}
  x.fillStyle='rgba(255,236,200,.08)';x.fillRect(0,s*.08,s,s*.1);
  x.fillStyle='#2a2b2f';x.fillRect(0,0,s,22);x.fillRect(0,s-26,s,26);for(let i=0;i<=s;i+=128){x.fillRect(i-5,0,10,s)}
  x.fillStyle='rgba(255,255,255,.07)';for(let i=0;i<4;i++){x.beginPath();x.moveTo(i*128+20,22);x.lineTo(i*128+70,22);x.lineTo(i*128+20,s*.6);x.fill()}});
 const t=texFromCanvas(c,true);t.repeat.set(8,1);
 const e=heightCanvas(256,(x,s)=>{x.fillStyle='#000';x.fillRect(0,0,s,s);for(let i=0;i<5;i++){x.fillStyle=`rgba(255,${rnd(200,235)},${rnd(150,190)},${.3+Math.random()*.5})`;x.fillRect(rnd(0,s-60),rnd(s*.25,s*.6),rnd(30,70),rnd(30,80))}x.fillStyle='#000';for(let i=0;i<=s;i+=64)x.fillRect(i-3,0,6,s)});
 const et=texFromCanvas(e,true);et.repeat.set(8,1);
 Object.assign(M.glass,{map:t,color:new THREE.Color(0xffffff),emissive:new THREE.Color(0xffd9a8),emissiveMap:et,emissiveIntensity:.25,roughness:.12,metalness:.1,envMapIntensity:1});M.glass.needsUpdate=true;
})();
function glassTime(night){if(M.glass)M.glass.emissiveIntensity=.2+1.6*night}

/* ---------- moving clouds ---------- */
const CLOUDU={sunDir:SKYU.sunDir,sunCol:SKYU.sunCol,t:{value:0},day:{value:1},hor:SKYU.hor,cover:{value:.48}};
const CLOUDS=new THREE.Mesh(new THREE.SphereGeometry(1400,48,24,0,Math.PI*2,0,Math.PI*.5),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,fog:false,uniforms:CLOUDU,
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 sunDir,sunCol,hor;uniform float t,day,cover;varying vec3 vP;
 float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
 float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
 void main(){if(vP.y<.02)discard;vec2 uv=vP.xz/(vP.y+.12)*1.6;uv+=vec2(t*.012,t*.004);
  float d=fbm(uv),c=smoothstep(cover,cover+.28,d);float shade=fbm(uv+normalize(sunDir.xz)*.08);
  float lit=clamp(1.-(shade-d)*4.,.45,1.15);
  vec3 col=mix(vec3(.62,.66,.74),vec3(1.),lit*.85)*mix(vec3(.12,.14,.2),sunCol,day);
  col=mix(col,hor,smoothstep(.35,.0,vP.y)*.7);
  float a=c*smoothstep(.02,.18,vP.y)*.92;gl_FragColor=vec4(col,a);}`}));
CLOUDS.renderOrder=-9;CLOUDS.frustumCulled=false;scene.add(CLOUDS);
function cloudFrame(night){CLOUDS.position.copy(camera.position);CLOUDU.t.value=performance.now()/1000+(W?W.clock*4:0)*0;CLOUDU.day.value=1-night*.85}

/* ================= REAL PEOPLE: skinned Mixamo characters =================
   models/hd (1024 textures) on Ultra, models/sd (512) otherwise. models/anims.glb holds the shared clips.
   Every person() starts as the built-in figure; once the models load, each one is upgraded in place,
   so the game still works offline or if a model fails to load.
*/
const PPL={ready:false,failed:false,tpl:{},clips:{},all:[],chars:['ch31','remy','ch08','ch21','ch22','ch33'],crew:['ch31','remy','ch08','ch21','ch22'],prog:0};
const PPL_FILES=['ch31','remy','ch08','ch21','ch22','ch33','medea'];
function pplFixName(n){return n.replace(/^mixamorig\d+/,'mixamorig')}
const PPL_LOAD=(async()=>{
 try{
  const L=new GLTFLoader(),tier=GFX.q>=2?'hd':'sd';let MF=null;try{const r=await fetch('models/manifest.json');if(r.ok)MF=await r.json()}catch(e){}
  const url=k=>MF&&MF[k]?MF[k]:'models/'+(k==='anims'?'anims':k)+'.glb';let done=0;const tick=()=>{PPL.prog=++done/(PPL_FILES.length+1);const el=$('#loading .bar i');if(el)el.style.width=Math.round(PPL.prog*100)+'%'};
  const an=L.loadAsync(url('anims')).then(g=>{tick();g.animations.forEach(c=>{c.tracks=c.tracks.filter(t=>!(/^mixamorigHips(_\d+)?\.position$/.test(t.name)));c.tracks.forEach(t=>{t.name=pplFixName(t.name.replace(/_\d+(?=\.)/,''))});PPL.clips[c.name]=c})});
  const chars=PPL_FILES.map(f=>L.loadAsync(url(tier+'/'+f)).then(g=>{tick();const o=g.scene;o.traverse(n=>{n.name=pplFixName(n.name);if(n.isMesh){n.castShadow=true;n.receiveShadow=true;const m=n.material;if(m){m.envMapIntensity=.8;m.roughnessMap=null;m.metalnessMap=null;m.metalness=0;m.roughness=.68;m.needsUpdate=true;if(m.transparent){m.alphaTest=.35;m.transparent=false;m.depthWrite=true}}}});
   const b=new THREE.Box3().setFromObject(o);PPL.tpl[f]={o,k:1.78/(b.max.y-b.min.y)}}));
  await Promise.all([an,...chars]);PPL.ready=true;PPL.all.forEach(pplUpgrade);
 }catch(e){console.warn('People models did not load, using built-in figures',e);PPL.failed=true}
})();
const PPL_F=new Set(['Mara','Dee','Priya','Tasha','Luz','Bea','Ivy','June','Wren','Rosa','Dana']),PPL_M=new Set(['Hector','Cole','Mike','Omar','Theo','Nico','Rafa','Gus','Dante','Coach']);
function pplPick(look,opt,name){
 if(look&&look.char&&PPL.tpl[look.char])return look.char;
 const first=(name||'').split(' ')[0],fem=PPL_F.has(first)?1:PPL_M.has(first)?0:-1;
 if(opt&&opt.client&&fem!==1)return 'ch33';
 const s=JSON.stringify(look||{})+(opt&&opt.headset?'h':'');let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;
 let L=opt&&opt.headset?PPL.crew:PPL.chars;if(fem===1)L=['ch21','ch22'];else if(fem===0)L=L.filter(c=>!['ch21','ch22'].includes(c));return L[Math.abs(h)%L.length];
}
const _ws=new THREE.Vector3();
function pplUpgrade(Pm){
 if(!PPL.ready||Pm.sk||Pm.noUpgrade)return;
 const name=Pm.char||pplPick(Pm.look,Pm.opt,Pm.who),T=PPL.tpl[name];if(!T)return;
 Pm.char=name;
 // hide the built-in figure, keep its blob shadow
 Pm.g.children.forEach(c=>{if(!BLOBS.includes(c))c.visible=false});
 const sk=skClone(T.o);sk.scale.setScalar(T.k);Pm.g.add(sk);Pm.sk=sk;
 Pm.mixer=new THREE.AnimationMixer(sk);Pm.act={};Pm.cur=null;
 Pm.work=pick(['talk','talk2','talk3','phone']);
 // headset and lanyard ride on the real bones
 const bone=n=>sk.getObjectByName(n);
 if(Pm.opt&&(Pm.opt.headset||Pm.opt.lanyard)){
  sk.updateMatrixWorld(true);
  const fit=(acc,b)=>{b.add(acc);b.getWorldScale(_ws);acc.scale.setScalar(Pm.g.scale.x/_ws.x)};
  const dark=PPL_MAT.dark;
  if(Pm.opt.headset){const h=bone('mixamorigHead');if(h){const hs=new THREE.Group();const band=new THREE.Mesh(PPL_GEO.band,dark);band.position.y=.13;hs.add(band);
   for(const s of [-1,1]){const cup=new THREE.Mesh(PPL_GEO.cup,dark);cup.rotation.z=Math.PI/2;cup.position.set(s*.085,.085,.005);hs.add(cup)}
   const boom=new THREE.Mesh(PPL_GEO.boom,dark);boom.position.set(-.07,.04,.06);boom.rotation.set(1.25,0,.35);hs.add(boom);fit(hs,h)}}
  if(Pm.opt.lanyard){const c=bone('mixamorigSpine2');if(c){const ly=new THREE.Group();for(const s of [-1,1]){const st=new THREE.Mesh(PPL_GEO.strap,PPL_MAT.gold);st.position.set(s*.045,.05,.15);st.rotation.z=s*.3;st.rotation.x=-.1;ly.add(st)}
   const badge=new THREE.Mesh(PPL_GEO.badge,PPL_MAT.card);badge.position.set(0,-.07,.165);ly.add(badge);fit(ly,c)}}
 }
 pplPlay(Pm,'idle',0);Pm.mixer.update(.01);
}
const PPL_MAT={dark:new THREE.MeshStandardMaterial({color:'#17171a',roughness:.45,metalness:.2}),gold:new THREE.MeshStandardMaterial({color:'#c99a3c',roughness:.6}),card:new THREE.MeshStandardMaterial({color:'#efece6',roughness:.7})};
const PPL_GEO={band:new THREE.TorusGeometry(.095,.008,8,24,Math.PI),cup:new THREE.CylinderGeometry(.038,.038,.028,20),boom:new THREE.CapsuleGeometry(.005,.1,4,8),strap:new THREE.BoxGeometry(.016,.2,.004),badge:new THREE.BoxGeometry(.065,.09,.006)};
function pplPlay(Pm,name,fade=.25,ts=1){
 const clip=PPL.clips[name]||PPL.clips.idle;if(!clip)return;
 let a=Pm.act[name];if(!a){a=Pm.act[name]=Pm.mixer.clipAction(clip);}
 a.timeScale=ts;
 if(Pm.cur===a)return;
 a.reset().play();if(Pm.cur&&fade>0)Pm.cur.crossFadeTo(a,fade,false);else if(Pm.cur)Pm.cur.stop();
 Pm.cur=a;
}
/* chooses the clip from what the person is doing */
function pplAnim(Pm,spd,dt,carry,work){
 let name,ts=1;
 if(carry){if(spd>.25){name='boxWalk';ts=clamp(spd/2.6,.45,1.4)}else name='boxIdle'}
 else if(spd>.25){name='walk';ts=clamp(spd/1.45,.55,2.3)}
 else if(work){name=Pm.performer?'rally':Pm.work}
 else name=Pm.cheer?'clap':'idle';
 pplPlay(Pm,name,.25,ts);if(Pm.cur)Pm.cur.timeScale=ts;
 // far away people update less often
 Pm.acc=(Pm.acc||0)+dt;const d=camera.position.distanceToSquared(Pm.g.position);const every=d>3600?.1:d>900?.05:0;
 if(Pm.acc>=every){Pm.mixer.update(Pm.acc);Pm.acc=0}
}
function pplSetChar(Pm,name){if(!PPL.ready||!PPL.tpl[name]||Pm.char===name)return;if(Pm.sk){Pm.g.remove(Pm.sk);Pm.sk=null;Pm.mixer=null}Pm.char=name;pplUpgrade(Pm)}

/* ================= BROADCAST CAMERAS + PRODUCTION SWITCHER =================
   Real 3D cameras placed around the venue. The director job opens a control-room console:
   a multiviewer (program, preview and every camera, all rendered live) and a switcher panel
   with program and preview buses, CUT, AUTO and a T-bar. The camera op job looks through
   one of these cameras with pan, tilt and zoom.
*/
const BC={cams:[],on:false,mode:null,pgm:0,pvw:1,t:0,auto:0,rate:1,hold:0,dsk:true,rects:null,perf:.5,takes:0,lastVal:0,opCam:0,zoom:1};
const BC_DEFS={
 stadium:[
  {n:'HIGH WIDE',kind:'wide',pos:[384,16.8,337.4],fov:40,lag:.9,mix:.55},
  {n:'TIGHT ISO',kind:'tight',pos:[375,16.8,337.4],fov:8,lag:3.2,mix:1},
  {n:'SIDELINE',kind:'hand',pos:[384,1.7,407.5],fov:34,lag:2.2,mix:1,dolly:1},
  {n:'CROWD',kind:'crowd',pos:[384,2.4,372],fov:44,lag:.6,look:[384,4.6,344]},
 ],
 theater:[
  {n:'WIDE',kind:'wide',pos:[145.4,3.9,440.4],fov:30,lag:.8,mix:.3,center:[144,2.3,409]},
  {n:'TIGHT',kind:'tight',pos:[142.6,3.9,440.4],fov:9,lag:3.4,mix:1},
  {n:'HANDHELD SL',kind:'hand',pos:[129,2.7,413.5],fov:38,lag:2.2,mix:1},
  {n:'AUDIENCE',kind:'crowd',pos:[144,3.6,416],fov:50,lag:.6,look:[144,1.2,438]},
 ],
};
function bcSubject(out){
 if(G.gig.venue==='stadium'){const b=W.ball||{x:384,z:384};return out.set(b.x,1.1,b.z)}
 const p=PERFORMER.g.position;return out.set(p.x,p.y+1.55,p.z);
}
function bcSetup(){
 const v=G.gig.venue==='stadium'?'stadium':'theater',defs=BC_DEFS[v],n=clamp(G.gig.cams,2,4);
 BC.cams=defs.slice(0,n).map((d,i)=>{const c=new THREE.PerspectiveCamera(d.fov,16/9,.3,1500);c.position.set(...d.pos);const aim=d.look?new THREE.Vector3(...d.look):d.center?new THREE.Vector3(...d.center):new THREE.Vector3(VEN[v].center[0],1,VEN[v].center[1]);if(!d.look&&!d.center){bcSubject(aim)}c.lookAt(aim);
  return {...d,i,cam:c,aim,base:new THREE.Vector3(...d.pos),shk:Math.random()*10,fov0:d.fov,val:0}});
 [CROWD_ST,CROWD_TH].forEach(c=>c&&c.traverse(n=>n.frustumCulled=false));
 if(v==='theater'&&!BC.wash){const w=new THREE.SpotLight(0xffe2c0,900,60,.32,.5,1.6);w.position.set(144,10,432);w.target.position.set(144,1.5,410.5);scene.add(w,w.target);const w2=new THREE.SpotLight(0xa8c4ff,260,50,.5,.7,1.6);w2.position.set(144,9,398);w2.target.position.set(144,1,412);scene.add(w2,w2.target);BC.wash=[w,w2]}
 if(BC.wash)BC.wash.forEach(l=>l.visible=v==='theater');
 BC.pgm=0;BC.pvw=Math.min(1,BC.cams.length-1);BC.t=0;BC.auto=0;BC.hold=0;BC.perf=.5;BC.takes=0;BC.lastTake=0;Object.assign(CALL,{st:'wait',cam:-1,t:0,next:2.5,score:.6,fb:'',fbT:0,n:0,hits:0});
}
const _s=new THREE.Vector3(),_v=new THREE.Vector3(),_c=new THREE.Vector3();
function bcUpdate(dt){
 if(!BC.cams.length)return;
 bcSubject(_s);const tt=performance.now()/1000,moment=W.jump>0;
 BC.cams.forEach(c=>{
  if(c.i===BC.opCam&&BC.mode==='op'){bcOperator(c,dt);}
  else{
   if(c.look)_v.set(...c.look);else if(c.center){_c.set(...c.center);_v.copy(_c).lerp(_s,c.mix)}else{_c.set(_s.x,1,_s.z);_v.copy(_c).lerp(_s,c.mix);if(c.kind==='wide')_v.set(_v.x*.55+VEN[G.gig.venue].center[0]*.45,2,_v.z*.4+VEN[G.gig.venue].center[1]*.6)}
   c.aim.lerp(_v,Math.min(1,dt*c.lag));
   if(c.dolly){c.cam.position.x+=(clamp(_s.x,342,426)-c.cam.position.x)*Math.min(1,dt*.9)}
   if(c.kind==='tight'){const d=c.cam.position.distanceTo(_s);const want=2*Math.atan((G.gig.venue==='stadium'?4:1.35)/d)*180/Math.PI;c.cam.fov+=(want-c.cam.fov)*Math.min(1,dt*.8);c.cam.updateProjectionMatrix()}
  }
  const hand=c.kind==='hand'?1:c.kind==='tight'?.25:.08;
  c.cam.lookAt(c.aim.x+Math.sin(tt*1.7+c.shk)*.05*hand+Math.sin(tt*5.3+c.shk)*.015*hand,c.aim.y+Math.sin(tt*2.1+c.shk*2)*.04*hand,c.aim.z);
  if(c.kind==='hand'){c.cam.position.y=c.base.y+Math.sin(tt*3.1+c.shk)*.02}
  c.val=bcShotValue(c,moment);
 });
}
function bcShotValue(c,moment){
 _v.copy(_s).project(c.cam);const inF=_v.z<1&&Math.abs(_v.x)<.92&&Math.abs(_v.y)<.92,cen=1-Math.min(1,Math.hypot(_v.x,_v.y*1.3));
 if(c.kind==='crowd')return moment?1:.32;
 if(!inF)return .05;
 if(c.kind==='wide')return (moment?.55:.82)+.1*cen;
 if(c.kind==='tight')return .55+.45*cen+(moment?.1:0);
 return .5+.42*cen+(moment?.08:0);
}
function bcPgmValue(){
 const src=i=>i<0?0:BC.cams[i]?BC.cams[i].val:0;
 let v=BC.t>0?src(BC.pgm)*(1-BC.t)+src(BC.pvw)*BC.t:src(BC.pgm);
 if(BC.pgm<0&&BC.t===0)v=0;
 const h=BC.hold;if(h<1.2)v*=.7+.25*(h/1.2);else if(h>9)v*=Math.max(.5,1-(h-9)*.035);
 v*=BC.dsk?1.04:.96;
 return clamp(v,0,1);
}
function bcTake(auto){
 if(BC.auto>0)return;
 if(BC.pvw===BC.pgm&&!auto)return;
 if(auto){if(BC.auto>0)return;BC.auto=BC.rate;BC.t=0.0001;return}
 const a=BC.pgm;BC.pgm=BC.pvw;BC.pvw=a;BC.t=0;BC.hold=0;BC.takes++;beep(1200,.02,.02);
}
function bcTick(dt){
 BC.hold+=dt;
 if(BC.auto>0){BC.auto-=dt;BC.t=clamp(1-BC.auto/BC.rate,0,1);if(BC.auto<=0){const a=BC.pgm;BC.pgm=BC.pvw;BC.pvw=a;BC.t=0;BC.hold=0;BC.takes++;bcTbarSync(true)}}
 const v=bcPgmValue();BC.perf+=(v-BC.perf)*Math.min(1,dt*1.2);bcCalls(dt);W.jobPerf=BC.mode==='dir'?BC.perf*.45+CALL.score*.55:BC.perf;BC.lastVal=v;
}

/* ---------- rendering several cameras into one canvas ---------- */
const BCRT={a:null,b:null,quad:null,qs:null,qc:new THREE.OrthographicCamera(-1,1,1,-1,0,1)};
function bcRT(w,h){
 const mk=()=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:4});
 if(!BCRT.a||BCRT.a.width!==w||BCRT.a.height!==h){BCRT.a&&BCRT.a.dispose();BCRT.b&&BCRT.b.dispose();BCRT.a=mk();BCRT.b=mk()}
 if(!BCRT.quad){BCRT.qs=new THREE.Scene();BCRT.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{a:{value:null},b:{value:null},t:{value:0}},depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D a,b;uniform float t;varying vec2 vUv;void main(){gl_FragColor=mix(texture2D(a,vUv),texture2D(b,vUv),t);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));BCRT.qs.add(BCRT.quad)}
}
const BARS=(()=>{const c=document.createElement('canvas');c.width=320;c.height=180;const x=c.getContext('2d');['#c0c0c0','#c0c000','#00c0c0','#00c000','#c000c0','#c00000','#0000c0'].forEach((k,i)=>{x.fillStyle=k;x.fillRect(i*320/7,0,320/7+1,130)});['#0000c0','#111','#c000c0','#111','#00c0c0','#111','#c0c0c0'].forEach((k,i)=>{x.fillStyle=k;x.fillRect(i*320/7,130,320/7+1,14)});x.fillStyle='#00214c';x.fillRect(0,144,57,36);x.fillStyle='#fff';x.fillRect(57,144,57,36);x.fillStyle='#32006a';x.fillRect(114,144,57,36);x.fillStyle='#131313';x.fillRect(171,144,149,36);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const BARS_SCENE=(()=>{const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:BARS,toneMapped:false})));return s})();
function bcRects(){
 const pr=renderer.getPixelRatio(),H=gl.clientHeight,out={};
 document.querySelectorAll('[data-vp]').forEach(el=>{const r=el.getBoundingClientRect();out[el.dataset.vp]={x:r.left,y:H-r.bottom,w:r.width*pr,h:r.height*pr,cw:r.width,ch:r.height}});
 return out;
}
function bcSource(i,r,toRT){
 if(i===-2){renderer.render(BARS_SCENE,BCRT.qc);return}
 if(i<0||!BC.cams[i]){return} // black
 const c=BC.cams[i].cam;c.aspect=r.w/r.h;c.updateProjectionMatrix();renderer.render(scene,c);
}
function bcRender(){
 const R=BC.rects||(BC.rects=bcRects());
 const prevAuto=renderer.autoClear;renderer.autoClear=false;
 renderer.setScissorTest(false);renderer.setRenderTarget(null);renderer.setClearColor(0x050506,1);renderer.clear();
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 renderer.setScissorTest(true);
 const vp=r=>{renderer.setViewport(r.x,r.y,r.cw,r.ch);renderer.setScissor(r.x,r.y,r.cw,r.ch)};
 for(const k in R){
  const r=R[k];if(r.w<4||r.h<4)continue;
  if(k==='pgm'&&BC.t>0&&BC.mode==='dir'){
   const w=Math.max(16,Math.round(r.w)),h=Math.max(16,Math.round(r.h));bcRT(w,h);
   renderer.setScissorTest(false);
   [[BC.pgm,BCRT.a],[BC.pvw,BCRT.b]].forEach(([i,rt])=>{renderer.setRenderTarget(rt);renderer.setViewport(0,0,w,h);renderer.setClearColor(0,1);renderer.clear();if(i>=0&&BC.cams[i]){const c=BC.cams[i].cam;c.aspect=w/h;c.updateProjectionMatrix();renderer.render(scene,c)}});
   renderer.setRenderTarget(null);renderer.setScissorTest(true);vp(r);renderer.clear();
   const u=BCRT.quad.material.uniforms;u.a.value=BCRT.a.texture;u.b.value=BCRT.b.texture;u.t.value=BC.t;renderer.render(BCRT.qs,BCRT.qc);continue;
  }
  vp(r);renderer.setClearColor(0x000000,1);renderer.clear();
  const src=k==='pgm'?BC.pgm:k==='pvw'?BC.pvw:k==='op'?BC.opCam:+k.slice(3);
  bcSource(src,r);
 }
 renderer.setScissorTest(false);renderer.setViewport(0,0,gl.clientWidth,gl.clientHeight);renderer.autoClear=prevAuto;renderer.shadowMap.autoUpdate=true;
}
addEventListener('resize',()=>{BC.rects=null});

/* ---------- director console ---------- */
function bcBtn(lbl,attr,cls=''){return `<button class="sw ${cls}" ${attr}>${lbl}</button>`}
function bcSrcName(i){return i===-1?'BLACK':i===-2?'BARS':BC.cams[i]?`CAM ${i+1}`:''}
function openSwitcher(exit){
 bcSetup();BC.mode='dir';BC.on=true;document.body.classList.add('bcon');
 const cams=BC.cams,srcs=cams.map((c,i)=>i).concat([-2,-1]);
 const tiles=cams.map((c,i)=>`<div class="mv tile" data-t="${i}"><div class="hole" data-vp="cam${i}"></div><span class="cbadge"></span><div class="umd"><i class="tl"></i><b>CAM ${i+1}</b><span>${c.n}</span><em class="vu"><u></u><u></u></em></div></div>`).join('');
 const row=(bus)=>srcs.map(i=>bcBtn(i===-1?'BLK':i===-2?'BARS':String(i+1),`data-bus="${bus}" data-src="${i}"`)).join('');
 $('#overlay').hidden=false;$('#overlay').classList.add('console');
 $('#overlay').innerHTML=`<div class="cr">
  <div class="crtop"><span class="onair">● ON AIR</span><b id="crgig">${esc(G.gig.n)}</b><span id="ccall" class="ccall"></span><span id="crmsg" class="crmsg"></span><span id="crtc" class="tc"></span></div>
  <div class="mvwall">
   <div class="mv big"><div class="hole" data-vp="pvw"></div><div class="umd pv"><i class="tl"></i><b>PREVIEW</b><span id="pvwn"></span></div></div>
   <div class="mv big"><div class="hole" data-vp="pgm"></div><div id="bug" class="bug"></div><div id="cfb" class="cfb"></div><div class="umd pg"><i class="tl"></i><b>PROGRAM</b><span id="pgmn"></span></div></div>
   <div class="tiles">${tiles}</div>
  </div>
  <div class="panel">
   <div class="buses"><div class="bus"><label>PGM</label>${row('pgm')}</div><div class="bus"><label>PVW</label>${row('pvw')}</div>
    <div class="keys"><span class="small muted" id="crhint">${TOUCH?'Follow the calls: on READY tap that camera, on TAKE hit CUT or AUTO':'Follow the calls: on READY press the number to preview it, on TAKE hit Space to cut or Enter to dissolve'}</span></div></div>
   <div class="trans">${bcBtn(G.gig.venue==='stadium'?'DSK<br><small>score bug</small>':'DSK<br><small>title</small>','id="dsk"','dsk')}${bcBtn('RATE<br><small id="rate">1.0s</small>','id="ratebtn"')}</div>
   <div class="trans">${bcBtn('CUT','id="cut"','cut')}${bcBtn('AUTO','id="auto"','auto')}</div>
   <div class="tbarw"><input id="tbar" type="range" min="0" max="1000" value="0" aria-label="T-bar"></div>
   <div class="qual"><label>SHOW</label><div class="qbar"><i id="qfill"></i></div><span id="qtxt"></span><div class="crbtns"><button id="mgr">Radio (R)</button><button id="mgx">Leave (Q)</button></div></div>
  </div></div>`;
 $('#mgx').onclick=()=>OV.exit();$('#mgr').onclick=()=>radioMenu();
 $('#overlay').onclick=e=>{const b=e.target.closest('[data-bus]');if(b){const i=+b.dataset.src;if(b.dataset.bus==='pvw')BC.pvw=i;else{BC.pgm=i;BC.hold=0;BC.t=0;BC.auto=0;BC.takes++}bcUI();return}
  const t=e.target.closest('.tile');if(t){BC.pvw=+t.dataset.t;bcUI();return}
  if(e.target.id==='cut')bcTake(false);else if(e.target.closest('#auto'))bcTake(true);else if(e.target.closest('#dsk'))BC.dsk=!BC.dsk;else if(e.target.closest('#ratebtn')){BC.rate=BC.rate===1?.5:BC.rate===.5?2:1;$('#rate').textContent=BC.rate.toFixed(1)+'s'}
  bcUI()};
 const tb=$('#tbar');tb.oninput=()=>{const v=tb.value/1000;if(BC.auto>0)return;const t=BC.tbarFlip?1-v:v;BC.t=t;if(t>=.999||t<=.001){if(t>=.999){const a=BC.pgm;BC.pgm=BC.pvw;BC.pvw=a;BC.t=0;BC.hold=0;BC.takes++;BC.tbarFlip=!BC.tbarFlip}else BC.t=0}bcUI()};
 BC.tbarFlip=false;BC.rects=null;
 const keyh=e=>{if(!BC.on||BC.mode!=='dir')return;const d=/^Digit([1-9])$/.exec(e.code);
  if(d){const i=+d[1]-1;if(i<BC.cams.length){if(e.shiftKey){BC.pgm=i;BC.hold=0;BC.t=0;BC.takes++}else BC.pvw=i;bcUI()}e.preventDefault();e.stopPropagation();return}
  if(e.code==='Space'){bcTake(false);bcUI();e.preventDefault();e.stopPropagation()}
  else if(e.code==='Enter'||e.code==='NumpadEnter'){bcTake(true);e.preventDefault();e.stopPropagation()}};
 addEventListener('keydown',keyh,true);
 let uiT=0;
 OV={live:true,console:true,exit:()=>{removeEventListener('keydown',keyh,true);bcClose();exit()},update(ms){const dt=ms/1000;bcUpdate(dt);bcTick(dt);uiT+=dt;if(uiT>.12){uiT=0;bcUI()}}};
 bcUI();
}
function bcTbarSync(){const tb=$('#tbar');if(!tb)return;BC.tbarFlip=!BC.tbarFlip;}
function bcClose(){document.body.classList.remove('bcon');BC.on=false;BC.mode=null;$('#overlay').classList.remove('console');BC.rects=null}
function bcUI(){
 if(!$('#crtc'))return;
 $('#crtc').textContent=bcTC();
 $('#pgmn').textContent=bcSrcName(BC.pgm)+(BC.cams[BC.pgm]?' · '+BC.cams[BC.pgm].n:'');$('#pvwn').textContent=bcSrcName(BC.pvw)+(BC.cams[BC.pvw]?' · '+BC.cams[BC.pvw].n:'');
 document.querySelectorAll('.tile').forEach(t=>{const i=+t.dataset.t;t.classList.toggle('callready',CALL.st==='ready'&&CALL.cam===i);t.classList.toggle('calltake',CALL.st==='take'&&CALL.cam===i);const cb=t.querySelector('.cbadge');if(cb)cb.textContent=CALL.cam===i&&CALL.st!=='wait'?(CALL.st==='take'?'TAKE':'READY'):'';t.classList.toggle('onpgm',i===BC.pgm||(BC.t>0&&i===BC.pvw));t.classList.toggle('onpvw',i===BC.pvw&&!(BC.t>0));
  t.querySelectorAll('.vu u').forEach((u,k)=>u.style.height=(20+Math.random()*60*(W.jump>0?1.3:1))+'%')});
 document.querySelectorAll('[data-bus]').forEach(b=>{const i=+b.dataset.src;b.classList.toggle('lit',b.dataset.bus==='pgm'?i===BC.pgm:i===BC.pvw)});
 $('#cut').classList.toggle('lit',false);$('#auto').classList.toggle('lit',BC.auto>0);$('#dsk').classList.toggle('lit',BC.dsk);
 const sp=G.gig.venue==='stadium';$('#bug').hidden=!BC.dsk;if(BC.dsk){const s=W.score||[0,0];$('#bug').innerHTML=sp?`<span>HOME</span><b>${s[0]}</b><span>AWAY</span><b>${s[1]}</b><em>${Math.floor((W.showT||0)/60)+1}Q</em>`:`<span>LIVE</span><b>${esc(G.gig.n)}</b>`}
 const q=Math.round(W.q);$('#qfill').style.width=q+'%';$('#qtxt').textContent=q+(CALL.n?` · calls ${Math.round(CALL.score*100)}%`:'');
 $('#ccall').textContent=CALL.st==='wait'?'':(CALL.st==='take'?'TAKE ':'READY ')+(CALL.cam+1);$('#ccall').className='ccall '+CALL.st;
 const fb=$('#cfb');fb.textContent=CALL.fbT>0?CALL.fb:'';fb.className='cfb'+(CALL.fbT>0?' on':'')+(CALL.fbGood?' good':'');
 const open=W.problems.filter(p=>!p.solved&&!p.radioed),mo=W.jump>0;
 $('#crmsg').innerHTML=mo?'<b class="hot">BIG MOMENT · get the tight shot or the crowd</b>':open.length?`<b style="color:#d9a04a">${open.length} problem${open.length>1?'s':''}</b> · ${esc(open[0].def.t)} at ${STLABEL[open[0].st]}`:BC.hold>9?'Shot is getting long. Find the next one.':BC.lastVal<.3?'Program is off the action':'';
}

/* ---------- camera operator: look through the lens ---------- */
function openViewfinder(exit,camIndex){
 bcSetup();BC.mode='op';BC.on=true;document.body.classList.add('bcon');BC.opCam=clamp(camIndex||0,0,BC.cams.length-1);
 const c=BC.cams[BC.opCam];c.kind='tight';c.n='GAME CAMERA';c.cam.fov=18;c.cam.updateProjectionMatrix();BC.yaw=null;
 $('#overlay').hidden=false;$('#overlay').classList.add('console');
 $('#overlay').innerHTML=`<div class="vf"><div class="hole" data-vp="op"></div>
  <div class="vfui"><div class="vftop"><span class="tally" id="vftal">CAM ${BC.opCam+1}</span><span>${esc(c.n)}</span><span id="vfz"></span><span id="crtc" class="tc"></span></div>
  <div class="safe"></div><div class="cross"></div>
  <div class="vfbot"><span id="vfmsg" class="small"></span><span>${lensTools()} <button id="zin">Zoom in (Z)</button> <button id="zout">Zoom out (X)</button> <button id="mgr">Radio (R)</button> <button id="mgx">Leave (Q)</button></span></div></div></div>`;
 $('#mgx').onclick=()=>OV.exit();$('#mgr').onclick=()=>radioMenu();lensDetach();lensAttach($('#overlay .vf'),()=>BC.tal>0);LENS.host='bc';LENS.onAir.warn=()=>{if(!BC.warned){BC.warned=1;BC.perf=Math.max(0,BC.perf-.15);toast('Never wipe on air. Wait for your tally to go off.');setTimeout(()=>BC.warned=0,3000)}};lensWire($('#overlay'));BC.lensT=rnd(25,70);BC.lensDone=0;
 let zi=0;$('#zin').onpointerdown=()=>zi=-1;$('#zout').onpointerdown=()=>zi=1;addEventListener('pointerup',()=>zi=0);
 const hole=$('#overlay .hole');let drag=null;hole.onpointerdown=e=>{drag=[e.clientX,e.clientY]};addEventListener('pointermove',e=>{if(!drag)return;BC.dx=(BC.dx||0)+(e.clientX-drag[0]);BC.dy=(BC.dy||0)+(e.clientY-drag[1]);drag=[e.clientX,e.clientY]});addEventListener('pointerup',()=>drag=null);
 const keyh=e=>{if(BC.mode!=='op')return;if(e.code==='KeyZ')zi=-1;if(e.code==='KeyX')zi=1};const keyu=e=>{if(e.code==='KeyZ'||e.code==='KeyX')zi=0};
 addEventListener('keydown',keyh,true);addEventListener('keyup',keyu,true);
 let uiT=0;
 OV={live:true,console:true,exit:()=>{removeEventListener('keydown',keyh,true);removeEventListener('keyup',keyu,true);lensDetach();bcClose();exit()},update(ms){const dt=ms/1000;BC.zi=zi;bcUpdate(dt);
  lensFrame();BC.lensT-=dt;if(BC.lensT<0&&BC.lensDone<2){BC.lensDone++;BC.lensT=rnd(50,110);const kind=W.raining?'rain':G.gig&&G.gig.venue==='stadium'?pick(['smudge','dust','confetti']):pick(['smudge','dust']);lensDirty(kind);toast({rain:'Rain on your lens.',smudge:'Somebody bumped your lens. Fingerprint on the glass.',dust:'Dust on the front element.',confetti:'Confetti dust on your lens.'}[kind]+' Wait for your tally to go off, then clean it.');beep(520,.12)}
  const dirty=lensDirtyNow();const cc=BC.cams[BC.opCam],v=cc.val*(dirty?.6:1),sz=bcSize(cc);const good=!dirty&&v>.75&&sz>.12&&sz<.6;BC.perf+=((good?1:v*.6)-BC.perf)*Math.min(1,dt*.9);W.jobPerf=BC.perf;
  // director cuts to you sometimes: tally light
  BC.tal=(BC.tal||0)-dt;if(BC.tal<-rnd(6,12)){BC.tal=rnd(4,9)}
  uiT+=dt;if(uiT>.12){uiT=0;$('#crtc').textContent=bcTC();$('#vftal').classList.toggle('on',BC.tal>0);$('#vfz').textContent=Math.round(55/ cc.cam.fov*10)/10+'x';
   $('#vfmsg').innerHTML=(BC.tal>0?'<b class="hot">You are on program. Keep it steady.</b> ':'')+(dirty?(BC.tal>0?'Dirty lens. Hold until your tally goes off.':'Dirty lens. Clean it now while you are off air.'):v<.3?'Find the action. Drag, or use the arrow keys.':sz<.12?'Too wide. Zoom in.':sz>.6?'Too tight. Zoom out.':'Good framing.')}}};
}
function bcSize(c){const d=c.cam.position.distanceTo(_s);return (1.8/d)/(2*Math.tan(c.cam.fov*Math.PI/360))}
function bcOperator(c,dt){
 if(BC.yaw==null){const d=new THREE.Vector3();c.cam.getWorldDirection(d);BC.yaw=Math.atan2(d.x,d.z);BC.pit=Math.asin(d.y)}
 const sp=dt*(.25+c.cam.fov/60);
 BC.yaw+=((K.left?1:0)-(K.right?1:0))*sp-(BC.dx||0)*.0025*c.cam.fov/30;BC.pit+=((K.up?1:0)-(K.down?1:0))*sp*.7-(BC.dy||0)*.0025*c.cam.fov/30;BC.dx=BC.dy=0;BC.pit=clamp(BC.pit,-.7,.4);
 c.cam.fov=clamp(c.cam.fov*(1+(BC.zi||0)*dt*.9),3,55);c.cam.updateProjectionMatrix();
 c.aim.set(c.cam.position.x+Math.sin(BC.yaw)*Math.cos(BC.pit)*10,c.cam.position.y+Math.sin(BC.pit)*10,c.cam.position.z+Math.cos(BC.yaw)*Math.cos(BC.pit)*10);
}
window.__sj=()=>startJob();window.__BC=BC;

function bcTC(){const m=Math.floor(W.clock),h=Math.floor(m/60)%24,mm=m%60,ss=(W.secs||0)%60,fr=Math.floor(performance.now()/33.3667)%30;const p=n=>String(n).padStart(2,'0');return `${p(h)}:${p(mm)}:${p(ss)};${p(fr)}`}

/* ---------- called shots: the producer calls READY then TAKE, you follow ---------- */
const CALL={st:'wait',cam:-1,t:0,next:2.5,score:.6,fb:'',fbT:0,n:0,hits:0,len:1.6};
const NUMW=['one','two','three','four','five','six'];
function bcSay(t){if(muted||!window.speechSynthesis)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=1.3;u.pitch=.85;u.volume=.9;speechSynthesis.speak(u)}catch(e){}}
function bcNewCall(){
 const n=BC.cams.length;let best=-1,bv=-1;
 for(let i=0;i<n;i++){if(i===BC.pgm)continue;const c=BC.cams[i];let v=c.val+Math.random()*.35;if(W.jump>0&&(c.kind==='crowd'||c.kind==='tight'))v+=.8;if(v>bv){bv=v;best=i}}
 if(best<0)return;
 Object.assign(CALL,{st:'ready',cam:best,t:0,len:Math.max(.9,2-G.gig.diff*.25)+Math.random()*.6});
 bcSay('Ready '+NUMW[best]);
}
function bcFb(txt,val,good){CALL.fb=txt;CALL.fbT=1.3;CALL.fbGood=good;if(val!=null){CALL.score+=(val-CALL.score)*.35;CALL.n++;if(val>=.8)CALL.hits++}}
function bcOnTake(i){
 if(CALL.st==='take'){
  if(i===CALL.cam){const rt=CALL.t;if(rt<.7)bcFb('PERFECT',1,1);else if(rt<1.5)bcFb('GOOD',.82,1);else bcFb('LATE',.55,0);CALL.st='wait';CALL.next=rnd(30,55)/10}
  else bcFb('WRONG CAMERA',.1,0);
 }else if(CALL.st==='ready'){
  if(i===CALL.cam){bcFb('EARLY',.5,0);CALL.st='wait';CALL.next=rnd(30,50)/10}else bcFb('NOT CALLED',.35,0);
 }
}
function bcCalls(dt){
 if(BC.mode!=='dir')return;
 const tgt=BC.auto>0?BC.pvw:BC.pgm;if(tgt!==BC.lastTake){BC.lastTake=tgt;bcOnTake(tgt)}
 CALL.t+=dt;if(CALL.fbT>0)CALL.fbT-=dt;
 if(CALL.st==='wait'){CALL.next-=dt;if(CALL.next<=0||(W.jump>2.3&&CALL.next>.5))bcNewCall()}
 else if(CALL.st==='ready'&&CALL.t>=CALL.len){CALL.st='take';CALL.t=0;bcSay('Take '+NUMW[CALL.cam]);beep(1500,.06,.05)}
 else if(CALL.st==='take'&&CALL.t>2.8-G.gig.diff*.2){bcFb('MISSED',0,0);CALL.st='wait';CALL.next=rnd(15,30)/10}
}
window.__CALL=CALL;

/* ================= CRASHES: momentum, damage, consequences =================
   The truck (about 7,000 kg loaded) and traffic cars (about 1,450 kg) trade momentum through impulses.
   Hits dent the metal, throw sparks and glass, push cars into spins, and cost time and money.
   Money follows real numbers: a collision deductible (commonly $250 to $2,000, $1,000 here),
   at-fault premium surcharges of roughly 20 to 50 percent for 3 to 5 years, front-end repairs
   of $1,000 to $5,000+, and medium-duty tows priced as a hook fee plus a per-mile rate.
*/
const CR={mT:7000,mC:1450,fx:[],shards:null,shardN:0,smoke:[],lastEvt:0,claims:0};
const DEDUCT=1000,TOW_HOOK=250,TOW_MILE=5;
const _crN=new THREE.Vector3(),_crP=new THREE.Vector3();

/* --- sound: a thud, crumpled sheet metal, and glass when it is a real hit --- */
function crashSound(sev){
 if(!AC||muted)return;const t=AC.currentTime,v=Math.min(1,sev/9);
 const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(38,t+.25);g.gain.setValueAtTime(.55*v+.1,t);g.gain.exponentialRampToValueAtTime(.001,t+.4);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+.45);
 const nb=noiseBuf?noiseBuf():null;
 if(nb){const s=AC.createBufferSource();s.buffer=nb;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=900+600*v;f.Q.value=.7;const gg=AC.createGain();gg.gain.setValueAtTime(.5*v+.08,t);gg.gain.exponentialRampToValueAtTime(.001,t+.35+.3*v);s.connect(f).connect(gg).connect(AC.destination);s.start(t,Math.random());s.stop(t+.8)}
 for(let k=0;k<3;k++){const m=AC.createOscillator(),mg=AC.createGain();m.type='square';m.frequency.value=rnd(300,900);mg.gain.setValueAtTime(.05*v,t+k*.03);mg.gain.exponentialRampToValueAtTime(.0005,t+k*.03+.25);const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=m.frequency.value*2;m.connect(bp).connect(mg).connect(AC.destination);m.start(t+k*.03);m.stop(t+k*.03+.3)}
 if(sev>5&&nb){for(let k=0;k<7;k++){const s=AC.createBufferSource();s.buffer=nb;const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=5000;const gg=AC.createGain();const tt=t+.05+Math.random()*.4;gg.gain.setValueAtTime(.12,tt);gg.gain.exponentialRampToValueAtTime(.001,tt+.06);s.connect(f).connect(gg).connect(AC.destination);s.start(tt,Math.random());s.stop(tt+.08)}}
}

/* --- particles: sparks, glass, smoke --- */
const SPARKM=new THREE.PointsMaterial({color:0xffc070,size:.12,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
function sparks(pt,n,dir){
 const N=Math.min(60,n|0),pos=new Float32Array(N*3),vel=[];
 for(let i=0;i<N;i++){pos.set([pt.x,pt.y,pt.z],i*3);vel.push(new THREE.Vector3((Math.random()-.5)*6+dir.x*3,Math.random()*4+1,(Math.random()-.5)*6+dir.z*3))}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));const p=new THREE.Points(g,SPARKM.clone());p.frustumCulled=false;scene.add(p);CR.fx.push({kind:'spark',o:p,vel,t:0,life:.7});
}
const SHARDG=new THREE.BoxGeometry(.05,.012,.05),SHARDM=new THREE.MeshStandardMaterial({color:0xcfe6ee,roughness:.05,metalness:.2,transparent:true,opacity:.75,envMapIntensity:2});
function glass(pt,n,dir){
 if(!CR.shards){CR.shards=new THREE.InstancedMesh(SHARDG,SHARDM,400);CR.shards.frustumCulled=false;CR.shards.count=0;scene.add(CR.shards);CR.glass=[]}
 for(let i=0;i<n;i++){if(CR.glass.length>=400)CR.glass.shift();CR.glass.push({p:pt.clone(),v:new THREE.Vector3((Math.random()-.5)*5+dir.x*2,Math.random()*3+1,(Math.random()-.5)*5+dir.z*2),r:Math.random()*6,rest:false})}
}
const SMOKET=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
function smoke(pt,col=0x9a9a9a,size=1.2,life=1.6){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:SMOKET,color:col,transparent:true,opacity:.5,depthWrite:false}));m.position.copy(pt);m.scale.setScalar(size);scene.add(m);CR.fx.push({kind:'smoke',o:m,t:0,life,grow:size*1.6})}
const _crM4=new THREE.Matrix4(),_crQ=new THREE.Quaternion(),_crS=new THREE.Vector3(1,1,1),_crE=new THREE.Euler();
function crashFx(dt){
 for(let i=CR.fx.length-1;i>=0;i--){const f=CR.fx[i];f.t+=dt;const k=f.t/f.life;
  if(f.kind==='spark'){const a=f.o.geometry.attributes.position;f.vel.forEach((v,j)=>{v.y-=9.8*dt;a.setXYZ(j,a.getX(j)+v.x*dt,Math.max(.03,a.getY(j)+v.y*dt),a.getZ(j)+v.z*dt)});a.needsUpdate=true;f.o.material.opacity=1-k}
  else{f.o.position.y+=dt*.8;f.o.scale.setScalar(f.o.scale.x+dt*f.grow);f.o.material.opacity=.5*(1-k)}
  if(k>=1){scene.remove(f.o);f.o.geometry&&f.o.geometry!==SHARDG&&f.o.geometry.dispose&&f.kind==='spark'&&f.o.geometry.dispose();f.o.material.dispose();CR.fx.splice(i,1)}}
 if(CR.shards){let n=0;for(const s of CR.glass){if(!s.rest){s.v.y-=9.8*dt;s.p.addScaledVector(s.v,dt);s.r+=dt*8;if(s.p.y<.04){s.p.y=.04;s.v.multiplyScalar(.3);s.v.y*=-.3;if(s.v.lengthSq()<.05)s.rest=true}}
   _crE.set(s.r,s.r*.7,0);_crQ.setFromEuler(_crE);_crM4.compose(s.p,_crQ,_crS);CR.shards.setMatrixAt(n++,_crM4)}CR.shards.count=n;CR.shards.instanceMatrix.needsUpdate=true}
 // a damaged engine smokes
 if(TRUCK&&TRUCK.dmg>40&&Math.random()<dt*(TRUCK.dmg/30)){const [fx,fz]=fwd(TRUCK.yaw);smoke(_crP.set(TRUCK.x+fx*4.2,2.2,TRUCK.z+fz*4.2),TRUCK.dmg>75?0x3a3a3a:0xcfcfcf,.9,2.2)}
}

/* --- dents: push vertices near the hit inward, in the mesh's own space --- */
function dent(mesh,worldPt,worldDir,depth,radius){
 if(!mesh||!mesh.geometry)return;if(!mesh.userData.own){mesh.geometry=mesh.geometry.clone();mesh.userData.own=true}const g=mesh.geometry;
 if(!g.userData.orig){g.userData.orig=g.attributes.position.array.slice()}
 const inv=new THREE.Matrix4().copy(mesh.matrixWorld).invert();const lp=worldPt.clone().applyMatrix4(inv);
 const ld=worldDir.clone().transformDirection(inv).normalize();const a=g.attributes.position;const v=new THREE.Vector3();
 for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);const d=v.distanceTo(lp);if(d<radius){const k=(1-d/radius);v.addScaledVector(ld,depth*k*k*(.8+Math.random()*.4));a.setXYZ(i,v.x,v.y,v.z)}}
 a.needsUpdate=true;g.computeVertexNormals();
}
function undent(mesh){const g=mesh&&mesh.geometry;if(g&&g.userData.orig){g.attributes.position.array.set(g.userData.orig);g.attributes.position.needsUpdate=true;g.computeVertexNormals()}}

/* --- the truck against the world --- */
function truckShapes(T){const [fx,fz]=fwd(T.yaw);return [3.2,0,-3.2].map(o=>({x:T.x+fx*o,z:T.z+fz*o,r:1.35,o}))}
function carShapes(c){const y=c.g.rotation.y,fx=Math.sin(y),fz=Math.cos(y),p=c.g.position;return [1.25,-1.25].map(o=>({x:p.x+fx*o,z:p.z+fz*o,r:1.0}))}
function carVel(c){if(c.wreck)return [c.wreck.vx,c.wreck.vz];const y=c.g.rotation.y;return [Math.sin(y)*c.v,Math.cos(y)*c.v]}
function truckCollide(dt){
 const T=TRUCK;if(!T)return;if(!T.slide)T.slide=[0,0];
 const [fx,fz]=fwd(T.yaw);let vtx=fx*T.v+T.slide[0],vtz=fz*T.v+T.slide[1];
 for(const c of CARS){
  const dx=c.g.position.x-T.x,dz=c.g.position.z-T.z;if(dx*dx+dz*dz>64)continue;
  let best=null;for(const a of truckShapes(T))for(const b of carShapes(c)){const ex=b.x-a.x,ez=b.z-a.z,d=Math.hypot(ex,ez),ov=a.r+b.r-d;if(ov>0&&(!best||ov>best.ov))best={a,b,ov,nx:ex/(d||1),nz:ez/(d||1)}}
  if(!best)continue;
  const [cvx,cvz]=carVel(c);const vrel=(vtx-cvx)*best.nx+(vtz-cvz)*best.nz;
  // push apart, mostly the lighter car
  const sh=best.ov*CR.mT/(CR.mT+CR.mC);c.g.position.x+=best.nx*sh;c.g.position.z+=best.nz*sh;const st=best.ov-sh;T.x-=best.nx*st;T.z-=best.nz*st;
  if(vrel<=.2)continue;
  const e=.18,J=(1+e)*vrel/(1/CR.mT+1/CR.mC);
  vtx-=J/CR.mT*best.nx;vtz-=J/CR.mT*best.nz;
  const nvx=cvx+J/CR.mC*best.nx,nvz=cvz+J/CR.mC*best.nz;
  // off-center hits spin the car
  const cp={x:(best.a.x+best.b.x)/2,z:(best.a.z+best.b.z)/2},rx=cp.x-c.g.position.x,rz=cp.z-c.g.position.z;
  const spin=(rx*best.nz-rz*best.nx)*J/(CR.mC*2.4);
  if(!c.wreck)c.wreck={vx:0,vz:0,w:0,t:0,id:Math.random()};c.wreck.vx=nvx;c.wreck.vz=nvz;c.wreck.w=(c.wreck.w||0)-spin;c.wreck.t=0;c.v=0;
  impact(vrel,_crP.set(cp.x,.8,cp.z),_crN.set(best.nx,0,best.nz),c);
 }
 T.v=vtx*fx+vtz*fz;T.slide=[vtx-fx*T.v,vtz-fz*T.v];
}
function staticHit(sev,front){
 const T=TRUCK,[fx,fz]=fwd(T.yaw),s=front?1:-1;
 impact(sev,_crP.set(T.x+fx*4.5*s,1.2,T.z+fz*4.5*s),_crN.set(fx*s,0,fz*s),null);
}
function impact(sev,pt,n,car){
 const T=TRUCK,now=performance.now()/1000;
 crashSound(sev);CAM.shake=Math.min(1.2,.15+sev*.09);
 if(sev>1.2)sparks(pt,8+sev*5,n);
 if(sev>2.5)smoke(pt.clone().setY(.6),0x8f8a82,1.4,1.2);
 if(sev>4.5)glass(pt.clone().setY(1.1),Math.min(60,sev*6),n);
 // metal gives
 if(sev>1.5){const body=T.body||T.g.children[0];T.g.updateMatrixWorld(true);dent(body,pt.clone().setY(1.3),n.clone().negate(),Math.min(.45,sev*.035),1.6);
  if(car){car.g.updateMatrixWorld(true);dent(car.parts?car.parts.body:car.g.children[0],pt.clone().setY(.8),n,Math.min(.5,sev*.05),1.4);car.hits=(car.hits||0)+1;if(sev>4.5){if(car.parts)car.parts.glass.forEach(m=>m.visible=false);else if(car.g.children[1])car.g.children[1].visible=false}}}
 T.dmg=Math.min(100,(T.dmg||0)+sev*sev*.35);
 // consequences, at most once every few seconds
 if(now-CR.lastEvt<4)return;
 if(car&&sev>3){CR.lastEvt=now;crashEvent(sev,car)}
 else if(!car&&sev>4){CR.lastEvt=now;toast(`That hit something solid. Truck damage ${Math.round(T.dmg)}%.`)}
 if(T.dmg>=100&&!T.disabled){T.disabled=true;setTimeout(towTruck,1200)}
}
function crashEvent(sev,car){
 const mph=Math.round(sev*2.237),T=TRUCK;W.wrecks=(W.wrecks||0)+1;CR.claims++;
 const lost=sev>7?45:30;
 const rep=G.mode==='owner'?Math.min(3,Math.ceil(sev/4)):0;
 setTimeout(()=>{
  const lines=[{who:'Other driver',text:sev>7?`Are you kidding me? You came through at ${mph}!`:`Hey! You just backed into my car.`.replace('backed into',T.v>=0?'ran into':'backed into')},
   {who:'You',text:'Is everybody okay? Let me get my insurance card.'},
   {who:'Officer',text:`Nobody hurt. I'll write it up. You're at fault, so expect to hear from your insurance. About ${lost} minutes here.`}];
  if(G.mode==='owner')lines.push({who:'Insurance',text:`Claim opened. Your collision deductible is ${money(DEDUCT)}. At-fault claims usually raise commercial premiums 20 to 50 percent for 3 to 5 years.`});
  else lines.push({who:G.boss||'Rosa',text:'I just got a call about the truck. Slow down. The company eats the claim, but it goes on your record.'});
  say(lines,()=>{W.clock+=lost;if(G.mode==='owner'){G.cash-=DEDUCT;G.rep=Math.max(0,G.rep-rep);G.insSurcharge=(G.insSurcharge||0)+.25;W.dayCosts=(W.dayCosts||[]);W.dayCosts.push(['Collision deductible',DEDUCT])}else{G.rep=Math.max(0,(G.rep||0)-1)}hud(true);setTasks&&setTasks()});
 },700);
}
function towTruck(){
 const T=TRUCK;if(!T)return;const tgt=W.gps||{x:144,z:168,name:'the shop'};
 const miles=Math.max(1,Math.hypot(tgt.x-T.x,tgt.z-T.z)/1609*6),fee=Math.round(TOW_HOOK+TOW_MILE*miles);
 say([{who:'Dispatch',text:`Your truck is not drivable. A medium-duty wrecker is on the way. Hook fee ${money(TOW_HOOK)} plus ${money(TOW_MILE)} a mile.`},{who:'Tow driver',text:`Got you hooked. I'll drop it at ${tgt.name||'the venue'}. Roughly ${money(fee)}.`}],()=>{
  W.clock+=50;T.x=tgt.x+6;T.z=tgt.z+6;T.v=0;T.slide=[0,0];T.disabled=false;T.dmg=60;
  if(G.mode==='owner'){G.cash-=fee;(W.dayCosts=W.dayCosts||[]).push(['Tow, medium duty',fee])}
  hud(true);
 });
}
/* --- wrecked traffic cars slide, spin, then get cleared away --- */
function wreckUpdate(dt){
 for(const c of CARS){const w=c.wreck;if(!w)continue;w.t+=dt;
  const sp=Math.hypot(w.vx,w.vz);if(sp>0){const dec=Math.min(sp,7.5*dt);w.vx-=w.vx/sp*dec;w.vz-=w.vz/sp*dec}
  w.w*=Math.pow(.25,dt);
  const nx=c.g.position.x+w.vx*dt,nz=c.g.position.z+w.vz*dt;
  if(blocked(nx,nz,.9)){if(sp>3){impactCar(c,sp)}w.vx*=-.2;w.vz*=-.2}else{c.g.position.x=nx;c.g.position.z=nz}
  c.g.rotation.y+=w.w*dt;
  // hazard lights blink while it sits there
  const lt=c.parts?c.parts.lights:c.g.children[3];if(lt&&lt.material){if(!lt.userData.ownMat){lt.material=lt.material.clone();lt.userData.ownMat=true}if(lt.material.emissive){lt.material.emissive.setHex(0xffa020);lt.material.emissiveIntensity=(Math.floor(w.t*2)%2)?2:0}}
  if(w.t>25){const d=camera.position.distanceTo(c.g.position);if(d>70){c.wreck=null;undent(c.parts?c.parts.body:c.g.children[0]);if(c.parts){c.parts.glass.forEach(m=>m.visible=true);if(c.parts.lights&&c.parts.lights.material.emissive)c.parts.lights.material.emissiveIntensity=0}else if(c.g.children[1])c.g.children[1].visible=true;c.s=0;c.v=0}}
 }
}
function impactCar(c,sp){crashSound(sp*.6);sparks(_crP.copy(c.g.position).setY(.6),sp*3,_crN.set(0,0,0))}
/* pedestrians step out of the way of a moving truck */
function pedDodge(p,x,z){
 if(!TRUCK||!W.p.inTruck||Math.abs(TRUCK.v)<1.5){p.ox=(p.ox||0)*.95;p.oz=(p.oz||0)*.95;return}
 const dx=x-TRUCK.x,dz=z-TRUCK.z,d=Math.hypot(dx,dz);if(d<5){const [fx,fz]=fwd(TRUCK.yaw),side=Math.sign(dx*fz-dz*fx)||1;p.ox=(p.ox||0)+fz*side*.25;p.oz=(p.oz||0)-fx*side*.25;if(d<3.4&&Math.abs(TRUCK.v)>2){TRUCK.v*=.5;if(!p.yelled){p.yelled=1;toast('A pedestrian jumped out of the way. Watch the crosswalks.');setTimeout(()=>p.yelled=0,8000)}}}
}
function crashFrame(dt){crashFx(dt);wreckUpdate(dt)}
function truckRepair(){const T=TRUCK;if(!T)return;undent(T.body||T.g.children[0]);T.dmg=0;T.disabled=false}
function repairCost(d){return Math.round((d||0)/100*6500/50)*50}
window.__CR={CR,CARS:()=>CARS,T:()=>TRUCK};

/* ================= REAL VEHICLES =================
   Cars and the box truck by Daniel Zhabotinsky on Sketchfab, CC Attribution 4.0
   (Fairheaven LT '80, Fairheaven SW '84, Negotiator '80, Kiri '86, Shvan '92, Fairheaven LT '80 Cop Cruiser, LCT 3000 '95).
   Files are pre-centered, flattened and joined by material (models/veh). The built-in shapes stay as a fallback.
*/
const VEH={ready:false,tpl:{},list:['fairheaven','wagon','negotiator','kiri','shvan','fairheaven','negotiator','wagon','kiri','shvan','cop']};
const VEH_FILES=['truck','fairheaven','wagon','negotiator','kiri','shvan','cop'];
function vehPrep(o){
 o.updateMatrixWorld(true);const out=[];
 o.traverse(n=>{if(n.isMesh){const g=n.geometry.clone();g.applyMatrix4(n.matrixWorld);const m=n.material;m.envMapIntensity=1.1;if(m.transparent){m.depthWrite=false}out.push({g,m,name:(m.name||'')+'|'+(n.name||'')})}});
 return out;
}
function vehMerge(list){
 const groups=new Map();list.forEach(p=>{if(!groups.has(p.m))groups.set(p.m,[]);groups.get(p.m).push(p.g)});
 const meshes=[];
 for(const [m,gs] of groups){let vc=0,ic=0;gs.forEach(g=>{vc+=g.attributes.position.count;ic+=g.index?g.index.count:g.attributes.position.count});
  const pos=new Float32Array(vc*3),nor=new Float32Array(vc*3),uv=new Float32Array(vc*2),idx=new Uint32Array(ic);let vo=0,io=0;
  gs.forEach(g=>{const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;for(let i=0;i<P.count;i++){const j=vo+i;pos[j*3]=P.getX(i);pos[j*3+1]=P.getY(i);pos[j*3+2]=P.getZ(i);if(N){nor[j*3]=N.getX(i);nor[j*3+1]=N.getY(i);nor[j*3+2]=N.getZ(i)}if(U){uv[j*2]=U.getX(i);uv[j*2+1]=U.getY(i)}}
   if(g.index){for(let i=0;i<g.index.count;i++)idx[io+i]=g.index.getX(i)+vo;io+=g.index.count}else{for(let i=0;i<P.count;i++)idx[io+i]=vo+i;io+=P.count}vo+=P.count});
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(new THREE.BufferAttribute(idx,1));geo.computeBoundingSphere();
  const mesh=new THREE.Mesh(geo,m);mesh.castShadow=!m.transparent;mesh.receiveShadow=true;mesh.userData.body=/Bodymat|bodymat/.test(m.name||'');mesh.userData.glass=/Transperent|Transparent/.test(m.name||'');mesh.userData.lights=/Lights_and_Glass$/.test(m.name||'');meshes.push(mesh)}
 return meshes;
}
/* cars: front is +x in the files, the game drives toward +z */
function vehCarTemplate(gltf){const parts=vehPrep(gltf.scene);const g=new THREE.Group();vehMerge(parts).forEach(m=>{m.rotation.y=-Math.PI/2;g.add(m)});return g}
/* the truck: keep the cab, stretch only the cargo box to a 26-foot class length (about 8.9 m overall) */
function vehTruckTemplate(gltf){
 const parts=vehPrep(gltf.scene);const bb=new THREE.Box3();parts.forEach(p=>{p.g.computeBoundingBox();bb.union(p.g.boundingBox)});
 const Xf=bb.max.x,Xr=bb.min.x,Lc=Xf-2.15,target=8.9,k=(target-(Xf-Lc))/(Lc-Xr);
 const map=x=>x>=Lc?x:Lc+(x-Lc)*k;
 parts.forEach(p=>{const b=p.g.boundingBox,len=b.max.x-b.min.x,P=p.g.attributes.position;
  if(len<1.3){const cx=(b.max.x+b.min.x)/2,dx=map(cx)-cx;p.g.translate(dx,0,0)}
  else{for(let i=0;i<P.count;i++)P.setX(i,map(P.getX(i)));P.needsUpdate=true}});
 const meshes=vehMerge(parts);
 // measure the cargo box for the company graphics and the roll door
 let zMax=0,y0=9,y1=0;const rearX=map(Xr);
 meshes.filter(m=>m.userData.body).forEach(m=>{const P=m.geometry.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i);if(x<Lc-.5&&x>rearX+.2){zMax=Math.max(zMax,Math.abs(P.getZ(i)));y0=Math.min(y0,P.getY(i));y1=Math.max(y1,P.getY(i))}}});
 const g=new THREE.Group();meshes.forEach(m=>{m.rotation.y=-Math.PI/2;g.add(m)});
 return {g,front:Xf,rear:rearX,cab:Lc,box:{w:zMax,y0:Math.max(y0,.9),y1}};
}
const VEH_LOAD=(async()=>{
 try{
  const L=new GLTFLoader();let MF=null;try{const r=await fetch('models/manifest.json');if(r.ok)MF=await r.json()}catch(e){}
  const url=k=>MF&&MF['veh/'+k]?MF['veh/'+k]:'models/veh/'+k+'.glb';
  const got=await Promise.all(VEH_FILES.map(f=>L.loadAsync(url(f)).then(g=>[f,g])));
  got.forEach(([f,g])=>{VEH.tpl[f]=f==='truck'?vehTruckTemplate(g):vehCarTemplate(g)});
  VEH.ready=true;CARS.forEach(vehSwapCar);if(TRUCK)vehSwapTruck(TRUCK);
 }catch(e){console.warn('Vehicle models did not load, using built-in shapes',e)}
})();
function vehSwapCar(c,i){
 if(!VEH.ready||c.real)return;const name=VEH.list[(i==null?CARS.indexOf(c):i)%VEH.list.length],T=VEH.tpl[name];if(!T)return;
 c.g.children.forEach(ch=>{if(!BLOBS.includes(ch))ch.visible=false});
 const v=T.clone(true);c.g.add(v);c.real=v;c.model=name;
 c.parts={body:v.children.find(m=>m.userData.body),glass:v.children.filter(m=>m.userData.glass),lights:v.children.find(m=>m.userData.lights)};
}
function vehSwapTruck(T){
 if(!VEH.ready||T.real)return;const R=VEH.tpl.truck;if(!R)return;
 const v=R.g.clone(true);
 // place it so the front bumper sits where the old one did
 v.position.z=4.5-R.front;T.g.add(v);T.real=v;
 const keep=new Set([T.door,T.ramp,T.head,T.head.target]);
 T.g.children.forEach(ch=>{if(ch!==v&&!keep.has(ch)&&!BLOBS.includes(ch)&&!(ch.material&&ch.material===T.side))ch.visible=false});
 // company graphics on the box sides
 const B=R.box,boxLen=(R.cab-.45)-R.rear,zc=v.position.z+(R.rear+R.cab-.45)/2,yc=(B.y0+B.y1)/2;
 T.g.children.forEach(ch=>{if(ch.material===T.side){ch.position.set(Math.sign(ch.position.x)*(B.w+.012),yc,zc);ch.scale.set(boxLen*.88/6.3,(B.y1-B.y0)*.72/2.4,1)}});
 // roll door over the rear opening
 const rz=v.position.z+R.rear;T.door.position.set(0,B.y0-.05,rz-.04);T.door.scale.set(B.w*2*.92/2.4,(B.y1-B.y0)*.95/3.2,1);
 T.body=v.children.find(m=>m.userData.body);T.glassMeshes=v.children.filter(m=>m.userData.glass);
}
/* ================= SKETCHFAB PROPS =================
   Real street furniture and broadcast camera rigs (CC BY 4.0, credits in phone Settings).
   city.glb: mast arm signal, hydrants, trash cans, dumpster (VR.Space)
   lamps.glb: street light (kmb_jr)   cam.glb: studio camera on tripod (GeniusPilot2016)
   Procedural poles stay as the fallback and are hidden once the models arrive.
*/
const PROPS={ready:false,rigs:[],sig:null};
const CREDITS=[
 ["LCT 3000 '95","Daniel Zhabotinsky","lct-3000-95-low-poly-model-663a0953c038434a918cb85725c88ffa"],
 ["Fairheaven LT '80","Daniel Zhabotinsky","fairheaven-lt-80-low-poly-model-e2678da920cc4be68dbc193727919ffb"],
 ["Fairheaven SW '84","Daniel Zhabotinsky","fairheaven-sw-84-low-poly-model-aa0becb6e854422596cac6b21bf79787"],
 ["Negotiator '80","Daniel Zhabotinsky","negotiator-80-low-poly-model-892b2684fb37442299bfad9222cf331c"],
 ["Kiri '86","Daniel Zhabotinsky","kiri-86-low-poly-model-5c17c582ef9549798f694b660feea42a"],
 ["Shvan '92","Daniel Zhabotinsky","shvan-92-low-poly-model-09d718c9cf72401b8534d265a06a803f"],
 ["Fairheaven LT '80 Cop Cruiser","Daniel Zhabotinsky","fairheaven-lt-80-cop-cruiser-low-poly-model-61766c1e6e1e4b2b803c174f33433a74"],
 ["Street and City Props Dumpster Traffic Light","VR.Space (posted by spookyghostboo)","street-and-city-props-dumpster-traffic-light-27a6775c51e44bfda8e1ac8725eb3e9e"],
 ["Various Low-Poly Street Lights","KMB3D","various-low-poly-street-lights-1173b0c4d9b0400bbeaafbee0e94ca59"],
 ["Studio Camera","GeniusPilot2016","studio-camera-5f1bcd2fdb3c41668a868357054f7203"],
];
function creditsHTML(){return '<h3>Credits</h3><p class="small muted">3D models from Sketchfab under CC BY 4.0. Models were resized, retextured or merged for the game.</p>'+CREDITS.map(([t,a,u])=>`<div class="it small"><a href="https://sketchfab.com/3d-models/${u}" target="_blank" rel="noopener" style="color:#e0b45c">${t}</a> by ${a}</div>`).join('')+'<p class="small muted">Characters and animations: Adobe Mixamo. License: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" style="color:#e0b45c">CC BY 4.0</a></p>'}
function propGeo(mesh,base,minY,sc){mesh.updateMatrixWorld(true);const g=mesh.geometry.clone();g.applyMatrix4(mesh.matrixWorld);g.translate(-base[0],-minY,-base[1]);g.scale(sc,sc,sc);g.computeBoundingSphere();return g}
function propMat(m){m=m.clone();if(m.metalnessMap)m.metalnessMap=null;m.metalness=Math.min(m.metalness,.25);m.roughness=Math.max(.5,m.roughness);m.envMapIntensity=1;return m}
const _pm=new THREE.Matrix4(),_pq=new THREE.Quaternion(),_pv=new THREE.Vector3(),_ps=new THREE.Vector3(1,1,1),_pY=new THREE.Vector3(0,1,0);
/* Instances are culled by distance: only props near the player are drawn, so the GPU
   handles a few dozen poles instead of every one in the city (and their shadows). */
const PROP_SETS=[];
function propInst(g,mat,list,shadow=true,range=110){if(!list.length)return null;const im=new THREE.InstancedMesh(g,mat,list.length);
 list.forEach(t=>{_pq.setFromAxisAngle(_pY,t.ry||0);_pv.set(t.x,t.y||0,t.z);t.m=new THREE.Matrix4().compose(_pv.clone(),_pq.clone(),_ps)});
 im.count=0;im.castShadow=shadow;im.receiveShadow=true;im.frustumCulled=false;scene.add(im);PROP_SETS.push({im,list,r2:range*range});return im}
let _pcT=0;
function propsCull(px,pz,force){if(!PROP_SETS.length)return;const now=performance.now();if(!force&&now-_pcT<400)return;_pcT=now;
 PROP_SETS.forEach(st=>{let n=0;for(const t of st.list){const dx=t.x-px,dz=t.z-pz;if(dx*dx+dz*dz<st.r2){st.im.setMatrixAt(n++,t.m)}}st.im.count=n;st.im.instanceMatrix.needsUpdate=true});
 if(typeof CARS!=='undefined')CARS.forEach(c=>{if(!c.g)return;const dx=c.g.position.x-px,dz=c.g.position.z-pz;c.g.visible=dx*dx+dz*dz<170*170});
}
function propsSignal(ph){if(!PROPS.sig)return;const[xr,xg,zr,zg]=PROPS.sig;xr.emissiveIntensity=ph===0?0:3;xg.emissiveIntensity=ph===0?3:0;zr.emissiveIntensity=ph===1?0:3;zg.emissiveIntensity=ph===1?3:0}
function propsHideProcedural(){const kill=new Set([LPOLE,SIGB,TLX,TLZ,LAMP]);scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&kill.has(o.material))o.visible=false})}
function propsCity(city,lamps){
 const byName=n=>{let f=null;city.scene.traverse(o=>{if(o.isMesh&&o.name.indexOf(n+'_')===0)f=o});return f};
 const P0='metal_street_props_low_poly';
 const pick=k=>byName(P0+k)||byName(('metal street props low poly'+k).replace(/ /g,'_'));
 const mast=pick(''),hyd=pick('002'),can=pick('001'),wire=pick('007'),dump=pick('006');
 /* the glTF loader sanitizes names; fall back to matching by size if lookup fails */
 const meshes=[];city.scene.traverse(o=>{if(o.isMesh)meshes.push(o)});
 const bx=o=>new THREE.Box3().setFromObject(o);
 const find=(fn)=>meshes.find(m=>{const b=bx(m),s=b.getSize(new THREE.Vector3());return fn(s,b)});
 const M_mast=mast||find(s=>s.x>3.5&&s.y>5),M_hyd=hyd||find(s=>s.y<.8&&s.x<.45),M_can=can||find(s=>s.y>.85&&s.y<1&&s.x>.6&&s.x<.75),M_dump=dump||find(s=>s.x>1.7&&s.y<1.3);
 const mat=propMat(M_mast.material);
 /* lamps: one per corner, arm toward the road like the old ones */
 let lm=null,ll=null;lamps.scene.traverse(o=>{if(o.isMesh){if(/light/i.test(o.name)||/light/i.test(o.material.name))ll=o;else lm=o}});
 const LS=1.4,lampG=propGeo(lm,[3.53,0],0,LS),lightG=propGeo(ll,[3.53,0],0,LS);
 const lampMat=propMat(lm.material);lampMat.color.set(0x3a3d42);
 const lampList=[],mastList=[],headX=[],headZ=[],hydList=[],canList=[],dumpList=[];
 const S=1.45;
 PROPSPOT.corners.forEach(c=>{
  lampList.push({x:c.x,z:c.z,ry:-c.b*Math.PI/2});
  if(c.sig){
   const alongX=c.a===-c.b;let px=c.x,pz=c.z,ry;
   if(alongX){pz+=c.b*1.6;ry=c.a===1?0:Math.PI}else{px+=c.a*1.6;ry=-c.b*Math.PI/2}
   mastList.push({x:px,z:pz,ry});col(px-.25,pz-.25,px+.25,pz+.25);
   (alongX?headZ:headX).push({x:px,z:pz,ry});
  }
 });
 /* hydrants and cans along the curbs */
 let seed=7;const rr=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let bi=0;bi<NN-1;bi++)for(let bj=0;bj<NN-1;bj++){if(STADIUM_BLOCKS.has(bi+','+bj))continue;
  const x0=bi*P+RW/2,z0=bj*P+RW/2,bs=P-RW,e=1.1;
  const sides=[[x0+bs/2,z0+e,0],[x0+bs/2,z0+bs-e,Math.PI],[x0+e,z0+bs/2,Math.PI/2],[x0+bs-e,z0+bs/2,-Math.PI/2]];
  sides.forEach(([x,z,ry],k)=>{const off=(rr()-.5)*bs*.6,hx=k<2?x+off:x,hz=k<2?z:z+off;
   if(rr()<.55){hydList.push({x:hx,z:hz,ry});col(hx-.2,hz-.2,hx+.2,hz+.2)}
   if(rr()<.5){const o2=(k<2?[8,0]:[0,8]);canList.push({x:hx+o2[0],z:hz+o2[1],ry:ry+rr()})}
  });
  if(rr()<.35){const x=x0+bs/2+(rr()-.5)*20,z=z0+bs-3.2;dumpList.push({x,z,ry:0})}
 }
 const sGeo=(m,sc)=>{const b=bx(m);return propGeo(m,[(b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2],b.min.y,sc)};
 const mb=bx(M_mast);
 propInst(lampG,lampMat,lampList,true,140);
 const lightMesh=propInst(lightG,LAMP,lampList,false,140);
 propInst(propGeo(M_mast,[.71,-.56],mb.min.y,S),mat,mastList);
 propInst(sGeo(M_hyd,1),mat,hydList,false,60);propInst(sGeo(M_can,1),mat,canList,false,60);propInst(sGeo(M_dump,1),mat,dumpList,true,80);
 /* signal lenses: red top, green bottom, lit by phase. x heads face x traffic (phase 0) */
 const mk=c=>new THREE.MeshStandardMaterial({color:0x111111,emissive:c,emissiveIntensity:0,toneMapped:false});
 PROPS.sig=[mk(0xff2a18),mk(0x30ff70),mk(0xff2a18),mk(0x30ff70)];
 const lens=(y)=>new THREE.SphereGeometry(.075*S,10,8).translate(PROP_HEAD.x*S,y*S,PROP_HEAD.z*S);
 propInst(lens(PROP_HEAD.r),PROPS.sig[0],headX,false);propInst(lens(PROP_HEAD.g),PROPS.sig[1],headX,false);
 propInst(lens(PROP_HEAD.r),PROPS.sig[2],headZ,false);propInst(lens(PROP_HEAD.g),PROPS.sig[3],headZ,false);
 propsSignal(lightPhase());
}
const PROP_HEAD={x:-3.57,z:.39,r:4.75,g:4.12};
/* ---------- broadcast camera rigs ---------- */
function propsRigs(camG){
 const tri=[],head=[];camG.scene.updateMatrixWorld(true);camG.scene.traverse(o=>{if(o.isMesh){const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);(o.name==='Object_11'||/tripod/i.test(o.parent&&o.parent.name)||new THREE.Box3().setFromObject(o).min.y<.5?tri:head).push({g,m:propMat(o.material)})}});
 const piv=new THREE.Vector3(.5,1.62,.55);
 const make=()=>{const rig=new THREE.Group(),hd=new THREE.Group();hd.position.copy(piv);hd.rotation.order='YXZ';rig.add(hd);
  tri.forEach(p=>{const m=new THREE.Mesh(p.g.clone().translate(-.5,0,-.55),p.m);m.castShadow=true;rig.add(m)});
  head.forEach(p=>{const m=new THREE.Mesh(p.g.clone().translate(-piv.x,-piv.y,-piv.z),p.m);m.castShadow=true;hd.add(m)});
  hd.position.set(0,piv.y,0);return {rig,hd}};
 Object.entries(BC_DEFS).forEach(([v,defs])=>defs.forEach(d=>{if(d.kind!=='wide'&&d.kind!=='tight')return;
  const {rig,hd}=make();const c=VEN[v].center,dx=c[0]-d.pos[0],dz=c[1]-d.pos[2],yaw=Math.atan2(-dx,-dz);
  /* lens sits just behind the virtual camera so the rig never shows in its own shot */
  const back=.5;rig.position.set(d.pos[0]-Math.sin(yaw)*-back,d.pos[1]-1.76,d.pos[2]-Math.cos(yaw)*-back);rig.rotation.y=yaw;
  scene.add(rig);PROPS.rigs.push({v,n:d.n,rig,hd,yaw})}));
}
function propsRigFrame(){if(!PROPS.rigs.length)return;const v=G&&G.gig?G.gig.venue:null;
 PROPS.rigs.forEach(r=>{const c=BC.cams&&BC.cams.find(k=>k.n===r.n);
  if(c&&r.v===v){c.cam.getWorldDirection(_pv);const yaw=Math.atan2(-_pv.x,-_pv.z)-r.yaw;r.hd.rotation.y=yaw;r.hd.rotation.x=Math.asin(clamp(_pv.y,-1,1))}
  else{r.hd.rotation.y*=.95;r.hd.rotation.x*=.95}});
}
/* camera risers so the rigs stand on something */
function propsRisers(){const m=new THREE.MeshStandardMaterial({color:0x2a2a2e,roughness:.8});
 const box=(w,h,d,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;scene.add(b)};
 box(6.4,1.8,2.6,144,.33+.9,440.6);col(140.8,439.3,147.2,441.9);
}
function propsApply(){if(window.__NOPROPS)return;if(PROPS.ready||!PROPS.g||!PROPSPOT.corners.length)return;PROPS.ready=true;
 try{propsRisers();propsHideProcedural();propsCity(PROPS.g.city,PROPS.g.lamps);propsRigs(PROPS.g.cam);propsCull(camera.position.x,camera.position.z,1)}catch(e){console.warn('props',e)}}
const PROPS_LOAD=(async()=>{
 try{
  const L=new GLTFLoader();let MF=null;try{const r=await fetch('models/manifest.json');if(r.ok)MF=await r.json()}catch(e){}
  const url=k=>MF&&MF['props/'+k]?MF['props/'+k]:'models/props/'+k+'.glb';
  const [city,lamps,cam]=await Promise.all(['city','lamps','cam'].map(k=>L.loadAsync(url(k))));
  PROPS.g={city,lamps,cam};propsApply();
 }catch(e){console.warn('props',e)}
})();
function drawChar(c,x,y,lk,dir,fr,o={}){
 x=Math.round(x);y=Math.round(y);
 c.fillStyle='rgba(0,0,0,.28)';c.fillRect(x-4,y-1,8,2);
 const st=o.moving?(fr%2):0;
 c.fillStyle='#202126';c.fillRect(x-3,y-5,2,5-st);c.fillRect(x+1,y-5,2,4+st);
 c.fillStyle='#111';c.fillRect(x-3,y-1+0,2,1);c.fillRect(x+1,y-1,2,1);
 c.fillStyle=lk.shirt;c.fillRect(x-4,y-11,8,7);
 const sw=o.moving?(fr%2?1:-1):0;
 c.fillRect(x-5,y-10+(dir==='left'||dir==='right'?0:sw),1,5);c.fillRect(x+4,y-10-(dir==='left'||dir==='right'?0:sw),1,5);
 c.fillStyle=lk.skin;c.fillRect(x-5,y-5+(sw>0?1:0),1,1);c.fillRect(x+4,y-5-(sw>0?1:0),1,1);
 if(o.lanyard){c.fillStyle=ACC;c.fillRect(x-1,y-11,1,4);c.fillRect(x,y-8,1,2);c.fillStyle='#e9e5dc';c.fillRect(x-1,y-7,2,2)}
 c.fillStyle=lk.skin;c.fillRect(x-3,y-16,6,5);
 c.fillStyle=lk.hair;const s=lk.style;
 if(s===0){c.fillRect(x-3,y-17,6,2);if(dir==='up')c.fillRect(x-3,y-16,6,4);else if(dir==='left')c.fillRect(x+1,y-16,2,3);else if(dir==='right')c.fillRect(x-3,y-16,2,3)}
 else if(s===1){c.fillRect(x-3,y-17,6,2);c.fillRect(x-4,y-16,1,6);c.fillRect(x+3,y-16,1,6);if(dir==='up')c.fillRect(x-3,y-16,6,6)}
 else if(s===2){c.fillStyle=o.capColor||'#3b3f4a';c.fillRect(x-3,y-18,6,3);c.fillRect(dir==='left'?x-5:dir==='right'?x+1:x-3,y-16,dir==='up'?0:4,1)}
 else{c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x-3,y-17,6,1);if(dir==='up'){c.fillStyle=lk.hair;c.globalAlpha=.4;c.fillRect(x-3,y-16,6,3);c.globalAlpha=1}}
 c.fillStyle='#1a1a1a';
 if(dir==='down'){c.fillRect(x-2,y-14,1,1);c.fillRect(x+1,y-14,1,1)}else if(dir==='left')c.fillRect(x-3,y-14,1,1);else if(dir==='right')c.fillRect(x+2,y-14,1,1);
 if(o.headset){c.fillStyle='#111';if(dir!=='right')c.fillRect(x-4,y-15,1,3);if(dir!=='left')c.fillRect(x+3,y-15,1,3);c.fillRect(x-3,y-18,6,1);if(dir==='down'){c.fillRect(x-4,y-12,2,1)}}
 if(o.work&&(fr%2)){c.fillStyle=ACC;c.fillRect(x+5,y-12,2,2)}
}
/* ================= DIALOG / TOAST / BANNER ================= */
function say(lines,done){DLG={lines:lines.slice(),i:0,shown:0,done,sel:0};fixSel();drawDialog()}
function fixSel(){const L=DLG&&DLG.lines[DLG.i];if(L&&L.ch){DLG.sel=Math.max(0,L.ch.findIndex(c=>!c.dis))}}
function drawDialog(){
 const d=$('#dialog');if(!DLG){d.hidden=true;return}
 const L=DLG.lines[DLG.i];d.hidden=false;d.classList.toggle('call',!!DLG.call);
 if(DLG.call){const txt=L.text.slice(0,Math.floor(DLG.shown));d.innerHTML=`<div class="nm">📞 ${esc(L.who||'')}</div><div class="tx">${esc(txt)}</div>${L.ch&&DLG.shown>=L.text.length?`<div class="ch">${L.ch.map((c,i)=>`<button data-c="${i}" ${c.dis?'disabled':''}>${TOUCH?'':(i+1)+' · '}${esc(c.t)}${c.sub?`<span>${esc(c.sub)}</span>`:''}</button>`).join('')}</div>`:''}`;return}
 const txt=L.text.slice(0,Math.floor(DLG.shown));
 d.innerHTML=`<div class="nm">${esc(L.who||'')}</div><div class="tx">${esc(txt)}</div>${L.ch&&DLG.shown>=L.text.length?`<div class="ch">${L.ch.map((c,i)=>`<button data-c="${i}" class="${i===DLG.sel?'sel':''}" ${c.dis?'disabled':''}>${esc(c.t)}${c.sub?`<span>${esc(c.sub)}</span>`:''}</button>`).join('')}</div>`:`<div class="more">${DLG.shown>=L.text.length?'A to continue':''}</div>`}`;
}
$('#dialog').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b&&!b.disabled){chooseDlg(+b.dataset.c);return}if(!e.target.closest('button'))advanceDlg()});
function advanceDlg(){if(!DLG)return;const L=DLG.lines[DLG.i];if(DLG.shown<L.text.length){DLG.shown=L.text.length;drawDialog();return}if(L.ch)return;DLG.i++;DLG.shown=0;DLG.sel=0;fixSel();if(DLG.i>=DLG.lines.length){const f=DLG.done;DLG=null;drawDialog();f&&f()}else drawDialog()}
function chooseDlg(i){const L=DLG.lines[DLG.i],c=L.ch[i];if(!c||c.dis)return;DLG=null;drawDialog();c.fn&&c.fn()}
function callSay(lines,done){say(lines,done);DLG.call=true;DLG.hold=0;drawDialog()}
function callUpdate(dt){if(!DLG||!DLG.call)return;const L=DLG.lines[DLG.i];if(DLG.shown<L.text.length){DLG.shown=Math.min(L.text.length,DLG.shown+dt*38);drawDialog();return}
 if(L.ch)return;DLG.hold+=dt;if(DLG.hold>1.6+L.text.length*.035){DLG.hold=0;advanceDlg()}}
addEventListener('keydown',e=>{if(!DLG||!DLG.call)return;const m=/^(Digit|Numpad)([1-9])$/.exec(e.code);if(!m)return;const L=DLG.lines[DLG.i];if(L&&L.ch&&DLG.shown>=L.text.length){e.preventDefault();e.stopPropagation();chooseDlg(+m[2]-1)}},true);
/* texts and rings scroll along the bottom without stopping you */
const TICK={q:[],busy:false};
function tickerPush(html,onTap){TICK.q.push({html,onTap});tickerNext()}
function tickerNext(){if(TICK.busy||!TICK.q.length)return;let el=$('#ticker');if(!el){el=document.createElement('div');el.id='ticker';el.innerHTML='<div class="tk"></div>';document.getElementById('hud')?document.body.appendChild(el):document.body.appendChild(el)}
 const it=TICK.q.shift(),tk=el.querySelector('.tk');TICK.busy=true;el.hidden=false;tk.innerHTML=it.html;el.onclick=it.onTap?(()=>{it.onTap()}):(()=>{phoneView='msg';togglePhone(true)});
 const w=tk.scrollWidth,W0=el.clientWidth,sec=Math.max(6,(w+W0)/90);tk.style.transition='none';tk.style.transform=`translateX(${W0}px)`;void tk.offsetWidth;tk.style.transition=`transform ${sec}s linear`;tk.style.transform=`translateX(${-w}px)`;
 clearTimeout(TICK.t);TICK.t=setTimeout(()=>{TICK.busy=false;if(!TICK.q.length)el.hidden=true;tickerNext()},sec*1000+150)}
function answerCall(){if(!W||!W.ringing)return;W.ringing=false;W.ringAt=W.secs+90;phoneView='home';togglePhone(false);bossCall();const el=$('#ticker');if(el){TICK.q=[];clearTimeout(TICK.t);TICK.busy=false;el.hidden=true}}
function dlgUpdate(){if(!DLG)return;const L=DLG.lines[DLG.i];if(DLG.shown<L.text.length){DLG.shown=Math.min(L.text.length,DLG.shown+1.6);drawDialog()}
 if(L.ch&&DLG.shown>=L.text.length){if(just('up')){do{DLG.sel=(DLG.sel+L.ch.length-1)%L.ch.length}while(L.ch[DLG.sel].dis);drawDialog()}if(just('down')){do{DLG.sel=(DLG.sel+1)%L.ch.length}while(L.ch[DLG.sel].dis);drawDialog()}if(just('a')){if(!L.ch[DLG.sel].dis)chooseDlg(DLG.sel)}}
 else if(just('a'))advanceDlg();just('b')}
function toast(t){const el=document.createElement('div');el.innerHTML=t;$('#toast').prepend(el);while($('#toast').children.length>3)$('#toast').lastChild.remove();setTimeout(()=>el.remove(),4200)}
function banner(t){const b=$('#banner');b.textContent=t;b.classList.add('on');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('on'),1600)}
function xp(n,why){G.xp+=n;G.totalXp+=n;if(W&&W.xpLog)W.xpLog.push([why,n]);hud()}

/* ================= ENCOUNTERS / RADIO ================= */
function chance(statv,diff,item){return clamp(.35+(statv-diff)*.1+(item?.1:0)-(W.p.energy<25?.15:0),.08,.95)}
function encounter(p){
 const d=p.def;
 say([{who:d.t,text:d.d,ch:d.opts.map(o=>{const have=!o.item||(G.inv&&G.inv[o.item]>0);const ch=o.stat?chance(stat(o.stat),o.diff,o.item):1;return {t:o.l,dis:!have,sub:!have?'Needs '+ITEMS[o.item].n:o.stat?`${STATN[o.stat]} ${stat(o.stat)} · about ${Math.round(ch*100)}%${o.item?' · uses '+ITEMS[o.item].n:''}`:'Always works, costs some show quality',fn:()=>{
  if(o.item)G.inv[o.item]--;
  const ok=!o.stat||Math.random()<ch;const dq=ok?o.q[0]:(o.q[1]??o.q[0]);
  W.q=clamp(W.q+dq,0,100);p.solved=true;xp(ok?20:6,'Problems handled');
  W.log.push(`<b>${d.t}.</b> ${ok?o.ok:o.fail||o.ok}`);
  setTasksVenue();say([{who:ok?'Handled':'Not great',text:ok?o.ok:(o.fail||o.ok)}]);
 }}})}]);
}
function radioMenu(){
 if(W.phase!=='show'){toast('Radio is for the show. Nothing to call right now.');return}
 const open=W.problems.filter(p=>!p.solved&&!p.radioed);
 if(!open.length){toast('Nothing to radio about. Comms are quiet.');return}
 const crew=W.npcs.filter(n=>!n.client&&!n.fixed&&!n.task);
 const wasLive=OV&&OV.live;const resume=OV;if(wasLive){OV=null;$('#overlay').hidden=true}
 say([{who:'Radio',text:'Who do you send?',ch:open.flatMap(p=>crew.slice().sort((a,b)=>(b.sk[p.def.stat]||0)-(a.sk[p.def.stat]||0)).slice(0,2).map(n=>({t:`${n.name.split(' ')[0]} → ${p.def.t}`,sub:`${ROLE[n.role]?.n||n.role} · ${STATN[p.def.stat]} ${n.sk[p.def.stat]||1} · about ${Math.round(chance(n.sk[p.def.stat]||1,p.def.diff)*100)}%`,fn:()=>{p.radioed=n;n.task={k:'fix',p};n.posted=false;npcGo(n,p.st);toast(`${n.name.split(' ')[0]} is on it.`);setTasksVenue();if(wasLive)startJob()}}))).concat([{t:'Never mind',fn:()=>{if(wasLive)startJob()}}])}]);
}
function resolveRadio(n,p){if(p.solved)return;const ok=Math.random()<chance(n.sk[p.def.stat]||1,p.def.diff);p.solved=true;const o=p.def.opts[0];W.q=clamp(W.q+(ok?o.q[0]:(o.q[1]??-4)),0,100);W.log.push(`<b>${p.def.t}.</b> ${n.name.split(' ')[0]} ${ok?'handled it.':'struggled with it.'}`);toast(`${n.name.split(' ')[0]}: ${ok?p.def.t+' handled.':'that took longer than it should have.'}`);xp(ok?6:2,'Problems handled');setTasksVenue()}

/* ================= MINIGAMES ================= */
function openMG(html){$('#overlay').hidden=false;$('#overlay').innerHTML=html;return $('#mgc').getContext('2d')}
function closeOV(){OV=null;$('#overlay').hidden=true;$('#overlay').innerHTML=''}
function mgTiming(title,st,done){
 const s=stat(st),band=.07+s*.018;let pos=0,dir=1,tries=3,best=null,tgt=.2+Math.random()*.6,flash=0,msg='Press A when the needle is in the band.';
 const c=openMG(`<h2>${esc(title)}</h2><canvas id="mgc" width="320" height="180"></canvas><div class="mgbar"><span id="mgm">${msg}</span><span>${STATN[st]} ${s} · tries <b id="mgt">3</b></span><button class="primary" id="mga">A</button></div>`);
 const hitIt=()=>{if(tries<=0)return;tries--;const d=Math.abs(pos-tgt);const r=d<band/2?'ok':d<band?'close':'miss';flash=20;if(r==='ok'||(r==='close'&&best!=='ok'))best=r;$('#mgm').textContent=r==='ok'?'Locked in.':r==='close'?'Close.':'Missed.';$('#mgt').textContent=tries;if(r==='ok'||tries===0)setTimeout(()=>{closeOV();done(best==='ok'?'ok':'part')},500);else tgt=.2+Math.random()*.6};
 $('#mga').onclick=hitIt;
 OV={live:false,key:k=>{},update(dt){if(just('a'))hitIt();if(just('b')){closeOV();return}pos+=dir*.012*dt/16*(1.2-s*.04);if(pos>1){pos=1;dir=-1}if(pos<0){pos=0;dir=1}
  c.fillStyle='#111216';c.fillRect(0,0,320,180);
  if(/balance|Spot/i.test(title)){const g=c.createLinearGradient(30,0,290,0);g.addColorStop(0,'#5b7fa8');g.addColorStop(.5,'#e9e5dc');g.addColorStop(1,'#c9a865');c.fillStyle=g;c.fillRect(30,60,260,40)}
  else if(/Focus/i.test(title)){for(let i=0;i<26;i++){c.fillStyle=`rgba(233,229,220,${.15+Math.abs(i/26-.5)*-1+.5})`;c.fillRect(30+i*10,60,9,40)}}
  else{for(let i=0;i<52;i++){const h=10+Math.abs(Math.sin(i*1.7+W.f*.05))*30*(Math.abs(i/52-tgt)<.05?1.6:.6);c.fillStyle='#3a5a40';c.fillRect(30+i*5,100-h,4,h)}}
  c.fillStyle='rgba(217,160,74,.35)';c.fillRect(30+(tgt-band/2)*260,56,band*260,48);c.strokeStyle='#d9a04a';c.strokeRect(30+(tgt-band/2)*260,56,band*260,48);
  c.fillStyle=flash>0&&flash%4<2?'#d9a04a':'#ecebe7';c.fillRect(30+pos*260-1,48,3,64);if(flash>0)flash--;
  c.fillStyle='#9b978f';c.font='10px system-ui';c.fillText(/Ring|Line/.test(title)?'Frequency sweep':/Power/.test(title)?'Load balance':'Adjust',30,130)}};
}
function startJob(){
 const j=ROLE[G.role].job;W.inJob=true;setTasksVenue();
 const sports=G.gig.venue==='stadium';
 const head=t=>`<h2>${t}</h2><canvas id="mgc" width="320" height="180"></canvas><div class="mgbar"><span id="mgm" class="small"></span><span><button id="mgr">Radio (R)</button> <button id="mgx">Leave position (B)</button></span></div>`;
 let c,st={perf:.5};
 const common=()=>{$('#mgx').onclick=()=>OV.exit();$('#mgr').onclick=()=>radioMenu()};
 const exit=()=>{W.inJob=false;closeOV();setTasksVenue()};
 const label=()=>{const open=W.problems.filter(p=>!p.solved&&!p.radioed);$('#mgm').innerHTML=open.length?`<b style="color:#d9a04a">${open.length} problem${open.length>1?'s':''} open</b> · ${esc(open[0].def.t)} at ${STLABEL[open[0].st]}`:`Show ${Math.round(W.q)} · ${fmtClock(W.clock)}`};
 if(typeof SOPJOB!=='undefined'&&SOPJOB[j]){SOPJOB[j](head,common,exit,label);return}
 if(j==='cut'){openSwitcher(exit);return}
 if(j==='frame'){openViewfinder(exit,0);return}
 if(j==='frame'||j==='spot'){
  c=openMG(head(j==='frame'?'Camera 1 · keep the action framed':'Followspot · keep the talent lit'));common();
  Object.assign(st,{sx:160,sy:100,tx:160,ty:100,fx:160,fy:100,rt:0});
  OV={live:true,exit,update(dt){const sk=stat(j==='frame'?'CAM':'LGT'),sp=(1.6+sk*.15)*dt/16;
   st.rt-=dt;if(st.rt<=0){st.rt=rnd(900,2000)-G.gig.diff*120;st.tx=rnd(50,270);st.ty=sports?rnd(80,150):rnd(95,125)}
   const msp=(.5+G.gig.diff*.18)*dt/16;st.sx+=clamp(st.tx-st.sx,-msp*2,msp*2);st.sy+=clamp(st.ty-st.sy,-msp,msp);
   st.fx+=((K.right?1:0)-(K.left?1:0))*sp;st.fy+=((K.down?1:0)-(K.up?1:0))*sp;st.fx=clamp(st.fx,30,290);st.fy=clamp(st.fy,30,160);
   const inside=Math.abs(st.sx-st.fx)<26&&Math.abs(st.sy-12-st.fy)<20;st.perf+=((inside?1:0)-st.perf)*.02;W.jobPerf=st.perf;
   if(j==='frame'){if(sports){c.fillStyle='#41653e';c.fillRect(0,0,320,180);c.fillStyle='#24262c';c.fillRect(0,0,320,40);for(let i=0;i<60;i++){c.fillStyle=['#c9a26b','#8a9bb0','#b07a6a','#7f9a7a'][i%4];c.fillRect((i*37)%320,8+(i%3)*10-(W.jump>0?Math.abs(Math.sin(W.f/5+i))*3:0),3,3)}c.fillStyle='rgba(255,255,255,.5)';for(let x=20;x<320;x+=50)c.fillRect(x,40,1,140)}
    else{c.fillStyle='#14151a';c.fillRect(0,0,320,180);c.fillStyle='#5e4632';c.fillRect(0,120,320,60);c.fillStyle=`hsl(${W.f%360},25%,22%)`;c.fillRect(60,20,200,70)}
    for(let i=0;i<(sports?6:0);i++){const ox=st.sx+Math.sin(W.f/30+i*2)*40+(i-3)*12,oy=st.sy+Math.cos(W.f/25+i)*10;bigChar(c,ox,oy,i%2?'#5b7fa8':'#d39a3a',2)}
    bigChar(c,st.sx,st.sy,sports?'#d39a3a':'#3d4a63',3,true);
    c.strokeStyle=inside?'#d9a04a':'#ecebe7';c.lineWidth=2;const fx=st.fx,fy=st.fy;[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{c.beginPath();c.moveTo(fx+a*40,fy+b*30-b*8);c.lineTo(fx+a*40,fy+b*30);c.lineTo(fx+a*40-a*10,fy+b*30);c.stroke()});
    c.fillStyle=st.perf>.6?'#d9a04a':'#555';c.fillRect(8,8,30,12);c.fillStyle='#111';c.font='bold 9px system-ui';c.fillText(st.perf>.6?'ON AIR':'CAM 1',10,17);
   }else{c.fillStyle='#08090b';c.fillRect(0,0,320,180);c.fillStyle='#2a2018';c.fillRect(0,120,320,60);const g=c.createRadialGradient(st.fx,st.fy+10,4,st.fx,st.fy+10,40);g.addColorStop(0,'rgba(255,240,210,.85)');g.addColorStop(1,'rgba(255,240,210,0)');c.fillStyle=g;c.fillRect(0,0,320,180);bigChar(c,st.sx,st.sy,'#3d4a63',3,true);c.globalCompositeOperation='destination-over';c.globalCompositeOperation='source-over';if(!inside){c.fillStyle='rgba(0,0,0,.55)';c.fillRect(st.sx-14,st.sy-50,28,52)}}
   if(W.raining)rainOn(c,320,180);
   label()}};
 }
 if(j==='mix'){
  c=openMG(head('FOH · keep the mix in the sweet spot'));common();
  st.ch=[{n:'Talker',v:.7},{n:'Music',v:.6},{n:'Crowd',v:.5},{n:'Stream',v:.65}];st.sel=0;
  OV={live:true,exit,update(dt){const sk=stat('AUD');
   if(just('left'))st.sel=(st.sel+3)%4;if(just('right'))st.sel=(st.sel+1)%4;
   st.ch[st.sel].v+=((K.up?1:0)-(K.down?1:0))*.008*dt/16;
   st.ch.forEach(ch=>{ch.v+=(Math.random()-.5)*.012*(1.4-sk*.08)*(1+G.gig.diff*.2)*(W.chainNoise||1);if(W.jump>0&&ch.n==='Crowd')ch.v+=.004;ch.v=clamp(ch.v,0,1)});
   const ok=st.ch.filter(ch=>ch.v>.55&&ch.v<.8).length/4;st.perf+=(ok-st.perf)*.03;W.jobPerf=st.perf;
   c.fillStyle='#16171b';c.fillRect(0,0,320,180);
   st.ch.forEach((ch,i)=>{const x=30+i*72;c.fillStyle=i===st.sel?'#2f3038':'#202126';c.fillRect(x-10,10,56,160);c.fillStyle='rgba(130,173,139,.25)';c.fillRect(x+6,150-.8*130,10,.25*130);
    for(let k=0;k<20;k++){const on=k/20<ch.v+Math.sin(W.f/4+i)*.03;c.fillStyle=on?(k>15?'#d9a04a':'#82ad8b'):'#2b2c33';c.fillRect(x+6,150-k*6.5,10,5)}
    c.fillStyle='#ecebe7';c.font='10px system-ui';c.fillText(ch.n,x-4,168);c.fillStyle='#c4c0b8';c.fillRect(x+24,150-ch.v*130,14,6)});
   $('#mgm').innerHTML='';label();$('#mgm').innerHTML+=' · ◀ ▶ pick channel, ▲ ▼ move fader'}};
  $('#mgc').onpointerdown=e=>{const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*320,y=(e.clientY-r.top)/r.height*180;const i=clamp(Math.floor((x-20)/72),0,3);st.sel=i;st.ch[i].v=clamp((150-y)/130,0,1)};
 }
 if(j==='cut'){
  c=openMG(head('Director · take the camera on the action'));common();
  Object.assign(st,{live:0,act:1,nx:0});
  const take=i=>{if(i<G.gig.cams)st.live=i};
  OV={live:true,exit,key:k=>{if(/^[1-4]$/.test(k))take(+k-1)},update(dt){
   st.nx-=dt;if(st.nx<=0){let a;do{a=rnd(0,G.gig.cams-1)}while(a===st.act&&G.gig.cams>1);st.act=a;st.nx=rnd(1800,3400)-G.gig.diff*200}
   if(just('left'))take((st.live+G.gig.cams-1)%G.gig.cams);if(just('right'))take((st.live+1)%G.gig.cams);
   st.perf+=((st.live===st.act?1:0)-st.perf)*.03;W.jobPerf=st.perf;
   c.fillStyle='#101114';c.fillRect(0,0,320,180);
   for(let i=0;i<G.gig.cams;i++){const x=8+(i%2)*156,y=8+Math.floor(i/2)*84;c.fillStyle=G.gig.venue==='stadium'?'#3f6a3d':'#1d1a22';c.fillRect(x,y,148,76);
    if(i===st.act){bigChar(c,x+74+Math.sin(W.f/20)*20,y+62,'#d39a3a',2);c.fillStyle='#82ad8b';c.font='bold 10px system-ui';c.fillText('ON THE ACTION',x+6,y+72)}else{c.fillStyle='rgba(255,255,255,.15)';c.fillRect(x+60,y+30,30,20)}
    c.strokeStyle=i===st.live?'#d9a04a':'#3a3b42';c.lineWidth=i===st.live?4:1;c.strokeRect(x,y,148,76);c.fillStyle='#ecebe7';c.font='bold 11px system-ui';c.fillText('CAM '+(i+1)+(i===st.live?'  PGM':''),x+6,y+14)}
   label();$('#mgm').innerHTML+=' · press 1 to '+G.gig.cams+' or tap a camera'}};
  $('#mgc').onpointerdown=e=>{const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*320,y=(e.clientY-r.top)/r.height*180;take((x>160?1:0)+(y>90?2:0))};
 }
}
function bigChar(c,x,y,col,s,lead){c.fillStyle='rgba(0,0,0,.3)';c.fillRect(x-5*s,y,10*s,2*s);c.fillStyle='#e8e4dc';c.fillRect(x-3*s,y-6*s,2*s,6*s);c.fillRect(x+s,y-6*s,2*s,6*s);c.fillStyle=col;c.fillRect(x-4*s,y-13*s,8*s,8*s);c.fillStyle=lead?'#e3b58f':col;c.fillRect(x-3*s,y-18*s,6*s,5*s);if(lead){c.fillStyle='#2b2220';c.fillRect(x-3*s,y-19*s,6*s,2*s)}}
function rainOn(c,w,h){c.strokeStyle='rgba(200,210,230,.35)';c.beginPath();for(let k=0;k<50;k++){const x=(k*97+W.f*5)%w,y=(k*53+W.f*13)%h;c.moveTo(x,y);c.lineTo(x-3,y+9)}c.stroke()}

/* ================= ACADEMY: interactive courses =================
   Each course plays like a mission: a short narrated "video" lesson drawn live on a
   canvas (with captions, and a voice if the device has one), then a hands-on drill,
   then a certificate. Progress lives in G.academy so it saves with the career. */
const AC_W=640,AC_H=360;
let acVoice=(()=>{try{return localStorage.getItem('sd_ac_voice')!=='0'}catch(e){return true}})();
/* Narration. Recorded human voice first: if voice/manifest.json lists a clip for this
   line, that file plays. Otherwise the best voice the device has reads it. Devices ship
   very different voices, so we rank them: the neural "Natural" / "Online" / "Premium" /
   "Enhanced" voices sound close to a person; the old robotic ones go last. */
let acVoices=[],acVoiceName=(()=>{try{return localStorage.getItem('sd_ac_vname')||''}catch(e){return ''}})(),acClip=null,acRec=null;
const AC_GOOD=[/natural/i,/neural/i,/online/i,/premium/i,/enhanced/i,/siri/i,/google us english/i,/\b(aria|jenny|ava|emma|michelle|guy|andrew|brian|christopher|eric|steffan|samantha|allison|evan|nathan|zoe|joelle)\b/i];
function acRank(v){let sc=0;AC_GOOD.forEach((r,i)=>{if(r.test(v.name))sc+=10-i*.5});if(/^en[-_]US/i.test(v.lang))sc+=3;else if(/^en/i.test(v.lang))sc+=1;else sc-=50;if(/compact|espeak|robot|novelty|albert|bad news|bells|boing|bubbles|cellos|whisper|zarvox|trinoids|wobble|organ|superstar|ralph|fred|junior/i.test(v.name))sc-=40;if(v.localService===false)sc+=2;return sc}
function acLoadVoices(){try{acVoices=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)).sort((a,b)=>acRank(b)-acRank(a))}catch(e){acVoices=[]}}
try{acLoadVoices();speechSynthesis.onvoiceschanged=acLoadVoices}catch(e){}
function acPickVoice(){return acVoices.find(v=>v.name===acVoiceName)||acVoices[0]||null}
fetch('voice/manifest.json').then(r=>r.ok?r.json():null).then(j=>{acRec=j}).catch(()=>{});
const acKey=t=>{let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return (h>>>0).toString(36)};
let acRate=(()=>{try{return +localStorage.getItem('sd_ac_rate')||1}catch(e){return 1}})(),acTalking=false,acTalkUntil=0,acSeq=0;
/* speak a line to the end: split into sentences (Chrome cuts long lines off), track when the last one finishes */
function acSpeak(t){acHush();if(!acVoice)return;const id=++acSeq;acTalking=true;acTalkUntil=performance.now()+t.length*95/acRate+6000;
 const end=()=>{if(id===acSeq)acTalking=false};
 const f=acRec&&acRec[acKey(t)];if(f){try{acClip=new Audio('voice/'+f);acClip.playbackRate=acRate;acClip.onended=end;acClip.onerror=end;acClip.play().catch(end)}catch(e){end()}return}
 try{if(!('speechSynthesis' in window)){end();return}const v=acPickVoice();const base=/natural|neural|online|premium|enhanced/i.test(v&&v.name||'')?1:.97;
  const parts=(t.match(/[^.!?]+[.!?]*["')]*\s*/g)||[t]).map(x=>x.trim()).filter(Boolean);
  setTimeout(()=>{if(id!==acSeq)return;try{parts.forEach((x,j)=>{const u=new SpeechSynthesisUtterance(x);if(v){u.voice=v;u.lang=v.lang}u.rate=base*acRate;u.pitch=1;if(j===parts.length-1){u.onend=end;u.onerror=end}speechSynthesis.speak(u)})}catch(e){end()}},80)}catch(e){end()}}
function acHush(){acSeq++;acTalking=false;try{speechSynthesis.cancel()}catch(e){}if(acClip){try{acClip.pause()}catch(e){}acClip=null}}
function acPaceSelect(){const o=[[.8,'Slow'],[.9,'Relaxed'],[1,'Normal'],[1.15,'Brisk'],[1.3,'Fast']];return `<select id="acpace" title="Pace">${o.map(([r,n])=>`<option value="${r}" ${Math.abs(r-acRate)<.01?'selected':''}>Pace: ${n}</option>`).join('')}</select>`}
function acVoiceSelect(){if(!acVoices.length)acLoadVoices();const cur=acPickVoice();return acVoices.length?`<select id="acvname" title="Narrator" style="max-width:220px">${acVoices.slice(0,12).map(v=>`<option ${cur&&v.name===cur.name?'selected':''}>${esc(v.name)}</option>`).join('')}</select>`:''}

/* ---------- drawing kit ---------- */
const AK={
 bg(c,col){c.fillStyle=col||'#121317';c.fillRect(0,0,AC_W,AC_H)},
 grid(c){c.strokeStyle='rgba(255,255,255,.04)';c.lineWidth=1;for(let x=0;x<AC_W;x+=32){c.beginPath();c.moveTo(x,0);c.lineTo(x,AC_H);c.stroke()}for(let y=0;y<AC_H;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(AC_W,y);c.stroke()}},
 label(c,t,x,y,o={}){c.font=`${o.b?'700':'500'} ${o.s||16}px system-ui,sans-serif`;c.textAlign=o.a||'center';c.fillStyle=o.col||'#ecebe7';c.fillText(t,x,y);c.textAlign='left'},
 title(c,t,sub){AK.label(c,t,AC_W/2,46,{b:1,s:26,col:ACC});if(sub)AK.label(c,sub,AC_W/2,72,{s:15,col:'#9b978f'})},
 cable(c,pts,col,w){c.strokeStyle='#0008';c.lineWidth=(w||8)+3;c.lineCap='round';c.lineJoin='round';c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]+2):c.moveTo(p[0],p[1]+2));c.stroke();c.strokeStyle=col||'#2a2b30';c.lineWidth=w||8;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke()},
 ring(c,x,y,r,fill,stroke,lw){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||2;c.stroke()}},
 arrow(c,x1,y1,x2,y2,col){c.strokeStyle=col||ACC;c.fillStyle=col||ACC;c.lineWidth=3;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();const a=Math.atan2(y2-y1,x2-x1);c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-12*Math.cos(a-.4),y2-12*Math.sin(a-.4));c.lineTo(x2-12*Math.cos(a+.4),y2-12*Math.sin(a+.4));c.closePath();c.fill()},
 box(c,x,y,w,h,t,col,on){c.fillStyle=on?'#2c2a22':'#1e1f24';c.strokeStyle=col||'#3a3b42';c.lineWidth=on?3:1.5;c.beginPath();c.roundRect(x,y,w,h,10);c.fill();c.stroke();AK.label(c,t,x+w/2,y+h/2+6,{b:1,s:15})},
 /* connectors, face on, sized by s */
 xlrM(c,x,y,s=1){AK.ring(c,x,y,34*s,'#7b7d84','#b9bbc1',3);AK.ring(c,x,y,26*s,'#26272c');[[-11,-6],[11,-6],[0,12]].forEach(([a,b])=>AK.ring(c,x+a*s,y+b*s,4.5*s,'#d9b45a'));c.fillStyle='#b9bbc1';c.fillRect(x-4*s,y-36*s,8*s,7*s)},
 xlrF(c,x,y,s=1){AK.ring(c,x,y,34*s,'#2b2c31','#6b6d74',3);[[-11,-6],[11,-6],[0,12]].forEach(([a,b])=>AK.ring(c,x+a*s,y+b*s,5*s,'#0b0b0d','#555',1));c.fillStyle='#9aa';c.fillRect(x+20*s,y-26*s,9*s,6*s)},
 trs(c,x,y,s=1,nol){c.fillStyle='#2b2c31';c.fillRect(x-90*s,y-16*s,70*s,32*s);const segs=[['#c9ccd2',44],['#2b2c31',5],['#c9ccd2',18],['#2b2c31',5],['#c9ccd2',14]];let xx=x-20*s;segs.forEach(([col,w])=>{c.fillStyle=col;c.fillRect(xx,y-8*s,w*s,16*s);xx+=w*s});c.beginPath();c.fillStyle='#c9ccd2';c.arc(xx,y,8*s,-Math.PI/2,Math.PI/2);c.fill();if(nol)return;AK.label(c,'Sleeve',x+2*s,y+34*s,{s:12,col:'#9b978f'});AK.label(c,'Ring',x+44*s,y+34*s,{s:12,col:'#9b978f'});AK.label(c,'Tip',x+70*s,y+34*s,{s:12,col:'#9b978f'})},
 bnc(c,x,y,s=1){AK.ring(c,x,y,30*s,'#c9ccd2','#e6e8ec',2);AK.ring(c,x,y,20*s,'#e8e2cf');AK.ring(c,x,y,4*s,'#d9b45a');c.fillStyle='#8a8c92';c.fillRect(x-36*s,y-3*s,8*s,6*s);c.fillRect(x+28*s,y-3*s,8*s,6*s)},
 rj45(c,x,y,s=1){c.fillStyle='#cfd8dc';c.beginPath();c.roundRect(x-30*s,y-24*s,60*s,44*s,4*s);c.fill();c.fillStyle='#b0bec5';c.fillRect(x-10*s,y+20*s,20*s,10*s);for(let i=0;i<8;i++){c.fillStyle='#d9b45a';c.fillRect(x-24*s+i*6.5*s,y-20*s,3.5*s,14*s)}},
 smpte(c,x,y,s=1){AK.ring(c,x,y,36*s,'#3d3f46','#9a9ca3',3);AK.ring(c,x,y,24*s,'#1a1b1f');[[-10,-8],[10,-8]].forEach(([a,b])=>AK.ring(c,x+a*s,y+b*s,4*s,'#7fd3ff'));[[-12,10],[0,14],[12,10]].forEach(([a,b])=>AK.ring(c,x+a*s,y+b*s,3.5*s,'#d9b45a'));c.fillStyle='#9a9ca3';c.fillRect(x-4*s,y-38*s,8*s,7*s)},
 edison(c,x,y,s=1){c.fillStyle='#e9e4d6';c.beginPath();c.roundRect(x-32*s,y-32*s,64*s,64*s,10*s);c.fill();c.fillStyle='#8f8a7c';c.fillRect(x-17*s,y-16*s,7*s,22*s);c.fillRect(x+10*s,y-16*s,7*s,22*s);c.beginPath();c.arc(x,y+18*s,6*s,0,Math.PI,true);c.fillRect(x-6*s,y+18*s,12*s,6*s);c.fill()},
 /* a coil seen from the side: n loops, each tagged over/under */
 coil(c,cx,cy,loops,r){const n=loops.length;loops.forEach((l,i)=>{const off=(i-(n-1)/2)*Math.min(7,120/Math.max(1,n)),rot=l.t==='o'?-.09:.09,s=l.sz||1;c.strokeStyle=l.bad?'#c8664a':(l.t==='o'?'#d9d4c6':'#a9b4c2');c.lineWidth=7;c.beginPath();c.ellipse(cx+off,cy,r*s,r*1.25*s,rot,0,Math.PI*2);c.stroke();c.strokeStyle='#0005';c.lineWidth=1.5;c.stroke();
   /* where the cable crosses itself: over loops cross on top, under loops cross underneath */
   const ang=l.t==='o'?-Math.PI/2:Math.PI/2,x=cx+off+Math.cos(ang+rot)*r*s*.0,y=cy+Math.sin(ang)*r*1.25*s;c.fillStyle=l.bad?'#c8664a':(l.t==='o'?'#d9d4c6':'#a9b4c2');c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill()});
  if(n){AK.label(c,'over',cx-r-34,cy-r*1.1,{s:13,col:'#d9d4c6'});AK.label(c,'under',cx-r-34,cy+r*1.1+12,{s:13,col:'#a9b4c2'})}},
 tape(c,x,y,w,a){c.save();c.translate(x,y);c.rotate(a||0);c.fillStyle='#1a1a1a';c.fillRect(-w/2,-9,w,18);c.fillStyle='#2a2a2a';for(let i=-w/2;i<w/2;i+=6)c.fillRect(i,-9,2,18);c.restore()},
 ramp(c,x,y,w,a){c.save();c.translate(x,y);c.rotate(a||0);c.fillStyle='#f2c230';c.fillRect(-w/2,-22,w,44);c.fillStyle='#111';for(let i=-w/2+6;i<w/2;i+=22){c.beginPath();c.moveTo(i,-22);c.lineTo(i+11,-22);c.lineTo(i+3,22);c.lineTo(i-8,22);c.closePath();c.fill()}c.restore()},
 person(c,x,y,col){c.fillStyle=col||'#5b7fa8';c.beginPath();c.arc(x,y-26,9,0,Math.PI*2);c.fill();c.fillRect(x-8,y-16,16,22);c.fillRect(x-7,y+6,5,16);c.fillRect(x+2,y+6,5,16)},
 check(c,x,y,ok){c.lineWidth=5;c.strokeStyle=ok?'#82ad8b':'#c8664a';c.beginPath();if(ok){c.moveTo(x-12,y);c.lineTo(x-3,y+10);c.lineTo(x+14,y-10)}else{c.moveTo(x-11,y-11);c.lineTo(x+11,y+11);c.moveTo(x+11,y-11);c.lineTo(x-11,y+11)}c.stroke()},
 ease:k=>k<0?0:k>1?1:k*k*(3-2*k)
};

/* ---------- the courses ---------- */
/* ================= KNOW YOUR CONNECTIONS (Level 1) =================
   Built from "Know Your Connections: Audio, Video & Lighting at a Glance"
   © Aracely Valencia | ADV Media Limited Company. All rights reserved.
   Facts and wording follow her handbook. */
const KYC_BY='© Aracely Valencia · ADV Media Limited Company';
Object.assign(AK,{
 speakon(c,x,y,s=1){AK.ring(c,x,y,32*s,'#2f3136','#8a8c92',3);AK.ring(c,x,y,22*s,'#15161a');c.fillStyle='#8a8c92';c.fillRect(x-4*s,y-34*s,8*s,8*s);[[-9,0],[9,0],[0,-9],[0,9]].forEach(([a,b])=>AK.ring(c,x+a*s,y+b*s,3.5*s,'#d9b45a'))},
 hdmi(c,x,y,s=1){c.fillStyle='#c9ccd2';c.beginPath();c.moveTo(x-34*s,y-12*s);c.lineTo(x+34*s,y-12*s);c.lineTo(x+34*s,y+2*s);c.lineTo(x+26*s,y+12*s);c.lineTo(x-26*s,y+12*s);c.lineTo(x-34*s,y+2*s);c.closePath();c.fill();c.fillStyle='#1a1b1f';c.fillRect(x-26*s,y-6*s,52*s,8*s);for(let i=0;i<10;i++){c.fillStyle='#d9b45a';c.fillRect(x-24*s+i*5*s,y-5*s,2.5*s,5*s)}},
 dmx5(c,x,y,s=1){AK.ring(c,x,y,34*s,'#7b7d84','#b9bbc1',3);AK.ring(c,x,y,26*s,'#26272c');for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5+Math.PI/5;AK.ring(c,x+Math.cos(a)*13*s,y+Math.sin(a)*13*s,3.6*s,'#d9b45a')}c.fillStyle='#b9bbc1';c.fillRect(x-4*s,y-36*s,8*s,7*s)},
 powercon(c,x,y,s=1,col){AK.ring(c,x,y,30*s,col||'#2f6fd6','#cfd8dc',3);AK.ring(c,x,y,18*s,'#15161a');[[-8,-4],[8,-4],[0,9]].forEach(([a,b])=>{c.fillStyle='#d9b45a';c.fillRect(x+a*s-2.5*s,y+b*s-5*s,5*s,10*s)})},
 socapex(c,x,y,s=1){AK.ring(c,x,y,36*s,'#3d3f46','#9a9ca3',3);AK.ring(c,x,y,28*s,'#1a1b1f');for(let i=0;i<19;i++){const r=i===0?0:i<7?10:20,n=i===0?1:i<7?6:12,k=i===0?0:i<7?i-1:i-7,a=k*Math.PI*2/n;AK.ring(c,x+Math.cos(a)*r*s,y+Math.sin(a)*r*s,2.6*s,'#d9b45a')}},
 iec(c,x,y,s=1){c.fillStyle='#1d1e22';c.strokeStyle='#8a8c92';c.lineWidth=3;c.beginPath();c.moveTo(x-28*s,y-18*s);c.lineTo(x+28*s,y-18*s);c.lineTo(x+28*s,y+6*s);c.lineTo(x+14*s,y+20*s);c.lineTo(x-14*s,y+20*s);c.lineTo(x-28*s,y+6*s);c.closePath();c.fill();c.stroke();[-14,0,14].forEach((a,i)=>{c.fillStyle='#0b0b0d';c.fillRect(x+a*s-3*s,y+(i===1?-12:-4)*s,6*s,12*s)})},
 true1(c,x,y,s=1){AK.ring(c,x,y,32*s,'#111','#f2c230',4);AK.ring(c,x,y,20*s,'#2a2b30');[[-8,-4],[8,-4],[0,9]].forEach(([a,b])=>{c.fillStyle='#d9b45a';c.fillRect(x+a*s-2.5*s,y+b*s-5*s,5*s,10*s)});AK.label(c,'IP65',x,y+52*s,{s:12*s,col:'#f2c230',b:1})},
 gobo(c,x,y,s=1,k=0){AK.ring(c,x,y,40*s,'#9a9ca3');c.fillStyle='#121317';for(let i=0;i<6;i++){c.save();c.translate(x,y);c.rotate(i*Math.PI/3+k);c.beginPath();c.ellipse(0,-20*s,6*s,13*s,0,0,Math.PI*2);c.fill();c.restore()}AK.ring(c,x,y,6*s,'#121317')},
 beam(c,x1,y1,x2,y2,w,col){const g=c.createLinearGradient(x1,y1,x2,y2);g.addColorStop(0,col||'rgba(255,240,210,.55)');g.addColorStop(1,'rgba(255,240,210,0)');c.fillStyle=g;c.beginPath();c.moveTo(x1-4,y1);c.lineTo(x1+4,y1);c.lineTo(x2+w,y2);c.lineTo(x2-w,y2);c.closePath();c.fill()},
 mix(c,cx,cy,cols,r){c.save();c.globalCompositeOperation='lighter';cols.forEach((col,i)=>{const a=-Math.PI/2+i*Math.PI*2/cols.length;const g=c.createRadialGradient(cx+Math.cos(a)*r*.55,cy+Math.sin(a)*r*.55,2,cx+Math.cos(a)*r*.55,cy+Math.sin(a)*r*.55,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(cx+Math.cos(a)*r*.55,cy+Math.sin(a)*r*.55,r,0,Math.PI*2);c.fill()});c.restore()},
 card(c,x,y,w,h,head,lines,col){c.fillStyle='#1b1c21';c.strokeStyle=col||'#3a3b42';c.lineWidth=2;c.beginPath();c.roundRect(x,y,w,h,12);c.fill();c.stroke();AK.label(c,head,x+14,y+30,{a:'left',b:1,s:19,col:col||ACC});(lines||[]).forEach((t,i)=>AK.label(c,t,x+14,y+58+i*24,{a:'left',s:15,col:'#d6d2c8'}))},
 credit(c){AK.label(c,KYC_BY,AC_W-12,AC_H-12,{a:'right',s:11,col:'#77797f'})}
});
const KYC=[
 {id:'kyc-audio',track:'kyc',n:'Audio connections',ic:'🎤',stat:'AUD',xp:90,by:KYC_BY,blurb:'XLR, NL Series, TRS and TS, how long each can run, signal flow and microphones.',
  steps:[
   {t:'Know Your Connections. Audio, video and lighting at a glance, essentials explained simply. Knowing your stuff means fewer mistakes, faster setups and better shows.',d:(c,k)=>{AK.label(c,'KNOW YOUR CONNECTIONS',AC_W/2,110,{b:1,s:16,col:'#9b978f'});AK.label(c,'Audio, Video & Lighting',AC_W/2,160,{b:1,s:34});AK.label(c,'at a Glance',AC_W/2,200,{b:1,s:34});AK.label(c,'Essentials explained simply',AC_W/2,240,{s:16,col:'#c4c0b8'});c.globalAlpha=AK.ease(k*2);AK.label(c,'by Aracely Valencia',AC_W/2,290,{s:18,col:ACC,b:1});c.globalAlpha=1;AK.credit(c)}},
   {t:'XLR is used for microphones. It has three pins or more, and a balanced XLR run can go up to 300 feet.',d:(c,k)=>{AK.title(c,'XLR','Microphones · 3-pin or more · up to 300 ft balanced');AK.xlrM(c,170,200,1.4);AK.cable(c,[[240,200],[240+340*AK.ease(k),200]],'#2a2b30',8);AK.label(c,Math.round(300*AK.ease(k))+' ft',420,250,{b:1,s:24,col:ACC});AK.credit(c)}},
   {t:'The Neutrik NL Series carries speaker level audio power. Depending on the gauge, a run can go up to about 100 feet.',d:(c,k)=>{AK.title(c,'NL Series (speakON)','Speaker-level power · up to 100 ft by gauge');AK.speakon(c,180,200,1.5);c.fillStyle='#2b2c31';c.beginPath();c.roundRect(420,140,120,140,10);c.fill();AK.ring(c,480,185,26,'#15161a','#55565c');AK.ring(c,480,245,18,'#15161a','#55565c');AK.cable(c,[[230,200],[420,210]],'#3a3b42',9);AK.credit(c)}},
   {t:'Quarter-inch jacks come in two kinds. TRS, tip ring sleeve, is stereo or balanced mono and runs up to 100 feet before distortion. TS, tip sleeve, is unbalanced and only runs about 20 feet.',d:(c,k)=>{AK.title(c,'TRS and TS','TRS up to 100 ft · TS up to 20 ft');AK.trs(c,300,160,1.4);AK.card(c,60,236,240,100,'TRS',['Stereo or balanced mono','~100 ft max']);AK.card(c,340,236,240,100,'TS',['Unbalanced','~20 ft max'],'#9b978f');AK.credit(c)}},
   {t:'Audio signal flow. Input source, then gain at the pre amp, then EQ, then the channel fader, then the mixer output, out to the front of house speaker.',d:(c,k)=>{AK.title(c,'Audio signal flow','Input → Gain → EQ → Fader → Output → FOH');['Input','Gain','EQ','Fader','Mix out','FOH'].forEach((t,i)=>{AK.box(c,14+i*104,160,92,56,t,k*6>i?ACC:null);if(i)AK.arrow(c,14+i*104-12,188,14+i*104-2,188)});AK.credit(c)}},
   {t:'Microphones. A dynamic mic like the SM58 is rugged, for close vocals, two to three inches away. A condenser sits two to three feet back and needs 48 volt phantom power. A lavalier clips on the lapel and gets its phantom power from the body pack batteries.',d:(c,k)=>{AK.title(c,'Microphones','Dynamic · Condenser · Lavalier');AK.card(c,24,110,190,170,'Dynamic',['e.g. SM58','2 to 3 in.','Rugged, close vocal']);AK.card(c,225,110,190,170,'Condenser',['e.g. MX412','2 to 3 ft','Needs 48V phantom']);AK.card(c,426,110,190,170,'Lavalier',['Body pack','Clipped on lapel','Phantom from pack']);AK.credit(c)}},
   {t:'Wavelength is the length of one complete wave cycle, from one peak, the crest, to the next peak, or from one valley, the trough, to the next. It tells us how long a sound wave is as it moves through the air.',d:(c,k)=>{AK.title(c,'Wavelength (λ)','Crest to crest, or trough to trough');c.strokeStyle=ACC;c.lineWidth=3;c.beginPath();for(let x=60;x<580;x+=3)c.lineTo(x,210-Math.sin((x-60)/82+k*4)*60);c.stroke();const p=60+82*(Math.PI/2-k*4%(Math.PI*2)+Math.PI*2*3)%(82*Math.PI*2);AK.label(c,'Peak (crest)',320,130,{s:14,col:'#c4c0b8'});AK.label(c,'Valley (trough)',320,300,{s:14,col:'#c4c0b8'});AK.credit(c)}},
   {t:'Analog signal travels as continuous electrical waves that copy the movement of air. It can pick up hum from power or radio, so it needs balanced cables like XLR and short runs, or DI boxes for long distances. Digital signal is sent as numbers instead of a wave.',d:(c,k)=>{AK.title(c,'Analog and digital','Continuous wave vs. numbers');c.strokeStyle='#d9a04a';c.lineWidth=3;c.beginPath();for(let x=40;x<300;x+=3)c.lineTo(x,200-Math.sin(x/18+k*6)*40);c.stroke();c.strokeStyle='#7fb2d9';c.beginPath();for(let x=340;x<600;x+=20){const v=Math.round(Math.sin(x/18+k*6)*3)/3;c.lineTo(x,200-v*40);c.lineTo(x+20,200-v*40)}c.stroke();AK.label(c,'Analog',170,290,{b:1});AK.label(c,'Digital',470,290,{b:1});AK.credit(c)}}
  ],drill:[{type:'order',chains:[{n:'Audio signal flow',s:['Input source','Gain (pre amp)','EQ','Channel fader','Mixer output','FOH speaker']}]},{type:'quiz',qs:[
   {q:'How far can a balanced XLR run go?',d:c=>AK.xlrM(c,320,180,2),o:['About 20 ft','About 100 ft','Up to 300 ft','Unlimited'],a:2,why:'A balanced XLR run can go up to 300 feet.'},
   {q:'Which connector carries speaker-level audio power?',d:c=>AK.speakon(c,320,180,2),o:['XLR','NL Series (speakON)','TS','BNC'],a:1,why:'The Neutrik NL Series carries speaker-level power, up to about 100 feet depending on gauge.'},
   {q:'A TS quarter-inch cable is unbalanced. About how long can it run before distortion?',d:c=>AK.trs(c,300,180,1.4),o:['20 ft','100 ft','300 ft','1,000 ft'],a:0,why:'TS is unbalanced, so keep it to about 20 feet. TRS goes up to about 100.'},
   {q:'Which mic needs 48V phantom power from the console?',o:['Dynamic (SM58)','Condenser','Every mic','None of them'],a:1,why:'Condensers need phantom power. A lav gets its phantom from the body pack batteries.'},
   {q:'How close should a dynamic vocal mic be to the source?',o:['2 to 3 inches','2 to 3 feet','Clipped to the lapel','10 feet'],a:0,why:'Dynamics like the SM58 work close, two to three inches from the source.'},
   {q:'What is a wavelength?',o:['How loud a sound is','One full cycle, peak to peak','The time between two songs','The cable length'],a:1,why:'One complete wave cycle, from one crest to the next or one trough to the next.'}
  ]}]},
 {id:'kyc-video',track:'kyc',n:'Video connections',ic:'📹',stat:'VID',xp:90,by:KYC_BY,blurb:'SDI, HDMI, coax and triax, fiber and SMPTE hybrid, CAT cable, and the words you hear in a video world.',
  steps:[
   {t:'SDI, serial digital interface, carries digital video over long distances on a BNC connector. Standard definition SDI can go up to 1000 feet, HD-SDI about 300 feet, and 12G-SDI often only 100 to 150 feet.',d:(c,k)=>{AK.title(c,'SDI','BNC · the higher the resolution, the shorter the run');AK.bnc(c,110,200,1.3);[['SD-SDI',1000],['HD-SDI',300],['12G-SDI',150]].forEach(([n,f],i)=>{const w=420*f/1000*AK.ease(k);c.fillStyle='#2b2c31';c.fillRect(190,140+i*50,420,20);c.fillStyle=ACC;c.fillRect(190,140+i*50,w,20);AK.label(c,n+'  '+(i===2?'100–150':f)+' ft',196,134+i*50,{a:'left',s:13,col:'#c4c0b8'})});AK.credit(c)}},
   {t:'HDMI carries video and audio in one cable. Standard HDMI tops out around 50 feet, and 25 feet is the safe number. Over 25 feet, you need active HDMI, SDI or fiber.',d:(c,k)=>{AK.title(c,'HDMI','25 ft safe · 50 ft max');AK.hdmi(c,140,200,1.6);c.fillStyle='#2b2c31';c.fillRect(230,190,380,20);c.fillStyle='#82ad8b';c.fillRect(230,190,190,20);c.fillStyle='#d9a04a';c.fillRect(420,190,190,20);AK.label(c,'25 ft',420,240,{b:1});AK.label(c,'Over 25 ft: active, SDI or fiber',420,170,{s:14,col:ACC});AK.credit(c)}},
   {t:'Coax and triax carry analog video on a twist lock connector, around 100 feet as the standard for signal.',d:(c,k)=>{AK.title(c,'Coax and triax','Analog video · twist-lock · ~100 ft');AK.ring(c,320,200,60,'#2a2b30');AK.ring(c,320,200,44,'#8a8c92');AK.ring(c,320,200,34,'#2a2b30');AK.ring(c,320,200,22,'#e8e2cf');AK.ring(c,320,200,6,'#d9b45a');AK.credit(c)}},
   {t:'Fiber carries video, data and control as pulses of light, often over miles without signal loss. SMPTE hybrid fiber adds power conductors, so one cable powers and connects a broadcast camera.',d:(c,k)=>{AK.title(c,'Fiber and SMPTE hybrid','Light pulses · miles · one-cable camera');AK.smpte(c,140,200,1.4);for(let i=0;i<8;i++){const x=230+((k*400+i*50)%380);AK.ring(c,x,200,5,'#7fd3ff')}c.strokeStyle='#7fd3ff55';c.lineWidth=10;c.beginPath();c.moveTo(220,200);c.lineTo(610,200);c.stroke();AK.credit(c)}},
   {t:'CAT cable. CAT5e handles up to one gigabit, for shorter video and data runs. CAT6 handles up to ten gigabits with more shielding, better for longer distances. CAT6a and CAT7 add tighter twists and shielding for high end installs.',d:(c,k)=>{AK.title(c,'CAT cable','5e · 6 · 6a / 7');AK.rj45(c,110,200,1.4);AK.card(c,200,110,130,150,'CAT5e',['1 Gbps','100 MHz','Shorter runs']);AK.card(c,345,110,130,150,'CAT6',['10 Gbps','250–500 MHz','Longer runs']);AK.card(c,490,110,130,150,'6a / 7',['Tighter twist','More shield','High-end']);AK.credit(c)}},
   {t:'Video words. A PTZ camera pans, tilts and zooms by remote. An ISO is a camera feed recorded on its own, not affected by switching. The switcher picks between inputs. The encoder turns the feed into a web stream, like RTMP, SRT or NDI.',d:(c,k)=>{AK.title(c,'Video basics','PTZ · ISO · Switcher · Encoder');['PTZ','ISO','Switcher','Encoder'].forEach((t,i)=>{if(k*5>i)AK.card(c,24+i*151,120,140,150,t,[['Pan, tilt,','zoom by remote'],['Separate','recording'],['Picks the','input'],['To RTMP,','SRT, NDI']][i])});AK.credit(c)}},
   {t:'More video words. The DSM, or confidence monitor, faces the presenter. IMAG puts the live camera on the big screen. The teleprompter shows the script on the lens. GFX are lower thirds, logos and titles. The BOH feed sends program backstage.',d:(c,k)=>{AK.title(c,'Video basics','DSM · IMAG · Prompter · GFX · BOH');['DSM','IMAG','Prompter','GFX','BOH feed'].forEach((t,i)=>{if(k*6>i)AK.card(c,16+i*123,130,114,130,t,[['Faces the','presenter'],['Camera on','big screen'],['Script on','the lens'],['Lower thirds,','logos'],['Program','backstage']][i])});AK.credit(c)}},
   {t:'Quick tip. Video over 25 feet? Use active HDMI, SDI or fiber. Signals longer than 250 feet will likely need a repeater, like a Decimator.',d:(c,k)=>{AK.title(c,'Quick tip','Over 25 ft · over 250 ft');AK.card(c,60,120,240,150,'Over 25 ft',['Active HDMI,','SDI or fiber']);AK.card(c,340,120,240,150,'Over 250 ft',['Add a repeater,','like a Decimator']);AK.credit(c)}}
  ],drill:[{type:'quiz',qs:[
   {q:'Which SDI format usually runs the shortest distance?',d:c=>AK.bnc(c,320,180,2),o:['SD-SDI','HD-SDI','12G-SDI','They are all the same'],a:2,why:'12G-SDI often only goes 100 to 150 feet. SD-SDI can go up to 1000.'},
   {q:'You need an HDMI run of 40 feet. What do you use?',d:c=>AK.hdmi(c,320,180,2),o:['Any HDMI cable','Active HDMI, SDI or fiber','A longer TS cable','Two HDMI cables taped together'],a:1,why:'Over 25 feet, go active HDMI, SDI or fiber.'},
   {q:'Which cable adds power conductors so one cable can run a broadcast camera?',d:c=>AK.smpte(c,320,180,2),o:['CAT5e','HDMI','SMPTE hybrid fiber','Coax'],a:2,why:'SMPTE hybrid fiber carries video, data and control, plus power.'},
   {q:'What is an ISO?',o:['The program feed','A camera feed recorded on its own','A lighting color','An audio cable'],a:1,why:'An ISO is recorded separately and is not affected by switching. Used for editing or backup.'},
   {q:'Which screen faces the presenter so they can see slides or the camera?',o:['IMAG','DSM (confidence monitor)','BOH feed','GFX'],a:1,why:'The DSM, or confidence monitor, faces the presenter.'},
   {q:'Your SDI run is 300 feet. What might you need?',o:['Nothing','A repeater like a Decimator','A TRS adapter','A gel'],a:1,why:'Signals longer than 250 feet will likely need a repeater.'}
  ]}]},
 {id:'kyc-light',track:'kyc',n:'Lighting',ic:'💡',stat:'LGT',xp:90,by:KYC_BY,blurb:'DMX, terminators, gobos, gels, color mixing and the fixtures you will hang.',
  steps:[
   {t:'DMX, digital multiplex, comes in 3 pin or 5 pin. It looks like XLR but carries digital lighting data. DMX is not XLR. They look alike but serve different systems, and audio cable uses a larger gauge for signal clarity.',d:(c,k)=>{AK.title(c,'DMX ≠ XLR','3 or 5 pin · lighting data');AK.dmx5(c,190,200,1.5);AK.xlrM(c,450,200,1.5);AK.label(c,'DMX (5-pin)',190,290,{b:1});AK.label(c,'Audio XLR',450,290,{b:1});if(k>.4){c.strokeStyle='#c8664a';c.lineWidth=5;c.beginPath();c.moveTo(300,200);c.lineTo(340,200);c.moveTo(310,185);c.lineTo(330,215);c.stroke()}AK.credit(c)}},
   {t:'Do you need to terminate your DMX run? Probably not. A terminator is a little plug with a resistor in the last fixture. Consider one for runs over 300 feet, 30 or more fixtures daisy chained, weird flickering, or older fixtures.',d:(c,k)=>{AK.title(c,'DMX terminator','A plug with a resistor in the last fixture');for(let i=0;i<5;i++){c.fillStyle='#2b2c31';c.fillRect(40+i*110,150,70,50);if(i)AK.cable(c,[[110+(i-1)*110,175],[40+i*110,175]],'#3a3b42',5)}c.fillStyle=ACC;c.fillRect(590,165,22,20);AK.label(c,'Over 300 ft · 30+ fixtures · flicker · older fixtures',320,270,{s:15,col:'#c4c0b8'});AK.credit(c)}},
   {t:'Gobos are stencils that shape projected light. Gobo means goes before optics. Gels are color sheets. They were once gelatin, and now are usually polyester, like Roscolux or Lee filters.',d:(c,k)=>{AK.title(c,'Gobos and gels','Shape the light · color the light');AK.gobo(c,170,200,1.3,k*2);AK.beam(c,170,240,170,350,60);c.fillStyle='rgba(217,80,140,.6)';c.fillRect(400,130,90,130);c.fillStyle='rgba(80,140,217,.6)';c.fillRect(450,160,90,130);AK.label(c,'Gobo',170,120,{b:1});AK.label(c,'Gels',470,110,{b:1});AK.credit(c)}},
   {t:'RGB, red green and blue, mixes millions of colors. RGBY adds yellow for brighter whites. RGBA adds amber for warmth and skin tones. RGBYA combines both, for smooth blending in intelligent fixtures.',d:(c,k)=>{AK.title(c,'Color mixing','RGB · RGBY · RGBA · RGBYA');const sets=[['rgba(255,40,40,.9)','rgba(40,255,40,.9)','rgba(60,80,255,.9)'],['rgba(255,40,40,.9)','rgba(40,255,40,.9)','rgba(60,80,255,.9)','rgba(255,230,40,.9)'],['rgba(255,40,40,.9)','rgba(40,255,40,.9)','rgba(60,80,255,.9)','rgba(255,150,30,.9)']];sets.forEach((s,i)=>{if(k*4>i){AK.mix(c,120+i*200,200,s,50);AK.label(c,['RGB','RGBY','RGBA'][i],120+i*200,300,{b:1})}});AK.credit(c)}},
   {t:'Fixtures. An ellipsoidal, or Leko, gives a sharp focusable beam, shapes it with shutters and can hold gobos. A Fresnel is soft and diffused. A Par can is intense and not focusable, often gelled.',d:(c,k)=>{AK.title(c,'Fixtures','Leko · Fresnel · Par');[['Leko',8,'rgba(255,240,210,.7)'],['Fresnel',60,'rgba(255,240,210,.35)'],['Par',35,'rgba(255,200,150,.6)']].forEach(([n,w,col],i)=>{const x=120+i*200;c.fillStyle='#2b2c31';c.fillRect(x-22,100,44,34);AK.beam(c,x,134,x,300,w,col);AK.label(c,n,x,326,{b:1})});AK.credit(c)}},
   {t:'A spotlight is a manually run beam that follows a performer across the stage. House lights light the audience area. A moving light is intelligent: it can pan, tilt, change color and change gobos by remote.',d:(c,k)=>{AK.title(c,'Fixtures','Spotlight · House · Moving light');c.fillStyle='#2b2c31';c.fillRect(100,100,44,34);const tx=200+Math.sin(k*6)*120;AK.beam(c,122,134,tx,310,30);AK.person(c,tx,300,'#d39a3a');c.fillStyle='#2b2c31';c.fillRect(470,100,44,34);AK.beam(c,492,134,492+Math.sin(k*9)*90,310,24,`hsla(${k*360},80%,60%,.6)`);AK.label(c,'Spot',122,92,{b:1});AK.label(c,'Moving light',492,92,{b:1});AK.credit(c)}}
  ],drill:[{type:'quiz',qs:[
   {q:'Can you use an audio XLR cable for DMX?',d:c=>{AK.dmx5(c,220,180,1.6);AK.xlrM(c,420,180,1.6)},o:['Yes, they are the same','No, DMX is not XLR','Only for short runs','Only with 5 pins'],a:1,why:'DMX ≠ XLR. They look alike but serve different systems.'},
   {q:'When should you think about a DMX terminator?',o:['Every single show','Runs over 300 ft, 30+ fixtures, or flicker','Only for audio','Never'],a:1,why:'Probably not needed on short clean runs. Consider one for long runs, big chains, flicker or older fixtures.'},
   {q:'What does a gobo do?',d:c=>AK.gobo(c,320,180,1.6),o:['Colors the light','Shapes projected light','Dims the light','Powers the fixture'],a:1,why:'A gobo is a stencil that shapes projected light.'},
   {q:'Which color mix adds amber for warmth and skin tones?',o:['RGB','RGBY','RGBA','RGBW'],a:2,why:'RGBA adds amber, filling the gap between red and yellow.'},
   {q:'Which fixture gives a sharp, focusable beam with shutters and can hold gobos?',o:['Fresnel','Par can','Ellipsoidal (Leko)','House light'],a:2,why:'The ellipsoidal, or Leko, is sharp and shapeable.'},
   {q:'Which fixture can pan, tilt and change color and gobos remotely?',o:['Par can','Moving light','Spotlight','Fresnel'],a:1,why:'A moving light is an intelligent fixture.'}
  ]}]},
 {id:'kyc-power',track:'kyc',n:'Power',ic:'⚡',stat:'TEC',xp:110,by:KYC_BY,blurb:'Edison, Socapex, IEC, powerCON, True1, power words, W=A×V, the delay formula and feeder cables.',
  steps:[
   {t:'Edison is the everyday power connection for stage lighting. Keep runs to 100 feet, with 12 or 14 gauge for long runs. Socapex is multi line power for lighting, 19 pins, running 100 to 150 feet depending on the current.',d:(c,k)=>{AK.title(c,'Edison and Socapex','100 ft · 12/14 AWG · 19 pins');AK.edison(c,180,200,1.4);AK.socapex(c,460,200,1.4);AK.label(c,'Edison',180,290,{b:1});AK.label(c,'Socapex',460,290,{b:1});AK.credit(c)}},
   {t:'The IEC C13 is the D plug used on speakers, projectors and small lighting gear. It mates with a C14 inlet.',d:(c,k)=>{AK.title(c,'IEC C13 / C14','The D plug');AK.iec(c,320,200,2);AK.credit(c)}},
   {t:'PowerCON is Neutrik\'s locking AC connector. Blue is power in, gray is power out, up to 100 feet. True1 is lockable and waterproof, IP65, and rated to disconnect under load, unlike standard powerCON. You will see it on LED walls, moving lights and outdoor rigs.',d:(c,k)=>{AK.title(c,'PowerCON and True1','Blue in · gray out · True1 is IP65');AK.powercon(c,130,200,1.3,'#2f6fd6');AK.powercon(c,300,200,1.3,'#9aa3ad');AK.true1(c,480,200,1.3);AK.label(c,'In',130,270,{b:1});AK.label(c,'Out',300,270,{b:1});AK.label(c,'True1',480,290,{b:1});AK.credit(c)}},
   {t:'Power words. A circuit is a closed path for electricity. AC is alternating current, DC is direct current. A feeder is the large copper cable for three phase power, with Cam-Lok connectors. A doghouse is a smaller on site distro.',d:(c,k)=>{AK.title(c,'Power words','Circuit · AC/DC · Feeder · Cam-Lok · Doghouse');['Circuit','AC / DC','Feeder','Cam-Lok','Doghouse'].forEach((t,i)=>{if(k*6>i)AK.card(c,16+i*123,130,114,120,t,[['Closed','path'],['Alternating /','Direct'],['3-phase','copper'],['Locks on','feeder'],['Small','distro']][i])});AK.credit(c)}},
   {t:'The power formula. Watts equals amps times volts. Rearrange it: amps equals watts divided by volts to find current draw. It helps you avoid tripping breakers and know what your distro can handle.',d:(c,k)=>{AK.title(c,'W = A × V','Watts = Amps × Volts');AK.label(c,'W = A × V',AC_W/2,150,{b:1,s:52,col:ACC});const w=Math.round(1800*AK.ease(k));AK.label(c,`${w} W ÷ 120 V = ${(w/120).toFixed(1)} A`,AC_W/2,230,{b:1,s:26});AK.label(c,'A = W ÷ V    ·    V = W ÷ A',AC_W/2,280,{s:18,col:'#c4c0b8'});AK.credit(c)}},
   {t:'The delay formula. Find the distance difference between speakers, divide by the speed of sound, 1125 feet per second or 343 meters per second, and multiply by 1000 for milliseconds. A sub one meter closer gets about 2.9 milliseconds of delay.',d:(c,k)=>{AK.title(c,'Delay','Distance ÷ speed of sound × 1000 = ms');c.fillStyle='#2b2c31';c.fillRect(80,160,60,90);c.fillRect(480,160,60,90);for(let i=0;i<4;i++){c.strokeStyle=`rgba(217,160,74,${.6-i*.12})`;c.lineWidth=3;c.beginPath();c.arc(140,205,(k*300+i*60)%300,-.5,.5);c.stroke()}AK.label(c,'1 m ÷ 343 × 1000 ≈ 2.9 ms',AC_W/2,300,{b:1,s:22});AK.credit(c)}},
   {t:'Feeder cables come in sets of five. Green is ground, white is neutral, and black, red and blue are the three hot legs. Plug in green, white, then the hots, black, red, blue. Green is clean, blue is last to do. To strike, reverse it. Blue goes first, green goes home.',d:(c,k)=>{AK.title(c,'Feeder cables 101','Green is clean, blue is last to do');const cols=[['#3f8f4f','Ground'],['#e8e4dc','Neutral'],['#1d1e22','Hot'],['#c8443a','Hot'],['#2f6fd6','Hot']];cols.forEach(([col,n],i)=>{const on=k*6>i;c.fillStyle=col;c.strokeStyle='#55565c';c.lineWidth=2;c.beginPath();c.roundRect(60+i*110,140,80,80,10);c.fill();c.stroke();AK.label(c,(i+1)+'',100+i*110,190,{b:1,s:26,col:i===1?'#111':'#fff'});AK.label(c,n,100+i*110,245,{s:14,col:'#c4c0b8'});if(on)AK.check(c,100+i*110,280,true)});AK.credit(c)}},
   {t:'Never coil a live feeder cable. A loop of energized feeder turns into an electromagnet. It heats up and risks fire or shock. Lay it flat or in a figure eight.',d:(c,k)=>{AK.title(c,'Never coil a live feeder','Flat or figure 8');c.strokeStyle='#3a3b42';c.lineWidth=10;c.beginPath();for(let a=0;a<Math.PI*2*AK.ease(k)+.01;a+=.05){const x=320+Math.sin(a)*150,y=210+Math.sin(a*2)*50;a?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();AK.label(c,'Figure 8',320,320,{b:1,col:'#82ad8b'});AK.credit(c)}}
  ],drill:[{type:'order',chains:[{n:'Plug in a feeder set',s:['Green (ground)','White (neutral)','Black (hot)','Red (hot)','Blue (hot)']},{n:'Strike the feeder set',s:['Blue (hot)','Red (hot)','Black (hot)','White (neutral)','Green (ground)']}]},{type:'quiz',qs:[
   {q:'A light draws 1,200 watts on a 120 volt circuit. How many amps?',o:['1 amp','10 amps','100 amps','1,440 amps'],a:1,why:'A = W ÷ V. 1,200 ÷ 120 = 10 amps.'},
   {q:'Your 20 amp, 120 volt circuit can handle how many watts?',o:['140 W','600 W','2,400 W','24,000 W'],a:2,why:'W = A × V. 20 × 120 = 2,400 watts.'},
   {q:'On a powerCON, which color is power in?',d:c=>{AK.powercon(c,220,180,1.5,'#2f6fd6');AK.powercon(c,420,180,1.5,'#9aa3ad')},o:['Gray','Blue','Either','Yellow'],a:1,why:'Blue is power in, gray is power out.'},
   {q:'Which connector is rated to disconnect under load and is waterproof?',o:['Edison','Standard powerCON','True1','IEC C13'],a:2,why:'True1 is IP65 and designed to disconnect under load.'},
   {q:'A sub is 1 meter closer than the main. About how much delay do you add?',o:['0.3 ms','2.9 ms','29 ms','343 ms'],a:1,why:'1 ÷ 343 × 1000 ≈ 2.9 milliseconds.'},
   {q:'What do you do with extra feeder cable while it is live?',o:['Coil it neatly','Lay it flat or in a figure 8','Tape it in a loop','Hang it from truss'],a:1,why:'Never coil a live feeder. It can act like an electromagnet. Lay it flat or in a figure 8.'}
  ]}]}
];
const KYC_NEXT={n:'Patch Like a Pro: Signal Flow Made Simple',ic:'🎚️',blurb:'Level 2: operator setup. Signal flow, gain structure, EQ, aux sends, monitor mixes, phantom power and feedback prevention. Coming soon from Aracely Valencia.'};

const CREW_COURSES=[
 {id:'wrap',track:'crew',n:'Over-under wrap',ic:'🌀',stat:'TEC',xp:100,blurb:'The one way to coil cable on a pro crew. No twists, no kinks, and it throws out straight every time.',
  steps:[
   {t:'Every cable you strike gets coiled over-under. Done right, the cable lies flat, never kinks, and throws out straight the next time someone runs it.',d:(c,k)=>{AK.title(c,'Over-under','The pro way to coil');AK.coil(c,320,210,Array.from({length:Math.floor(1+k*10)},(_,i)=>({t:i%2?'u':'o'})),70)}},
   {t:'Never wrap cable around your elbow. Every loop puts a full twist in it. The twists add up, the cable kinks, and the copper inside breaks over time.',d:(c,k)=>{AK.title(c,'Never the elbow','Every loop adds a twist');AK.person(c,180,250,'#7a6a5a');c.strokeStyle='#d9d4c6';c.lineWidth=6;for(let i=0;i<Math.floor(k*6)+1;i++){c.beginPath();c.ellipse(196,208,36,14,.6,0,Math.PI*2);c.stroke()}const tw=Math.min(1,k*1.2);AK.label(c,'Twist',470,140,{b:1});c.fillStyle='#2b2c31';c.fillRect(390,160,160,16);c.fillStyle='#c8664a';c.fillRect(390,160,160*tw,16);if(k>.6)AK.check(c,470,230,false)}},
   {t:'Loop one is the over. Hold the cable in one hand, bring the other hand out and back to form a normal loop, giving the cable a small roll with your fingers so it lays flat.',d:(c,k)=>{AK.title(c,'Loop 1: OVER','A normal loop with a small roll');AK.coil(c,320,215,[{t:'o',sz:.2+.8*AK.ease(k)}],80);AK.label(c,'OVER',320,348,{b:1,s:24,col:'#d9d4c6'});AK.arrow(c,430,140,430+30*Math.cos(k*6),140+30*Math.sin(k*6),'#d9d4c6')}},
   {t:'Loop two is the under. Flip your wrist so the cable comes up from underneath, then lay the loop on top. This roll goes the opposite way and cancels the twist from the over.',d:(c,k)=>{AK.title(c,'Loop 2: UNDER','Flip the wrist · opposite roll');AK.coil(c,320,215,[{t:'o'},{t:'u',sz:.2+.8*AK.ease(k)}],80);AK.label(c,'UNDER',320,348,{b:1,s:24,col:'#a9b4c2'});AK.arrow(c,430,140,430+30*Math.cos(-k*6),140+30*Math.sin(-k*6),'#a9b4c2')}},
   {t:'Then over, under, over, under, all the way down. Keep the loops the same size. If you lose track, look at the last loop: if it sits inside, the next one is the other kind.',d:(c,k)=>{AK.title(c,'Keep alternating','Same size loops');const n=Math.floor(2+k*10);AK.coil(c,320,210,Array.from({length:n},(_,i)=>({t:i%2?'u':'o'})),72);AK.label(c,n%2?'next: UNDER':'next: OVER',320,335,{b:1,s:20,col:ACC});c.fillStyle='#2b2c31';c.fillRect(480,300,130,12);c.fillStyle='#82ad8b';c.fillRect(480,300,6,12);AK.label(c,'Twist: zero',545,290,{s:13,col:'#82ad8b'})}},
   {t:'Finish with the tie line or velcro on the cable, wrapped around the coil, not tucked through it. Check both ends are clean, then it goes in the case.',d:(c,k)=>{AK.title(c,'Tie it off','Velcro around the coil');AK.coil(c,320,210,Array.from({length:12},(_,i)=>({t:i%2?'u':'o'})),72);c.fillStyle='#c8664a';const h=40*AK.ease(k);c.fillRect(300,210-h/2-90*0,40,h);AK.label(c,'velcro',320,300,{s:14,col:'#c8664a'});if(k>.7)AK.check(c,470,200,true)}},
   {t:'To throw it out, hold the end and toss the coil. If it was wrapped over-under it unrolls in a straight line, with no knots. That is how a crew can tell who wrapped it.',d:(c,k)=>{AK.title(c,'Throw it out','Straight, no knots');const x=120+420*AK.ease(k);AK.cable(c,[[120,260],[x,260]],'#2a2b30',8);if(k<.95)AK.coil(c,x,230,Array.from({length:Math.max(1,Math.floor(10*(1-k)))},(_,i)=>({t:i%2?'u':'o'})),30)}}
  ],drill:'wrap'},
 {id:'run',track:'crew',n:'Running cable safely',ic:'🦺',stat:'TEC',xp:90,blurb:'Where cable goes, how to cross a walkway, gaff not duct, service loops and labels.',
  steps:[
   {t:'A cable run is a trip hazard until you make it safe. The rule is simple: walls, edges and corners first. Never across a walkway if you can go around it.',d:(c,k)=>{AK.bg(c,'#1a1c20');c.fillStyle='#2a2c33';c.fillRect(260,0,120,AC_H);AK.label(c,'WALKWAY',320,340,{b:1,s:13,col:'#77797f'});AK.box(c,40,60,120,50,'Stage box');AK.box(c,480,250,120,50,'FOH');const p=[[100,110],[100,330],[230,330],[230,10],[410,10],[410,330],[540,330],[540,300]];AK.title(c,'Run it along the edges','Walls first, never the walkway');const n=Math.max(2,Math.floor(p.length*AK.ease(k))+1);AK.cable(c,p.slice(0,Math.min(n,p.length)),'#3a3b42',7);if(k>.5){AK.cable(c,[[100,110],[100,180],[540,180],[540,250]],'#c8664a',4);AK.check(c,320,180,false)}c.fillStyle='#1a1c20cc';c.fillRect(150,18,340,64);AK.title(c,'Run it along the edges','Walls first, never the walkway')}},
   {t:'When you have to cross a path, use a cable ramp. People and carts roll over it, and the cable sits protected in its channel. Tape is not a crossing.',d:(c,k)=>{AK.bg(c,'#1a1c20');AK.title(c,'Crossing a path','Cable ramp, every time');c.fillStyle='#2a2c33';c.fillRect(0,140,AC_W,90);AK.cable(c,[[320,0],[320,AC_H]],'#3a3b42',7);AK.ramp(c,320,185,140*AK.ease(k*1.5),Math.PI/2);if(k>.5){AK.person(c,180+200*(k-.5)*2,205,'#8a9bb0')}c.fillStyle='#1a1c20cc';c.fillRect(170,18,300,64);AK.title(c,'Crossing a path','Cable ramp, every time')}},
   {t:'Tape cable down with gaff tape, never duct tape. Gaff holds, tears by hand and peels off clean. Duct tape leaves sticky residue on the floor and on the cable.',d:(c,k)=>{AK.bg(c,'#22242a');AK.title(c,'Gaff, not duct','Holds, tears by hand, peels clean');AK.cable(c,[[60,200],[580,200]],'#3a3b42',8);[150,320,490].forEach((x,i)=>{if(k*4>i+.3)AK.tape(c,x,200,60,0)});AK.label(c,'every few feet, and at every edge it could catch',320,270,{s:15,col:'#9b978f'})}},
   {t:'Leave a service loop at both ends, a little slack coiled near the gear. When someone bumps a stand or moves a camera, the loop takes the pull, not the connector.',d:(c,k)=>{AK.title(c,'Service loop','Slack at both ends');AK.box(c,470,150,130,70,'Console');AK.cable(c,[[40,185],[330,185]],'#3a3b42',7);c.strokeStyle='#3a3b42';c.lineWidth=7;c.beginPath();c.ellipse(380,215,40*AK.ease(k),26*AK.ease(k),0,0,Math.PI*2);c.stroke();AK.cable(c,[[330,185],[360,195]],'#3a3b42',7);AK.cable(c,[[420,200],[470,185]],'#3a3b42',7)}},
   {t:'Label both ends with what it is and where it goes, like CAM 2 or MIC 7. When something goes wrong mid show, nobody has to trace a cable across the building.',d:(c,k)=>{AK.title(c,'Label both ends','CAM 2 · MIC 7 · DMX 1');AK.cable(c,[[80,200],[560,200]],'#3a3b42',8);[[90,'CAM 2'],[550,'CAM 2']].forEach(([x,t],i)=>{if(k*3>i){c.fillStyle='#f2efe6';c.fillRect(x-36,182,72,36);AK.label(c,t,x,206,{b:1,col:'#111'})}})}},
   {t:'And keep audio away from power. Run them apart, and if they have to meet, cross at ninety degrees. Running them side by side is how hum gets into a mix.',d:(c,k)=>{AK.title(c,'Audio away from power','Apart, or cross at 90°');AK.cable(c,[[60,140],[580,140]],'#3a3b42',8);AK.cable(c,[[60,260],[580,260]],'#6b4a2a',8);AK.label(c,'Audio',60,124,{a:'left',s:13,col:'#9b978f'});AK.label(c,'Power',60,288,{a:'left',s:13,col:'#9b978f'});c.strokeStyle='#82ad8b';c.lineWidth=2;c.setLineDash([6,6]);c.beginPath();c.moveTo(320,150);c.lineTo(320,250);c.stroke();c.setLineDash([]);AK.label(c,'distance',332,205,{a:'left',s:14,col:'#82ad8b'})}}
  ],drill:'run'},
 {id:'flow',track:'crew',n:'Signal flow',ic:'🎛️',stat:'TEC',xp:90,blurb:'Follow the picture from the camera to the screen and the sound from the mic to the speakers.',
  steps:[
   {t:'Signal flow is the order a signal travels. When something breaks, you follow it from the source down the line until you find where it stops.',d:(c,k)=>{AK.title(c,'Signal flow','Source to destination');const B=['Source','Cable','Processing','Output'];B.forEach((t,i)=>{if(k*5>i){AK.box(c,40+i*150,150,120,60,t,i<=k*5-1?ACC:null);if(i)AK.arrow(c,40+i*150-28,180,40+i*150-4,180)}})}},
   {t:'Video. The camera sends its picture down SMPTE fiber to its CCU. The CCU is where the shader sets exposure and color. From there SDI goes to the switcher.',d:(c,k)=>{AK.title(c,'Video: camera to switcher','Camera → fiber → CCU → SDI → switcher');const B=['Camera','CCU','Switcher'];B.forEach((t,i)=>{AK.box(c,60+i*200,150,140,60,t,k*3>i?ACC:null)});AK.label(c,'SMPTE fiber',230,140,{s:13,col:'#7fd3ff'});AK.label(c,'SDI',430,140,{s:13,col:'#9b978f'});const x=200+400*(k%1);AK.ring(c,Math.min(x,600),180,6,ACC)}},
   {t:'The director picks a shot and the switcher puts it on program. Program goes out to the stream encoder, the recorder and the video board.',d:(c,k)=>{AK.title(c,'Video: switcher out','Program → stream · record · board');AK.box(c,40,150,150,60,'Switcher',ACC);['Stream','Record','Video board'].forEach((t,i)=>{if(k*4>i+.5){AK.box(c,420,60+i*100,170,56,t);AK.arrow(c,195,180,415,88+i*100)}})}},
   {t:'Audio. A mic plugs into the stage box. The snake carries every channel to the console at front of house. The console mixes it and sends it to the amps and speakers, and a feed to the broadcast.',d:(c,k)=>{AK.title(c,'Audio: mic to speakers','Mic → stage box → snake → console → PA');const B=['Mic','Stage box','Console','PA'];B.forEach((t,i)=>{AK.box(c,20+i*158,160,130,56,t,k*4>i?ACC:null);if(i)AK.arrow(c,20+i*158-26,188,20+i*158-4,188)});AK.label(c,'snake',336,150,{s:13,col:'#9b978f'})}},
   {t:'When there is no signal, start at the source and walk down the line. Is the camera on, is the fiber seated, is the CCU powered, is the switcher input routed. Fix the first link that fails.',d:(c,k)=>{AK.title(c,'Troubleshooting','Walk the line from the source');const B=['Camera','Fiber','CCU','Switcher'];const bad=2;B.forEach((t,i)=>{AK.box(c,30+i*155,160,130,56,t,i===Math.floor(k*4)?ACC:null);if(k*4>i+.6)AK.check(c,95+i*155,250,i!==bad)})}}
  ],drill:'flow'}
];
const COURSES=[...KYC,...CREW_COURSES];

/* ---------- lesson player ---------- */
function acOpen(html){$('#overlay').hidden=false;$('#overlay').innerHTML=html;const cv=$('#acc');return cv.getContext('2d')}
function acShell(title,sub){return `<div style="max-width:900px;margin:0 auto"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><h2 style="margin:0">${esc(title)}</h2><span class="small muted" id="acsub">${esc(sub||'')}</span></div>
 <canvas id="acc" width="${AC_W}" height="${AC_H}" style="width:100%;display:block;margin:8px 0;border-radius:12px;border:2px solid #3a3b42;aspect-ratio:16/9;background:#000"></canvas>
 <div id="accap" style="min-height:3.2em;font-size:17px;line-height:1.45;background:#1b1c21;border-radius:10px;padding:10px 14px"></div>
 <div id="acctl" class="mgbar" style="margin-top:10px;max-width:none"></div></div>`}
function playLesson(co,done){
 let i=0,t0=performance.now(),paused=false,pausedAt=0;const born=performance.now();
 const c=acOpen(acShell(co.n,co.by?'Lesson · '+co.by:'Lesson'));
 const dur=s=>Math.max(5200,s.t.length*62)/acRate;
 const ctl=$('#acctl');
 ctl.innerHTML=`<span><button id="acprev">◀ Back</button> <button id="acplay">Pause</button> <button id="acnext" class="primary">Next ▶</button></span><span><button id="acvoice">${acVoice?'Voice on':'Voice off'}</button> ${acVoiceSelect()} ${acPaceSelect()} <button id="acskip">Skip to practice</button> <button id="acx">Exit (B)</button></span>`;
 const go=n=>{i=n;t0=performance.now();paused=false;$('#acplay').textContent='Pause';if(i>=co.steps.length){acHush();OV=null;done();return}$('#accap').textContent=co.steps[i].t;$('#acsub').textContent=`Part ${i+1} of ${co.steps.length}`+(co.by?' · '+co.by:'');acSpeak(co.steps[i].t)};
 $('#acprev').onclick=()=>go(Math.max(0,i-1));$('#acnext').onclick=()=>go(i+1);
 $('#acplay').onclick=()=>{paused=!paused;if(paused){pausedAt=performance.now();acHush()}else{t0+=performance.now()-pausedAt;acSpeak(co.steps[i].t)}$('#acplay').textContent=paused?'Play':'Pause'};
 $('#acvoice').onclick=()=>{acVoice=!acVoice;try{localStorage.setItem('sd_ac_voice',acVoice?'1':'0')}catch(e){}$('#acvoice').textContent=acVoice?'Voice on':'Voice off';if(acVoice)acSpeak(co.steps[i].t);else acHush()};
 $('#acskip').onclick=()=>{acHush();OV=null;done()};
 if($('#acvname'))$('#acvname').onchange=e=>{acVoiceName=e.target.value;try{localStorage.setItem('sd_ac_vname',acVoiceName)}catch(_){}acVoice=true;$('#acvoice').textContent='Voice on';acSpeak(co.steps[i].t)};
 if($('#acpace'))$('#acpace').onchange=e=>{acRate=+e.target.value||1;try{localStorage.setItem('sd_ac_rate',acRate)}catch(_){}go(i)};
 const exit=()=>{acHush();closeOV()};$('#acx').onclick=exit;
 go(0);
 OV={live:false,update(dt){if(!$('#acc'))return;if(just('b')){exit();return}if(just('a')){go(i+1);return}if(just('right')){go(i+1);return}if(just('left')){go(Math.max(0,i-1));return}
  const now=paused?pausedAt:performance.now(),s=co.steps[i];if(!s)return;const k=Math.min(1,(now-t0)/dur(s));
  AK.bg(c);AK.grid(c);s.d(c,k);
  /* letterbox bars slide away at the start, like a cutscene */
  const bars=Math.max(0,1-(performance.now()-born)/900);if(bars>0){c.fillStyle='#000';c.fillRect(0,0,AC_W,60*bars);c.fillRect(0,AC_H-60*bars,AC_W,60*bars)}
  c.fillStyle='#ffffff22';c.fillRect(0,AC_H-4,AC_W,4);c.fillStyle=ACC;c.fillRect(0,AC_H-4,AC_W*((i+k)/co.steps.length),4);
  if(!paused&&k>=1&&now-t0>dur(s)+900&&(!acTalking||now>acTalkUntil))go(i+1)}};
}

/* ---------- drills ---------- */
function drillQuiz(co,qs,done){
 let i=0,score=0,picked=null;
 const c=acOpen(acShell(co.n,'Practice'));
 const show=()=>{picked=null;const q=qs[i];$('#acsub').textContent=`Question ${i+1} of ${qs.length}`;$('#accap').textContent=q.q;
  $('#acctl').innerHTML=`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;width:100%">${q.o.map((o,j)=>`<button data-o="${j}" style="text-align:left;padding:12px">${esc(o)}</button>`).join('')}</div>`;
  $('#acctl').querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>answer(+b.dataset.o))};
 const answer=j=>{if(picked!==null)return;picked=j;const q=qs[i],ok=j===q.a;if(ok)score++;beep(ok?880:220,.15);
  $('#acctl').querySelectorAll('[data-o]').forEach(b=>{const n=+b.dataset.o;if(n===q.a)b.style.borderColor='#82ad8b';if(n===j&&!ok)b.style.borderColor='#c8664a';b.disabled=true});
  $('#accap').innerHTML=`<b style="color:${ok?'#82ad8b':'#c8664a'}">${ok?'Right.':'Not quite.'}</b> ${esc(q.why)}`;acSpeak((ok?'Right. ':'Not quite. ')+q.why);
  $('#acctl').insertAdjacentHTML('beforeend',`<div style="width:100%;text-align:right;margin-top:6px"><button class="primary" id="acnq">${i+1<qs.length?'Next question ▶':'Finish'}</button></div>`);$('#acnq').onclick=next};
 const next=()=>{i++;acHush();if(i>=qs.length){OV=null;done(score/qs.length);return}show()};
 show();
 OV={live:false,update(){if(!$('#acc'))return;if(just('b')){acHush();closeOV();return}if(just('a')&&picked!==null){next();return}AK.bg(c);AK.grid(c);const q=qs[i];if(q&&q.d)q.d(c,picked===null?null:picked===q.a)}};
}
const AC_DRILL={
 run:(co,done)=>drillQuiz(co,[
  {q:'Your mic run has to cross the main aisle where guests walk. What do you do?',d:c=>{AK.bg(c,'#1a1c20');c.fillStyle='#2a2c33';c.fillRect(0,130,AC_W,100);AK.cable(c,[[320,0],[320,AC_H]],'#3a3b42',7);AK.person(c,200,195,'#8a9bb0')},o:['Gaff it flat and hope','Put it under a cable ramp','Duct tape it down','Leave it, people will step over it'],a:1,why:'A ramp protects the cable and keeps people from tripping. Tape is not a crossing.'},
  {q:'Which tape do you use to secure cable to a floor?',d:c=>{AK.tape(c,320,180,200,0)},o:['Duct tape','Gaff tape','Electrical tape','Masking tape'],a:1,why:'Gaff tears by hand and peels clean. Duct tape leaves residue on the floor and the cable.'},
  {q:'Why leave a service loop of slack at the end of a run?',d:c=>{c.strokeStyle='#3a3b42';c.lineWidth=7;c.beginPath();c.ellipse(320,180,60,36,0,0,Math.PI*2);c.stroke()},o:['It looks neat','So a bump pulls the loop, not the connector','To make the cable longer','It is required by fire code'],a:1,why:'The slack takes the pull when someone bumps a stand, so the connector and jack stay safe.'},
  {q:'You can run along the wall or straight across the walkway. The wall adds twenty feet. Which way?',d:c=>{AK.bg(c,'#1a1c20');c.fillStyle='#2a2c33';c.fillRect(260,0,120,AC_H)},o:['Across the walkway, it is shorter','Along the wall','Overhead, unsupported','Whichever is faster to tape'],a:1,why:'Walls and edges first. Twenty extra feet of cable beats a trip hazard in a walkway.'},
  {q:'What goes on both ends of every run?',d:c=>{c.fillStyle='#f2efe6';c.fillRect(260,150,120,50);AK.label(c,'CAM 2',320,183,{b:1,col:'#111',s:22})},o:['A label saying what it is','A knot so it cannot pull out','Nothing','Duct tape'],a:0,why:'Label both ends so anyone can find the right cable mid show without tracing it.'}
 ],done),
 wrap:(co,done)=>{
  /* coil a 12-loop cable. Pick OVER or UNDER for each loop. Doing the same kind twice in a row twists the cable. */
  const N=12;let loops=[],twist=0,t0=performance.now(),tied=false,fin=null;
  const c=acOpen(acShell(co.n,'Practice: coil the cable'));
  $('#accap').textContent='Coil this cable. Alternate OVER and UNDER for all 12 loops, then tie it off. Two of the same kind in a row puts a twist in it.';
  const ctl=()=>{$('#acctl').innerHTML=loops.length<N?`<span><button id="aco" class="primary" style="padding:14px 22px;font-size:18px">OVER (◀)</button> <button id="acu" class="primary" style="padding:14px 22px;font-size:18px;background:#a9b4c2;border-color:#a9b4c2">UNDER (▶)</button></span><span class="small muted">Loop ${loops.length+1} of ${N}</span>`:`<span><button id="act" class="primary" style="padding:14px 22px;font-size:18px">Tie it off (A)</button></span>`;
   if($('#aco')){$('#aco').onclick=()=>add('o');$('#acu').onclick=()=>add('u')}if($('#act'))$('#act').onclick=tie};
  const add=k=>{if(loops.length>=N||fin)return;const prev=loops[loops.length-1];const bad=prev&&prev.t===k;if(bad)twist++;loops.push({t:k,bad,sz:1});beep(bad?220:k==='o'?660:740,.08);if(bad)$('#accap').innerHTML=`<b style="color:#c8664a">Twist.</b> That was ${k==='o'?'OVER':'UNDER'} twice in a row. The next one should be ${k==='o'?'UNDER':'OVER'}.`;ctl()};
  const tie=()=>{if(tied)return;tied=true;const secs=(performance.now()-t0)/1000;const sc=Math.max(0,1-twist/6);fin={sc,secs};
   $('#accap').innerHTML=twist===0?`<b style="color:#82ad8b">Clean coil.</b> Twelve loops, zero twists, in ${secs.toFixed(1)} seconds. That one will throw out straight.`:`<b style="color:${twist<3?'#d9a04a':'#c8664a'}">${twist} twist${twist>1?'s':''}.</b> It will throw out with ${twist>2?'knots':'a kink or two'}. Alternate every loop.`;
   $('#acctl').innerHTML=`<span><button id="acre">Try again</button> <button class="primary" id="acok">Finish</button></span>`;$('#acre').onclick=()=>{OV=null;AC_DRILL.wrap(co,done)};$('#acok').onclick=()=>{OV=null;done(sc)}};
  ctl();
  OV={live:false,update(dt){if(!$('#acc'))return;if(just('b')){closeOV();return}if(!fin){if(just('left'))add('o');if(just('right'))add('u');if(loops.length>=N&&just('a'))tie()}else if(just('a')){OV=null;done(fin.sc);return}
   AK.bg(c);AK.grid(c);AK.label(c,'Coil',200,40,{b:1,s:18,col:ACC});AK.coil(c,200,200,loops,90);
   if(tied){c.fillStyle='#c8664a';c.fillRect(185,150,30,100)}
   AK.label(c,'Twist',500,60,{b:1});c.fillStyle='#2b2c31';c.fillRect(420,74,160,16);c.fillStyle=twist?'#c8664a':'#82ad8b';c.fillRect(420,74,Math.max(6,160*Math.min(1,twist/6)),16);
   const nx=loops.length?(loops[loops.length-1].t==='o'?'UNDER':'OVER'):'OVER';if(!tied&&loops.length<N)AK.label(c,'Next: '+nx,500,150,{b:1,s:22,col:nx==='OVER'?'#d9d4c6':'#a9b4c2'});
   AK.label(c,`${loops.length} / ${N} loops`,500,200,{s:16,col:'#9b978f'});
   if(fin){const x=360+220*AK.ease(Math.min(1,(performance.now()-t0-fin.secs*1000)/1500));AK.cable(c,[[360,300],[x,300+(twist?Math.sin(x/9)*6*Math.min(3,twist):0)]],'#2a2b30',7)}}};
 },
 flow:(co,done)=>drillOrder(co,[{n:'Video: camera to the screen',s:['Camera','SMPTE fiber','CCU','SDI','Switcher','Stream encoder']},{n:'Audio: mic to the speakers',s:['Mic','XLR','Stage box','Snake','Console','Amps and PA']}],done)
};
function drillOrder(co,chains,done){{
  let ci=0,pos=0,miss=0,tiles=[],flash=null;
  const c=acOpen(acShell(co.n,'Practice: build the chain'));
  const load=()=>{const ch=chains[ci];pos=0;tiles=ch.s.map((t,i)=>({t,i})).sort(()=>Math.random()-.5);$('#acsub').textContent=ch.n;$('#accap').textContent=ch.cap||'Tap the pieces in the order the signal travels, starting at the source.';draw()};
  const draw=()=>{$('#acctl').innerHTML=`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;width:100%">${tiles.map((x,j)=>`<button data-t="${j}" ${x.i<pos?'disabled':''} style="padding:12px">${esc(x.t)}</button>`).join('')}</div>`;$('#acctl').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>tap(+b.dataset.t))};
  const tap=j=>{const x=tiles[j];if(x.i===pos){pos++;beep(700+pos*40,.07);flash={ok:1,t:performance.now()};draw();if(pos>=chains[ci].s.length){$('#accap').innerHTML=`<b style="color:#82ad8b">${esc(chains[ci].ok||'Signal path complete.')}</b> ${esc(chains[ci].s.join(' → '))}`;acSpeak(chains[ci].ok||'Signal path complete.');setTimeout(()=>{ci++;if(ci>=chains.length){OV=null;done(Math.max(0,1-miss/6))}else load()},1800)}}else{miss++;beep(220,.12);flash={ok:0,t:performance.now()};$('#accap').innerHTML=`<b style="color:#c8664a">Not yet.</b> ${esc(x.t)} comes later. What does the signal hit next after ${esc(pos?chains[ci].s[pos-1]:'nothing, at the very start')}?`}};
  load();
  OV={live:false,update(){if(!$('#acc'))return;if(just('b')){closeOV();return}AK.bg(c);AK.grid(c);const ch=chains[ci];if(!ch)return;const w=AC_W/ch.s.length;ch.s.forEach((t,i)=>{const x=6+i*w;c.fillStyle=i<pos?'#2c2a22':'#1a1b20';c.strokeStyle=i<pos?ACC:'#33343b';c.lineWidth=i<pos?3:1;c.beginPath();c.roundRect(x,150,w-14,60,8);c.fill();c.stroke();AK.label(c,i<pos?t:'?',x+(w-14)/2,186,{b:1,s:i<pos?Math.max(8,Math.min(13,(w-24)/(t.length*.56))):22,col:i<pos?'#ecebe7':'#55565c'});if(i)AK.arrow(c,x-12,180,x-2,180,i<=pos?ACC:'#33343b')});
   if(pos>0&&pos<ch.s.length){const x=6+(pos-1)*w+(w-14)/2+Math.sin(performance.now()/200)*6;AK.ring(c,x,240,6,ACC)}
   if(flash&&performance.now()-flash.t<400){c.fillStyle=flash.ok?'rgba(130,173,139,.12)':'rgba(200,102,74,.18)';c.fillRect(0,0,AC_W,AC_H)}
   AK.label(c,ch.n,AC_W/2,60,{b:1,s:22,col:ACC})}};
 }
}

/* ---------- running a course like a mission ---------- */
function runDrills(co,done){
 if(!Array.isArray(co.drill)){AC_DRILL[co.drill](co,done);return}
 const list=co.drill,scores=[];let i=0;
 const nx=()=>{if(i>=list.length){done(scores.reduce((a,b)=>a+b,0)/scores.length);return}const d=list[i++];const cb=sc=>{scores.push(sc);nx()};if(d.type==='quiz')drillQuiz(co,d.qs,cb);else if(d.type==='order')drillOrder(co,d.chains,cb)};
 nx();
}
function startCourse(id){
 const co=COURSES.find(x=>x.id===id);if(!co)return;togglePhone(false);audioInit();
 if(!G.academy)G.academy={};
 banner('Course: '+co.n);
 playLesson(co,()=>runDrills(co,sc=>finishCourse(co,sc)));
}
function finishCourse(co,sc){
 const rec=G.academy[co.id]||{},first=!rec.done,pass=sc>=.7;
 rec.best=Math.max(rec.best||0,sc);if(pass)rec.done=1;G.academy[co.id]=rec;
 let reward='';
 if(pass&&first){xp(co.xp,'Academy: '+co.n);if(G.stats[co.stat]<10){G.stats[co.stat]++;reward=` · ${STATN[co.stat]} +1`}reward=`+${co.xp} XP`+reward}
 save();if(pass)setTimeout(certCheck,400);
 const c=acOpen(acShell(co.n,pass?'Certified':'Keep practicing'));
 const pct=Math.round(sc*100);
 $('#accap').innerHTML=pass?`<b style="color:#82ad8b">Course complete.</b> You scored ${pct}%.${reward?' '+reward+'.':''}`:`You scored ${pct}%. You need 70% to get certified. Watch the lesson again or go straight back to practice.`;
 acSpeak(pass?'Course complete.':'Almost. Try it again.');
 if(co.hands){$('#accap').innerHTML+=` Every mistake costs 10%.`;$('#acctl').innerHTML=`<span><button id="acagain">Run it again</button></span><span><button class="primary" id="acdone">Back to the shop (A)</button></span>`;$('#acagain').onclick=()=>{acHush();closeOV();co.retry()}}
 else{$('#acctl').innerHTML=`<span>${pass?'':`<button id="acagain">Practice again</button> `}<button id="acles">Watch the lesson</button></span><span><button class="primary" id="acdone">Back to the game (A)</button></span>`;
 if($('#acagain'))$('#acagain').onclick=()=>{OV=null;runDrills(co,s=>finishCourse(co,s))};
 $('#acles').onclick=()=>startCourse(co.id)}
 const out=co.hands?()=>{acHush();closeOV();trainLeave()}:()=>{acHush();closeOV();const left=COURSES.filter(x=>!(G.academy[x.id]||{}).done).length;toast(left?`${left} course${left>1?'s':''} left in Academy on your phone.`:'Every Academy course is done.')};$('#acdone').onclick=out;
 const t0=performance.now();
 OV={live:false,update(){if(!$('#acc'))return;if(just('a')||just('b')){out();return}const k=Math.min(1,(performance.now()-t0)/1200);AK.bg(c,'#15140f');
  c.strokeStyle=ACC;c.lineWidth=3;c.strokeRect(30,24,AC_W-60,AC_H-48);c.strokeStyle='#d9a04a55';c.lineWidth=1;c.strokeRect(40,34,AC_W-80,AC_H-68);
  AK.label(c,'ADV MEDIA ACADEMY',AC_W/2,82,{b:1,s:16,col:'#9b978f'});AK.label(c,pass?'CERTIFIED':'IN TRAINING',AC_W/2,130,{b:1,s:34,col:pass?ACC:'#9b978f'});
  AK.label(c,co.n,AC_W/2,180,{b:1,s:26});AK.label(c,G.name,AC_W/2,222,{s:20,col:'#c4c0b8'});
  c.globalAlpha=AK.ease(k);AK.label(c,pct+'%',AC_W/2,282,{b:1,s:40,col:pass?'#82ad8b':'#c8664a'});c.globalAlpha=1;
  AK.label(c,co.ic,AC_W/2,318,{s:26});if(co.by)AK.label(c,co.by,AC_W/2,AC_H-34,{s:12,col:'#9b978f'})}};
}
window.__AC={COURSES,AK,W:AC_W,H:AC_H};
function academyPhone(back){
 const A=G.academy||{},isDone=x=>(A[x.id]||{}).done,row=co=>{const r=A[co.id]||{};return `<div class="it"><b>${co.ic} ${esc(co.n)}${r.done?' · ✓':''}</b><span class="small muted">${esc(co.blurb)}</span>${r.best!=null?`<span class="small muted">Best ${Math.round(r.best*100)}%</span>`:''}<button data-ph="course:${co.id}">${r.done?'Play again':'Start'}</button></div>`};
 const k=KYC.filter(isDone).length,cr=CREW_COURSES.filter(isDone).length;
 return back+`<h3>Academy</h3><p class="small muted">Classes are taught in Classroom A at the ADV Media Academy, the block below the shop. Sit at your desk and the lesson takes over the screen. Pass with 70% to get certified.</p>${HG.inside!=='academy'?'<button data-ph="gps:academy" style="width:100%">Get directions to the Academy</button>':''}`+
  academyNext()+`<h3 style="margin-top:10px">Level 1 · Know Your Connections</h3><p class="small muted">By Aracely Valencia · ${k} of ${KYC.length} done</p>`+KYC.map(row).join('')+
  `<div class="it" style="opacity:.55"><b>${KYC_NEXT.ic} Level 2 · ${esc(KYC_NEXT.n)}</b><span class="small muted">${esc(KYC_NEXT.blurb)}</span></div>`+
  `<h3 style="margin-top:10px">Hands-on · Training stage</h3><p class="small muted">Walk the stage at the performing arts center and do the work for real. Every mistake costs 10%. Pass with 70%.</p>`+(W&&W.phase==='train'?`<div class="it"><button data-ph="trainexit">Leave the training stage</button></div>`:'')+TRAIN_JOBS.map(j=>{const r=A['hands-'+j.id]||{};return `<div class="it"><b>${j.ic} ${esc(j.n)}${r.done?' · ✓':''}</b><span class="small muted">${esc(j.blurb)}</span>${r.best!=null?`<span class="small muted">Best ${Math.round(r.best*100)}%</span>`:''}<button data-ph="train:${j.id}">${r.done?'Run it again':'Start'}</button></div>`}).join('')+
  advCard()+(SOP_COURSES.length?`<h3 style="margin-top:10px">ADV Media crew · procedures and station SOPs</h3><p class="small muted">ADV Media crew only · ${SOP_COURSES.filter(isDone).length} of ${SOP_COURSES.length} done</p>`+SOP_COURSES.map(row).join(''):'')+
  `<h3 style="margin-top:10px">Level 2 · Theater and corporate seats</h3><p class="small muted">Load-in, show and strike for every seat · ${SEAT_COURSES.filter(isDone).length} of ${SEAT_COURSES.length} done</p>`+SEAT_COURSES.map(row).join('')+
  `<h3 style="margin-top:10px">Safety and handoffs</h3>`+SAFETY_COURSES.map(row).join('')+
  `<h3 style="margin-top:10px">Crew skills</h3><p class="small muted">${cr} of ${CREW_COURSES.length} done</p>`+CREW_COURSES.map(row).join('')+
  `<p class="small muted" style="margin-top:10px">Know Your Connections © Aracely Valencia | ADV Media Limited Company. All rights reserved.</p>`;
}


/* ================= REAL-WORLD GEAR MODELS =================
   Built to real dimensions in meters. Mics, stands, drum kit, PA, wedge, Source Four style leko,
   broadcast camera on a fluid head tripod, stage box, power distro, road cases. */
const GEAR=(()=>{
 const dots=(bg,fg,n,r)=>canvasTex(128,128,(c)=>{c.fillStyle=bg;c.fillRect(0,0,128,128);c.fillStyle=fg;const s=128/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){c.beginPath();c.arc(x*s+s/2+(y%2?s/2:0),y*s+s/2,r*s,0,7);c.fill()}},true);
 const lam=canvasTex(256,256,(c)=>{c.fillStyle='#19191b';c.fillRect(0,0,256,256);for(let i=0;i<5000;i++){const v=20+Math.random()*16;c.fillStyle=`rgb(${v},${v},${v+1})`;c.fillRect(Math.random()*256,Math.random()*256,1.5,1.5)}},true);
 const knurl=canvasTex(64,64,(c)=>{c.fillStyle='#202124';c.fillRect(0,0,64,64);c.strokeStyle='#0c0c0d';c.lineWidth=2;for(let x=0;x<64;x+=4){c.beginPath();c.moveTo(x,0);c.lineTo(x,64);c.stroke()}},true);
 const S=(o)=>new THREE.MeshStandardMaterial(o);
 const M={
  chrome:S({color:0xdcdee2,metalness:1,roughness:.16}),steel:S({color:0xa9adb4,metalness:.9,roughness:.35}),alu:S({color:0xc4c7cc,metalness:.85,roughness:.3}),
  blk:S({color:0x121214,metalness:.25,roughness:.5}),anod:S({color:0x1b1c1f,metalness:.7,roughness:.38}),plast:S({color:0x17181a,roughness:.72}),rubber:S({color:0x0b0b0c,roughness:.95}),
  grille:S({color:0xb7bac0,metalness:.85,roughness:.4,map:dots('#cfd2d6','#2a2b2e',14,.32)}),grilleDk:S({color:0x2a2b2e,metalness:.5,roughness:.6,map:dots('#3a3b3f','#08080a',22,.34)}),
  head:S({color:0xefebe2,roughness:.82}),shell:new THREE.MeshPhysicalMaterial({color:0x5c1d22,roughness:.22,metalness:.15,clearcoat:1,clearcoatRoughness:.08}),
  brass:S({color:0xe2b45a,metalness:.92,roughness:.34}),lam:S({map:lam,roughness:.78,metalness:.05}),wood:S({color:0x6b4a32,roughness:.55,map:TX.wood}),
  grey:S({color:0x3b3e45,metalness:.4,roughness:.45}),lens:S({color:0x0b1220,metalness:.2,roughness:.05,envMapIntensity:2}),gold:S({color:0xd8b35a,metalness:1,roughness:.3}),
  knurl:S({map:knurl,roughness:.6,metalness:.3}),white:S({color:0xe9e6dd,roughness:.7}),yel:S({color:0xd4b052,roughness:.6}),glow:new THREE.MeshBasicMaterial({color:0xfff2d6,toneMapped:false})};
 const add=(p,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;p.add(m);return m};
 const cyl=(r1,r2,h,s=24)=>new THREE.CylinderGeometry(r1,r2,h,s);
 const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
 const rbox=(w,h,d,r)=>roundedBox(w,h,d,r,2);
 const lathe=(pts,s=28)=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),s);
 const rod=(p,a,b,r,mat)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),m=new THREE.Mesh(cyl(r,r,d.length(),10),mat);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;p.add(m);return m};
 const tripodBase=(p,y,spread,r,mat)=>{[0,2.094,4.189].forEach(a=>rod(p,[0,y,0],[Math.sin(a)*spread,.02,Math.cos(a)*spread],r,mat));add(p,cyl(r*2.2,r*2.2,.05,12),mat,0,y,0)};
 /* ---- microphones: capsule points down local +z ---- */
 function mic58(){const g=new THREE.Group(),h=lathe([[0,-.17],[.011,-.17],[.013,-.16],[.016,-.12],[.02,-.05],[.021,-.035],[.0215,-.03],[.019,-.02],[0,-.02]]);h.rotateX(Math.PI/2);add(g,h,M.blk);
  add(g,cyl(.0235,.0235,.008,28).rotateX(Math.PI/2),M.chrome,0,0,.016);const b=add(g,new THREE.SphereGeometry(.026,28,20),M.grille,0,0,.03);b.scale.set(1,1,.95);add(g,cyl(.0045,.0045,.012,12).rotateX(Math.PI/2),M.gold,0,0,-.176);return g}
 function mic57(){const g=new THREE.Group(),h=lathe([[0,-.16],[.0105,-.16],[.0125,-.15],[.016,-.06],[.0175,-.03],[.0175,0],[0,0]]);h.rotateX(Math.PI/2);add(g,h,M.blk);
  add(g,cyl(.0168,.0168,.035,28).rotateX(Math.PI/2),M.grilleDk,0,0,.018);add(g,cyl(.0172,.0172,.004,28).rotateX(Math.PI/2),M.anod,0,0,.036);return g}
 function micKick(){const g=new THREE.Group();const b=add(g,new THREE.SphereGeometry(.045,28,20),M.grilleDk,0,0,.035);b.scale.set(1,1.12,.95);add(g,new THREE.TorusGeometry(.046,.005,10,32),M.anod,0,0,.01);
  add(g,cyl(.016,.022,.13,20).rotateX(Math.PI/2),M.anod,0,-.03,-.06,-.5);add(g,cyl(.012,.012,.02,16).rotateX(Math.PI/2),M.steel,0,-.065,-.12,-.5);return g}
 function micPencil(){const g=new THREE.Group();add(g,cyl(.0105,.0105,.15,20).rotateX(Math.PI/2),M.anod,0,0,-.065);add(g,cyl(.0105,.0105,.022,20).rotateX(Math.PI/2),M.grilleDk,0,0,.021);add(g,cyl(.0108,.0108,.003,20).rotateX(Math.PI/2),M.chrome,0,0,.009);return g}
 function micClip(){const g=new THREE.Group();add(g,cyl(.012,.012,.07,16).rotateX(Math.PI/2),M.anod,0,0,-.02);add(g,cyl(.013,.013,.018,16).rotateX(Math.PI/2),M.grilleDk,0,0,.022);add(g,box(.012,.05,.03),M.plast,0,-.035,-.04);add(g,box(.012,.01,.06),M.plast,0,-.06,-.065);return g}
 function gooseneck(len=.45){const g=new THREE.Group();add(g,cyl(.018,.022,.03,20),M.anod,0,.015,0);
  const c=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.03,0),new THREE.Vector3(0,len*.55,.02),new THREE.Vector3(0,len*.85,.12),new THREE.Vector3(0,len*.92,.22)]);add(g,new THREE.TubeGeometry(c,40,.0055,8),M.blk);
  const end=c.getPoint(1),tan=c.getTangent(1),cap=new THREE.Group();cap.position.copy(end);cap.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),tan);g.add(cap);add(cap,cyl(.009,.009,.05,16).rotateX(Math.PI/2),M.anod,0,0,.01);add(cap,cyl(.0095,.0095,.02,16).rotateX(Math.PI/2),M.grilleDk,0,0,.045);
  add(g,cyl(.0025,.0025,.006,8),M.glow,0,.03,.017);return g}
 /* boom stand; returns {g,tip}: tip is where a mic clip sits, aimed along tip's +z */
 function stand(h=1.45,boom=.7,ang=.5,yaw=0){const g=new THREE.Group();tripodBase(g,.2,.34,.009,M.blk);rod(g,[0,.2,0],[0,h*.6,0],.0125,M.blk);rod(g,[0,h*.6,0],[0,h,0],.0095,M.chrome);add(g,cyl(.02,.02,.04,16),M.plast,0,h*.6,0);
  const arm=new THREE.Group();arm.position.set(0,h,0);arm.rotation.y=yaw;g.add(arm);add(arm,new THREE.SphereGeometry(.026,16,12),M.plast);
  const bm=new THREE.Group();bm.rotation.x=-ang;arm.add(bm);add(bm,cyl(.0085,.0085,boom,10).rotateX(Math.PI/2),M.blk,0,0,boom*.3);add(bm,cyl(.03,.03,.07,16).rotateX(Math.PI/2),M.anod,0,0,-boom*.2);
  const tip=new THREE.Group();tip.position.set(0,0,boom*.8);bm.add(tip);add(tip,box(.02,.035,.03),M.plast,0,-.01,-.01);return {g,tip}}
 /* ---- drum kit: drummer faces +z (audience). origin on the floor at kit center ---- */
 function drum(p,r,d,x,y,z,rx=0,rz=0,lugs=8,face){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.set(rx,0,rz);p.add(g);
  add(g,cyl(r,r,d,40,1),M.shell);[d/2,-d/2].forEach(o=>{add(g,new THREE.TorusGeometry(r+.004,.006,8,40).rotateX(Math.PI/2),M.chrome,0,o,0);add(g,new THREE.CircleGeometry(r,40).rotateX(o>0?-Math.PI/2:Math.PI/2),face&&o>0?face:M.head,0,o+(o>0?.001:-.001),0)});
  for(let i=0;i<lugs;i++){const a=i/lugs*Math.PI*2;add(g,rbox(.018,Math.min(.07,d*.45),.014,.005),M.chrome,Math.cos(a)*(r+.008),0,Math.sin(a)*(r+.008),0,-a)}return g}
 function cymbal(p,r,x,y,z,tilt=.12,stand=true){const c=lathe([[0,.012],[.022,.012],[.035,.004],[.05,0],[r,-.012],[r,-.014],[.05,-.003],[.035,0],[.022,.008],[0,.008]],40);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.x=tilt;p.add(g);add(g,c,M.brass);add(g,cyl(.007,.007,.04,8),M.chrome,0,.01,0);
  if(stand){const s=new THREE.Group();s.position.set(x,0,z);p.add(s);tripodBase(s,.25,.3,.008,M.chrome);rod(s,[0,.25,0],[0,y-.02,0],.009,M.chrome)}return g}
 function drumKit(){const g=new THREE.Group();const R=.3;add(g,rbox(3.2,R,2.6,.02),S({color:0x1c1c1f,roughness:.95}),0,R/2,0);[[0,1.3,3.22,.03],[0,-1.3,3.22,.03],[1.6,0,.03,2.62],[-1.6,0,.03,2.62]].forEach(([x,z,w,d])=>add(g,box(w,.04,d),M.alu,x,R-.02,z));
  const reso=S({color:0x111113,roughness:.4,metalness:.1});const k=drum(g,.28,.45,0,R+.28,.32,Math.PI/2,0,10,reso);add(k,new THREE.TorusGeometry(.06,.008,8,24).rotateX(Math.PI/2),M.rubber,.1,.227,.08);add(k,new THREE.CircleGeometry(.055,24).rotateX(-Math.PI/2),S({color:0x020202}),.1,.2285,.08);
  [-.2,.2].forEach(sx=>rod(g,[sx,R+.12,.42],[sx*1.6,R,.62],.006,M.chrome));
  add(g,box(.09,.03,.22),M.anod,0,R+.015,.0);rod(g,[0,R+.03,.06],[0,R+.24,.08],.005,M.chrome);add(g,new THREE.SphereGeometry(.025,12,10),M.white,0,R+.26,.08);
  const sn=drum(g,.178,.14,-.42,R+.62,.02,0,.06,10);add(sn,box(.04,.06,.03),M.chrome,.19,0,0);const ss=new THREE.Group();ss.position.set(-.42,0,.02);g.add(ss);tripodBase(ss,R+.2,.28,.008,M.chrome);rod(ss,[0,R+.2,0],[0,R+.54,0],.01,M.chrome);
  drum(g,.152,.2,-.17,R+.86,.3,-.38,.08,6);drum(g,.165,.22,.2,R+.88,.3,-.38,-.08,6);rod(g,[0,R+.56,.3],[0,R+.78,.3],.012,M.chrome);rod(g,[0,R+.78,.3],[-.17,R+.8,.3],.008,M.chrome);rod(g,[0,R+.78,.3],[.2,R+.8,.3],.008,M.chrome);
  const ft=drum(g,.2,.4,.62,R+.5,-.02,0,0,8);[[.82,.15],[.42,.15],[.62,-.24]].forEach(([x,z])=>rod(g,[x,R+.5,z],[x+(x-.62)*.3,R,z+(z+.02)*.3],.007,M.chrome));
  const hh=new THREE.Group();hh.position.set(-.82,0,.18);g.add(hh);tripodBase(hh,R+.25,.3,.008,M.chrome);rod(hh,[0,R+.25,0],[0,R+.9,0],.009,M.chrome);add(hh,box(.08,.02,.28),M.anod,0,R+.02,-.2);cymbal(hh,.178,0,R+.82,0,0,false);cymbal(hh,.178,0,R+.86,0,0,false).rotation.x=Math.PI;
  cymbal(g,.23,-.72,R+1.32,.55,.28);cymbal(g,.26,.9,R+1.1,.42,.22);
  const th=new THREE.Group();th.position.set(0,0,-.5);g.add(th);tripodBase(th,R+.18,.26,.01,M.chrome);rod(th,[0,R+.18,0],[0,R+.5,0],.016,M.chrome);add(th,cyl(.18,.17,.09,28),M.plast,0,R+.55,0);
  return g}
 /* ---- PA ---- */
 function speakerCab(){const g=new THREE.Group(),W=.39,H=.64,D=.36;add(g,rbox(W,H,D,.03),M.plast,0,H/2,0);add(g,rbox(W-.03,H-.03,.012,.01),M.grilleDk,0,H/2,D/2+.002);
  add(g,box(.12,.02,.012),M.steel,0,.06,D/2+.01);[[-1],[1]].forEach(([s])=>add(g,rbox(.03,.12,.14,.01),M.blk,s*(W/2+.005),H*.62,0));add(g,new THREE.TorusGeometry(.06,.012,8,16,Math.PI).rotateX(-Math.PI/2),M.blk,0,H+.005,-.02);
  add(g,cyl(.022,.022,.05,16),M.steel,0,-.02,0);return g}
 function speakerOnStand(){const g=new THREE.Group();tripodBase(g,.45,.55,.014,M.blk);rod(g,[0,.45,0],[0,1.0,0],.019,M.blk);rod(g,[0,1.0,0],[0,1.5,0],.0155,M.steel);add(g,cyl(.03,.03,.05,16),M.plast,0,1.0,0);add(g,cyl(.012,.012,.06,8).rotateZ(Math.PI/2),M.plast,.04,1.0,0);const c=speakerCab();c.position.y=1.52;g.add(c);return g}
 function wedge(){const g=new THREE.Group(),sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(.48,0);sh.lineTo(.48,.12);sh.lineTo(.16,.36);sh.lineTo(0,.36);sh.lineTo(0,0);
  const ge=new THREE.ExtrudeGeometry(sh,{depth:.56,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2});ge.translate(-.24,0,-.28);ge.rotateY(-Math.PI/2);add(g,ge,M.plast);
  const face=add(g,box(.53,.38,.012),M.grilleDk,0,.25,.09);face.rotation.x=-Math.atan2(.32,.24);
  [-.29,.29].forEach(x=>add(g,box(.012,.05,.14),M.blk,x,.18,.05));return g}
 /* ---- Source Four style ellipsoidal. beam along +z, pivot at yoke ---- */
 function leko(){const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  add(body,lathe([[0,-.34],[.055,-.34],[.06,-.3],[.06,-.27],[.1,-.24],[.135,-.17],[.14,-.1],[.12,-.04],[.1,-.02],[0,-.02]]).rotateX(Math.PI/2),M.anod);add(body,cyl(.03,.03,.05,12).rotateX(Math.PI/2),M.plast,0,0,-.365);
  add(body,rbox(.2,.2,.08,.02),M.anod,0,0,.01);[[0,.11,0],[0,-.11,Math.PI],[.11,0,-Math.PI/2],[-.11,0,Math.PI/2]].forEach(([x,y,r])=>{const sh=add(body,box(.05,.04,.01),M.steel,x*1.08,y*1.08,.0,0,0,r);add(body,cyl(.007,.007,.03,8),M.plast,x*1.3,y*1.3,0,0,0,r)});
  add(body,box(.03,.06,.02),M.steel,0,.12,.04);
  add(body,cyl(.085,.085,.26,28).rotateX(Math.PI/2),M.anod,0,0,.18);add(body,cyl(.09,.09,.03,28).rotateX(Math.PI/2),M.knurl,0,0,.1);add(body,cyl(.087,.087,.02,28).rotateX(Math.PI/2),M.steel,0,0,.3);
  add(body,box(.19,.19,.012),M.steel,0,0,.33);add(body,box(.15,.15,.014),S({color:0x0d0d0f}),0,0,.333);add(body,new THREE.CircleGeometry(.068,28),M.glow,0,0,.3405);
  const yoke=new THREE.Group();g.add(yoke);[-1,1].forEach(s=>{add(yoke,box(.012,.3,.035),M.steel,s*.155,.06,-.08);add(yoke,cyl(.02,.02,.02,12).rotateZ(Math.PI/2),M.plast,s*.165,-.0,-.08)});add(yoke,box(.322,.012,.035),M.steel,0,.21,-.08);
  add(yoke,cyl(.012,.012,.08,10),M.steel,0,.25,-.08);add(yoke,box(.07,.05,.06),M.steel,0,.31,-.08);
  return {g,body}}
 /* ---- broadcast camera on a fluid head tripod. lens points +z ---- */
 function camRig(){const g=new THREE.Group(),H=1.32;
  [0,2.094,4.189].forEach(a=>{const fx=Math.sin(a),fz=Math.cos(a),foot=[fx*.46,0,fz*.46],top=[fx*.08,H-.06,fz*.08];[-1,1].forEach(s=>rod(g,[top[0]+fz*.018*s,top[1],top[2]-fx*.018*s],[foot[0]+fz*.012*s,.06,foot[2]-fx*.012*s],.008,M.anod));add(g,box(.03,.04,.03),M.rubber,foot[0],.02,foot[2]);rod(g,[fx*.22,.45,fz*.22],[0,.45,0],.006,M.alu)});
  add(g,cyl(.045,.045,.02,16),M.alu,0,.45,0);add(g,lathe([[0,0],[.09,0],[.1,.04],[.085,.07],[0,.07]]),M.anod,0,H-.06,0);
  const head=new THREE.Group();head.position.y=H+.02;g.add(head);add(head,rbox(.14,.12,.17,.015),M.grey,0,.06,0);add(head,cyl(.04,.04,.15,16).rotateZ(Math.PI/2),M.anod,0,.06,0);
  [-1,1].forEach(s=>{rod(head,[s*.06,.07,-.06],[s*.2,-.06,-.62],.011,M.blk);add(head,cyl(.016,.016,.12,10).rotateX(.25),M.rubber,s*.2,-.06,-.6)});
  const cam=new THREE.Group();cam.position.y=.13;head.add(cam);add(cam,box(.16,.02,.24),M.steel,0,0,0);add(cam,rbox(.14,.21,.32,.015),M.grey,0,.115,-.02);add(cam,box(.13,.16,.07),S({color:0x2a2b2e,roughness:.4}),0,.12,-.215);add(cam,box(.11,.12,.012),M.gold,0,.12,-.252);
  add(cam,cyl(.055,.05,.26,28).rotateX(Math.PI/2),M.blk,0,.11,.27);[.2,.28,.34].forEach(z=>add(cam,cyl(.057,.057,.03,28).rotateX(Math.PI/2),M.knurl,0,.11,z));add(cam,box(.06,.05,.12),M.plast,.07,.09,.22);
  add(cam,box(.15,.13,.07),M.blk,0,.11,.43);add(cam,new THREE.CircleGeometry(.045,24),M.lens,0,.11,.466);
  add(cam,box(.03,.02,.24),M.blk,0,.245,0);[-.1,.1].forEach(z=>add(cam,box(.03,.04,.02),M.blk,0,.225,z));
  const vf=new THREE.Group();vf.position.set(-.1,.27,.06);cam.add(vf);add(vf,rbox(.09,.08,.13,.01),M.blk);add(vf,box(.07,.055,.01),S({color:0x0a1420,roughness:.1,emissive:0x1a3a55,emissiveIntensity:.6}),0,0,-.066);add(vf,box(.02,.06,.02),M.blk,.05,-.05,0);
  add(cam,box(.004,.015,.01),S({color:0xff2020,emissive:0xff2020,emissiveIntensity:2}),.071,.21,.12);
  return {g,head,cam}}
 /* ---- stage box: 16 inputs, 4 returns ---- */
 function stageBox(){const g=new THREE.Group();add(g,rbox(.48,.3,.24,.012),M.steel,0,.15,0);add(g,box(.44,.24,.008),M.blk,0,.16,.121);
  for(let r=0;r<2;r++)for(let i=0;i<8;i++){const x=-.175+i*.05,y=.21-r*.08;add(g,cyl(.0115,.0115,.012,16).rotateX(Math.PI/2),M.steel,x,y,.124);add(g,cyl(.0085,.0085,.013,16).rotateX(Math.PI/2),M.rubber,x,y,.125);add(g,box(.004,.006,.006),M.blk,x,y+.014,.13)}
  add(g,box(.42,.016,.004),M.white,0,.255,.126);add(g,box(.42,.016,.004),M.white,0,.08,.126);[-.24,.24].forEach(x=>add(g,box(.02,.04,.12),M.blk,x,.2,0));
  const c=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.12,-.12),new THREE.Vector3(0,.08,-.3),new THREE.Vector3(.05,.025,-.6),new THREE.Vector3(.2,.025,-1.4)]);add(g,new THREE.TubeGeometry(c,30,.016,10),M.rubber);return g}
 /* ---- power distro with cam-lok inputs ---- */
 function distro(){const g=new THREE.Group();add(g,rbox(.6,.9,.46,.02),M.grey,0,.5,0);add(g,box(.62,.05,.48),M.yel,0,.86,0);
  [0x1f7a3a,0xf2f2f2,0x222222,0xc83a2e,0x2d4fae].forEach((c,i)=>{add(g,cyl(.022,.022,.03,16).rotateX(Math.PI/2),S({color:c,roughness:.5}),-.2+i*.1,.3,.24)});
  for(let i=0;i<6;i++)add(g,box(.035,.06,.012),M.blk,-.18+i*.072,.65,.235);for(let i=0;i<4;i++){add(g,box(.07,.09,.012),S({color:0xd8d2c0,roughness:.6}),-.2+i*.13,.48,.235)}
  [[-.25,-.18],[.25,-.18],[-.25,.18],[.25,.18]].forEach(([x,z])=>{add(g,cyl(.04,.04,.03,14).rotateZ(Math.PI/2),M.rubber,x,.04,z)});return g}
 /* ---- ATA road case: laminate, aluminum extrusions, ball corners, latches, handles, casters ---- */
 function roadCase(w,h,d,stripe){const g=new THREE.Group(),y0=.06;add(g,box(w,h,d),M.lam,0,y0+h/2,0);
  const ex=.018;[[w,ex,ex],[ex,h,ex],[ex,ex,d]].forEach(([a,b,c],k)=>{for(const s1 of[-1,1])for(const s2 of[-1,1]){const x=k===0?0:s1*w/2,y=k===1?y0+h/2:(k===0?y0+h/2+s1*h/2:y0+h/2+s2*h/2),z=k===2?0:(k===0?s2*d/2:s2*d/2);add(g,box(a,b,c),M.alu,k===1?s1*w/2:x,y,z)}});
  for(const sx of[-1,1])for(const sy of[0,1])for(const sz of[-1,1])add(g,new THREE.SphereGeometry(.024,10,8),M.chrome,sx*w/2,y0+sy*h,sz*d/2);
  add(g,box(w+.004,.014,d+.004),M.alu,0,y0+h*.78,0);[-w*.28,w*.28].forEach(x=>{add(g,box(.07,.045,.012),M.chrome,x,y0+h*.78,d/2+.008)});
  [-1,1].forEach(s=>{add(g,box(.012,.07,.16),M.blk,s*(w/2+.002),y0+h*.55,0);add(g,cyl(.008,.008,.13,8).rotateX(Math.PI/2),M.chrome,s*(w/2+.012),y0+h*.55,0)});
  if(stripe){add(g,box(w*.5,.08,.003),S({color:stripe,roughness:.85}),0,y0+h*.45,d/2+.002);add(g,box(.003,.08,d*.5),S({color:stripe,roughness:.85}),w/2+.002,y0+h*.45,0)}
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{const x=sx*(w/2-.07),z=sz*(d/2-.07);add(g,box(.06,.012,.06),M.steel,x,y0-.006,z);add(g,cyl(.035,.035,.025,14).rotateZ(Math.PI/2),M.rubber,x,.035,z)});return g}
 /* ---- lectern ---- */
 function podium(){const g=new THREE.Group();add(g,box(.8,.06,.6),M.wood,0,.03,0);add(g,box(.7,1.04,.48),M.wood,0,.58,0);add(g,box(.56,.7,.01),S({color:0x4f3423,roughness:.5}),0,.6,.245);
  const top=add(g,box(.82,.04,.62),M.wood,0,1.15,-.02);top.rotation.x=-.2;add(g,box(.82,.03,.02),M.wood,0,1.15,.29);add(g,box(.3,.1,.006),M.brass,0,.98,.25);return g}
 /* XLR plug for cable ends */
 function xlrPlug(){const g=new THREE.Group();add(g,cyl(.011,.011,.07,14),M.blk,0,.035,0);add(g,cyl(.0115,.0115,.02,14),M.steel,0,.08,0);add(g,cyl(.007,.009,.03,10),M.rubber,0,-.01,0);return g}
 /* merge every mesh into one per material so a detailed prop costs a handful of draw calls */
 function bake(root){root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),by=new Map();root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));const k=o.material.uuid;if(!by.has(k))by.set(k,{m:o.material,gs:[]});by.get(k).gs.push(g.index?g:g.toNonIndexed())});const out=new THREE.Group();by.forEach(({m,gs})=>{gs.forEach(g=>{if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));if(!g.attributes.normal)g.computeVertexNormals();['color','uv1','uv2'].forEach(a=>g.deleteAttribute&&g.attributes[a]&&a!=='uv'&&g.deleteAttribute(a))});const me=new THREE.Mesh(mergeGeos(gs,false),m);me.castShadow=me.receiveShadow=true;out.add(me);gs.forEach(g=>g.dispose())});return out}
 return {bake,M,mic58,mic57,micKick,micPencil,micClip,gooseneck,stand,drumKit,speakerOnStand,wedge,leko,camRig,stageBox,distro,roadCase,podium,xlrPlug};
})();
/* ================= HANDS-ON TRAINING STAGE (ADV Media Academy) =================
   Walk the stage at the performing arts center and do the work: mic a podium and a drum kit,
   set the PA and a wedge, hang and focus a leko, build a camera station and run clean XLR. */
const TP={case:[125,409],sbox:[131,403.4],pod:[154,410],talk:[154,409.2],kick:[144,406.7],snare:[143.1,405.6],hat:[142.2,405.8],toms:[144.9,405.7],oh:[144,403.3],kit:[146.2,403.3],
 ml:[122,413],mr:[166,413],vox:[134,411.6],wedge:[134,413.2],distro:[127,456],foh:[144,448.8],lk:[119.5,427],cam:[135,447],standA:[126,412.2],standB:[162,412.2]};
const TPN={case:'the gear case',sbox:'the stage box',pod:'the podium',kit:'the drum kit',ml:'the stage left main',mr:'the stage right main',distro:'the power distro',foh:'front of house',lk:'the leko',cam:'the camera',standA:'mic stand A',standB:'mic stand B',vox:'the vocal mic'};
const TR_AVOID=[{x0:137,z0:412.7,x1:151,z1:414.4,n:'the downstage lip, where talent walks'},{x0:140.5,z0:415,x1:147.5,z1:447,n:'the center aisle, where the audience walks'}];
const TRAIN_JOBS=[
 {id:'podium',n:'Mic a podium',ic:'🎤',stat:'AUD',xp:40,blurb:'Gooseneck, XLR run, patch, phantom power and gain.',
  intro:'Welcome to the training stage. Today you are micing the podium for a speaker. Start at the gear case on stage left.',
  steps:[
  {k:'get',at:'case',l:'Grab a gooseneck mic and an XLR',t:'Grab a mic and an XLR from the gear case'},
  {k:'ask',at:'pod',l:'Pick the podium mic',t:'Pick the right mic for the podium',q:'Which mic goes on the podium?',o:['A gooseneck condenser on the podium mount','A kick drum mic','A shotgun mic taped to the front','A wireless handheld lying flat'],a:0,why:'A gooseneck condenser mounts right on the podium and bends toward the talker. It needs phantom power to work.'},
  {k:'ask',at:'pod',l:'Aim the mic',t:'Aim the podium mic',q:'Where do you aim it?',o:['At the talker\'s mouth, about 6 to 12 inches away','Right up against their lips','Down at the podium top','At the ceiling'],a:0,why:'Six to twelve inches, pointed at the mouth. People move around, so a little distance keeps the level steady.',put:'micPod'},
  {k:'run',from:'pod',to:'sbox',cab:'XLR',t:'Run the XLR from the podium to the stage box along the upstage side'},
  {k:'ask',at:'sbox',l:'Patch the podium',t:'Patch it at the stage box',q:'The input list says the podium is input 1. Where does it go?',o:['Input 1','Whatever input is open','Output 1, the return','Input 48'],a:0,why:'Follow the input list. The A1 is mixing off that sheet, so input 1 has to be the podium.'},
  {k:'ask',at:'foh',l:'Line check',t:'Line check at front of house',q:'Line check. You hear nothing from the podium mic. What do you do first?',o:['Turn on 48 volt phantom power on channel 1','Crank the gain all the way up','Swap it for a kick mic','Unplug the stage box'],a:0,why:'Condenser mics need phantom power. Gain comes after the mic is actually live.'},
  {k:'ask',at:'foh',l:'Set the gain',t:'Set the gain',q:'Set the gain. Where should the talker peak?',o:['Around minus 18 to minus 12 on the meter, with room above','Pinned in the red','Barely moving the meter','Wherever it sounds loud'],a:0,why:'Leave headroom. A talker gets louder when they get excited, and clipping cannot be fixed later.'}]},
 {id:'drums',n:'Mic a drum kit',ic:'🥁',stat:'AUD',xp:40,blurb:'Kick, snare, hi-hat, toms, overheads and the sub-snake.',
  intro:'The drummer is on a lunch break. Mic the kit before they get back. Grab the drum mic kit from the gear case.',
  steps:[
  {k:'get',at:'case',l:'Grab the drum mic kit',t:'Grab the drum mic kit from the gear case'},
  {k:'ask',at:'kick',l:'Mic the kick drum',t:'Mic the kick drum',q:'Kick drum. Which mic, and where?',o:['A dynamic kick mic inside the port, aimed at the beater','A small condenser six feet in front','A gooseneck on the hoop','No mic. The overheads will get it'],a:0,why:'A large dynamic kick mic in the port. Closer to the beater gives more attack. Further back gives more boom.',put:'micKick'},
  {k:'ask',at:'snare',l:'Mic the snare',t:'Mic the snare',q:'Snare drum. Where does the SM57 go?',o:['One to two inches over the rim, angled at the center, back of the mic toward the hi-hat','Under the drum touching the wires','Lying flat on the head','Behind the drummer'],a:0,why:'Over the rim, aimed at the center of the head. Point the back of the mic at the hi-hat to keep the hat out of the snare channel.',put:'micSnare'},
  {k:'ask',at:'hat',l:'Mic the hi-hat',t:'Mic the hi-hat',q:'Hi-hat. What and where?',o:['A small condenser a few inches above, aimed at the outer edge, away from the snare','A kick mic under it','Aimed straight into the gap where it closes','Skip it'],a:0,why:'Aim at the outer edge. Air rushes out of the gap when the hat closes, and that whoosh is what you want to avoid.',put:'micHat'},
  {k:'ask',at:'toms',l:'Mic the toms',t:'Mic the rack and floor toms',q:'Rack and floor toms. How do you mic them?',o:['Clip-on mics on the rims, an inch or two up, aimed at the center','One mic in the middle of the room','Tape mics to the heads','Drop a mic inside the floor tom'],a:0,why:'Clip-on mics stay out of the drummer\'s way, and the drummer will not knock over a stand.',put:'micToms'},
  {k:'ask',at:'oh',l:'Set the overheads',t:'Set the overheads',q:'Overheads. How do you set the pair?',o:['Two condensers above the kit, each the same distance from the snare','One high, one low, any distance','Both pointed at the ceiling','On the floor behind the kit'],a:0,why:'Match the distance from each mic to the snare. That keeps the pair in phase and the snare sits in the middle.',put:'micOH'},
  {k:'run',from:'kit',to:'sbox',cab:'drum sub-snake',t:'Run the drum sub-snake to the stage box, behind the kit'},
  {k:'ask',at:'sbox',l:'Patch the drums',t:'Patch the drums',q:'Kick, snare, hat, toms and overheads go into the sub-snake. How do you keep it straight?',o:['Patch in the order on the input list and label both ends','Plug in any order and sort it out at front of house','Put everything on one channel','Ask the drummer'],a:0,why:'The input list is the contract between you and the A1. Labels on both ends save the next person ten minutes.'}]},
 {id:'speakers',n:'Set the PA and a wedge',ic:'🔊',stat:'AUD',xp:40,blurb:'Mains, power, signal, monitor wedge and ringing out.',
  intro:'Tonight is a singer with a band. Set the main speakers, power them, and give the singer a monitor wedge.',
  steps:[
  {k:'ask',at:'ml',l:'Place the mains',t:'Place the main speakers',q:'Where do the main speakers go?',o:['Downstage at the edges, in front of the mic line','Upstage behind the drums','Facing the stage','On the floor pointed up'],a:0,why:'Mains go in front of the mics. When a mic sits in front of a speaker, you get feedback.',put:'mains'},
  {k:'ask',at:'ml',l:'Set the height',t:'Set the speaker height',q:'How high do you raise them?',o:['So the horns sit just above the audience\'s heads','As low as they go','As high as the stand goes, always','It does not matter'],a:0,why:'Horns just above head height reach the back rows without blasting the front row.'},
  {k:'run',from:'distro',to:'ml',cab:'power cable',t:'Run power from the distro to the stage left main along the wall'},
  {k:'run',from:'sbox',to:'mr',cab:'XLR',t:'Run XLR from the stage box to the stage right main. Stay upstage, not across the downstage lip'},
  {k:'ask',at:'wedge',l:'Place the wedge',t:'Place the singer\'s monitor wedge',q:'The singer uses a cardioid mic. Where does the wedge go?',o:['Downstage of the mic, aimed back at the singer, behind the mic','Behind the singer, pointed at the crowd','Right next to the mains','Under the drum riser'],a:0,why:'A cardioid mic rejects sound from directly behind it. Put the wedge there so it feeds the singer, not the mic.',put:'wedge'},
  {k:'ask',at:'foh',l:'Ring out the wedge',t:'Ring out the system at front of house',q:'You bring the wedge up and a tone starts to howl. What do you do?',o:['Find that frequency on the EQ and pull it down a few dB','Turn the whole system up','Push the mic gain','Ignore it. It goes away'],a:0,why:'Notch out the frequency that rings, then bring the level back up. That is ringing out.'}]},
 {id:'lights',n:'Hang and focus a leko',ic:'💡',stat:'LGT',xp:40,blurb:'Safety cable, power, DMX address, focus, barrel and shutters.',
  intro:'The podium needs a front light. There is a leko on a stand in the house, stage left. Make it safe, power it, and focus it on the speaker.',
  steps:[
  {k:'ask',at:'lk',l:'Check the leko',t:'Safety check the leko',q:'Before you power it, what has to be on every hung fixture?',o:['A safety cable around the yoke and the pipe or stand','Gaff tape on the lens','A gel','Nothing, if the clamp is tight'],a:0,why:'Clamps slip. A safety cable keeps a fixture from falling on someone.',put:'safety'},
  {k:'run',from:'distro',to:'lk',cab:'power cable',t:'Run power from the distro to the leko along the wall'},
  {k:'ask',at:'lk',l:'Set the address',t:'Set the DMX address',q:'The light plot says this leko is address 12. What do you set?',o:['12','1','512','Nothing, it does not need one'],a:0,why:'The address tells the fixture which channel from the console to listen to. Wrong address, wrong light.'},
  {k:'focus',at:'lk',l:'Focus the leko',t:'Focus: aim the beam on the speaker\'s mark at the podium',target:'talk'},
  {k:'ask',at:'lk',l:'Run the barrel',t:'Set the beam edge',q:'The plot wants a soft edge so faces blend. How do you get there?',o:['Run the barrel to sharp, then back it off a little','Leave it wherever it lands','Put tape over the lens','Point it at the ceiling'],a:0,why:'Find sharp first so you know where you are, then soften it.'},
  {k:'ask',at:'lk',l:'Cut the spill',t:'Cut the spill off the proscenium',q:'The beam spills onto the proscenium arch. How do you fix it?',o:['Push in the shutters to cut the spill','Add a darker gel','Turn the stand around','Move the podium'],a:0,why:'Shutters cut the edge of the beam. That control is what makes a leko a leko.'}]},
 {id:'camera',n:'Build a camera station',ic:'🎥',stat:'CAM',xp:40,blurb:'Tripod, level, balance, SDI run and white balance.',
  intro:'Camera 1 lives in the house tonight, stage left of front of house. Build the station from the ground up.',
  steps:[
  {k:'get',at:'case',l:'Grab the tripod, head and camera',t:'Grab the tripod, head and camera from the gear case'},
  {k:'ask',at:'cam',l:'Set the tripod',t:'Set the tripod',q:'Set the tripod. What comes first?',o:['Spread the legs, set the height, and level the bubble','Mount the camera, then spread the legs','Leave the legs half open','Set it in the aisle for a clear view'],a:0,why:'A level base first. Every pan after that stays level with the horizon.',put:'tripod'},
  {k:'ask',at:'cam',l:'Balance the head',t:'Mount and balance the camera',q:'Mount the camera on the plate. Balanced means:',o:['It stays put when you let go of the pan bar at any tilt','It tips forward on its own','All the drag locked down tight','All the weight sits in the back'],a:0,why:'A balanced head holds a shot hands free and tilts smooth.',put:'camera'},
  {k:'run',from:'cam',to:'foh',cab:'SDI',t:'Run SDI from the camera to video village at front of house'},
  {k:'ask',at:'foh',l:'Check the signal',t:'Check the video signal',q:'Which cable carries the video to the switcher?',o:['SDI on BNC connectors','XLR','A 150 foot HDMI','Speaker cable'],a:0,why:'SDI locks on with a BNC twist and runs long. HDMI is short and pulls loose.'},
  {k:'ask',at:'cam',l:'White balance',t:'White balance Camera 1',q:'White balance. What do you shoot?',o:['A white card in the show lighting, where the talent will stand','The sky outside','Your hand','Nothing. Auto is fine'],a:0,why:'Balance under the same light the talent stands in, or the skin tones go off.'}]},
 {id:'xlr',n:'Run clean XLR',ic:'〰️',stat:'TEC',xp:40,blurb:'Which end goes where, clean routes, labels.',
  intro:'Two vocal mics need lines tonight. Run XLR from the stage box to mic stand A and mic stand B. Keep the lines clean.',
  steps:[
  {k:'ask',at:'sbox',l:'Pick the cable end',t:'Know your XLR ends',q:'Which end of the XLR goes to the mic?',o:['The female end goes to the mic, the male end to the stage box','The male end goes to the mic','It does not matter','Use an adapter on both ends'],a:0,why:'Signal comes out of male pins. The mic\'s male output plugs into the cable\'s female end, and the cable\'s male end plugs into the stage box.'},
  {k:'run',from:'sbox',to:'standA',cab:'XLR',t:'Run XLR from the stage box to mic stand A'},
  {k:'run',from:'sbox',to:'standB',cab:'XLR',t:'Run XLR to mic stand B. Go upstage, behind the kit'},
  {k:'ask',at:'standB',l:'Finish the run',t:'Finish the run at the stand',q:'You have extra cable at the stand. What do you do with it?',o:['Leave a small service loop at the base of the stand','Pull it tight and straight','Pile it all at the stage box','Wrap it around the stand pole'],a:0,why:'A service loop lets the stand move without yanking the connector.'},
  {k:'ask',at:'sbox',l:'Label it',t:'Label your lines',q:'Last step before line check?',o:['Label both ends with the channel number','Duct tape the connectors','Coil the extra in a pile','Nothing'],a:0,why:'Labels on both ends. Anyone can find the right line mid show without tracing it.'}]}
];
const TR={grp:null,spot:null,pool:null,col:[],hud:null};
function trM(c,r=.7,m=0){return mc(c,r,m)}
function trPos(k){return Array.isArray(k)?k:TP[k]}
function trBox(g,w,h,d,x,y,z,col,ry=0){const m=new THREE.Mesh(BOXU,trM(col));m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;g.add(m);return m}
function trCyl(g,r,h,x,y,z,col,rx=0,rz=0,metal=0){const m=new THREE.Mesh(CYL,trM(col,metal?.35:.7,metal));m.scale.set(r,h,r);m.position.set(x,y,z);m.rotation.set(rx,0,rz);m.castShadow=true;g.add(m);return m}
function trAt(x,z){const g=new THREE.Group();g.position.set(x,groundY(x,z),z);TR.grp.add(g);return g}
function trMic(x,y,z,ry,tilt){const g=trAt(x,z);const h=new THREE.Group();h.position.y=y;h.rotation.set(tilt||0,ry||0,0);g.add(h);const b=trCyl(h,.022,.16,0,0,0,'#1a1a1d',Math.PI/2);b.position.z=-.05;const s=new THREE.Mesh(SPH,trM('#8d9096',.4,.6));s.scale.setScalar(.032);s.position.z=.04;h.add(s);return g}
function trStand(x,z,mic){const g=trAt(x,z);trCyl(g,.02,1.5,0,.75,0,'#1d1e22',0,0,.5);[0,2.1,4.2].forEach(a=>{const l=trCyl(g,.012,.5,Math.sin(a)*.2,.1,Math.cos(a)*.2,'#1d1e22');l.rotation.set(Math.cos(a)*1.1,0,-Math.sin(a)*1.1)});if(mic){trMic(x,1.5,z-.05,Math.PI,.2)}return g}
function trSpeaker(x,z,ry){const g=trAt(x,z);trCyl(g,.03,1.6,0,.8,0,'#1d1e22',0,0,.5);[0,2.1,4.2].forEach(a=>{const l=trCyl(g,.02,.9,Math.sin(a)*.32,.3,Math.cos(a)*.32,'#1d1e22');l.rotation.set(Math.cos(a)*.95,0,-Math.sin(a)*.95)});const b=trBox(g,.55,.88,.45,0,2.05,0,'#18191c',ry);const f=trBox(g,.5,.8,.02,Math.sin(ry)*.235,2.05,Math.cos(ry)*.235,'#2c2e33',ry);const hn=trBox(g,.22,.12,.03,Math.sin(ry)*.25,2.3,Math.cos(ry)*.25,'#0c0c0e',ry);return g}
function trPlace(obj,x,z,ry=0,yo=0,live){if(!live)obj=GEAR.bake(obj);const g=trAt(x,z);g.add(obj);obj.rotation.y=ry;obj.position.y=yo;return obj}
function trBuild(){
 trClear();TR.grp=new THREE.Group();scene.add(TR.grp);
 const ceil=new THREE.Mesh(new THREE.BoxGeometry(64,.4,60),mc('#1b1a1f',.95));ceil.position.set(144,14.1,430);TR.grp.add(ceil);
 trPlace(GEAR.roadCase(1.2,.7,.7,'#d9a04a'),...TP.case);
 trPlace(GEAR.stageBox(),...TP.sbox,0);
 trPlace(GEAR.podium(),...TP.pod,0);
 trPlace(GEAR.drumKit(),144,405);
 trPlace(GEAR.distro(),...TP.distro,0);
 const mk=(k,yaw)=>{const s=GEAR.stand(1.45,.7,.45,yaw);const m=GEAR.mic58();s.tip.add(m);m.position.z=.04;trPlace(s.g,...TP[k]);return s};
 mk('standA',Math.PI);mk('standB',Math.PI);mk('vox',Math.PI);
 const lk=trAt(...TP.lk);const ls=new THREE.Group();lk.add(ls);
 [0,2.094,4.189].forEach(a=>{const leg=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.95,8),GEAR.M.blk);leg.position.set(Math.sin(a)*.3,.3,Math.cos(a)*.3);leg.rotation.set(Math.cos(a)*.98,0,-Math.sin(a)*.98);leg.castShadow=true;ls.add(leg)});
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,2.3,12),GEAR.M.blk);pole.position.y=1.2;pole.castShadow=true;ls.add(pole);
 const tbar=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.7,10).rotateZ(Math.PI/2),GEAR.M.blk);tbar.position.y=2.35;ls.add(tbar);
 const L=GEAR.leko(),lb=GEAR.bake(L.g);L.g=new THREE.Group();L.g.add(lb);L.g.position.set(0,2.08,0);lk.add(L.g);TR.leko=L.g;TR.lekoBody=L.body;L.g.lookAt(TP.talk[0],1.7,TP.talk[1]);
 const tape=trAt(...TP.talk);[.6,-.6].forEach(r=>{const t=trBox(tape,.42,.004,.05,0,.003,0,ACC);t.rotation.y=r});
 const vv=trAt(...TP.foh);trBox(vv,1.6,.05,.7,0,.92,.9,'#2c2d33');
 TR.col=[[142.4,403.7,145.6,406.3],[153.6,409.7,154.4,410.3],[124.4,408.65,125.6,409.35],[126.7,455.77,127.3,456.23]].map(([a,b,c,d])=>{const o={x0:a,z0:b,x1:c,z1:d};COL.push(o);return o});
 TR.spot=new THREE.SpotLight(0xfff0d8,0,45,.13,.45,0);TR.spot.position.set(TP.lk[0],groundY(...TP.lk)+2.1,TP.lk[1]);scene.add(TR.spot,TR.spot.target);
 TR.pool=new THREE.Mesh(new THREE.CircleGeometry(1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffe6b8,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));scene.add(TR.pool);
}
function trClear(){trPanelOff();if(typeof CO!=='undefined'){coClose();CO.peeps=null}if(typeof LX!=='undefined'){LX.built=false;LX.objs={};lxClose()}if(TR.grp){scene.remove(TR.grp);TR.grp=null}if(TR.spot){scene.remove(TR.spot,TR.spot.target);TR.spot=null}if(TR.pool){scene.remove(TR.pool);TR.pool=null}TR.col.forEach(o=>{const i=COL.indexOf(o);if(i>=0)COL.splice(i,1)});TR.col=[];trHud('')}
function trMicAt(m,x,y,z,ry,rx){m=GEAR.bake(m);const g=trAt(x,z);m.position.y=y;m.rotation.set(rx||0,ry||0,0,'YXZ');g.add(m);return m}
function trPut(key){if(!key||!TR.grp)return;
 if(key==='micPod'){const gn=GEAR.gooseneck(.42);trPlace(gn,TP.pod[0],TP.pod[1]-.1,Math.PI,1.17)}
 if(key==='micKick')trMicAt(GEAR.micKick(),144.1,.5,405.48,Math.PI,0);
 if(key==='micSnare')trMicAt(GEAR.mic57(),143.46,1.08,405.2,2.5,.4);
 if(key==='micHat')trMicAt(GEAR.micPencil(),143.02,1.36,405.3,Math.PI*.8,1.3);
 if(key==='micToms'){trMicAt(GEAR.micClip(),143.83,1.25,405.46,Math.PI,.6);trMicAt(GEAR.micClip(),144.2,1.27,405.47,Math.PI,.6);trMicAt(GEAR.micClip(),144.62,1.07,405.2,Math.PI,.7)}
 if(key==='micOH'){[[-1,143.35],[1,144.65]].forEach(([s,x])=>{const st=GEAR.stand(1.6,.9,-.35,0);const m=GEAR.micPencil();m.rotation.x=1.3;st.tip.add(m);trPlace(st.g,x+s*.5,404.2,0,.3)})}
 if(key==='mains'){trPlace(GEAR.speakerOnStand(),...TP.ml,0);trPlace(GEAR.speakerOnStand(),...TP.mr,0)}
 if(key==='wedge')trPlace(GEAR.wedge(),...TP.wedge,Math.PI);
 if(key==='safety'&&TR.leko){const s=new THREE.Mesh(new THREE.TorusGeometry(.07,.004,6,20),GEAR.M.steel);s.position.set(0,.3,-.08);s.rotation.y=Math.PI/2;TR.leko.add(s)}
 if(key==='tripod'){const r=GEAR.camRig();trPlace(r.g,...TP.cam,0,0,true);r.cam.visible=false;TR.rig=r;const dx=152-TP.cam[0],dz=409-TP.cam[1];r.head.rotation.y=Math.atan2(dx,dz)}
 if(key==='camera'&&TR.rig)TR.rig.cam.visible=true;
 if(key==='arrays'||key==='delays')paBuild3D(key);
}
function trHud(t){let h=$('#trainhud');if(!h){h=document.createElement('div');h.id='trainhud';h.style.cssText='position:absolute;left:50%;bottom:calc(178px + env(safe-area-inset-bottom));transform:translateX(-50%);background:rgba(14,15,18,.88);border-radius:10px;padding:8px 14px;font-size:15px;pointer-events:none;max-width:90vw;text-align:center;z-index:5';(($('#ui')||document.body)).appendChild(h)}h.innerHTML=t;h.style.display=t?'block':'none'}
function trSay(text,done){say([{who:'Instructor',text}],done);acSpeak(text)}
function startTraining(id){
 const job=TRAIN_JOBS.find(j=>j.id===id);if(!job||!W)return;
 if(W.p.inTruck){toast('Get out of the truck first.');return}
 if(W.phase!=='free'&&W.phase!=='train'){toast("Finish today's show first. The training stage is open on your days off.");return}
 if(W.p.carry){toast('Put down what you are carrying first.');return}
 togglePhone(false);audioInit();if(!G.academy)G.academy={};
 const go=()=>{if(W.phase!=='train')W.trainBack={x:W.p.x,z:W.p.z,yaw:W.p.yaw,ven:W.ven};
  W.phase='train';W.ven='theater';W.p.cable=null;drawLiveCable();W.cables=[];drawCables();trBuild();
  W.p.x=144;W.p.z=418;W.p.yaw=Math.PI;CAM.yaw=0;CAM.pitch=.42;W.camDist=0;
  W.train={job,i:0,mist:0,faults:0,wi:0};trPanelOff();setTasks();hud(true);banner('TRAINING STAGE');trSay(job.intro)};
 if(W.phase==='train')go();else fadeTo('ADV Media Academy · Training stage',go);
}
function trainLeave(){if(W.phase!=='train')return;fadeTo('Back to the shop',()=>{trClear();const b=W.trainBack||{x:144,z:146,yaw:0,ven:'shop'};W.p.cable=null;drawLiveCable();W.cables=[];drawCables();W.p.x=b.x;W.p.z=b.z;W.p.yaw=b.yaw;W.ven=b.ven;W.phase='free';W.train=null;setTasks();hud(true)})}
function trStep(){const T=W.train;return T&&T.job.steps[T.i]}
function trainTasks(T){const t=W.train;if(!t)return;const s=trStep();T.push({t:`${t.job.ic} ${t.job.n} · step ${Math.min(t.i+1,t.job.steps.length)} of ${t.job.steps.length}`,done:false});
 if(s){const pos=s.k==='run'?(W.p.cable?trPos(s.to):trPos(s.from)):s.k==='walk'?trPos(s.pts[W.train.wi||0]):trPos(s.at);T.push({t:s.k==='run'&&!W.p.cable?`Start at ${TPN[s.from]}: ${s.t}`:s.t,pos:pos.concat([.8]),hint:s.k==='run'?(W.p.cable?'Walk the route. The cable follows you. Connect at '+TPN[s.to]+'.':'Cables go along walls and upstage, never across walkways.'):''})}
 T.push({t:'Mistakes so far: '+t.mist,done:false});T.push({t:'Leave any time from Academy on your phone'})}
function trainAction(){
 const s=trStep(),p=W.p;if(!s)return null;const near=(k,r=1.9)=>{const q=trPos(k);return Math.hypot(q[0]-p.x,q[1]-p.z)<r};
 if(s.k==='run'){if(!p.cable)return near(s.from)?{l:`Plug in the ${s.cab} at ${TPN[s.from]} and start the run`,fn:()=>{const f=trPos(s.from);p.cable={pts:[[f[0],f[1]]]};beep(660,.08);setTasks();toast('Walk the route. Keep it along the walls and upstage.')}}:null;
  return near(s.to)?{l:`Connect the ${s.cab} at ${TPN[s.to]}`,fn:()=>trConnect(s)}:null}
 if(s.k==='walk'){const i=W.train.wi||0;return near(s.pts[i],1.6)?{l:s.l+' ('+s.pn[i]+')',fn:()=>trWalkPoint(s)}:null}
 if(!near(s.at))return null;
 return {l:s.l,fn:()=>{if(s.k==='get'){beep(740,.1);toast('Got it.');trNext()}else if(s.k==='ask')trAsk(s);else if(s.k==='focus')trFocus(s);else if(s.k==='dial')trDial(s);else if(s.k==='patch')trPatch(s);else if(s.k==='seq')trSeq(s);else if(s.k==='tool'){if(s.tool==='array')paArrayTool(s);else if(s.tool==='eq')paEqTool(s);else if(s.tool==='camop')coOpen(miss=>{W.train.mist+=Math.min(miss,4);trOk(s,'That is a camera op. '+s.why)});else if(s.tool==='lxdesk')lxOpen(miss=>{W.train.mist+=Math.min(miss,4);trOk(s,'The show is programmed. '+s.why)});else if(s.tool==='console')csOpen(miss=>{W.train.mist+=Math.min(miss,4);trOk(s,'Mix is built. '+s.why)})}}};
}
function trAsk(s){const o=s.o.map((t,i)=>({t,i})).sort(()=>Math.random()-.5);
 say([{who:'Instructor',text:s.q,ch:o.map(x=>({t:x.t,fn:()=>{if(x.i===s.a){beep(880,.12);trSay('Right. '+s.why,()=>{trPut(s.put);trNext()})}else{W.train.mist++;beep(220,.2);setTasks();trSay('Not quite. '+s.why+' Try it again.')}}}))}]);acSpeak(s.q)}
function trConnect(s){const p=W.p,to=trPos(s.to),pts=p.cable.pts.concat([[to[0],to[1]]]);
 const hit=TR_AVOID.find(z=>pts.some(([x,y])=>x>z.x0&&x<z.x1&&y>z.z0&&y<z.z1));
 W.cables.push({pts});p.cable=null;drawCables();drawLiveCable();beep(hit?330:990,.12);
 if(hit){W.train.mist++;W.train.faults++;trSay(`Connected, but that ${s.cab} crosses ${hit.n}. That is a trip hazard. On a show, you would re-run it along the edge.`,trNext)}
 else{toast('Clean run.');trNext()}}
function trFocus(s){const tgt=trPos(s.target),from=TP.lk,aim=[146,407],FOC={ok:false};
 const dx=tgt[0]-from[0],dz=tgt[1]-from[1];CAM.yaw=Math.atan2(-dx,-dz);CAM.pitch=.3;
 TR.spot.intensity=40;TR.pool.material.opacity=.42;
 const exit=()=>{OV=null;trHud('')};
 OV={live:false,update(ms){if(window.__TRAIM){aim[0]=window.__TRAIM[0];aim[1]=window.__TRAIM[1];window.__TRAIM=null}const dt=ms/1000,ax=axes(),fx=-Math.sin(CAM.yaw),fz=-Math.cos(CAM.yaw),rx=-fz,rz=fx;
  aim[0]=clamp(aim[0]+(fx*(-ax.y)+rx*ax.x)*4.5*dt,121,167);aim[1]=clamp(aim[1]+(fz*(-ax.y)+rz*ax.x)*4.5*dt,402.6,413.8);
  const y=groundY(aim[0],aim[1]);TR.spot.target.position.set(aim[0],y,aim[1]);TR.pool.position.set(aim[0],y+.02,aim[1]);const r=Math.hypot(aim[0]-from[0],aim[1]-from[1])*.13;TR.pool.scale.setScalar(r);
  if(TR.leko)TR.leko.lookAt(aim[0],y+1.2,aim[1]);
  const d=Math.hypot(aim[0]-tgt[0],aim[1]-tgt[1]);
  trHud(`Aim the beam at the tape mark behind the podium · ${TOUCH?'stick':'WASD or arrows'} to move · <b>${TOUCH?'A':'E'}</b> to lock · ${d<1.2?'<b style="color:#82ad8b">On the mark</b>':d<2.5?'<b style="color:#d9a04a">Close</b>':'Off the mark'}`);
  if(just('b')){exit();return}
  if(just('a')){if(d<1.2){exit();beep(990,.15);trSay('Locked. That beam is on the speaker.',trNext)}else if(d<2.5){W.train.mist++;exit();beep(500,.15);setTasks();trSay('Close, but the speaker will be half in the dark. Nudge it onto the tape next time.',trNext)}else{W.train.mist++;beep(220,.2);setTasks();toast('That beam is lighting the wrong part of the stage. Get it on the tape mark.')}}}};
}
function trNext(){const T=W.train;if(!T)return;T.i++;setTasks();if(T.i>=T.job.steps.length){trDone();return}const s=trStep();toast(s.t)}
function trDone(){const T=W.train,j=T.job,sc=clamp(1-T.mist*.1,0,1);
 finishCourse({id:'hands-'+j.id,n:'Hands-on: '+j.n,stat:j.stat,xp:j.xp,ic:j.ic,hands:true,retry:()=>startTraining(j.id)},sc)}
window.__TR={job:()=>startJob(),course:id=>startCourse(id),put:k=>trPut(k),W:()=>W,act:()=>{const a=action();if(a)a.fn();return a&&a.l},dlg:()=>DLG,choose:i=>chooseDlg(i),adv:()=>advanceDlg(),ov:()=>OV};

/* ================= HUMAN-SOUNDING RADIO VOICES + TALK STATIONS ================= */
function hostVoice(stId,i){if(!acVoices.length)acLoadVoices();const v=acVoices;if(!v.length)return null;let h=0;for(const ch of stId)h=(h*31+ch.charCodeAt(0))|0;const top=v.slice(0,Math.min(v.length,8));return top[(Math.abs(h)+i)%top.length]}
/* speak a line to the end, one sentence at a time, then call done once */
function speakLine(text,o,done){let fin=false;const end=()=>{if(fin)return;fin=true;done&&done()};
 try{if(!window.speechSynthesis){setTimeout(end,1500);return}const v=o.voice,nat=/natural|neural|online|premium|enhanced/i.test(v&&v.name||'');
  const parts=(text.match(/[^.!?]+[.!?]*["')]*\s*/g)||[text]).map(x=>x.trim()).filter(Boolean);
  parts.forEach((x,j)=>{const u=new SpeechSynthesisUtterance(x);if(v){u.voice=v;u.lang=v.lang}u.rate=(o.rate||1)*(nat?1:.97);u.pitch=o.pitch||1;u.volume=clamp(o.volume==null?1:o.volume,0,1);if(j===parts.length-1){u.onend=end;u.onerror=end}speechSynthesis.speak(u)});
  setTimeout(end,text.length*95+5000)}catch(e){setTimeout(end,1500)}}
const TK={st:null,q:[],seq:0,vol:1};
function talkStart(st){TK.st=st;TK.q=[];const id=++TK.seq;radioBanner(true);setTimeout(()=>talkPump(id),1200)}
function talkStop(){TK.seq++;TK.st=null;TK.q=[];try{if(!acTalking)speechSynthesis.cancel()}catch(e){}}
function talkPump(id){if(id!==TK.seq||!TK.st)return;
 if(muted||acTalking||$('#acc')||(typeof BC!=='undefined'&&BC.on)||TK.vol<.05){setTimeout(()=>talkPump(id),1200);return}
 if(!TK.q.length)TK.q=talkSegment(TK.st);
 const [who,line]=TK.q.shift(),st=TK.st;
 radioBanner(true,'🎙 '+who+': '+line);
 speakLine(line,{voice:hostVoice(st.id,Math.max(0,st.hosts.indexOf(who))),volume:Math.min(1,TK.vol*1.15),pitch:who==='Caller'?1.04:1},()=>setTimeout(()=>talkPump(id),TK.q.length?300:1600));
}
const TALK_TEAMS=['Northside Hawks','Eastfield Rams','Cedar Creek Bobcats','Lakeview Panthers','Southridge Mustangs','Westbrook Wildcats','Oak Hollow Owls','Pine Valley Stallions'];
const CREW_TOPICS=[
 [['Big Lou','Welcome back to The Crew Call. I am Big Lou.'],['Marisol','And I am Marisol. Today\'s question: what is the first thing you do when you walk into a venue?'],['Big Lou','Find the power. Before coffee, before the green room. Where is it, how much is there, and what else is on that circuit.'],['Marisol','And find the building contact. The person with the keys can save your whole day.']],
 [['Marisol','Let\'s talk tape. Gaff or duct?'],['Big Lou','Gaff. Every time. It tears by hand and comes up clean.'],['Marisol','Duct tape on a cable is a crime. You will be scraping that glue off for a week.'],['Big Lou','If you see duct tape in my truck, it came from somebody else\'s truck.']],
 [['Big Lou','Quick one for the new folks. Over under. Say it with me.'],['Marisol','Over under. Alternate every loop and the cable throws out straight next time.'],['Big Lou','Wrap it around your elbow and the next person gets a slinky full of knots. Do not be that person.']],
 [['Marisol','Story time. Lou, worst show you ever worked.'],['Big Lou','Outdoor graduation. Clear sky at load in. Forty minutes before doors, the sky opens up.'],['Marisol','Did you have rain sleeves?'],['Big Lou','We had trash bags and gaff tape. Every camera made it. Now I keep rain sleeves in every case, every show, even in August.']],
 [['Big Lou','Let\'s talk call time. If your call is two o\'clock, what time do you show up?'],['Marisol','One forty five, parked, coffee in hand, ready to push cases.'],['Big Lou','On time is late. Early is on time. That is the whole lesson.']],
 [['Marisol','Labels. Label both ends of every cable.'],['Big Lou','Mid show, something drops out, and you can find the right line in five seconds instead of five minutes.'],['Marisol','Five minutes is a lifetime when the director is yelling in your ear.']],
];
const CREW_CALLS=[
 ['My podium mic keeps cutting in and out.','Wiggle the connector at both ends. If it crackles, swap the cable and mark the bad one with tape.','And never put a bad cable back in the case. Tag it, bag it, fix it later.'],
 ['There is a hum in the PA every time we plug in the laptop.','That is usually a ground loop. Run the laptop through a D I box and use the ground lift on the D I.','Never lift the ground on a power cord. The D I switch is there for a reason.'],
 ['My wedge keeps feeding back on the singer.','Put the wedge behind the mic, in the dead spot of the pattern. Then find the ringing frequency and pull it down a few dB.','Ring out the wedges before the band shows up. Not during the first song.'],
 ['The LED wall behind the stage flickers on my camera.','Match your shutter to the wall. Try a different shutter speed until the bands go away.','And tell the video wall tech. They may be able to change the refresh rate.'],
 ['I just got hired as utility. How do I move up?','Learn every position. Watch the camera ops, ask the A1 questions, and take every Academy course you can.','The crew that knows the whole show gets called back first.'],
 ['Is it okay to run a cable across a hallway?','Only with a cable ramp. Gaff alone is not a crossing. Better yet, go around along the wall.','A trip hazard is how a good show turns into an incident report.'],
];
function talkSegment(st){const T=[];const t=W?fmtClock(W.clock).replace(/^0/,''):'';
 if(st.id==='crew'){if(Math.random()<.45){const c=pick(CREW_CALLS),n=pick(FIRST);T.push(['Marisol',`Let\'s go to the phones. ${n} is calling from the shop. You are on The Crew Call.`],['Caller','Hey, love the show. '+c[0]],['Big Lou',c[1]],['Marisol',c[2]],['Caller','Thanks, y\'all.'])}else T.push(...pick(CREW_TOPICS));
  if(Math.random()<.35)T.push(['Big Lou','Quick break. '+pick(ADS)]);T.push(['Marisol',pick(['You are listening to The Crew Call, eleven ninety.','Eleven ninety, The Crew Call. Phones are open.','The Crew Call. Real talk for the people behind the show.'])]);return T}
 if(st.id==='side'){const [a,b]=[...TALK_TEAMS].sort(()=>Math.random()-.5),x=rnd(14,42),y=rnd(3,x-3);const r=Math.random();
  if(r<.35)T.push(['Coach Dee',`Sideline fourteen forty. Big one Friday night. The ${a} beat the ${b}, ${x} to ${y}.`],['Tank','The ${a} ran the ball down their throats in the second half. Three straight touchdown drives.'.replace('${a}',a)],['Coach Dee','And credit to the broadcast crew. That replay of the goal line stand was perfect.'],['Tank','Camera on the end zone, tight shot, right on time. That is how you cover a game.']);
  else if(r<.7){const n=pick(FIRST);T.push(['Tank',`Phones are lit up. ${n}, you are on Sideline.`],['Caller',`The ${a} have no business being ranked. Their defense cannot stop anybody.`],['Coach Dee','I hear you, but they have given up ten points in the last three games. That is a defense.'],['Tank','Respectfully, caller, you are wrong. Next.'])}
  else T.push(['Coach Dee',`Looking ahead to Friday. The ${a} host the ${b}. Kickoff at seven.`],['Tank','My pick is the ${b}. Their quarterback throws a beautiful deep ball.'.replace('${b}',b)],['Coach Dee','I will take the home team. Friday night lights, packed stands, it is a different game at home.']);
  T.push(['Tank','This is Sideline, fourteen forty. High school sports, all day long.']);return T}
 const rain=W&&W.raining,night=W&&(W.clock<6*60||W.clock>19*60);
 const heads=['City council approved new lighting for the stadium parking lots.','The performing arts center announced a fall concert series. Tickets go on sale Monday.','Road crews will be repaving the east side this week. Expect lane closures overnight.','A local food bank says donations are up for the season and volunteers are still needed.','The rental house on the north side is expanding, adding a second loading dock.','The school district says every high school game this season will be streamed live.'].sort(()=>Math.random()-.5).slice(0,3);
 T.push(['Dana Reyes',`City News seven forty. It is ${t}. Here is what is happening.`]);heads.forEach(h=>T.push(['Dana Reyes',h]));
 T.push(['Field reporter',pick(['Traffic is moving on the loop. A stalled truck on the west side is off to the shoulder.','Traffic is slow near the stadium as crews load in for tonight\'s game.','No major delays across town right now. Watch for road work on the east side.'])]);
 T.push(['Dana Reyes',rain?'Weather: rain moving through. Cover your gear and watch the roads.':night?'Weather: clear and cool overnight.':'Weather: clear skies and warm this afternoon.'],['Dana Reyes','That is City News seven forty. Next update in twenty minutes.']);return T}

/* ================= ACADEMY GATES THE CAREER =================
   Everyone starts as a stagehand (Utility). Each crew role needs its Academy certificates. */
const ROLE_CERTS={CAM:['kyc-video','hands-camera'],A1:['kyc-audio','hands-podium','hands-drums','hands-speakers'],LD:['kyc-light','hands-lights'],DIR:['kyc-video','flow'],EIC:['kyc-power','wrap','run','hands-xlr'],OWNER:[]};
function certName(id){const c=COURSES.find(x=>x.id===id);if(c)return c.n;const j=TRAIN_JOBS.find(x=>'hands-'+x.id===id);return j?'Hands-on: '+j.n:id}
function certsMissing(r){return (ROLE_CERTS[r]||[]).filter(id=>!((G.academy||{})[id]||{}).done)}
function nextRole(){if(G.mode==='class')return G.role==='UTIL'&&G.goal?{r:G.goal,xp:0}:null;if(G.mode!=='career')return null;return ladderNext()}
function certCheck(){const nx=nextRole();if(!nx||certsMissing(nx.r).length)return;
 if(G.mode==='class'){G.role=nx.r;const bump={CAM:'CAM',A1:'AUD',DIR:'VID',LD:'LGT'}[nx.r];if(bump)G.stats[bump]+=1;save();hud(true);setTasks();banner(ROLE[nx.r].n.toUpperCase());toast(`Certified. You are on the crew as ${ROLE[nx.r].n} now. Day rate ${money(RATE[nx.r])}.`);return}
 if(G.totalXp>=nx.xp)toast(`You are cleared for ${ROLE[nx.r].n}. ${esc(G.boss.name.split(' ')[0])} will move you up after your next show.`);
 else toast(`Certs done for ${ROLE[nx.r].n}. Now put in the hours: ${G.totalXp} of ${nx.xp} XP.`)}
function academyNext(){if(!G)return '';const nx=nextRole();if(!nx)return '';const need=ROLE_CERTS[nx.r]||[];if(!need.length)return '';const A=G.academy||{};
 return `<div class="it" style="border-color:var(--accent)"><b>Next role: ${ROLE[nx.r].n}</b>${nx.opts&&nx.opts.length>1?`<span class="small muted">Pick your path:</span><div style="display:flex;gap:6px;flex-wrap:wrap">${nx.opts.map(r=>`<button data-ph="track:${nx.tier}.${r}" style="${r===nx.r?'border-color:var(--accent)':''}">${esc(ROLE[r].n)}</button>`).join('')}</div>`:''}<span class="small muted">You are working as ${ROLE[G.role].n}. To move up you need:</span>${need.map(id=>`<span class="small">${(A[id]||{}).done?'✓':'·'} ${esc(certName(id))}</span>`).join('')}${G.mode==='career'?`<span class="small">${G.totalXp>=nx.xp?'✓':'·'} Hours on shows: ${Math.min(G.totalXp,nx.xp)} of ${nx.xp} XP</span>`:''}</div>`}
/* live radio on phones: iOS and Android only let an <audio> element play after a real tap.
   Unlock the stream element on the first touch, then retry any station waiting for a tap (or one marked down). */
const SILENT='data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAACAAAA/oAR0dHR0dHR0dHR0dHYmJiYmJiYmJiYmJifHx8fHx8fHx8fHx8fJaWlpaWlpaWlpaWlrGxsbGxsbGxsbGxsbHLy8vLy8vLy8vLy8vl5eXl5eXl5eXl5eXl////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQC1AAAAAAAAAP6yysejgAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==';
let radioUnlocked=false;
function radioGesture(){
 if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});
 const a=streamEl();
 if(!radioUnlocked&&!a.getAttribute('src')){radioUnlocked=true;a.src=SILENT;a.play().then(()=>{a.pause();a.removeAttribute('src');a.load()}).catch(()=>{});return}
 radioUnlocked=true;
 if(RS.st&&RS.st.kind==='live'&&(RS.live==='tap'||RS.live==='down'||(a.paused&&RS.live!=='on'))){const st=RS.st;if(RS.live==='down'){st._u=0;a.src=st.urls[0]}RS.live='tuning';radioBanner(true);a.play().then(()=>{RS.live='on';radioBanner(true)}).catch(()=>{RS.live='tap';radioBanner(true)})}
}
['touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,radioGesture,{passive:true,capture:true}));

/* ================= RIVAL COMPANIES (owner mode) =================
   Computer-run production companies bid against you for every booking, run their own shows,
   and race you on a season leaderboard. Each standings row is plain data
   {id,name,profit,stars,shows,rep}, so a future online league can drop real players into the same table. */
const RIVAL_DEFS=[
 {id:'apex',name:'Apex Live Productions',style:'premium',price:1.18,q:.86,blurb:'Top dollar, polished shows'},
 {id:'budget',name:'Budget Broadcast Co.',style:'cheap',price:.8,q:.55,blurb:'Undercuts everybody'},
 {id:'lonestar',name:'Lone Star Streaming',style:'balanced',price:1,q:.72,blurb:'Steady and everywhere'},
 {id:'metro',name:'Metroplex Media Group',style:'aggressive',price:.92,q:.7,blurb:'Hungry and growing fast'}];
const SEASON_LEN=8;
function rivalsInit(){if(G.rivals)return;G.rivals=RIVAL_DEFS.map(d=>({id:d.id,rep:d.style==='premium'?30:d.style==='cheap'?5:15,profit:0,stars:[],shows:0,won:0}));G.season={n:1,start:G.week};G.sp=G.sp||0;G.sStars=G.sStars||[];G.sShows=G.sShows||0;G.trophies=G.trophies||[]}
function rDef(r){return RIVAL_DEFS.find(d=>d.id===r.id)}
function avg(a){return a.length?a.reduce((x,y)=>x+y,0)/a.length:0}
function myQuality(){const h=(G.history||[]).slice(-5).map(x=>x.stars);return h.length?avg(h)/5:.6}
function rivalBids(o){rivalsInit();if(!o.bids)o.bids=G.rivals.filter(r=>r.rep>=o.rep-8).map(r=>{const d=rDef(r);return {id:r.id,amt:Math.round(o.feeAmt*d.price*(.92+Math.random()*.16)/50)*50}}).sort((a,b)=>a.amt-b.amt).slice(0,2);return o.bids}
function rivalBidRow(o,i){const b=rivalBids(o);const lv=[[.85,'Bid low'],[1,'Bid at list'],[1.15,'Premium bid']];
 return `<br><span class="small muted">${b.length?'Also bidding: '+b.map(x=>esc(RIVAL_DEFS.find(d=>d.id===x.id).name)).join(', '):'No other bids yet'}</span><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${lv.map(([f,n],k)=>`<button data-ph="bid:${i}.${k}" style="flex:1;min-width:84px">${n}<br><span class="small">${money(Math.round(o.feeAmt*f/50)*50)}</span></button>`).join('')}</div>`}
function rivalNote(){return `<p class="small muted">Clients pick on price, reputation and how good your last shows were. Lower bids win more often but pay less.</p>`}
/* client decision: reputation and quality always count; price counts most on small gigs */
function clientScore(rep,q,amt,o){const pw=o.diff>=3?.9:1.6;return rep/60+q*1.4-pw*(amt/o.feeAmt-1)*2+Math.random()*.35}
function rivalBid(i,lvl){const o=W.offers&&W.offers[i];if(!o)return;const f=[.85,1,1.15][lvl],amt=Math.round(o.feeAmt*f/50)*50;
 const me=clientScore(G.rep,myQuality(),amt,o);let best=null;rivalBids(o).forEach(b=>{const r=G.rivals.find(x=>x.id===b.id),sc=clientScore(r.rep,r.stars.length?avg(r.stars)/5:rDef(r).q,b.amt,o);if(!best||sc>best.sc)best={sc,b,r}});
 if(!best||me>=best.sc){o.feeAmt=amt;o.crew=crewFor(o);W.offers=null;togglePhone(false);toast(`${esc(o.client)} picked you at ${money(amt)}.`);acceptGig(o);return}
 const r=best.r,d=rDef(r);rivalRun(r,o,best.b.amt);W.offers.splice(i,1);if(!W.offers.length)W.offers=null;
 addText(o.client,`We went with ${d.name} at ${money(best.b.amt)}. Thanks for bidding.`);toast(`Lost to ${esc(d.name)} at ${money(best.b.amt)}.`);beep(220,.2);save();renderPhone()}
/* a rival works a show offscreen */
function rivalRun(r,o,amt){const d=rDef(r),st=clamp(Math.round(d.q*5+(Math.random()-.5)*1.6),1,5),cost=Math.round(amt*(d.style==='cheap'?.62:d.style==='premium'?.55:.6));
 r.stars.push(st);r.shows++;r.won++;r.profit+=amt-cost;r.rep=Math.max(0,r.rep+Math.round((st-2)*(o.diff||1)*1.2));return st}
function rivalsWeek(msgs){rivalsInit();
 G.rivals.forEach(r=>{const d=rDef(r);const n=Math.random()<.75?1:2;for(let k=0;k<n;k++){const pool=GIGS.filter(g=>g.rep<=r.rep+5);const g=pick(pool),fee=Math.round(rnd(g.fee[0],g.fee[1])/50)*50;const st=rivalRun(r,{...g},Math.round(fee*d.price/50)*50);
  if(Math.random()<.35)msgs.push(st>=5?`Word around town: ${esc(d.name)} crushed the ${esc(g.n)}.`:st<=2?`Word around town: ${esc(d.name)} had a rough ${esc(g.n)}. Their client is shopping around.`:`${esc(d.name)} worked a ${esc(g.n)} this week.`)}});
 if(G.week-G.season.start>=SEASON_LEN)seasonEnd(msgs)}
function standings(){rivalsInit();const rows=G.rivals.map(r=>({id:r.id,name:rDef(r).name,profit:r.profit,stars:avg(r.stars),shows:r.shows,rep:r.rep,me:false}));
 rows.push({id:'me',name:G.company,profit:G.sp||0,stars:avg(G.sStars||[]),shows:G.sShows||0,rep:G.rep,me:true});return rows.sort((a,b)=>b.profit-a.profit)}
function seasonEnd(msgs){const rows=standings(),top=rows[0],best=[...rows].filter(r=>r.shows).sort((a,b)=>b.stars-a.stars)[0];
 const won=[];if(top.me){won.push('Company of the Year');G.rep+=8;G.cash+=5000}if(best&&best.me){won.push('Best Productions');G.rep+=5}
 G.trophies.push({season:G.season.n,place:rows.findIndex(r=>r.me)+1,won});
 msgs.push(`Season ${G.season.n} is over. You finished #${rows.findIndex(r=>r.me)+1} of ${rows.length}.${won.length?' You won: '+won.join(' and ')+'.':` ${esc(top.name)} took Company of the Year.`}`);
 G.season={n:G.season.n+1,start:G.week};G.sp=0;G.sStars=[];G.sShows=0;G.rivals.forEach(r=>{r.profit=0;r.stars=[];r.shows=0})}
function rivalsPhone(back){if(G.mode!=='owner')return back+'<h3>Standings</h3><p class="small muted">Open your own company to compete in the league.</p>';
 const rows=standings(),wk=G.week-G.season.start+1;
 return back+`<h3>Season ${G.season.n} · week ${Math.min(wk,SEASON_LEN)} of ${SEASON_LEN}</h3><p class="small muted">Ranked by profit this season. The top company wins Company of the Year (+$5,000, +8 reputation). Best average rating wins Best Productions.</p>`+
  rows.map((r,i)=>`<div class="it" style="${r.me?'border-color:var(--accent)':''}"><b>#${i+1} ${esc(r.name)}${r.me?' (you)':''}</b><span class="small muted">${r.me?'Your company':esc(RIVAL_DEFS.find(d=>d.id===r.id).blurb)}</span><span class="small">Profit ${money(r.profit)} · ${r.shows} show${r.shows===1?'':'s'} · ${r.shows?r.stars.toFixed(1)+' ★':'no shows yet'} · rep ${r.rep}</span></div>`).join('')+
  ((G.trophies||[]).length?`<h3>Trophy case</h3>`+G.trophies.map(t=>`<div class="it"><b>Season ${t.season}: #${t.place}</b><span class="small muted">${t.won.length?t.won.join(', '):'No trophies'}</span></div>`).join(''):'')+
  `<p class="small muted">Rivals are computer run for now. The league is built so real players can join later.</p>`}

/* ================= CREW ROLES, LADDER AND SHOW POSITIONS ================= */
Object.assign(ROLE,{
 LOAD:{n:'Truck Loader',job:null,st:null},GAV:{n:'GAV Labor',job:null,st:null},
 A2:{n:'A2 Engineer Assist',job:'rf',st:'stage'},GFX:{n:'Clips / CG',job:'gfx',st:'ctrl'},REPLAY:{n:'Replay Operator',job:'replay',st:'ctrl'},
 V1:{n:'V1 Video Shader',job:'shade',st:'ctrl'},SM:{n:'Stage Manager',job:'deck',st:'stage'},PROD:{n:'Producer',job:'reads',st:'ctrl'},CALLER:{n:'Show Caller',job:'cues',st:'ctrl'}});
ROLE.UTIL.n='Stagehand';ROLE.DIR.n='Director / TD';
/* day rates for the new roles are game estimates, not ADV Media pay rates */
Object.assign(RATE,{LOAD:200,GAV:300,A2:350,GFX:450,REPLAY:500,V1:550,SM:600,PROD:650,CALLER:700});
const SOP_LADDER=[{r:'LOAD',xp:0},{r:'UTIL',xp:100},{r:'GAV',xp:250},{r:'A2',xp:450},{r:'CAM',xp:700},{r:'GFX',xp:950},{r:'REPLAY',xp:1200},{r:'V1',xp:1500},{r:'A1',xp:1850},{r:'SM',xp:2200},{r:'DIR',xp:2550},{r:'PROD',xp:2900},{r:'CALLER',xp:3300},{r:'EIC',xp:3800},{r:'OWNER',xp:4500}];
LADDER.length=0;LADDER.push(...SOP_LADDER);
Object.assign(ROLE_CERTS,{UTIL:['wrap'],GAV:['run','hands-xlr'],A2:['kyc-audio','hands-podium'],CAM:['kyc-video','hands-camera'],GFX:['flow'],REPLAY:['kyc-video'],V1:['kyc-video'],
 A1:['kyc-audio','hands-drums','hands-speakers'],SM:[],DIR:['flow'],PROD:[],CALLER:['kyc-light'],EIC:['kyc-power','hands-xlr']});
function sopDraw(title,sub,rows,green){return (c,k)=>{AK.title(c,title,sub);const n=rows.length,col=n>5?2:1,per=Math.ceil(n/col),w=col===2?290:560;
 rows.forEach((r,i)=>{const cx=col===2?(i<per?30:330):40,y=104+(i%per)*Math.min(46,220/per),on=k*(n+1)>i+.6;c.globalAlpha=on?1:.35;
  c.fillStyle='#1d1e24';c.beginPath();c.roundRect(cx,y-20,w,36,8);c.fill();
  AK.ring(c,cx+18,y-2,7,green&&on?'#82ad8b':on?'#c8664a':'#3a3b42');AK.label(c,r,cx+34,y+3,{s:14,a:'left'});c.globalAlpha=1});
 if(green){const all=k>.95;c.fillStyle=all?'#82ad8b':'#c8664a';c.beginPath();c.roundRect(AC_W-150,AC_H-40,130,26,6);c.fill();AK.label(c,all?'GREEN':'RED',AC_W-85,AC_H-21,{b:1,s:14,col:'#111'})}}}
/* ADV Media's station courses load from the crew pack (see ADV MEDIA CREW PACK below). */
/* the order drill was written for signal flow: let a chain carry its own instructions */
/* ================= NEW SHOW POSITIONS =================
   Each one is a live minigame: the better you play it, the better the show rates. */
const SOPJOB={
 shade(head,common,exit,label){const c=openMG(head('V1 · match every camera'));common();const n=G.gig.cams,st={sel:0,perf:.5,cam:[...Array(n)].map(()=>({e:.5+(Math.random()-.5)*.2,drift:0}))};
  OV={live:true,exit,update(dt){if(just('left'))st.sel=(st.sel+n-1)%n;if(just('right'))st.sel=(st.sel+1)%n;st.cam[st.sel].e+=((K.up?1:0)-(K.down?1:0))*.006*dt/16;
   st.cam.forEach((cm,i)=>{if(Math.random()<.004*(1+G.gig.diff*.3))cm.drift=(Math.random()-.5)*.004;cm.e=clamp(cm.e+cm.drift*dt/16+(Math.random()-.5)*.002,0,1)});
   const ok=st.cam.filter(cm=>cm.e>.42&&cm.e<.6).length/n;st.perf+=(ok-st.perf)*.03;W.jobPerf=st.perf;
   c.fillStyle='#0f1013';c.fillRect(0,0,320,180);const w=n>2?150:150,hgt=n>2?78:150;
   st.cam.forEach((cm,i)=>{const x=8+(i%2)*156,y=8+Math.floor(i/2)*84,L=Math.round(cm.e*255);c.fillStyle=`rgb(${L*.55},${L*.75},${L*.5})`;c.fillRect(x,y,w,hgt-6);bigChar(c,x+75,y+hgt-16,'#d39a3a',2);
    const ire=Math.round(cm.e*100);c.fillStyle='#000a';c.fillRect(x+w-22,y,22,hgt-6);c.fillStyle='rgba(130,173,139,.35)';c.fillRect(x+w-22,y+(hgt-6)*(1-.6),22,(hgt-6)*.18);c.fillStyle=cm.e>.42&&cm.e<.6?'#82ad8b':'#c8664a';c.fillRect(x+w-20,y+(hgt-6)*(1-cm.e)-2,18,3);
    c.strokeStyle=i===st.sel?'#d9a04a':'#3a3b42';c.lineWidth=i===st.sel?3:1;c.strokeRect(x,y,w,hgt-6);c.fillStyle='#ecebe7';c.font='bold 10px system-ui';c.fillText('CAM '+(i+1)+' · '+ire+' IRE',x+5,y+13)});
   label();$('#mgm').innerHTML+=' · ◀ ▶ pick a camera, ▲ ▼ ride the iris. Keep every camera in the green band'}};
  $('#mgc').onpointerdown=e=>{const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*320,y=(e.clientY-r.top)/r.height*180;const i=clamp((x>160?1:0)+(y>90&&n>2?2:0),0,n-1);st.sel=i;const yy=n>2?(y%84):y;st.cam[i].e=clamp(st.cam[i].e+(yy<(n>2?40:75)?.04:-.04),0,1)}},
 replay(head,common,exit,label){const c=openMG(head('Replay · tag it, roll it on the call'));common();const st={perf:.5,ev:null,next:rnd(2500,5000),msg:'Watch the feed.',hits:0,tries:0,lastJump:0};
  const press=()=>{const e=st.ev;if(!e){st.msg='Nothing to tag yet.';return}if(e.ph==='play'){e.ph='tagged';e.t=rnd(1200,2600);st.msg='Tagged. Stand by for the director.';beep(700,.06)}else if(e.ph==='roll'){st.hits++;st.tries++;st.perf+=(1-st.perf)*.4;st.msg='Rolling replay. Clean.';beep(990,.1);st.ev=null;st.next=rnd(4000,8000)}else if(e.ph==='tagged'){st.msg='Wait for the call.'}};
  OV={live:true,exit,key:k=>{if(k===' ')press()},update(dt){if(just('a'))press();
   if(W.jump>0&&!st.lastJump&&!st.ev)st.ev={ph:'play',t:2200};st.lastJump=W.jump>0?1:0;
   if(!st.ev){st.next-=dt;if(st.next<=0)st.ev={ph:'play',t:2200-G.gig.diff*150}}
   else{st.ev.t-=dt;if(st.ev.t<=0){if(st.ev.ph==='play'){st.tries++;st.perf+=(0-st.perf)*.3;st.msg='Missed the tag on that play.';st.ev=null;st.next=rnd(3000,6000)}else if(st.ev.ph==='tagged'){st.ev.ph='roll';st.ev.t=1700;st.msg='Director: ready replay... ROLL IT!';beep(500,.1)}else{st.tries++;st.perf+=(0-st.perf)*.3;st.msg='Too slow. The director went back to live.';st.ev=null;st.next=rnd(3000,6000)}}}
   W.jobPerf=st.perf;c.fillStyle='#101114';c.fillRect(0,0,320,180);c.fillStyle=G.gig.venue==='stadium'?'#3f6a3d':'#1d1a22';c.fillRect(8,8,200,112);
   const big=st.ev&&st.ev.ph==='play';bigChar(c,108+Math.sin(W.f/(big?6:20))*(big?40:15),100,'#d39a3a',3,true);if(big){c.fillStyle='#d9a04a';c.font='bold 16px system-ui';c.fillText('BIG PLAY! TAG IT',30,30)}
   ['A','B','C','D'].forEach((ch,i)=>{c.fillStyle='#1d1e24';c.fillRect(216,8+i*28,96,24);c.fillStyle='#9b978f';c.font='10px system-ui';c.fillText('CH '+ch+(st.ev&&st.ev.ph!=='play'?' · clip':''),222,24+i*28)});
   if(st.ev&&st.ev.ph==='roll'){c.fillStyle='#c8664a';c.fillRect(216,120,96,26);c.fillStyle='#111';c.font='bold 12px system-ui';c.fillText('ROLL (A)',236,138)}
   c.fillStyle='#ecebe7';c.font='12px system-ui';c.fillText(st.msg,10,140);c.fillStyle='#9b978f';c.font='11px system-ui';c.fillText(`Replays rolled ${st.hits} of ${st.tries}`,10,160);
   label();$('#mgm').innerHTML+=' · A or Space: tag a big play, then roll it on the call'}};
  $('#mgc').onpointerdown=()=>press()},
 gfx(head,common,exit,label){const c=openMG(head('Clips / CG · fire the right graphic'));common();const sports=G.gig.venue==='stadium',st={perf:.5,q:null,next:2000,score:[0,0],msg:'Stand by.',hits:0,tries:0};
  const names=[['Coach Ramirez','Coach Ramierz','Coach Ramires'],['Keisha Okafor','Keisha Okafur','Kiesha Okafor'],['Mayor Lindqvist','Mayor Lindquist','Mayor Lindqvst'],['Pastor Nwosu','Pastor Nwosou','Pastor Nowsu'],['Dr. Ana Sutton','Dr. Anna Suton','Dr. Ana Suttom']];
  const make=()=>{if(sports&&Math.random()<.55){const ev=pick([['TOUCHDOWN',6],['FIELD GOAL',3],['SAFETY',2]]),side=rnd(0,1);return {k:'score',txt:`${ev[0]}: ${side?'AWAY':'HOME'}`,o:['+6','+3','+2'],a:['+6','+3','+2'].indexOf('+'+ev[1]),side,pts:ev[1]}}
   if(Math.random()<.35){const sp=pick(['Gaff Tape Galaxy','Big Rig Rentals','Dock Door Diner','Coil It Right Cable']);const o=[sp,pick(['Crew Fuel','Night Drive Motors']),'Lower third: Coach'].sort(()=>Math.random()-.5);return {k:'sp',txt:'Producer: fire the '+sp+' sponsor loop',o,a:o.indexOf(sp)}}
   const nm=pick(names),o=[...nm].sort(()=>Math.random()-.5);return {k:'l3',txt:'Director: lower third for '+nm[0].split(' ').slice(-1)[0]+'. Check the spelling!',o,a:o.indexOf(nm[0])}};
  const pickO=i=>{const q=st.q;if(!q)return;st.tries++;if(i===q.a){st.hits++;st.perf+=(1-st.perf)*.35;st.msg='On air. Clean.';beep(900,.08);if(q.k==='score')st.score[q.side]+=q.pts}else{st.perf+=(0-st.perf)*.35;st.msg=q.k==='l3'?'Misspelled name went to air.':'Wrong graphic went to air.';beep(220,.15)}st.q=null;st.next=rnd(2500,5000)-G.gig.diff*200};
  OV={live:true,exit,key:k=>{if(/^[1-3]$/.test(k))pickO(+k-1)},update(dt){if(!st.q){st.next-=dt;if(st.next<=0){st.q=make();st.q.t=5200-G.gig.diff*500}}else{st.q.t-=dt;if(st.q.t<=0){st.tries++;st.perf+=(0-st.perf)*.3;st.msg='Too late. The moment passed.';st.q=null;st.next=rnd(2500,5000)}}
   W.jobPerf=st.perf;c.fillStyle='#101114';c.fillRect(0,0,320,180);c.fillStyle=sports?'#3f6a3d':'#1d1a22';c.fillRect(8,8,304,90);
   if(sports){c.fillStyle='#14151a';c.fillRect(14,74,150,18);c.fillStyle='#ecebe7';c.font='bold 11px system-ui';c.fillText(`HOME ${st.score[0]}   AWAY ${st.score[1]}   Q${1+Math.floor((W.showT||0)/45)%4}`,20,87)}
   c.fillStyle='#ecebe7';c.font='12px system-ui';c.fillText(st.q?st.q.txt:st.msg,12,116);
   if(st.q){st.q.o.forEach((o,i)=>{c.fillStyle='#2a2b31';c.fillRect(8+i*104,128,98,34);c.fillStyle='#ecebe7';c.font='11px system-ui';c.fillText((i+1)+'. '+o,14+i*104,149)});c.fillStyle='#d9a04a';c.fillRect(8,166,304*clamp(st.q.t/5200,0,1),4)}
   c.fillStyle='#9b978f';c.font='10px system-ui';c.fillText(`Graphics fired ${st.hits} of ${st.tries}`,200,22);
   label();$('#mgm').innerHTML+=' · press 1 to 3 or tap a graphic'}};
  $('#mgc').onpointerdown=e=>{const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*320,y=(e.clientY-r.top)/r.height*180;if(y>120)pickO(clamp(Math.floor((x-8)/104),0,2))}},
 rf(head,common,exit,label){const c=openMG(head('A2 · keep every wireless clean'));common();const st={sel:0,perf:.5,mics:['Ref','Talent 1','Talent 2','Sideline'].map((n,i)=>({n,f:.15+i*.22,b:rnd(60,100)})),spk:[...Array(2+G.gig.diff)].map(()=>({f:Math.random(),v:(Math.random()-.5)*.0006}))};
  const clean=m=>st.spk.every(s=>Math.abs(s.f-m.f)>.06);
  OV={live:true,exit,update(dt){if(just('left'))st.sel=(st.sel+3)%4;if(just('right'))st.sel=(st.sel+1)%4;const m=st.mics[st.sel];m.f=clamp(m.f+((K.up?1:0)-(K.down?1:0))*.003*dt/16,.02,.98);if(just('a')){m.b=100;beep(760,.06)}
   st.spk.forEach(s=>{s.f+=s.v*dt/16;if(s.f<0||s.f>1)s.v*=-1;if(Math.random()<.002)s.f=Math.random()});st.mics.forEach(x=>x.b=Math.max(0,x.b-dt/1000*(.9+G.gig.diff*.3)));
   const ok=st.mics.filter(x=>clean(x)&&x.b>15).length/4;st.perf+=(ok-st.perf)*.03;W.jobPerf=st.perf;
   c.fillStyle='#0f1013';c.fillRect(0,0,320,180);c.strokeStyle='#2a2b31';c.strokeRect(8,8,304,90);c.strokeStyle='#5b7fa8';c.beginPath();for(let x=0;x<=304;x+=2){const f=x/304;let v=4+Math.random()*3;st.spk.forEach(s=>v+=60*Math.exp(-((f-s.f)**2)/.0008));c.lineTo(8+x,98-v)}c.stroke();
   st.mics.forEach((x,i)=>{const px=8+x.f*304,ok=clean(x);c.fillStyle=ok?'#82ad8b':'#c8664a';c.fillRect(px-1,8,2,90);c.fillStyle='#ecebe7';c.font='9px system-ui';c.fillText(x.n,px-12,8+10+i*10);
    const bx=8+i*78;c.fillStyle=i===st.sel?'#2f3038':'#1d1e24';c.fillRect(bx,108,72,62);c.fillStyle='#ecebe7';c.font='bold 10px system-ui';c.fillText(x.n,bx+5,122);c.font='9px system-ui';c.fillText((470+x.f*138).toFixed(1)+' MHz',bx+5,136);c.fillStyle=x.b>30?'#82ad8b':x.b>15?'#d9a04a':'#c8664a';c.fillRect(bx+5,146,62*x.b/100,8);c.fillStyle=ok&&x.b>15?'#82ad8b':'#c8664a';c.fillText(x.b<=15?'DROPOUT':ok?'CLEAN':'HIT',bx+5,166)});
   label();$('#mgm').innerHTML+=' · ◀ ▶ pick a mic, ▲ ▼ retune off the spikes, A swap batteries'}};
  $('#mgc').onpointerdown=e=>{const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*320,y=(e.clientY-r.top)/r.height*180;if(y>104){const i=clamp(Math.floor((x-8)/78),0,3);if(st.sel===i){st.mics[i].b=100;beep(760,.06)}st.sel=i}else st.mics[st.sel].f=clamp((x-8)/304,.02,.98)}},
 reads(head,common,exit,label){const c=openMG(head('Producer · land every sponsor read'));common();const sp=['Gaff Tape Galaxy','Big Rig Rentals','Dock Door Diner','Coil It Right Cable','Crew Fuel'].sort(()=>Math.random()-.5).slice(0,3+Math.min(2,G.gig.diff));
  const st={perf:.6,brk:false,t:rnd(6000,9000),q:sp.slice(),done:0,msg:'Live. Hold your reads for the break.'};
  const fire=()=>{if(!st.q.length){st.msg='All reads done. Keep the timing tight.';return}if(st.brk){const s=st.q.shift();st.done++;st.perf+=(1-st.perf)*.35;st.msg='Talent read: '+s+'. Clean.';beep(900,.08)}else{st.perf+=(0-st.perf)*.35;st.msg='You stepped on the live play. Wait for the break.';beep(220,.15)}};
  OV={live:true,exit,key:k=>{if(k===' ')fire()},update(dt){if(just('a'))fire();st.t-=dt;if(st.t<=0){if(st.brk&&st.q.length){st.perf+=(0-st.perf)*.15;st.msg='The break ended with reads still owed.'}st.brk=!st.brk;st.t=st.brk?rnd(4500,6500)-G.gig.diff*300:rnd(7000,11000)}
   W.jobPerf=st.perf;c.fillStyle='#101114';c.fillRect(0,0,320,180);c.fillStyle=st.brk?'#d9a04a':'#82ad8b';c.fillRect(8,8,304,26);c.fillStyle='#111';c.font='bold 13px system-ui';c.fillText(st.brk?'BREAK · fire a read (A)':'LIVE PLAY · hold',16,26);
   c.fillStyle='#2a2b31';c.fillRect(8,40,304*clamp(st.t/(st.brk?6500:11000),0,1),4);
   sp.forEach((s,i)=>{const dn=!st.q.includes(s);c.fillStyle=dn?'#82ad8b':'#9b978f';c.font='12px system-ui';c.fillText((dn?'✓ ':'· ')+s,14,66+i*18)});
   c.fillStyle='#ecebe7';c.font='12px system-ui';c.fillText(st.msg,10,165);c.fillStyle='#9b978f';c.font='10px system-ui';c.fillText(`Reads ${st.done} of ${sp.length}`,250,66);
   label();$('#mgm').innerHTML+=' · A, Space or tap: fire the next read, only during a break'}};
  $('#mgc').onpointerdown=()=>fire()},
 cues(head,common,exit,label,deck,dl){const c=openMG(head(deck?'Stage Manager · cue the deck':'Show Caller · call every cue on time'));common();const dept=dl||(deck?['DECK','TALENT','FLY','RESET']:['LX','SND','VID','GFX','DECK']);
  const st={perf:.55,cue:null,next:1500,n:0,msg:'Stand by.',hits:0,tries:0};
  const go=()=>{const q=st.cue;if(!q||q.ph!=='go'){st.msg='Not yet. Wait for the go point.';st.perf+=(.3-st.perf)*.1;beep(260,.1);return}const err=Math.abs(q.p-.8);st.tries++;if(err<.06){st.hits++;st.perf+=(1-st.perf)*.35;st.msg=q.name+'... GO. Right on it.';beep(990,.08)}else{st.perf+=(.4-st.perf)*.35;st.msg=q.p<.8?'Early. The cue fired before the moment.':'Late. Everyone felt that one.';beep(440,.1)}st.cue=null;st.next=rnd(1500,3000)};
  OV={live:true,exit,key:k=>{if(k===' ')go()},update(dt){if(just('a'))go();
   if(!st.cue){st.next-=dt;if(st.next<=0){st.n++;st.cue={name:pick(dept)+' '+(st.n*5+rnd(0,4)),ph:'stby',p:0,sp:(.00028+G.gig.diff*.00004)}}}
   else{const q=st.cue;q.p+=q.sp*dt;if(q.p>.45)q.ph='go';if(q.p>1){st.tries++;st.perf+=(0-st.perf)*.3;st.msg='Missed cue: '+q.name;st.cue=null;st.next=rnd(1500,3000)}}
   W.jobPerf=st.perf;c.fillStyle='#101114';c.fillRect(0,0,320,180);
   if(st.cue){const q=st.cue;c.fillStyle='#ecebe7';c.font='bold 16px system-ui';c.fillText((q.ph==='stby'?'Standby ':'')+q.name,12,34);c.fillStyle='#1d1e24';c.fillRect(12,60,296,26);c.fillStyle='rgba(130,173,139,.4)';c.fillRect(12+296*.74,60,296*.12,26);c.fillStyle='#d9a04a';c.fillRect(12+296*q.p-2,56,4,34);
    c.fillStyle='#9b978f';c.font='10px system-ui';c.fillText(deck?'Talent hits the mark':'Downbeat / moment',12+296*.66,102)}
   c.fillStyle='#ecebe7';c.font='12px system-ui';c.fillText(st.msg,12,140);c.fillStyle='#9b978f';c.font='10px system-ui';c.fillText(`Cues on time ${st.hits} of ${st.tries}`,12,160);
   label();$('#mgm').innerHTML+=' · say GO with A, Space or a tap when the bar hits the green'}};
  $('#mgc').onpointerdown=()=>go()},
 deck(head,common,exit,label){SOPJOB.cues(head,common,exit,label,true)}
};
/* setup tasks for the new roles */
const SOP_TASKS={
 A2:[{id:'rfwalk',t:'RF walk test at the stage',st:'stage',kind:'mg',mg:'RF walk test',stat:'AUD'},{id:'line',t:'Line check at the stage box',st:'stage',kind:'mg',mg:'Line check',stat:'AUD'}],
 V1:[{id:'balance',t:'White and black balance the cameras',st:'ctrl',kind:'mg',mg:'Camera balance',stat:'CAM'}],
 REPLAY:[{id:'replaymap',t:'Map replay inputs and test record',st:'ctrl',kind:'mg',mg:'Replay setup',stat:'VID'}],
 GFX:[{id:'roster',t:'Load rosters and check spelling',st:'ctrl',kind:'mg',mg:'Roster check',stat:'VID'}],
 SM:[{id:'deckwalk',t:'Walk the deck and set spike marks',st:'stage',kind:'sign'}],
 PROD:[{id:'ros',t:'Review run of show with the director',st:'ctrl',kind:'mg',mg:'Run of show',stat:'PPL'}],
 CALLER:[{id:'cuelist',t:'Cue to cue with every department',st:'ctrl',kind:'mg',mg:'Cue to cue',stat:'PPL'}]};

/* ================= THEATER + CORPORATE SEATS, SAFETY GATES, CHAIN REACTIONS ================= */
Object.assign(ROLE,{FORK:{n:'Forklift Operator',job:null,st:null},STEWARD:{n:'Crew Steward',job:null,st:null},SPOT:{n:'Spotlight Operator',job:'spot',st:'spot'},
 L2:{n:'L2 Lighting Assist',job:null,st:null},PPT:{n:'PowerPoint / Teleprompter',job:'prompt',st:'foh'},L1:{n:'L1 Lighting Lead',job:'lxboard',st:'foh'}});
Object.assign(RATE,{FORK:300,STEWARD:275,SPOT:325,L2:350,PPT:425,L1:575});
VEN.stadium.st.spot=[398,352];
/* side paths on the ladder: at these steps you can pick a different seat instead */
[['UTIL',['FORK','STEWARD']],['GAV',['SPOT']],['A2',['L2']],['CAM',['PPT']],['V1',['L1']]].forEach(([r,alt])=>{const l=LADDER.find(x=>x.r===r);if(l)l.alt=alt});
function ladderIdx(role){return LADDER.findIndex(l=>l.r===role||(l.alt||[]).includes(role))}
function ladderNext(){const i=ladderIdx(G.role),l=LADDER[i+1];if(!l)return null;const pick=(G.track||{})[i+1];const opts=[l.r,...(l.alt||[])];return {r:opts.includes(pick)?pick:l.r,xp:l.xp,opts,tier:i+1}}
Object.assign(ROLE_CERTS,{FORK:['role-fork','safety'],STEWARD:['safety','handoffs'],SPOT:['role-spot','kyc-light'],L2:['kyc-light','role-l2','hands-lights','safety'],PPT:['role-ppt','kyc-video'],L1:['role-l1','hands-lights','sop-clews'],
 GAV:['run','hands-xlr','safety'],SM:['role-sm','handoffs'],PROD:['handoffs'],CALLER:['kyc-light','role-caller','handoffs']});
Object.assign(SOP_TASKS,{
 FORK:[{id:'forkop',t:'Unload pallets with the forklift',st:'ramp',kind:'gate',g:'forkop'}],
 STEWARD:[{id:'signin',t:'Sign in the crew and check credentials',st:'ctrl',kind:'gate',g:'signin'}],
 SPOT:[{id:'spotchk',t:'Strike and test the followspot',st:'spot',kind:'mg',mg:'Spot check',stat:'LGT'}],
 L1:[{id:'patch',t:'Patch fixtures and build the cue stack',st:'foh',kind:'mg',mg:'Patch and cue',stat:'LGT'}],
 L2:[{id:'rig',t:'Check the truss load before hanging',st:'stage',kind:'gate',g:'rig'},{id:'hang',t:'Hang, safety and focus the front lights',st:'stage',kind:'mg',mg:'Focus lights',stat:'LGT'}],
 PPT:[{id:'decks',t:'Load the decks and the prompter script',st:'foh',kind:'mg',mg:'Deck check',stat:'VID'}],
 SM:[{id:'deckwalk',t:'Walk the deck and set spike marks',st:'stage',kind:'sign'},{id:'asl',t:'Place the ASL interpreter',st:'stage',kind:'gate',g:'asl'}]});
/* every decision gate: the right call is always option 0 (shuffled on screen) */
const GATES={
 dock:{ph:'loadin',st:'ramp',t:'Forklift working the dock',q:'A forklift is pulling pallets off a truck at the dock and you are carrying a case right next to it. What do you do?',o:['Stay out of its path and move only when the operator or spotter waves you through','Walk behind it, it is going forward','Squeeze past while the forks are up','Set your case down in its lane and go'],why:'Give the truck its space. Move when the operator or spotter clears you.',fail:'A crew member stepped into the forklift lane at the dock. Near miss, and load-in stopped for a safety stand-down.',sev:6},
 forkop:{ph:'setup',st:'ramp',t:'Forklift operator check',q:'You are about to drive the venue forklift. What has to be true first?',o:['You are trained and certified on this truck by your employer','You have driven one before somewhere','The dock is empty, so it is fine','A stagehand said go ahead'],why:'OSHA allows only trained and certified operators, and each operator is evaluated at least once every three years.',fail:'An uncertified operator moved a pallet. The venue shut down the dock and wrote it up.',sev:8},
 signin:{ph:'setup',st:'ctrl',t:'Crew sign-in',q:'A stagehand shows up with no credential and is not on your list. What do you do?',o:['Hold them at sign-in and call the labor coordinator to verify','Let them in, they look like crew','Hand them a task yourself','Send them home without asking anyone'],why:'The Crew Steward signs in crew and checks compliance, and does not hand out tasks. The labor coordinator verifies and assigns.',fail:'Sign-in got tangled up and two stagehands never got assigned.',sev:3},
 ramp:{ph:'setup',st:'foh',t:'Cable across the walkway',q:'Your cable has to cross the main audience walkway. What goes over it?',o:['A cable ramp, with the walkway kept open','Gaff tape','A rug','Nothing, people will step over it'],why:'Tape is not a crossing. A ramp protects the cable and keeps people from tripping.',fail:'A guest caught a foot on a taped cable in the walkway. First aid was called.',sev:7},
 rig:{ph:'setup',st:'stage',venue:'theater',t:'Truss load',q:'The lighting truss needs two more fixtures and a video panel. How do you know it can hold them?',o:['Add up the weight, check it against the truss load table, and get the rigger to sign off','Eyeball it','If the motor lifts it, it is fine','Hang it and watch for sag'],why:'Never exceed the rated load. The load table and a qualified rigger decide, not the motor.',fail:'The truss was loaded past its rating. The rigger made the crew pull it down and re-hang it, and the show ran late.',sev:8},
 ada:{ph:'setup',st:'cam0',t:'Camera riser placement',q:'Camera 1\'s riser would sit right in front of the wheelchair seating. What do you do?',o:['Move the riser so the wheelchair spaces keep a clear view','Leave it, it is one night','Ask the guests to move somewhere else','Lower the camera a little'],why:'ADA standards require wheelchair spaces to have lines of sight comparable to other seats. Cameras do not get to block them.',fail:'The riser blocked the wheelchair seating. The venue made you move it during the show.',sev:6},
 asl:{ph:'setup',st:'stage',t:'ASL interpreter placement',q:'Graduation with an ASL interpreter. Where do they stand?',o:['Lit, near the speaker, in clear view of the Deaf seating section and in Camera 3\'s frame','Behind the podium, out of the way','In the dark so they do not distract','On the floor off stage'],why:'An interpreter needs light and a clear sightline to the people who rely on them, and Camera 3 holds them for the stream.',fail:'The interpreter ended up in the dark. Guests complained and the district called the next morning.',sev:6},
 fiber:{ph:'strike',st:'ctrl',t:'Fiber at strike',q:'You unplug a SMPTE fiber. What happens before it goes in the trunk?',o:['Clean the tip with a lint-free optical swab and put the dust cap on','Blow on it and coil it','Coil it now, cap it at the shop','Tape the two ends together'],why:'Clean the tip, cap it, then coil it loose into the trunk. A dirty tip fails at the next show.',fail:'A fiber went into the trunk uncapped. It failed at the next show.',sev:4}};
const LIGHTNING={q:'Thunder rolls during the second quarter. What does the crew do?',o:['Suspend, get everyone off the field to the safe shelter, and wait 30 minutes after the last thunder or lightning within 10 miles','Keep rolling, it sounds far away','Put rain sleeves on and stay at your positions','Wait until it actually rains'],
 why:'Texas UIL follows the NFHS guidelines: if you hear thunder or see lightning, suspend and shelter. Resume only after 30 minutes with no strike within 10 miles. Any new strike restarts the clock.'};
function sopShowInit(){W.res={};W.chainEv=[];W.safety=0;W.hold=0;const v=G.gig.venue;
 W.gates=Object.entries(GATES).filter(([k,g])=>!g.venue||g.venue===v).filter(([k])=>!['forkop','signin','asl','rig'].includes(k)||false).sort(()=>Math.random()-.5).slice(0,3).map(([k,g])=>({...g,id:'g_'+k,done:false}));
 if(G.gig.type==='service'||/Graduation/.test(G.gig.n||''))W.gates.push({...GATES.asl,id:'g_asl',done:false});
 W.storm=G.gig.venue==='stadium'&&Math.random()<.35?{at:rnd(30,90)}:null}
function gateAsk(g,after){const o=g.o.map((t,i)=>({t,i})).sort(()=>Math.random()-.5);
 say([{who:'Safety check',text:g.q,ch:o.map(x=>({t:x.t,fn:()=>{const ok=x.i===0;g.done=true;W.res[g.id]=ok?'ok':'fail';
  if(ok){xp(8,'Safety calls');beep(880,.1);say([{who:'Safety check',text:'Right call. '+g.why}],()=>after&&after(true))}
  else{W.safety++;W.q=clamp(W.q-(g.sev||5),0,100);if(G.mode==='owner')G.rep=Math.max(0,G.rep-1);W.log.push(`<b>Safety incident.</b> ${g.fail}`);beep(220,.25);say([{who:'Safety check',text:'That was the wrong call. '+g.fail+' '+g.why}],()=>after&&after(false))}
  setTasks()}}))}])}
function gateTasks(T){(W.gates||[]).filter(g=>g.ph===W.phase||(W.phase==='loadin'&&g.ph==='setup')).forEach(g=>T.push({t:'Safety: '+g.t,st:g.st,done:g.done}))}
function gateAction(st){const g=(W.gates||[]).find(g=>!g.done&&g.st===st&&(g.ph===W.phase||(g.ph==='setup'&&W.phase==='loadin')));return g?{l:'Safety: '+g.t,fn:()=>gateAsk(g)}:null}
/* strike work for every seat, on top of packing cases */
const STRIKE_T={CAM:['Cap the lens, lock the head, coil over-under','cam0'],A1:['Zero the console and inventory the wireless','foh'],A2:['Retrieve RF packs and sanitize headsets','stage'],V1:['Close the irises and park the CCUs','ctrl'],REPLAY:['Export the highlight melt reel','ctrl'],GFX:['Archive the project and reset templates','ctrl'],
 DIR:['Save the switcher session and export the log','ctrl'],PROD:['Confirm every sponsor read and file the show report','ctrl'],CALLER:['File the cue log with the PM','ctrl'],SM:['Pull spike tape and reset the deck','stage'],L1:['Save the show file and park the board','foh'],L2:['Strike fixtures and coil cable','stage'],SPOT:['Douse and cover the followspot','spot'],
 PPT:['Close the decks and clear the prompter','foh'],FORK:['Stage pallets at the dock with a spotter','ramp'],STEWARD:['Verify crew hours and sign-outs','ctrl'],EIC:['Walk every station with the PM for sign-off','ctrl'],LD:['Douse and cover the followspot','spot'],
 LOAD:['Coil cable into the trunks','stage'],UTIL:['Coil cable into the trunks','stage'],GAV:['Coil cable into the trunks','stage']};
function myStrike(){const s=STRIKE_T[G.role];const L=[{id:'s_insp',t:'Inspect your gear for damage and cable stress',st:(STRIKE_T[G.role]||['','stage'])[1],kind:'sign'}];if(s)L.push({id:'s_role',t:s[0],st:s[1],kind:'sign'});return L}
/* ---------- chain reactions: one seat's miss lands on another seat ---------- */
function upstream(id,role,p){if(W.res[id])return W.res[id]==='ok';if(G.role===role)return false;return Math.random()<p}
function chainAt(t,text,fx){W.chainEv.push({t,text,fx})}
function sopDoors(){const L=W.showLen,sp=s=>{const d=PROBLEMS.find(p=>p.id===s);if(d)spawnProblem({def:d})};
 if(!upstream('signin','STEWARD',.85))chainAt(Math.round(L*.5),'Crew sign-in ran late, so two stagehands were never assigned. The halftime turnaround is short-handed and the reset runs long.',()=>{W.q-=5;sp('lamp')});
 if(Math.random()<.2)chainAt(Math.round(L*.62),'The labor coordinator missed the meal break window. The crew is dragging and somebody kicked a camera cable loose.',()=>{W.q-=4;sp('cable')});
 if(!upstream('rfwalk','A2',.8))chainAt(8,'The A2\'s RF walk missed a dead spot. Talent drops out on the field and the A1 has to ride gain hard to save it.',()=>{W.chainNoise=1.8;sp('mic')});
 if(!upstream('balance','V1',.85))chainAt(14,'The cameras were never matched. The director has to cut around Camera 2 because it looks like a different show.',()=>{W.q-=4});
 if(!upstream('roster','GFX',.85))chainAt(26,'Nobody checked the roster spelling. A misspelled name went to air and the client noticed.',()=>{W.q-=5;if(G.mode==='owner')G.rep=Math.max(0,G.rep-1)});
 if(!upstream('ros','PROD',.85))chainAt(4,'The run of show was never locked. The anthem cue came late and the Show Caller had to hold the band on stage.',()=>{W.q-=6});
 if(!upstream('rig','L2',.92)&&G.gig.venue==='theater')chainAt(20,'The truss was never load checked. The rigger stops the show to pull a fixture down.',()=>{W.q-=7});
 (W.gates||[]).filter(g=>g.ph!=='strike'&&!g.done).forEach(g=>{W.res[g.id]='fail';W.safety++;chainAt(rnd(10,60),'Nobody handled "'+g.t+'" before doors. '+g.fail,()=>{W.q-=g.sev||5})});
 W.chainEv.sort((a,b)=>a.t-b.t)}
function sopTick(){if(W.phase!=='show')return;
 if(W.hold>0){W.hold--;W.showT--;if(W.hold===0){toast('30 minutes clear. Crew back to positions, the game resumes.');W.raining=false;RAIN.visible=false}return}
 if(W.storm&&W.showT>=W.storm.at){W.storm=null;if(OV&&OV.live&&OV.exit)OV.exit();W.raining=true;RAIN.visible=true;beep(120,.6,.15,'sawtooth');
  const o=LIGHTNING.o.map((t,i)=>({t,i})).sort(()=>Math.random()-.5);
  say([{who:'Weather hold',text:LIGHTNING.q,ch:o.map(x=>({t:x.t,fn:()=>{if(x.i===0){W.hold=30;xp(15,'Safety calls');W.log.push('<b>Lightning hold.</b> The crew cleared the field and waited out the 30-minute clock.');say([{who:'Weather hold',text:'Right call. '+LIGHTNING.why}])}
   else{W.safety++;W.q=clamp(W.q-20,0,100);if(G.mode==='owner')G.rep=Math.max(0,G.rep-3);W.log.push('<b>Safety incident.</b> The crew stayed out in lightning. The officials cleared the field anyway and the district filed a report.');say([{who:'Weather hold',text:'That put people at risk. '+LIGHTNING.why}])}}}))}]);return}
 while(W.chainEv&&W.chainEv.length&&W.showT>=W.chainEv[0].t){const e=W.chainEv.shift();e.fx&&e.fx();W.q=clamp(W.q,0,100);W.log.push('<b>Chain reaction.</b> '+e.text);toast('<b>Chain reaction</b> · '+e.text)}}
/* ---------- new show positions ---------- */
SOPJOB.lxboard=(head,common,exit,label)=>{SOPJOB.cues(head,common,exit,label,false,['LX'],'L1 · run the light cues')};
SOPJOB.prompt=(head,common,exit,label)=>{const c=openMG(head('Teleprompter · keep the line on the arrow'));common();
 const st={perf:.6,pos:0,spd:.5,talk:.5,tt:3000,slide:1,cue:null,next:rnd(5000,8000),msg:''};
 OV={live:true,exit,update(dt){st.spd=clamp(st.spd+((K.up?1:0)-(K.down?1:0))*.0015*dt/16,0,1);st.tt-=dt;if(st.tt<=0){st.talk=clamp(st.talk+(Math.random()-.5)*.5,.15,.9);st.tt=rnd(2500,4500)}
  st.pos+=(st.spd-st.talk)*.02*dt/16;st.pos=clamp(st.pos,-1,1);
  if(!st.cue){st.next-=dt;if(st.next<=0)st.cue={t:2200}}else{st.cue.t-=dt;if(st.cue.t<=0){st.cue=null;st.next=rnd(5000,9000);st.perf+=(0-st.perf)*.2;st.msg='Missed the slide change.'}}
  if(just('a')){if(st.cue){st.slide++;st.cue=null;st.next=rnd(5000,9000);st.perf+=(1-st.perf)*.2;st.msg='Slide '+st.slide+' on screen.';beep(880,.06)}else{st.msg='No slide cue yet.';beep(260,.08)}}
  const ok=Math.abs(st.pos)<.25;st.perf+=((ok?1:0)-st.perf)*.01;W.jobPerf=st.perf;
  c.fillStyle='#0b0b0d';c.fillRect(0,0,320,180);c.save();c.beginPath();c.rect(8,8,200,164);c.clip();c.fillStyle='#ecebe7';c.font='bold 13px system-ui';const words=['Good evening and welcome.','Thank you all for being here tonight.','This year our team grew in every way.','We opened two new locations.','And we could not have done it without you.','Please welcome our keynote speaker.'];
  for(let i=0;i<14;i++){const y=90+(i*22)-(W.f*0+((st.pos*60)+i*0))-((performance.now()/40*st.talk)%22);c.fillText(words[i%words.length],14,y)}c.restore();
  c.fillStyle=ok?'#82ad8b':'#c8664a';c.beginPath();c.moveTo(8,84+st.pos*60);c.lineTo(20,90+st.pos*60);c.lineTo(8,96+st.pos*60);c.fill();c.strokeStyle='#d9a04a55';c.strokeRect(8,78,200,24);
  c.fillStyle='#1d1e24';c.fillRect(216,8,96,60);c.fillStyle='#ecebe7';c.font='bold 11px system-ui';c.fillText('Slide '+st.slide,224,30);if(st.cue){c.fillStyle='#d9a04a';c.fillText('NEXT SLIDE (A)',224,52)}
  c.fillStyle='#9b978f';c.font='10px system-ui';c.fillText('Scroll '+Math.round(st.spd*100)+'%',216,90);c.fillText(st.msg,216,110);
  label();$('#mgm').innerHTML+=' · ▲ ▼ scroll speed to match the talker, A to advance slides on cue'}}};
/* let the cue game take a department list and title */
(()=>{const base=SOPJOB.cues;SOPJOB.cues=(head,common,exit,label,deck,dept,title)=>{if(!dept)return base(head,common,exit,label,deck);const h=t=>head(title);return base(h,common,exit,label,deck,dept)}})();

/* ---------- Academy: theater and corporate seats, safety, handoffs ---------- */
const ACAD_BY='ADV Media Academy';
function roleCourse(o){return {id:o.id,track:'seat',n:o.n,ic:o.ic,stat:o.stat,xp:70,blurb:o.blurb,by:ACAD_BY,steps:[
  {t:o.what,d:sopDraw(o.n,'The seat',o.kit,false)},
  {t:'Load-in. '+o.inT,d:sopDraw(o.n,'Load-in: red to green',o.inS,true)},
  {t:'Show. '+o.showT,d:sopDraw(o.n,'Show',o.showS,false)},
  {t:'Strike. '+o.outT,d:sopDraw(o.n,'Strike',o.outS,true)}],
 drill:[{type:'order',chains:[{n:'Load-in order',s:o.inS,cap:'Tap the load-in steps in order.',ok:'Load-in is green.'}]},{type:'quiz',qs:o.qs}]}}
const SEAT_COURSES=[
 roleCourse({id:'role-caller',n:'Show Caller',ic:'📣',stat:'PPL',blurb:'Standby, go, and every department on one channel.',
  what:'The Show Caller calls real-time cues for lighting, audio, video, graphics and the stage from one script. Every department waits for your standby and your go.',kit:['Calling script with every cue numbered','Comms on every department channel','Program and stage monitors','Cue light or clock'],
  inT:'Build the calling script with the producer and stage manager, number every cue by department, run comms checks on each channel, then run cue to cue with the crew.',inS:['Build the calling script','Number cues by department','Comms check each channel','Cue to cue with all departments'],
  showT:'Give a standby early, then a clean go on the moment. Standby LX 12. LX 12, go. Never say go unless you mean it.',showS:['Standby early','Go on the moment','Hold when the show holds','Log any missed cue'],
  outT:'Mark up the script with what changed, file the cue log with the PM, and debrief the departments.',outS:['Mark up the script','File cue log with PM','Debrief departments'],
  qs:[{q:'What do you say before every go?',o:['A standby for that cue','Nothing','The time','Good luck'],a:0,why:'A standby lets the operator get a finger on the button.'},{q:'When is it fine to say the word go casually on comms?',o:['Never. Go means fire the cue','During breaks','At strike','When joking'],a:0,why:'Operators fire on go. Keep the word for real cues.'}]}),
 roleCourse({id:'role-sm',n:'Stage Manager: Main and ASL',ic:'🎭',stat:'PPL',blurb:'Deck flow, talent, resets, and the ASL position.',
  what:'The Stage Manager runs the deck: talent moves, resets, entrances and transitions. At graduations and ceremonies, the ASL position is part of the job.',kit:['Run of show and talent list','Spike tape and glow tape','Headset on the SM channel','Flashlight and deck plot'],
  inT:'Walk the deck, set spike marks, tape glow tape on edges and stairs, place the ASL interpreter in light and in view of the Deaf seating and Camera 3, then rehearse entrances.',inS:['Walk the deck','Set spike marks','Glow tape edges and stairs','Place the ASL interpreter','Rehearse entrances'],
  showT:'Cue talent on and off, run resets in the turnarounds, keep the deck clear, and tell the Show Caller the moment talent hits the mark.',showS:['Cue talent entrances','Run resets','Keep the deck clear','Report marks to the caller'],
  outT:'Pull spike tape, reset the deck to the venue standard, and confirm every prop and mic is back with its department.',outS:['Pull spike tape','Reset the deck','Return props and mics'],
  qs:[{q:'Where does the ASL interpreter stand?',o:['Lit, in view of the Deaf seating and in Camera 3\'s frame','Behind the podium','In the dark','In the wings'],a:0,why:'An interpreter has to be seen to do the job.'},{q:'What goes on stair edges backstage?',o:['Glow tape','Nothing','Duct tape','Spike tape in the dark color'],a:0,why:'Glow tape shows edges in a blackout.'}]}),
 roleCourse({id:'role-l1',n:'L1 Lighting Lead',ic:'🎚️',stat:'LGT',blurb:'Patch, cue stack, and running the board.',
  what:'L1 runs the lighting console: patch, cue stack and playback. L2 and the spot ops work for L1.',kit:['Lighting console','DMX network and nodes','Light plot and paperwork','Fixture patch list'],
  inT:'Patch every fixture to its DMX address from the plot, check each one, focus with L2, build the cue stack, and save the show file.',inS:['Patch fixtures from the plot','Channel check every fixture','Focus with L2','Build the cue stack','Save the show file'],
  showT:'Fire cues on the Show Caller\'s go, run spot calls, and watch the stage, not just the board.',showS:['Fire cues on go','Run spot calls','Watch the stage'],
  outT:'Save the show file to two places, park the board, and hand the rig to L2 for strike.',outS:['Save show file twice','Park the board','Hand off to L2'],
  qs:[{q:'A fixture does nothing on its channel. What do you check first?',o:['Its DMX address against the patch','Its color','The gel','The stage manager'],a:0,why:'Wrong address, wrong light.'},{q:'When do you fire a cue?',o:['On the Show Caller\'s go','When it feels right','During standby','After the next cue'],a:0,why:'The caller owns the timing.'}]}),
 roleCourse({id:'role-l2',n:'L2 Lighting Assist',ic:'🔧',stat:'LGT',blurb:'Hang, safety, focus, and strike the rig.',
  what:'L2 hangs and maintains the rig for L1: fixtures, safeties, cable and focus.',kit:['Wrench on a lanyard','Safety cables','Gel and gobos','Truss load table'],
  inT:'Check the truss load table before anything goes up, hang the fixtures, put a safety cable on every one, run power and DMX, then focus with L1.',inS:['Check the truss load','Hang fixtures','Safety on every fixture','Run power and DMX','Focus with L1'],
  showT:'Stand by to fix a dead fixture, swap a gel, or chase a DMX problem without stopping the show.',showS:['Fix dead fixtures','Swap gels','Chase DMX problems'],
  outT:'Strike the fixtures, coil cable over under, and pack every safety cable with its fixture.',outS:['Strike fixtures','Coil over-under','Pack safeties'],
  qs:[{q:'Before hanging more weight on a truss, you check:',o:['The load table and the rigger','The motor','How it looks','Nothing'],a:0,why:'Never exceed the rated load.'},{q:'What goes on every hung fixture?',o:['A safety cable','A gel','Tape','A label only'],a:0,why:'Clamps slip. Safeties catch them.'}]}),
 roleCourse({id:'role-spot',n:'Spotlight Operator',ic:'🔦',stat:'LGT',blurb:'Strike, pick up, follow and fade on the call.',
  what:'The Spotlight Operator runs a front of house or truss followspot and takes calls from L1 or the Show Caller.',kit:['Followspot','Color boll and iris','Headset','Spot cue sheet'],
  inT:'Strike the lamp early so it warms up, check the iris and color, find the pickup marks with the stage manager, and run your cues dry.',inS:['Strike the lamp early','Check iris and color','Find pickup marks','Dry run the cues'],
  showT:'Pick up on the call, keep the talent centered and sized right, and fade out clean on the call.',showS:['Pick up on the call','Keep talent centered','Fade out clean'],
  outT:'Douse the lamp, let it cool before covering, and report any lamp hours.',outS:['Douse the lamp','Let it cool, then cover','Report lamp hours'],
  qs:[{q:'Why strike the lamp early?',o:['So it is warmed up and stable before the show','To save power','To test the fuse','It does not matter'],a:0,why:'A cold lamp can be unstable at pickup.'},{q:'Who calls the spot pickups?',o:['L1 or the Show Caller','The audience','The A2','Nobody'],a:0,why:'Spot calls come from the lighting lead or the caller.'}]}),
 roleCourse({id:'role-ppt',n:'PowerPoint and Teleprompter',ic:'📜',stat:'VID',blurb:'Decks, prompter script, and pacing the talker.',
  what:'The PowerPoint and Teleprompter operator plays presentation decks and runs the prompter script for corporate and theatrical events.',kit:['Playback laptop and backup','Clicker or remote','Prompter software and monitor','Final script'],
  inT:'Load every deck on the main and backup machine, check fonts and video, load the final script in the prompter, and rehearse the pace with each speaker.',inS:['Load decks on main and backup','Check fonts and embedded video','Load the final script','Rehearse pace with speakers'],
  showT:'Scroll at the speaker\'s pace, never ahead of them, and advance slides on the cue.',showS:['Match the speaker\'s pace','Advance slides on cue','Watch for ad-libs'],
  outT:'Close the decks, clear the prompter, and give the client back any files they own.',outS:['Close decks','Clear the prompter','Return client files'],
  qs:[{q:'The speaker slows down to make a point. The prompter should:',o:['Slow down with them','Keep its speed','Jump ahead','Stop'],a:0,why:'Follow the talker. The script waits for them.'},{q:'Where do you load each deck?',o:['On the main and the backup machine','Only the main','On the speaker\'s phone','From email during the show'],a:0,why:'If main fails, backup is already loaded.'}]}),
 roleCourse({id:'role-fork',n:'Forklift Operator',ic:'🏗️',stat:'TEC',blurb:'Certification, dock safety, spotters.',
  what:'The Forklift Operator moves pallets, staging and freight at the dock. Only trained and certified operators drive.',kit:['Forklift you are certified on','Spotter','Dock plan','Load chart for the truck'],
  inT:'Confirm your certification for this truck, walk the dock, set a spotter, check the load against the forklift\'s capacity, then unload with the forks low.',inS:['Confirm certification','Walk the dock','Set a spotter','Check load vs capacity','Unload forks low'],
  showT:'During the show the truck is parked, keyed off, forks down, and the dock is clear.',showS:['Park and key off','Forks down','Dock clear'],
  outT:'Load out with a spotter, stage pallets where the truck needs them, and park the forklift where the venue wants it.',outS:['Load out with a spotter','Stage pallets','Park the forklift'],
  qs:[{q:'How often must a forklift operator\'s performance be evaluated?',o:['At least once every three years','Never','Every ten years','Only once'],a:0,why:'OSHA requires an evaluation at least once every three years.'},{q:'Who is allowed to drive the forklift?',o:['Only trained and certified operators','Anyone on the crew','Whoever is closest','The client'],a:0,why:'Only trained and certified operators.'}]}),
 roleCourse({id:'role-delivery',n:'Delivery Specialist',ic:'🚚',stat:'HUS',blurb:'Truck, dock, staging bay, case order.',
  what:'The Delivery Specialist or Truck Loader moves the gear: the truck, the dock, the staging bay and the order cases come off.',kit:['Box truck','Load plan','Ratchet straps and load bars','Dock schedule'],
  inT:'Check your dock time, back in with a spotter, unload in the order the crew needs, and stage cases by department.',inS:['Check dock time','Back in with a spotter','Unload in order','Stage by department'],
  showT:'Move the truck if the venue asks, keep the staging bay clear, and stay reachable.',showS:['Move the truck if asked','Keep staging clear','Stay reachable'],
  outT:'Load out in reverse, strap every row, and do a walk-around before you drive.',outS:['Load in reverse order','Strap every row','Walk-around before driving'],
  qs:[{q:'Which case goes on the truck last?',o:['The one the crew needs first at the venue','The heaviest','The lightest','Any of them'],a:0,why:'Last on, first off.'},{q:'Backing into a dock, you use:',o:['A spotter','Your mirrors only','Your horn','Speed'],a:0,why:'A spotter sees what you cannot.'}]})];
const SAFETY_COURSES=[
 {id:'safety',track:'safety',n:'Venue safety',ic:'⚠️',stat:'TEC',xp:90,blurb:'Docks, forklifts, rigging, cable, ADA sightlines, lightning.',by:ACAD_BY,steps:[
  {t:'Docks and forklifts. Only trained and certified operators drive a forklift, and OSHA requires each operator\'s performance to be evaluated at least once every three years. Everyone else stays out of the lane until the operator or spotter waves them through.',d:sopDraw('Docks and forklifts','',['Only certified operators drive','Evaluation at least every 3 years','Stay out of the lane','Move when waved through'],false)},
  {t:'Rigging. Never put more on a truss than its rated load. Add up the weight, check the load table, and get the rigger to sign off. A motor lifting it proves nothing.',d:sopDraw('Rigging','',['Add up the weight','Check the load table','Rigger signs off','Safety on every fixture'],true)},
  {t:'Cable. Tape is not a crossing. Any cable that crosses a walkway goes under a cable ramp, or around along the wall.',d:sopDraw('Cable','',['Walls and edges first','Ramps over walkways','Never just tape'],false)},
  {t:'Access. ADA standards require wheelchair spaces to have lines of sight comparable to other seats. Camera risers and road cases never block them. ASL interpreters need light and a clear view of the people who rely on them.',d:sopDraw('Access and sightlines','',['Keep wheelchair sightlines clear','Risers never block them','ASL interpreter lit and visible'],false)},
  {t:'Lightning. Texas UIL follows the NFHS guidelines. Hear thunder or see lightning, suspend and get to shelter. Resume only after 30 minutes with no strike within 10 miles. A new strike restarts the 30-minute clock.',d:sopDraw('Lightning hold','UIL / NFHS',['Thunder heard: suspend','Everyone to shelter','Wait 30 minutes clear','10-mile radius','New strike resets clock'],true)}],
  drill:[{type:'quiz',qs:[{q:'Lightning strikes 7 miles away during a hold that has run 20 minutes. Now what?',o:['The 30-minute clock starts over','Resume in 10 minutes','Resume now','It does not matter'],a:0,why:'Any new strike within 10 miles resets the clock.'},{q:'A cable crosses the main walkway. You use:',o:['A cable ramp','Gaff tape','Nothing','A rug'],a:0,why:'Ramps for crossings, never just tape.'},{q:'A camera riser would block wheelchair seating. You:',o:['Move the riser','Leave it','Move the guests','Lower the camera'],a:0,why:'Wheelchair spaces keep their sightlines.'},{q:'Who can drive the venue forklift?',o:['A trained and certified operator','Anyone','The stage manager','The client'],a:0,why:'Only trained and certified operators.'}]}]},
 {id:'handoffs',track:'safety',n:'Handoffs and chain reactions',ic:'⛓️',stat:'PPL',xp:80,blurb:'How one seat\'s miss lands on another seat.',by:ACAD_BY,steps:[
  {t:'Every seat hands something to another seat. When one link misses, the next seat pays for it, usually at the worst moment of the show.',d:sopDraw('Handoffs','',['Steward → Labor coordinator → Stagehands','A2 → A1','V1 → Director','Clips/CG → Client','Producer → Show Caller','L2 → Rigger → L1'],false)},
  {t:'A late crew sign-in means stagehands never get assigned. At halftime the turnaround is short-handed and the reset runs long.',d:sopDraw('Sign-in to turnaround','',['Sign-in runs late','Stagehands not assigned','Halftime reset short-handed','Show runs long'],false)},
  {t:'If the A2\'s RF walk misses a dead spot, talent drops out on the field and the A1 is fighting gain all night. If the producer never locks the run of show, the anthem cue comes late and the caller has to hold.',d:sopDraw('Audio and timing','',['RF walk misses a dead spot','Talent drops out','A1 rides gain to save it','Run of show not locked','Anthem cue late'],false)},
  {t:'The fix is the same every time: finish your red to green before doors, and say it out loud on comms when something is not green.',d:sopDraw('The fix','',['Finish red to green before doors','Call out anything not green','Hand off clearly'],true)}],
  drill:[{type:'order',chains:[{n:'Sign-in chain',s:['Crew sign-in','Labor coordinator assigns','Stagehands in position','Halftime reset on time'],cap:'Put the handoff chain in order, first link to last.',ok:'Chain holds.'},{n:'Audio chain',s:['A2 RF walk test','Clean frequencies','A1 gain staging','Producer clears the anthem cue'],cap:'Put the audio chain in order, first link to last.',ok:'Chain holds.'}]}]}];
COURSES.push(...SEAT_COURSES,...SAFETY_COURSES);
window.__TR.tick=()=>sopTick();

/* ================= HANDS-ON TOOLS: dials with live meters, patch bay, procedures, walk tests ================= */
function trPanel(html){let p=$('#trpanel');if(!p){p=document.createElement('div');p.id='trpanel';p.style.cssText='position:absolute;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(560px,96vw);background:rgba(16,17,21,.95);border:1px solid #3a3b42;border-radius:14px;padding:12px 14px;z-index:6;font-size:15px';($('#ui')||document.body).appendChild(p)}
 p.innerHTML=html;p.hidden=!html;return p}
function trPanelOff(){const p=$('#trpanel');if(p){p.innerHTML='';p.hidden=true}}
function trOk(s,msg){trPanelOff();OV=null;beep(990,.12);trSay(msg||('Locked in. '+s.why),()=>{trPut(s.put);trNext()})}
function trMiss(msg){W.train.mist++;setTasks();beep(220,.2);toast(msg)}
/* default meter: a scale with the target band in green and the needle */
function meterScale(c,s,v){const W_=c.canvas.width,H=c.canvas.height,f=x=>12+(x-s.min)/(s.max-s.min)*(W_-24);c.fillStyle='#14151a';c.fillRect(0,0,W_,H);
 c.fillStyle='#22242b';c.fillRect(12,H/2-8,W_-24,16);c.fillStyle='rgba(130,173,139,.55)';c.fillRect(f(s.target[0]),H/2-8,f(s.target[1])-f(s.target[0]),16);
 const ok=v>=s.target[0]&&v<=s.target[1];c.fillStyle=ok?'#82ad8b':'#d9a04a';c.fillRect(f(v)-2,H/2-16,4,32);
 c.fillStyle='#9b978f';c.font='11px system-ui';c.textAlign='left';c.fillText(s.min+(s.unit||''),12,H-6);c.textAlign='right';c.fillText(s.max+(s.unit||''),W_-12,H-6);c.textAlign='left'}
function trDial(s){if(s.pre)s.pre(s);const st={v:s.start!=null?s.start:s.min,hold:0},fmt=v=>(s.fmt?s.fmt(v):(Math.round(v*100)/100)+(s.unit||''));
 const draw=()=>{const c=$('#trm').getContext('2d');(s.meter||meterScale)(c,s,st.v);$('#trv').textContent=fmt(st.v);$('#trf').textContent=s.fb?s.fb(st.v):''};
 trPanel(`<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="color:var(--accent)">${esc(s.title||s.t)}</b><span id="trv" style="font-size:20px;font-weight:700"></span></div>
  <div class="small muted" style="margin:4px 0 6px">${esc(s.q)}</div><canvas id="trm" width="520" height="90" style="width:100%;height:auto;border-radius:8px;display:block"></canvas>
  <div id="trf" class="small" style="min-height:1.4em;margin:6px 0"></div>
  <div style="display:flex;gap:8px"><button id="trminus" style="flex:1;font-size:20px">−</button><button id="trplus" style="flex:1;font-size:20px">+</button><button id="trset" class="primary" style="flex:2">Lock it in (${TOUCH?'A':'E'})</button></div>`);
 const bump=d=>{st.v=s.mult?clamp(Math.round(st.v*Math.pow(s.mult,d)),s.min,s.max):clamp(Math.round((st.v+d*s.step)/s.step)*s.step,s.min,s.max);s.live&&s.live(st.v);draw()};
 const rep=(el,d)=>{let t=null;const go=()=>{bump(d);t=setTimeout(go,t?60:350)};el.onpointerdown=e=>{e.preventDefault();go()};el.onpointerup=el.onpointerleave=el.onpointercancel=()=>{clearTimeout(t);t=null}};
 rep($('#trminus'),-1);rep($('#trplus'),1);
 const lock=()=>{const v=st.v,ok=s.check?s.check(v):v>=s.target[0]&&v<=s.target[1];if(ok){trOk(s,(s.ok||'Locked in.')+' '+s.why)}else trMiss(s.miss?s.miss(v):'Not there yet. '+(s.fb?s.fb(v):''))};
 $('#trset').onclick=lock;draw();acSpeak(s.q);
 OV={live:false,update(dt){if(!$('#trm')){OV=null;return}if(W.f++%3===0&&s.meter)draw();if(just('b')){trPanelOff();OV=null;return}if(just('a')){lock();return}const d=(K.right||K.up?1:0)-(K.left||K.down?1:0);if(d){st.hold+=dt;if(st.hold>140||st.hold===dt){bump(d*(st.hold>1200?5:1));if(st.hold>140)st.hold=1}}else st.hold=0}}}
/* patch bay: pick a source, then the input the input list says */
function trPatch(s){const done={},srcs=Object.keys(s.map);let sel=null;
 const draw=()=>{trPanel(`<b style="color:var(--accent)">${esc(s.title||s.t)}</b><div class="small muted" style="margin:4px 0 8px">${esc(s.q)}</div>
  <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:10px"><div><div class="small muted">Input list</div>${srcs.map(k=>`<button data-src="${esc(k)}" style="display:block;width:100%;text-align:left;margin:3px 0;${sel===k?'border-color:var(--accent)':''};${done[k]?'opacity:.45':''}" ${done[k]?'disabled':''}>${done[k]?'✓ ':''}${esc(k)} → ${s.map[k]}</button>`).join('')}</div>
  <div><div class="small muted">${esc(s.box||'Stage box inputs')}</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:3px">${[...Array(s.n||16)].map((_,i)=>{const used=Object.entries(done).find(([k,v])=>v===i+1);return `<button data-in="${i+1}" style="padding:8px 0;${used?'background:#2c2a22;border-color:var(--accent)':''}">${i+1}${used?'<br><span class="small">'+esc(used[0].slice(0,6))+'</span>':''}</button>`}).join('')}</div></div></div>`);
  document.querySelectorAll('#trpanel [data-src]').forEach(b=>b.onclick=()=>{sel=b.dataset.src;draw()});
  document.querySelectorAll('#trpanel [data-in]').forEach(b=>b.onclick=()=>{if(!sel){toast('Pick a source from the input list first.');return}const n=+b.dataset.in;if(n===s.map[sel]){done[sel]=n;beep(700+Object.keys(done).length*30,.06);sel=null;if(Object.keys(done).length===srcs.length){trOk(s,'Patch is clean. '+s.why);return}}else{trMiss(`${sel} is not input ${n}. Check the input list.`)}draw()})};
 draw();acSpeak(s.q);OV={live:false,update(){if(just('b')){trPanelOff();OV=null}}}}
/* procedure: tap the steps in the right order with your hands on the gear */
function trSeq(s){const order=s.seq,tiles=order.map((t,i)=>({t,i})).sort(()=>Math.random()-.5);let pos=0;
 const draw=()=>{trPanel(`<b style="color:var(--accent)">${esc(s.title||s.t)}</b><div class="small muted" style="margin:4px 0 8px">${esc(s.q)}</div>
  <div class="small" style="margin-bottom:6px">${order.slice(0,pos).map((t,i)=>`${i+1}. ${esc(t)}`).join(' · ')||'&nbsp;'}</div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px">${tiles.map((x,j)=>`<button data-t="${j}" ${x.i<pos?'disabled style="opacity:.35"':''}>${esc(x.t)}</button>`).join('')}</div>`);
  document.querySelectorAll('#trpanel [data-t]').forEach(b=>b.onclick=()=>{const x=tiles[+b.dataset.t];if(x.i===pos){pos++;beep(650+pos*40,.06);if(pos>=order.length){trOk(s,'Done right. '+s.why);return}}else trMiss(`Not yet: "${x.t}" comes later.`);draw()})};
 draw();acSpeak(s.q);OV={live:false,update(){if(just('b')){trPanelOff();OV=null}}}}
/* ---------- meters with real feedback ---------- */
const MTR={
 /* console channel: talker peaks move with gain */
 peak:(base)=>(c,s,v)=>{const W_=c.canvas.width,H=c.canvas.height;c.fillStyle='#14151a';c.fillRect(0,0,W_,H);const pk=base+v+Math.sin(performance.now()/180)*2.5,f=x=>12+(x+60)/60*(W_-24);
  for(let d=-60;d<0;d+=1.5){const on=d<pk;c.fillStyle=!on?'#22242b':d>-6?'#c8664a':d>-18?'#d9a04a':'#82ad8b';c.fillRect(f(d),H/2-10,(W_-24)/40-2,20)}
  c.strokeStyle='#ecebe7';c.strokeRect(f(-18),H/2-14,f(-12)-f(-18),28);c.fillStyle='#9b978f';c.font='11px system-ui';['-60','-48','-36','-24','-18','-12','-6','0'].forEach(t=>c.fillText(t,f(+t)-6,H-4));c.fillText('dBFS peak',12,12)},
 /* ring out: a howl near the hidden frequency */
 ring:(f0)=>(c,s,v)=>{const W_=c.canvas.width,H=c.canvas.height;c.fillStyle='#14151a';c.fillRect(0,0,W_,H);const lx=x=>12+(Math.log2(x/63))/Math.log2(16000/63)*(W_-24);
  c.strokeStyle='#5b7fa8';c.beginPath();for(let x=12;x<W_-12;x+=2){const fr=63*Math.pow(16000/63,(x-12)/(W_-24));const howl=Math.exp(-Math.pow(Math.log2(fr/f0)*5,2));const y=H-14-(10+howl*(H-34)*(.8+.2*Math.sin(performance.now()/90)));x===12?c.moveTo(x,y):c.lineTo(x,y)}c.stroke();
  c.fillStyle='#d9a04a';c.fillRect(lx(v)-1.5,6,3,H-20);c.fillStyle='#9b978f';c.font='11px system-ui';[63,125,250,500,'1k','2k','4k','8k','16k'].forEach(t=>{const n=typeof t==='string'?parseInt(t)*1000:t;c.fillText(t,lx(n)-8,H-3)})},
 /* RF spectrum with interference: find a clean gap */
 rf:(spikes)=>(c,s,v)=>{const W_=c.canvas.width,H=c.canvas.height,f=x=>12+(x-s.min)/(s.max-s.min)*(W_-24);c.fillStyle='#14151a';c.fillRect(0,0,W_,H);c.strokeStyle='#5b7fa8';c.beginPath();
  for(let x=12;x<W_-12;x+=2){const mhz=s.min+(x-12)/(W_-24)*(s.max-s.min);let a=4+Math.random()*3;spikes.forEach(([m,w])=>a+=50*Math.exp(-Math.pow((mhz-m)/w,2)));x===12?c.moveTo(x,H-12-a):c.lineTo(x,H-12-a)}c.stroke();
  const clean=spikes.every(([m,w])=>Math.abs(v-m)>w*2.2);c.fillStyle=clean?'#82ad8b':'#c8664a';c.fillRect(f(v)-1.5,6,3,H-18);c.fillStyle='#9b978f';c.font='11px system-ui';c.fillText(s.min+' MHz',12,H-2);c.textAlign='right';c.fillText(s.max+' MHz',W_-12,H-2);c.textAlign='left'},
 /* white balance: a vectorscope dot drifts away from center when the setting is off */
 wb:(lightK)=>(c,s,v)=>{const W_=c.canvas.width,H=c.canvas.height;c.fillStyle='#14151a';c.fillRect(0,0,W_,H);const off=(v-lightK)/1200;
  const tint=off>0?`rgb(${230},${200-off*40},${150-off*90})`:`rgb(${200+off*80},${215},${240})`;c.fillStyle=tint;c.fillRect(12,10,150,H-20);c.fillStyle='#111';c.font='bold 12px system-ui';c.fillText('White card',40,H/2+4);
  const cx=W_-70,cy=H/2;c.strokeStyle='#3a3b42';c.beginPath();c.arc(cx,cy,34,0,7);c.stroke();c.beginPath();c.moveTo(cx-38,cy);c.lineTo(cx+38,cy);c.moveTo(cx,cy-38);c.lineTo(cx,cy+38);c.stroke();
  c.fillStyle=Math.abs(v-lightK)<=200?'#82ad8b':'#d9a04a';c.beginPath();c.arc(cx+clamp(off*30,-32,32),cy-clamp(off*20,-30,30),5,0,7);c.fill();c.fillStyle='#9b978f';c.font='11px system-ui';c.fillText('vectorscope',cx-30,H-4)},
 /* tripod bubble */
 bubble:(c,s,v)=>{const W_=c.canvas.width,H=c.canvas.height;c.fillStyle='#14151a';c.fillRect(0,0,W_,H);const cx=W_/2,cy=H/2;c.fillStyle='#1f2a22';c.beginPath();c.arc(cx,cy,36,0,7);c.fill();c.strokeStyle='#ecebe7';c.beginPath();c.arc(cx,cy,9,0,7);c.stroke();
  c.fillStyle=Math.abs(v)<=.25?'#cfe8b0':'#e6d27a';c.beginPath();c.arc(cx+clamp(v*12,-30,30),cy+clamp(v*4,-12,12),7,0,7);c.fill();c.fillStyle='#9b978f';c.font='11px system-ui';c.fillText('Leg 3 extension · level when the bubble sits in the ring',12,H-4)},
 /* IRE waveform for the iris */
 ire:(c,s,v)=>{const W_=c.canvas.width,H=c.canvas.height;c.fillStyle='#14151a';c.fillRect(0,0,W_,H);const y=ire=>H-8-ire/110*(H-16);c.fillStyle='rgba(130,173,139,.25)';c.fillRect(12,y(75),W_-24,y(60)-y(75));
  c.fillStyle='#9fd29a';for(let x=12;x<W_-12;x+=3){const base=v*(.6+.5*Math.abs(Math.sin(x*.05)))+Math.random()*6;c.fillRect(x,y(Math.min(109,base)),2,2)}c.strokeStyle='#c8664a';c.beginPath();c.moveTo(12,y(100));c.lineTo(W_-12,y(100));c.stroke();c.fillStyle='#9b978f';c.font='11px system-ui';c.fillText('100 IRE',W_-60,y(100)-3);c.fillText('skin 60 to 75',W_-90,y(60)+12)}
};
/* ---------- walk test: visit points and read the meter ---------- */
function trWalkPoint(s){const T=W.train,i=T.wi||0;if(i===0&&T.job.id==='pa')s.read=paWalkReads();const rd=s.read[i];beep(rd<30?260:720,.1);toast(`${s.pn[i]}: ${s.unitTxt.replace('{v}',rd)}${rd<30?' · <b style="color:#c8664a">weak</b>':''}`);T.reads=(T.reads||[]).concat([[s.pn[i],rd]]);T.wi=i+1;if(T.wi>=s.pts.length){T.wi=0;trSay(s.done,trNext)}else setTasks()}
/* ---------- rebuilt and new hands-on jobs ---------- */
const RING_F=[630,1250,2500,3150][rnd(0,3)];
function jobSteps(id){return TRAIN_JOBS.find(j=>j.id===id).steps}
(()=>{
 const pod=jobSteps('podium');
 pod.splice(3,0,{k:'dial',at:'pod',l:'Set the mic distance',t:'Set the gooseneck distance',title:'Mic distance',q:'Bend the gooseneck. How far from the talker\'s mouth?',min:1,max:24,step:1,start:2,unit:' in',target:[6,12],
  fb:v=>v<4?'Too close: plosives pop and the bass builds up (proximity effect).':v>14?'Too far: you will need so much gain that the room feeds back.':'Good working distance.',why:'Six to twelve inches keeps the level steady when they turn their head.'});
 pod.splice(pod.length-1,1,{k:'dial',at:'foh',l:'Set the gain',t:'Set preamp gain on channel 1',title:'Channel 1 gain',q:'The talker is reading at full voice. Bring up the gain until the peaks sit between -18 and -12.',min:0,max:60,step:1,start:10,unit:' dB',target:[32,38],meter:MTR.peak(-50),
  fb:v=>{const p=-50+v;return p>-6?'Peaks near clipping. Back off.':p>-12?'Hot. Leave more headroom.':p<-24?'Too low. The noise floor comes up when you push the fader.':'Peaks in the window. Headroom above.'},why:'Healthy gain with headroom. The fader does the rest.'},
  {k:'patch',at:'sbox',l:'Patch the stage box',t:'Patch the rest of the stage box from the input list',title:'Stage box patch',q:'The podium is done. Patch the rest of tonight\'s input list.',map:{'Podium':1,'Lav 1':2,'Lav 2':3,'Handheld':4,'Playback L':15,'Playback R':16},why:'Input numbers match the list, so the A1 can mix without tracing a cable.'});
 const dr=jobSteps('drums');
 dr.splice(3,0,{k:'dial',at:'snare',l:'Set the snare mic height',t:'Set the snare mic distance off the head',title:'Snare mic distance',q:'How far above the rim does the SM57 sit?',min:0,max:8,step:.5,start:5,unit:' in',target:[1,2],fb:v=>v<1?'Too close: the drummer will hit it.':v>3?'Too far: you get more hi-hat than snare.':'Good.',why:'An inch or two over the rim, angled at the center.'});
 dr.splice(dr.length-2,0,{k:'dial',at:'oh',l:'Match the overheads',t:'Match overhead distance to the snare',title:'Overhead R distance to snare',q:'Overhead L is 40 inches from the snare center. Set Overhead R to match.',min:24,max:60,step:1,start:52,unit:' in',target:[39,41],fb:v=>Math.abs(v-40)<=1?'Matched. The snare sits in the center.':'Off by '+Math.abs(v-40)+' inches. The snare will smear and pull to one side.',why:'Equal distance keeps the pair in phase.'});
 dr.splice(dr.length-1,1,{k:'patch',at:'sbox',l:'Patch the drums',t:'Patch the drum sub-snake to the input list',title:'Drum patch',q:'Patch every drum mic to the input list.',map:{'Kick':1,'Snare':2,'Hi-hat':3,'Rack tom':4,'Floor tom':5,'OH L':6,'OH R':7},box:'Drum sub-snake',n:8,why:'Drums patch in the order the A1 expects: kick, snare, hat, toms, overheads.'});
 const sp=jobSteps('speakers');
 sp.splice(2,0,{k:'dial',at:'ml',l:'Set the speaker height',t:'Raise the mains to height',title:'Speaker height',q:'Crank the stand. Where should the bottom of the speaker sit so the horn clears a standing crowd?',min:3,max:10,step:.5,start:4,unit:' ft',target:[6,7.5],fb:v=>v<5.5?'The front row eats all the sound and the back hears mud.':v>8?'Too high: you are spraying the ceiling.':'Horn clears the heads.',why:'Clear the front heads so the back rows hear it too.'});
 const ro=sp.findIndex(x=>x.at==='foh');sp.splice(ro,1,
  {k:'dial',at:'foh',l:'Find the ringing frequency',t:'Ring out: find the frequency',title:'Ring out: sweep the EQ',q:'Bring the wedge up until it starts to ring. Sweep the EQ until your marker sits on the howl.',min:63,max:16000,step:1,start:200,unit:' Hz',target:[RING_F*.9,RING_F*1.1],meter:MTR.ring(RING_F),fmt:v=>v>=1000?(v/1000).toFixed(2)+' kHz':Math.round(v)+' Hz',
   live:null,fb:v=>Math.abs(Math.log2(v/RING_F))<.15?'That is the one. You can hear it ring.':Math.log2(v/RING_F)<0?'Higher.':'Lower.',why:'Find the exact frequency first, then cut it.'},
  {k:'dial',at:'foh',l:'Notch it out',t:'Ring out: cut the frequency',title:'Notch depth at the ring',q:'Pull that frequency down. Enough to stop the ring, not so much the vocal goes thin.',min:-15,max:0,step:1,start:0,unit:' dB',target:[-6,-3],fb:v=>v>-3?'Still ringing.':v<-8?'Ring gone, but you carved a hole in the voice.':'Ring is gone and the voice still sounds natural.',why:'A few dB of narrow cut. Then bring the wedge back up.'});
 // make the step-by-step steppers tolerant of the big range
 sp.forEach(x=>{if(x.title==='Ring out: sweep the EQ'){x.mult=1.03}});
 const lt=jobSteps('lights');
 lt.splice(lt.findIndex(x=>x.l==='Set the address'),1,{k:'dial',at:'lk',l:'Set the DMX address',t:'Dial in DMX address 12',title:'DMX address',q:'The plot says this leko is address 12 in universe 1. Dial it in on the fixture.',min:1,max:512,step:1,start:1,target:[12,12],fb:v=>v===12?'Address 12. The console will find it.':'Address '+v+'. That fixture will answer someone else\'s channel.',why:'Right address, right light.'});
 lt.splice(lt.findIndex(x=>x.l==='Run the barrel'),1,{k:'dial',at:'lk',l:'Run the barrel',t:'Set a soft beam edge',title:'Barrel: beam edge',q:'Run the barrel. 100 is razor sharp. The plot wants a soft edge so faces blend.',min:0,max:100,step:5,start:30,target:[60,80],fb:v=>v>=90?'Sharp. Now back it off a little.':v<50?'Mushy. You lost the shape.':'Soft edge that still holds shape.',why:'Find sharp, then soften.'});
 const cm=jobSteps('camera');
 cm.splice(1,1,{k:'dial',at:'cam',l:'Level the tripod',t:'Level the tripod head',title:'Tripod level',q:'Adjust leg 3 until the bubble sits in the ring.',min:-3,max:3,step:.25,start:2,unit:'°',target:[-.25,.25],meter:MTR.bubble,fb:v=>Math.abs(v)<=.25?'Level.':'Tilted '+Math.abs(v)+' degrees. Every pan will roll the horizon.',why:'Level the head before anything else.',put:'tripod'});
 const wb=cm.findIndex(x=>x.l==='White balance');cm.splice(wb,1,
  {k:'dial',at:'cam',l:'White balance',t:'White balance under the stage light',title:'White balance',q:'The stage is lit with tungsten. Set the color temperature until the white card reads neutral on the vectorscope.',min:2500,max:7500,step:100,start:5600,unit:'K',target:[3000,3400],meter:MTR.wb(3200),fb:v=>Math.abs(v-3200)<=200?'Neutral. Skin will look right.':v>3200?'Too warm: everyone looks orange.':'Too cool: everyone looks blue.',why:'Balance to the light the talent stands in.'},
  {k:'dial',at:'cam',l:'Set the iris',t:'Expose skin on the waveform',title:'Iris',q:'Open the iris until skin tones sit around 60 to 75 IRE without clipping the white shirt.',min:20,max:110,step:1,start:35,unit:' IRE',target:[60,75],meter:MTR.ire,fb:v=>v>95?'Clipping. The shirt is a white blob.':v<50?'Underexposed and noisy.':'Skin in the window.',why:'Skin around 60 to 75 IRE, highlights under 100.'},
  {k:'seq',at:'cam',l:'Focus the lens',t:'Focus the zoom lens',title:'Back focus check',q:'Set focus the broadcast way. Tap the steps in order.',seq:['Zoom all the way in on the talent','Focus sharp on the eyes','Zoom back out to your shot','Check focus holds through the zoom'],why:'Focus zoomed in, and it holds through the whole zoom.'});
 const xl=jobSteps('xlr');xl.splice(0,0,{k:'seq',at:'case',l:'Inspect the cables',t:'Inspect cable before you run it',title:'Cable check',q:'Before any cable goes out, check it. Tap in order.',seq:['Look at both connectors for bent pins','Run it through your hand for cuts and kinks','Test it on the cable tester','Label both ends'],why:'A bad cable found now is a dropout you never have.'});
})();
TP.rfa=[124,413.2];TP.rfb=[164,413.2];TP.rfc=[144,431];TP.rfd=[119,446];TP.rfe=[169,446];TP.vv=[144,448.8];TP.truss=[144,403];TPN.vv='video village';TPN.truss='the truss';
TRAIN_JOBS.push(
 {id:'rf',n:'RF walk test and lavs',ic:'📡',stat:'AUD',xp:45,blurb:'Walk the room, find the dead spot, pick a clean frequency, fit a lav.',
  intro:'You are the A2 tonight. Walk the RF test with a live transmitter, find any dead spots, pick a clean frequency, and fit the talent.',
  steps:[
  {k:'get',at:'case',l:'Grab a bodypack and handheld',t:'Grab a bodypack and handheld from the gear case'},
  {k:'dial',at:'sbox',l:'Scan and pick a frequency',t:'Pick a clean frequency on the scan',title:'Frequency scan',q:'The scan shows the room. Put your bodypack on a clean frequency, away from every spike.',min:470,max:608,step:.5,start:526,unit:' MHz',target:[0,0],meter:null,why:'A clean frequency with room on both sides.'},
  {k:'walk',pts:['rfa','rfb','rfc','rfd','rfe'],pn:['Stage left','Stage right','House center','House left rear','House right rear'],read:[88,84,76,22,71],unitTxt:'signal {v}%',l:'Check RF here',t:'Walk test: check signal at each mark',done:'Walk test done. One spot came back weak.'},
  {k:'ask',at:'sbox',l:'Report the dead spot',t:'Report the dead spot',q:'Which spot came back weak?',o:['House left rear','Stage left','Stage right','House center'],a:0,why:'House left rear read 22 percent. Move the antennas or add a paddle aimed there before talent walks it.'},
  {k:'seq',at:'pod',l:'Fit the lav',t:'Fit the talent lav',title:'Lav fitting',q:'Fit the lav on the speaker. Tap the steps in order.',seq:['Fresh batteries in the pack','Clip the mic 6 to 8 inches below the chin','Tape a small loop of cable under the shirt','Pack on the belt, antenna out','Mute switch check with the A1'],why:'Fresh batteries, good placement, strain relief, and the A1 hears it.'}]},
 {id:'comms',n:'Comms setup',ic:'🎧',stat:'TEC',xp:40,blurb:'Partyline channels, beltpacks, and talking on comms.',
  intro:'Set up comms for tonight. Every position needs the right channel before anyone can work.',
  steps:[
  {k:'get',at:'case',l:'Grab the beltpacks and headsets',t:'Grab beltpacks and headsets'},
  {k:'patch',at:'vv',l:'Assign channels',t:'Assign every beltpack to its channel',title:'Comms channels',q:'Channel 1 is Production (director, cameras, stage manager). Channel 2 is Audio. Channel 3 is Lighting. Assign each beltpack.',map:{'Director':1,'Camera 1':1,'Camera 2':1,'Stage Manager':1,'A1':2,'A2':2,'L1':3,'Spot':3},box:'Comms channels',n:4,why:'Each department talks on its own channel, so the director\'s calls stay clean.'},
  {k:'dial',at:'vv',l:'Set the sidetone',t:'Set beltpack listen level',title:'Beltpack level',q:'Set the listen level so you hear the director clearly over a loud crowd without distortion.',min:0,max:10,step:.5,start:2,target:[6,8],fb:v=>v<5?'You will miss calls over the crowd.':v>8.5?'Distorted and painful after an hour.':'Clear over the crowd.',why:'Loud enough to hear calls, not so loud it hurts.'},
  {k:'ask',at:'vv',l:'Talk on comms',t:'Comms etiquette',q:'The director is calling a shot. You need to tell them your battery is low. What do you do?',o:['Wait for a gap, then say your position and the message short','Talk over the call so it gets fixed fast','Leave your talk button latched','Shout across the room'],a:0,why:'Position first, short message, in the gaps. Never latch your talk.'}]},
 {id:'ccu',n:'Shade two cameras',ic:'🎚️',stat:'CAM',xp:45,blurb:'White balance, black balance, iris match on the CCU.',
  intro:'You are V1. Two cameras have to match so the director can cut between them. Work at video village.',
  steps:[
  {k:'seq',at:'vv',l:'Balance the chains',t:'Balance both camera chains',title:'Camera chain setup',q:'Power up and balance. Tap in order.',seq:['Power the camera chains','Cap the lenses and black balance','Uncap and shoot the white card','White balance under show light','Check return video and tally'],why:'Black first with the cap on, then white under the show light.'},
  {k:'dial',at:'vv',l:'Match Camera 2',t:'Match Camera 2 iris to Camera 1',title:'Camera 2 iris',q:'Camera 1 has skin at 68 IRE. Match Camera 2.',min:20,max:110,step:1,start:48,unit:' IRE',target:[65,71],meter:MTR.ire,fb:v=>Math.abs(v-68)<=3?'Matched. The cut will be invisible.':'Off by '+Math.abs(v-68)+' IRE. The cut will jump.',why:'Matched exposure makes the cut invisible.'},
  {k:'ask',at:'vv',l:'Sun drift',t:'React to the light change',q:'The sun drops behind the press box and Camera 2 goes dark mid-play. What do you do?',o:['Ride Camera 2\'s iris open now to match','Wait for a timeout','Ask the director to stop using it','Change the white balance'],a:0,why:'V1 rides the iris live. Exposure first, color stays.'}]},
 {id:'fiber',n:'Fiber care at strike',ic:'🧵',stat:'TEC',xp:40,blurb:'Inspect, clean, cap, coil. Strike protocol step 3.',
  intro:'Show is over. Strike the camera fiber the right way. A dirty tip tonight is a dead camera at the next show.',
  steps:[
  {k:'seq',at:'cam',l:'Disconnect the fiber',t:'Disconnect and clean the SMPTE fiber',title:'Fiber strike',q:'Tap the steps in order.',seq:['Power down the camera chain','Unlock and pull the connector straight','Inspect the tip','Clean with a lint-free optical swab','Fit the rubber dust cap'],why:'Power down, pull straight, clean, cap. That is strike step 3.'},
  {k:'run',from:'cam',to:'case',cab:'fiber',t:'Walk the fiber back to the case, coiling as you go'},
  {k:'ask',at:'case',l:'Coil it',t:'Coil the fiber',q:'How does the fiber go in the trunk?',o:['Big loose coil or figure eight, never tight, never kinked','Wrapped tight around your elbow','Stuffed in loose','Knotted so it does not tangle'],a:0,why:'Fiber hates tight bends. Big loose coils keep it alive.'}]},
 {id:'truss',n:'Truss load check',ic:'🔩',stat:'LGT',xp:45,blurb:'Add the weight, read the load table, decide.',
  intro:'The LD wants more on the upstage truss. Before anything goes up, you do the math.',
  steps:[
  {k:'dial',at:'truss',l:'Add up the weight',t:'Total the load on the truss',title:'Total load',q:'Already hung: 8 lekos at 17 lb, 4 LED washes at 24 lb, and 60 lb of cable. Adding: 2 movers at 45 lb. What is the total?',min:0,max:600,step:2,start:100,unit:' lb',target:[382,382],fb:v=>v===382?'382 lb total.':'Check the math: 8×17 + 4×24 + 60 + 2×45.',why:'136 + 96 + 60 + 90 is 382 pounds.'},
  {k:'ask',at:'truss',l:'Read the load table',t:'Compare to the load table',q:'The load table says this span holds 300 lb uniformly loaded. What now?',o:['Stop. It is over the rating. Tell the LD and the rigger, and drop fixtures or add support','Hang it. The motor can lift it','Hang it and watch for sag','Ask the stagehands'],a:0,why:'382 is over 300. The load table wins, every time.'}]});
/* the frequency dial needs its spikes */
(()=>{const st=TRAIN_JOBS.find(j=>j.id==='rf').steps[1],sp=[[490,3],[512,2.5],[531,4],[548,2],[567,3],[590,4]];st.meter=MTR.rf(sp);st.target=[0,0];
 st.check=v=>sp.every(([m,w])=>Math.abs(v-m)>w*2.2);st.fb=v=>st.check(v)?'Clean. Nothing within range of you.':'You are sitting on interference.'})();
Object.assign(ROLE_CERTS,{A2:[...ROLE_CERTS.A2,'hands-rf'],V1:[...ROLE_CERTS.V1,'hands-ccu'],EIC:[...ROLE_CERTS.EIC,'hands-fiber'],L2:[...ROLE_CERTS.L2,'hands-truss'],DIR:[...ROLE_CERTS.DIR,'hands-comms']});

/* ================= PSYCHEDELIC GARDENS + AMBIENT DRIFT =================
   A hidden garden west of the city. Only here does the music move the world:
   bass pumps the flowers and sends rings across the ground, mids swing the colors, highs make the orbs sparkle. */
const GD={on:false,drift:false,grp:null,an:null,buf:null,b:[0,0,0],avg:0,last:0,t:0,rings:[],prevSt:null,back:null,dt:0};
const GC=[-240,260];
function gardenAnalyser(){if(!AC||!radioBus())return null;if(!GD.an){GD.an=AC.createAnalyser();GD.an.fftSize=512;GD.an.smoothingTimeConstant=.72;RB.out.connect(GD.an);GD.buf=new Uint8Array(GD.an.frequencyBinCount)}return GD.an}
function buildGarden(){if(GD.grp)return;const g=new THREE.Group();g.position.set(GC[0],0,GC[1]);scene.add(g);GD.grp=g;
 /* sky dome: slow plasma that the music pushes around */
 GD.dome=new THREE.Mesh(new THREE.SphereGeometry(190,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:0},bass:{value:0},hue:{value:0}},
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vP;uniform float t,bass,hue;vec3 h2r(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
   void main(){float a=atan(vP.z,vP.x),e=vP.y;float p=sin(a*3.+t*.2)+sin(e*7.-t*.35+sin(a*2.+t*.1)*2.)+sin((a+e)*5.+t*.27);
   vec3 c=h2r(fract(hue+p*.09+e*.15));c=mix(vec3(.03,.01,.07),c,.35+.25*bass+.12*sin(p*2.));c*=.55+.45*smoothstep(-.2,.6,e);gl_FragColor=vec4(c*(.75+bass*.6),1.);}`}));g.add(GD.dome);
 /* ground: dark moss with glowing rings */
 const gm=new THREE.MeshStandardMaterial({color:0x140c1f,roughness:.9,emissive:0x1d0a33,emissiveIntensity:.6});const gr=new THREE.Mesh(new THREE.CircleGeometry(80,64).rotateX(-Math.PI/2),gm);gr.position.y=.21;gr.receiveShadow=true;g.add(gr);GD.gm=gm;
 const rg=new THREE.RingGeometry(.96,1,96).rotateX(-Math.PI/2);for(let i=0;i<8;i++){const m=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));m.position.y=.25;g.add(m);GD.rings.push({m,r:0,life:0})}
 /* pond in the middle */
 const pond=new THREE.Mesh(new THREE.CircleGeometry(7,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x0a1630,metalness:1,roughness:.08,emissive:0x16306a,emissiveIntensity:.5}));pond.position.y=.23;g.add(pond);GD.pond=pond;
 const D=new THREE.Object3D(),col=new THREE.Color();
 /* flowers: stems + glowing blooms */
 const N=220,petal=new THREE.LatheGeometry([[0,0],[.35,.08],[.62,.32],[.7,.55],[.55,.62],[.18,.3],[0,.28]].map(([x,y])=>new THREE.Vector2(x,y)),14);
 GD.stems=new THREE.InstancedMesh(new THREE.CylinderGeometry(.05,.08,1,6).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0x2f6b4f,roughness:.6,emissive:0x0b2a1c}),N);
 GD.blooms=new THREE.InstancedMesh(petal,new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),N);
 GD.cores=new THREE.InstancedMesh(new THREE.SphereGeometry(.16,10,8),new THREE.MeshBasicMaterial({color:0xfff2c8,toneMapped:false}),N);
 GD.fl=[];for(let i=0;i<N;i++){const r=9+Math.sqrt(Math.random())*58,a=Math.random()*Math.PI*2;GD.fl.push({x:Math.cos(a)*r,z:Math.sin(a)*r,h:1.2+Math.random()*3.8,s:.8+Math.random()*1.6,ph:Math.random()*6.3,hue:Math.random(),r})}
 g.add(GD.stems,GD.blooms,GD.cores);
 /* mushrooms */
 const M2=70;GD.caps=new THREE.InstancedMesh(new THREE.SphereGeometry(1,16,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),M2);
 GD.mst=new THREE.InstancedMesh(new THREE.CylinderGeometry(.18,.26,1,8).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0xe9e1d0,roughness:.8,emissive:0x3a2d4a}),M2);
 GD.mu=[];for(let i=0;i<M2;i++){const r=8+Math.random()*60,a=Math.random()*Math.PI*2;GD.mu.push({x:Math.cos(a)*r,z:Math.sin(a)*r,h:.4+Math.random()*1.2,s:.3+Math.random()*.6,ph:Math.random()*6.3,hue:.75+Math.random()*.35})}
 g.add(GD.caps,GD.mst);
 /* spiral trees */
 GD.trees=[];for(let i=0;i<10;i++){const a=i/10*Math.PI*2+.3,r=32+Math.random()*18,pts=[];for(let k=0;k<=60;k++){const t=k/60;pts.push(new THREE.Vector3(Math.cos(t*14)*(1.6-t*1.2),t*14,Math.sin(t*14)*(1.6-t*1.2)))}
  const tm=new THREE.MeshStandardMaterial({color:0x2a1840,emissive:0x8a3cff,emissiveIntensity:.4,roughness:.5});const tr=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),160,.28,8),tm);tr.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.add(tr);
  const orb=new THREE.Mesh(new THREE.SphereGeometry(1.3,24,16),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}));orb.position.set(tr.position.x,14.6,tr.position.z);g.add(orb);GD.trees.push({tr,tm,orb,ph:i})}
 /* floating orbs */
 const O=160;GD.orbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.22,10,8),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}),O);
 GD.ob=[];for(let i=0;i<O;i++){const r=4+Math.random()*60,a=Math.random()*Math.PI*2;GD.ob.push({x:Math.cos(a)*r,z:Math.sin(a)*r,y:1+Math.random()*12,ph:Math.random()*6.3,sp:.2+Math.random()*.6,hue:Math.random()})}g.add(GD.orbs);
 GD.light=new THREE.PointLight(0xff66cc,0,60,1.5);GD.light.position.set(0,8,0);g.add(GD.light);
 gardenUpgrade(g);g.visible=false}

/* ---------- Groove Garden graphics pass: nebula sky, glowing veins, grass, fireflies, jellyfish ---------- */
const GD2_NOISE=`vec2 hh(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
 float nz(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(dot(hh(i),f),dot(hh(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(hh(i+vec2(0,1)),f-vec2(0,1)),dot(hh(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
 float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*nz(p);p*=2.03;a*=.5;}return s;}
 vec3 h2r(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}`;
function gardenUpgrade(g){const q=GFX.q|0;
 /* sky: nebula clouds, stars and aurora ribbons */
 GD.dome.material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:0},bass:{value:0},hue:{value:0},hi:{value:0}},
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vP;uniform float t,bass,hue,hi;${GD2_NOISE}
   void main(){vec3 d=normalize(vP);float e=d.y;vec2 uv=vec2(atan(d.z,d.x)*1.6,e*3.);
    float n=fbm(uv*1.3+vec2(t*.015,t*.01));float n2=fbm(uv*2.7-vec2(t*.02,0.)+n);
    vec3 neb=h2r(fract(hue+n*.35+.6))*smoothstep(-.1,.7,n2)*.55+h2r(fract(hue+.33+n2*.3))*smoothstep(.1,.8,n)*.35;
    vec3 base=mix(vec3(.01,.0,.03),vec3(.05,.02,.12),smoothstep(-.2,.8,e));
    float st=pow(max(0.,nz(d.xz*180.+d.y*90.)),18.)*40.*(.6+.4*sin(t*3.+d.x*90.));
    float band=exp(-pow((e-.32-.08*sin(uv.x*1.3+t*.08))*9.,2.));float rib=band*(.5+.5*sin(uv.x*6.+t*.6+n*4.));
    vec3 aur=h2r(fract(hue+.42+uv.x*.05))*rib*(.35+bass*1.1);
    vec3 c=base+neb*(.45+bass*.5)+aur*.8+vec3(st)*smoothstep(0.,.3,e)*(.6+hi);
    c*=.4+.6*smoothstep(-.25,.25,e);gl_FragColor=vec4(c,1.);}`});
 /* ground: moss with bioluminescent veins that pulse out from the pond on the beat */
 GD.gmat=new THREE.ShaderMaterial({fog:false,uniforms:{t:{value:0},bass:{value:0},hue:{value:0},pulse:{value:0}},
  vertexShader:'varying vec2 vU;void main(){vU=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vU;uniform float t,bass,hue,pulse;${GD2_NOISE}
   void main(){float r=length(vU);float n=fbm(vU*.06);float v=abs(fbm(vU*.09+n*1.4));float vein=smoothstep(.022,.0,v)+.35*smoothstep(.035,.0,abs(fbm(vU*.23-n)));
    float wave=smoothstep(.0,.35,1.-abs(fract(r*.035-t*.25-pulse)-.5)*2.);vec3 moss=mix(vec3(.02,.015,.04),vec3(.05,.03,.09),fbm(vU*.4)*.5+.5);
    vec3 glow=h2r(fract(hue+.55+r*.004+n*.2));vec3 c=moss+glow*vein*(.12+.55*wave*(.35+bass));c*=1.-smoothstep(60.,80.,r);gl_FragColor=vec4(c,1.);}`});
 GD.gm2=GD.grp.children.find(o=>o.material===GD.gm);if(GD.gm2){GD.gm2.geometry=new THREE.PlaneGeometry(160,160,1,1).rotateX(-Math.PI/2);GD.gm2.material=GD.gmat}
 /* pond: shimmering water with ripples */
 GD.pond.material=new THREE.ShaderMaterial({fog:false,transparent:false,uniforms:{t:{value:0},bass:{value:0},hue:{value:0}},
  vertexShader:'varying vec2 vU;void main(){vU=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vU;uniform float t,bass,hue;${GD2_NOISE}
   void main(){float r=length(vU);float rip=sin(r*5.-t*4.)*.5+.5;float n=fbm(vU*.5+vec2(t*.1,-t*.08));vec3 deep=vec3(.01,.03,.08);
    vec3 sh=h2r(fract(hue+.5+n*.3))*(pow(rip,6.)*(.3+bass*.9)+smoothstep(.3,.9,n)*.25);float edge=smoothstep(6.2,7.,r);gl_FragColor=vec4(deep+sh+edge*h2r(fract(hue+.6))*.6,1.);}`});
 // glowing lily pads
 GD.lily=new THREE.InstancedMesh(new THREE.CircleGeometry(.5,14,.3,Math.PI*1.85).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),9);GD.lp=[];for(let i=0;i<9;i++){const a=Math.random()*6.28,r=1.5+Math.random()*4.5;GD.lp.push({x:Math.cos(a)*r,z:Math.sin(a)*r,s:.6+Math.random()*.9,ph:Math.random()*6})}g.add(GD.lily);
 /* real flowers: six petals each */
 const pet=[];for(let k=0;k<6;k++){const p=new THREE.SphereGeometry(.5,10,6);p.scale(.42,.12,1);p.translate(0,.12,.55);p.rotateX(-.45);p.rotateY(k/6*Math.PI*2);pet.push(p)}
 const merge=(arr)=>{let n=0;arr.forEach(a=>n+=a.attributes.position.count);const pos=new Float32Array(n*3),nor=new Float32Array(n*3),idx=[];let o=0,vo=0;arr.forEach(a=>{const ai=a.index?a.index.array:null;pos.set(a.attributes.position.array,o*3);nor.set(a.attributes.normal.array,o*3);if(ai)for(let i=0;i<ai.length;i++)idx.push(ai[i]+o);o+=a.attributes.position.count});const G_=new THREE.BufferGeometry();G_.setAttribute('position',new THREE.BufferAttribute(pos,3));G_.setAttribute('normal',new THREE.BufferAttribute(nor,3));G_.setIndex(idx);return G_};
 GD.blooms.geometry=merge(pet);GD.blooms.material=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:.0,roughness:.4,toneMapped:false});
 GD.blooms.material.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef USE_INSTANCING_COLOR\n totalEmissiveRadiance=vColor.rgb*1.4;\n#endif')};
 /* grass: thousands of glowing blades swaying to the beat (instanced, animated on the GPU) */
 const NG=[3500,7000,11000][q];const bl=new THREE.BufferGeometry();bl.setAttribute('position',new THREE.Float32BufferAttribute([-.035,0,0,.035,0,0,-.02,.5,0,.02,.5,0,0,1,0],3));bl.setIndex([0,1,2,1,3,2,2,3,4]);
 GD.grassMat=new THREE.ShaderMaterial({fog:false,side:THREE.DoubleSide,uniforms:{t:{value:0},bass:{value:0},hue:{value:0},md:{value:0}},
  vertexShader:`uniform float t,bass,md;varying float vH;varying vec3 vW;void main(){vec4 w=instanceMatrix*vec4(0.,0.,0.,1.);float h=position.y;vH=h;
   float ph=w.x*.21+w.z*.17;float sway=sin(t*1.6+ph)*.25*(1.+md)+sin(t*4.-length(w.xz)*.2)*.18*bass;vec3 p=position;
   vec4 wp=instanceMatrix*vec4(p,1.);wp.x+=sway*h*h;wp.z+=sway*.6*h*h;wp.y+=h*bass*.25;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
  fragmentShader:`uniform float hue,bass;varying float vH;varying vec3 vW;vec3 h2r(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
   void main(){vec3 c=mix(vec3(.08,.16,.14),h2r(fract(hue+.35+length(vW.xz)*.004))*(.42+bass*.4),pow(vH,1.4));gl_FragColor=vec4(c,1.);}`});
 GD.grass=new THREE.InstancedMesh(bl,GD.grassMat,NG);GD.grass.frustumCulled=false;const D=new THREE.Object3D();
 for(let i=0;i<NG;i++){let x,z;do{const a=Math.random()*6.28,r=7.6+Math.sqrt(Math.random())*64;x=Math.cos(a)*r;z=Math.sin(a)*r}while(false);D.position.set(x,.2,z);D.rotation.set(0,Math.random()*6.28,0);const s=.25+Math.random()*.55;D.scale.set(.8+Math.random()*.6,s,1);D.updateMatrix();GD.grass.setMatrixAt(i,D.matrix)}g.add(GD.grass);
 /* fireflies: soft points that swirl and flash on the highs */
 const NF=[600,1400,2400][q];const fp=new Float32Array(NF*3),fs=new Float32Array(NF);for(let i=0;i<NF;i++){const a=Math.random()*6.28,r=3+Math.random()*66;fp[i*3]=Math.cos(a)*r;fp[i*3+1]=.5+Math.random()*9;fp[i*3+2]=Math.sin(a)*r;fs[i]=Math.random()*6.28}
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(fp,3));fg.setAttribute('seed',new THREE.BufferAttribute(fs,1));
 GD.ffMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,uniforms:{t:{value:0},hi:{value:0},hue:{value:0},px:{value:renderer.getPixelRatio()}},
  vertexShader:`attribute float seed;uniform float t,hi,px;varying float vS;varying float vA;void main(){vec3 p=position;p.x+=sin(t*.3+seed)*2.;p.z+=cos(t*.27+seed*1.3)*2.;p.y+=sin(t*.6+seed*2.)*.8;
   vec4 mv=modelViewMatrix*vec4(p,1.);vA=.25+.6*pow(max(0.,sin(t*2.+seed*7.)),3.)+hi*.4;vS=seed;gl_PointSize=min(14.,(2.2+hi*3.5)*px*(28./max(4.,-mv.z)));gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float hue;varying float vS;varying float vA;vec3 h2r(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,d);gl_FragColor=vec4(mix(vec3(1.,.95,.7),h2r(fract(hue+vS*.05)),.5)*a*vA,a*vA);}`});
 GD.ff=new THREE.Points(fg,GD.ffMat);GD.ff.frustumCulled=false;g.add(GD.ff);
 /* jellyfish drifting overhead: bells that pulse on the kick, trailing glow tentacles */
 GD.jelly=[];const bellG=new THREE.LatheGeometry([[0,1],[.6,.95],[1,.7],[1.15,.35],[1.05,.05],[.85,0]].map(([x,y])=>new THREE.Vector2(x,y)),28);
 for(let i=0;i<[4,7,9][q];i++){const jm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});const j=new THREE.Group();const bell=new THREE.Mesh(bellG,jm);j.add(bell);
  const tm=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,toneMapped:false});const tents=[];for(let k=0;k<8;k++){const pts=[];for(let s=0;s<14;s++)pts.push(new THREE.Vector3(0,0,0));const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),tm);j.add(ln);tents.push({ln,a:k/8*6.28})}
  const a=Math.random()*6.28,r=12+Math.random()*40;j.position.set(Math.cos(a)*r,9+Math.random()*10,Math.sin(a)*r);const s=1.2+Math.random()*1.8;j.scale.setScalar(s);g.add(j);GD.jelly.push({j,bell,jm,tm,tents,ph:Math.random()*6,hue:Math.random(),a,r,y:j.position.y})}}
function gardenFrame2(dt,bs,md,hi,hue){const t=GD.t;if(!GD.gmat)return;
 const U=GD.dome.material.uniforms;U.hi.value=hi;GD.gmat.uniforms.t.value=t;GD.gmat.uniforms.bass.value=bs;GD.gmat.uniforms.hue.value=hue;
 GD.pond.material.uniforms.t.value=t;GD.pond.material.uniforms.bass.value=bs;GD.pond.material.uniforms.hue.value=hue;
 GD.grassMat.uniforms.t.value=t;GD.grassMat.uniforms.bass.value=bs;GD.grassMat.uniforms.hue.value=hue;GD.grassMat.uniforms.md.value=md;
 GD.ffMat.uniforms.t.value=t;GD.ffMat.uniforms.hi.value=hi;GD.ffMat.uniforms.hue.value=hue;
 const D=new THREE.Object3D(),col=new THREE.Color();GD.lp.forEach((l,i)=>{D.position.set(l.x+Math.sin(t*.2+l.ph)*.3,.26,l.z+Math.cos(t*.17+l.ph)*.3);D.rotation.set(0,t*.05+l.ph,0);D.scale.setScalar(l.s*(1+bs*.15));D.updateMatrix();GD.lily.setMatrixAt(i,D.matrix);col.setHSL((hue+.3+i*.03)%1,.8,.3+bs*.3);GD.lily.setColorAt(i,col)});GD.lily.instanceMatrix.needsUpdate=true;if(GD.lily.instanceColor)GD.lily.instanceColor.needsUpdate=true;
 GD.jelly.forEach((J,i)=>{const pulse=Math.pow(Math.max(0,Math.sin(t*1.8+J.ph)),2)*.5+bs*.6;J.a+=dt*.02*(i%2?1:-1);J.j.position.set(Math.cos(J.a)*J.r,J.y+Math.sin(t*.4+J.ph)*1.5+pulse*.4,Math.sin(J.a)*J.r);J.bell.scale.set(1-pulse*.18,1+pulse*.2,1-pulse*.18);
  J.jm.color.setHSL((J.hue+hue)%1,.9,.55);J.jm.opacity=.22+pulse*.3;J.tm.color.setHSL((J.hue+hue+.1)%1,.9,.6);
  J.tents.forEach(T=>{const P_=T.ln.geometry.attributes.position;for(let s=0;s<14;s++){const k=s/13;P_.setXYZ(s,Math.cos(T.a)*.75*(1-k*.4)+Math.sin(t*1.5+s*.5+T.a)*.25*k,-k*4.5,Math.sin(T.a)*.75*(1-k*.4)+Math.cos(t*1.3+s*.5+T.a)*.25*k)}P_.needsUpdate=true})})}
/* read the music. Made-in-game stations are analysed live; anything else gets a slow built-in groove */
function gardenBands(dt){const an=GD.an,st=RS.st;let b=0,m=0,h=0,live=false;
 if(an&&st&&st.kind==='gen'){an.getByteFrequencyData(GD.buf);const B=GD.buf,avg=(a,z)=>{let s=0;for(let i=a;i<z;i++)s+=B[i];return s/(z-a)/255};b=avg(1,4);m=avg(4,40);h=avg(40,140);live=b+m+h>.02}
 if(!live){const bp=GD.t*(96/60),ph=bp%1;b=Math.pow(1-ph,4)*.85+.1;m=.35+.25*Math.sin(GD.t*.7);h=.25+.25*Math.sin(GD.t*3.1)*Math.sin(GD.t*.9)}
 const k=Math.min(1,dt*10);GD.b[0]+=(b-GD.b[0])*k;GD.b[1]+=(m-GD.b[1])*Math.min(1,dt*4);GD.b[2]+=(h-GD.b[2])*k;GD.avg+=(GD.b[0]-GD.avg)*Math.min(1,dt*.8);GD.live=live;
 if(GD.b[0]>GD.avg*1.25+.08&&GD.t-GD.last>.28){GD.last=GD.t;const r=GD.rings.find(x=>x.life<=0)||GD.rings[0];r.r=7;r.life=1;r.hue=(GD.t*.05+Math.random()*.2)%1}}
function gardenFrame(dt){if(!GD.on||!GD.grp)return;GD.t+=dt;gardenBands(dt);const [bs,md,hi]=GD.b,t=GD.t,hue=(t*.02+md*.25)%1,D=new THREE.Object3D(),col=new THREE.Color();
 GD.dome.material.uniforms.t.value=t;GD.dome.material.uniforms.bass.value=bs;GD.dome.material.uniforms.hue.value=hue;gardenFrame2(dt,bs,md,hi,hue);
 GD.light.intensity=40+bs*260;GD.light.color.setHSL(hue,.9,.6);
 GD.rings.forEach(r=>{if(r.life<=0){r.m.material.opacity=0;return}r.r+=dt*(22+bs*18);r.life-=dt*.55;r.m.scale.setScalar(r.r);r.m.material.opacity=Math.max(0,r.life)*.55;r.m.material.color.setHSL(r.hue,.9,.6)});
 GD.fl.forEach((f,i)=>{const wave=Math.sin(t*2.2-f.r*.18+f.ph*.2);const pump=1+bs*.55*(.6+.4*wave),sway=Math.sin(t*.8+f.ph)*.12*(1+md);
  D.position.set(f.x,.2,f.z);D.rotation.set(sway,0,sway*.6);D.scale.set(1,f.h*(1+bs*.12*wave),1);D.updateMatrix();GD.stems.setMatrixAt(i,D.matrix);
  const top=f.h*(1+bs*.12*wave);D.position.set(f.x+Math.sin(sway)*top*.5,.2+top,f.z+Math.sin(sway*.6)*top*.5);D.rotation.set(sway,t*(.2+md*.6)+f.ph,sway*.6);D.scale.setScalar(f.s*pump);D.updateMatrix();GD.blooms.setMatrixAt(i,D.matrix);
  D.scale.setScalar(f.s*(1+hi*.8));D.position.y+=.18*f.s;D.updateMatrix();GD.cores.setMatrixAt(i,D.matrix);
  col.setHSL((f.hue+hue+wave*.05)%1,.95,.45+bs*.2*Math.max(0,wave));GD.blooms.setColorAt(i,col)});
 GD.stems.instanceMatrix.needsUpdate=GD.blooms.instanceMatrix.needsUpdate=GD.cores.instanceMatrix.needsUpdate=true;if(GD.blooms.instanceColor)GD.blooms.instanceColor.needsUpdate=true;
 GD.mu.forEach((m,i)=>{const p=1+bs*.4*Math.max(0,Math.sin(t*3+m.ph));D.rotation.set(0,0,0);D.position.set(m.x,.2,m.z);D.scale.set(m.s,m.h,m.s);D.updateMatrix();GD.mst.setMatrixAt(i,D.matrix);
  D.position.set(m.x,.2+m.h*m.s*.95,m.z);D.scale.set(m.s*1.6*p,m.s*.9*p,m.s*1.6*p);D.updateMatrix();GD.caps.setMatrixAt(i,D.matrix);col.setHSL((m.hue+hue*.5)%1,.9,.32+bs*.18);GD.caps.setColorAt(i,col)});
 GD.mst.instanceMatrix.needsUpdate=GD.caps.instanceMatrix.needsUpdate=true;if(GD.caps.instanceColor)GD.caps.instanceColor.needsUpdate=true;
 GD.trees.forEach((tr,i)=>{tr.tr.rotation.y=t*(.15+md*.4)*(i%2?1:-1);tr.tm.emissive.setHSL((hue+i*.1)%1,.9,.5);tr.tm.emissiveIntensity=.3+bs*1.4;tr.orb.scale.setScalar(1+bs*.7);tr.orb.material.color.setHSL((hue+i*.1+.5)%1,.9,.6);tr.orb.position.y=14.6+Math.sin(t+i)*.6});
 GD.ob.forEach((o,i)=>{const y=o.y+Math.sin(t*o.sp+o.ph)*1.5;D.position.set(o.x+Math.sin(t*.3+o.ph)*2,y,o.z+Math.cos(t*.25+o.ph)*2);D.scale.setScalar(.6+hi*2.4*Math.max(0,Math.sin(t*6+o.ph)));D.updateMatrix();GD.orbs.setMatrixAt(i,D.matrix);col.setHSL((o.hue+hue)%1,1,.6);GD.orbs.setColorAt(i,col)});
 GD.orbs.instanceMatrix.needsUpdate=true;if(GD.orbs.instanceColor)GD.orbs.instanceColor.needsUpdate=true;
 SKY.visible=CLOUDS.visible=false;sun.intensity*=.12;hemi.intensity*=.3;scene.fog.color.setHSL((hue+.7)%1,.5,.06);
 if(GD.drift){const a=t*.045,R=22+Math.sin(t*.07)*10,cx=GC[0]+Math.cos(a)*R,cz=GC[1]+Math.sin(a)*R,cy=6+Math.sin(t*.11)*2.5+bs*.5;
  camera.position.set(cx,cy,cz);camera.lookAt(GC[0]+Math.cos(a+.9)*8,2+Math.sin(t*.13)*1.5,GC[1]+Math.sin(a+.9)*8);PLAYER.g.visible=false}else PLAYER.g.visible=true}
function genIndex(id){return stations().findIndex(s=>s.kind==='gen'&&(!id||s.id===id))}
function enterGarden(){if(!W||!G)return;if(W.p.inTruck){toast('Park and get out of the truck first.');return}if(W.phase!=='free'){toast('The gardens open on your days off. Finish the show first.');return}if(W.p.carry){toast('Put down what you are carrying first.');return}
 togglePhone(false);audioInit();fadeTo('The Gardens',()=>{buildGarden();GD.back={x:W.p.x,z:W.p.z,yaw:W.p.yaw,ear:RADIO.ear,i:RADIO.i};W.phase='garden';GD.on=true;GD.grp.visible=true;W.p.x=GC[0];W.p.z=GC[1]+12;W.p.yaw=Math.PI;CAM.yaw=0;CAM.pitch=.32;W.camDist=0;
  RADIO.ear=true;const cur=stations()[RADIO.i];if(!cur||cur.kind!=='gen'){const gi=genIndex('grn');if(gi>=0)radioSet(gi,true);toast('Tuned to The Green Room. The gardens dance to any made-in-game station.')}if(AC)radioBus();gardenAnalyser();setTasks();hud(true);banner('THE GARDENS')})}
function leaveGarden(){if(!GD.on)return;stopDrift();fadeTo('Back to the city',()=>{GD.on=false;GD.grp.visible=false;const b=GD.back||{x:144,z:146,yaw:0};W.p.x=b.x;W.p.z=b.z;W.p.yaw=b.yaw;RADIO.ear=b.ear;if(b.i!=null&&b.i!==RADIO.i)radioSet(b.i,true);W.phase='free';PLAYER.g.visible=true;SKY.visible=CLOUDS.visible=true;setTasks();hud(true)})}
function startDrift(){if(!GD.on)return;GD.drift=true;document.body.classList.add('drift');toast('Drift mode. Tap or press any key to come back.');
 const off=e=>{if(!GD.drift)return;stopDrift();document.removeEventListener('pointerdown',off,true);document.removeEventListener('keydown',off,true);e.preventDefault&&e.preventDefault()};
 setTimeout(()=>{document.addEventListener('pointerdown',off,true);document.addEventListener('keydown',off,true)},400);OV={live:false,update(){}}}
function stopDrift(){if(!GD.drift)return;GD.drift=false;document.body.classList.remove('drift');OV=null;PLAYER.g.visible=true}
function gardenTasks(T){T.push({t:'Wander, or press A to drift (ambient mode)'});T.push({t:GD.live?'The garden is listening to your station':'Tune a made-in-game station to make it dance'});T.push({t:'Leave from the Gardens app on your phone'})}
function gardenPhone(back){const gens=stations().map((s,i)=>[s,i]).filter(([s])=>s.kind==='gen');
 return back+`<h3>The Gardens</h3><p class="small muted">A garden west of the city where the music moves everything. Bass pumps the flowers and rolls rings across the ground. Drift mode hides the screen and floats the camera through it.</p>`+
  (GD.on?`<div class="it"><button data-ph="gdrift" class="primary">Drift (ambient mode)</button></div><div class="it"><b>Station</b><span class="small muted">Made-in-game stations make the garden dance.</span><div style="display:flex;gap:6px;flex-wrap:wrap">${gens.map(([s,i])=>`<button data-ph="rst:${i}" style="${RADIO.i===i?'border-color:var(--accent)':''}">${esc(s.name)}</button>`).join('')}</div></div><div class="it"><button data-ph="gleave">Leave the gardens</button></div>`
  :`<div class="it"><button data-ph="genter" class="primary">Go to the gardens</button><span class="small muted">Open on your days off.</span></div>`)}

/* ================= ADV MEDIA CREW PACK =================
   The game is for everyone. ADV Media's own procedures and station SOPs are not in this file. They live in ADV Media's Firebase at /academyPack and load only
   for crew signed in with an approved ADV Media Teams account. */
const ADV_FB={apiKey:'AIzaSyDOf3aLq2gFJSr3ThRgeFLFu-VYc49ihW4',authDomain:'crowley-football.firebaseapp.com',databaseURL:'https://crowley-football-default-rtdb.firebaseio.com',projectId:'crowley-football'};
const ADV_GCID='56102489603-cam8dpnm79ktgm32adp5e3djoccd7hdr.apps.googleusercontent.com';
const ADV_ADMINS=['dustin12342986@gmail.com','aracely.valencia10@gmail.com'];
const ADV={state:'off',user:null,pack:null,msg:'',base:null};
let SOP_COURSES=[];
function advScript(src){return new Promise((ok,no)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('load '+src));document.head.appendChild(s)})}
async function advInit(){if(ADV.state!=='off'&&ADV.state!=='error')return;ADV.state='loading';advRender();
 try{const V='https://www.gstatic.com/firebasejs/10.12.2/';await advScript(V+'firebase-app-compat.js');await advScript(V+'firebase-auth-compat.js');await advScript(V+'firebase-database-compat.js');
  if(!firebase.apps.length)firebase.initializeApp(ADV_FB);
  firebase.auth().onAuthStateChanged(u=>{ADV.user=u;if(u)advCheck();else{ADV.state='signin';advRender()}})}
 catch(e){ADV.state='error';ADV.msg='Could not reach the ADV Media sign-in. Check your connection.';advRender()}}
async function advCheck(){ADV.state='checking';advRender();const db=firebase.database(),u=ADV.user;
 try{const ok=(await db.ref('approvedUsers/'+u.uid).once('value')).val()===true||ADV_ADMINS.includes(u.email);
  if(!ok){ADV.state='pending';advRender();return}
  const snap=await db.ref('academyPack').once('value');const pack=snap.val();
  if(!pack){ADV.state='nopack';advRender();return}
  advApply(pack);ADV.state='on';try{localStorage.setItem('sd_adv','1')}catch(e){}advRender();toast('ADV Media crew pack loaded.')}
 catch(e){ADV.state='pending';ADV.msg=e&&e.code==='PERMISSION_DENIED'?'Your account is not approved for the crew pack yet.':(e.message||'');advRender()}}
function advApply(pack){ADV.pack=pack;
 SOP_COURSES=(pack.courses||[]).map(c=>({...c,steps:(c.steps||[]).map(s=>({t:s.t,d:sopDraw(s.d.title,s.d.sub||'',s.d.rows||[],!!s.d.green)}))}));
 for(let i=COURSES.length-1;i>=0;i--)if(COURSES[i].track==='adv')COURSES.splice(i,1);COURSES.push(...SOP_COURSES);
 if(!ADV.base)ADV.base=JSON.parse(JSON.stringify(ROLE_CERTS));
 Object.keys(ADV.base).forEach(r=>ROLE_CERTS[r]=ADV.base[r].slice());Object.entries(pack.certs||{}).forEach(([r,l])=>ROLE_CERTS[r]=[...(ROLE_CERTS[r]||[]),...l])}
function advSignOut(){try{firebase.auth().signOut()}catch(e){}if(ADV.base)Object.keys(ADV.base).forEach(r=>ROLE_CERTS[r]=ADV.base[r].slice());for(let i=COURSES.length-1;i>=0;i--)if(COURSES[i].track==='adv')COURSES.splice(i,1);SOP_COURSES=[];ADV.pack=null;try{localStorage.removeItem('sd_adv')}catch(e){}ADV.state='signin';advRender()}
async function advGsi(){const box=$('#advgsi');if(!box)return;try{await advScript('https://accounts.google.com/gsi/client');google.accounts.id.initialize({client_id:ADV_GCID,callback:r=>{ADV.msg='Signing in…';advRender();firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(r.credential)).catch(e=>{ADV.msg=e.message;advRender()})}});google.accounts.id.renderButton(box,{theme:'filled_black',size:'large',text:'signin_with'})}catch(e){box.textContent='Google sign-in could not load here.'}}
async function advUpload(file){try{const j=JSON.parse(await file.text());if(!j.courses)throw new Error('That file is not a crew pack.');await firebase.database().ref('academyPack').set(j);toast('Crew pack published to ADV Media Firebase.');advCheck()}catch(e){toast('Upload failed: '+esc(e.message||''))}}
/* the card in the Academy app */
function advCard(){setTimeout(advWire,0);const s=ADV.state,adm=ADV.user&&ADV_ADMINS.includes(ADV.user.email);let body='';
 if(s==='off'||s==='error')body=`<span class="small muted">ADV Media employees and contractors: sign in with your ADV Media Teams account to unlock ADV procedures and station SOPs.</span>${ADV.msg?`<span class="small">${esc(ADV.msg)}</span>`:''}<button data-ph="advsign">ADV crew sign in</button>`;
 else if(s==='loading'||s==='checking')body='<span class="small muted">Checking your ADV Media account…</span>';
 else if(s==='signin')body=`<span class="small muted">Sign in with the Google account you use for ADV Media Teams.</span><div id="advgsi" style="min-height:44px"></div>${ADV.msg?`<span class="small">${esc(ADV.msg)}</span>`:''}`;
 else if(s==='pending')body=`<span class="small muted">Signed in as ${esc(ADV.user.email)}, but this account is not approved for ADV Media crew yet. Ask Aracely to approve you in ADV Media Teams.</span><button data-ph="advout">Sign out</button>`;
 else if(s==='nopack')body=`<span class="small muted">Signed in as ${esc(ADV.user.email)}. The crew pack has not been published yet.</span>${adm?`<label class="small">Admin: upload crew pack (.json) <input type="file" id="advfile" accept=".json,application/json"></label>`:''}<button data-ph="advout">Sign out</button>`;
 else if(s==='on')body=`<span class="small muted">Signed in as ${esc(ADV.user.email)}. ADV procedures and station SOPs are unlocked, and your promotions now include them.</span>${adm?`<label class="small">Admin: publish an updated pack (.json) <input type="file" id="advfile" accept=".json,application/json"></label>`:''}<button data-ph="advout">Sign out</button>`;
 return `<div class="it" id="advcard"><b>ADV Media crew</b>${body}</div>`}
function advRender(){const c=$('#advcard');if(c){c.outerHTML=advCard();advWire()}}
function advWire(){if(ADV.state==='signin')advGsi();const f=$('#advfile');if(f)f.onchange=()=>f.files[0]&&advUpload(f.files[0])}
/* returning crew: reconnect quietly */
try{if(localStorage.getItem('sd_adv')==='1')setTimeout(advInit,2500)}catch(e){}
window.__TR.applyPack=p=>{advApply(p);ADV.state='on';ADV.user={email:'test@x'};};

/* ================= PA SYSTEM: FLY A LINE ARRAY, TIME DELAYS, TUNE THE ROOM =================
   Generic gear with real behavior. The array model is a side section of the theater in meters:
   each box is a narrow source (about 7 degrees to -6 dB), levels fall 6 dB per doubling of distance,
   and the balcony slab shadows the seats under it. */
const PAR={floorX:[2,22],balcX:[17,30],balcEar:[5.5,8.5],slab:[4.5,5],box:.35,boxLb:128,bumperLb:90};
const PA={cfg:{H:9,tilt:0,splays:Array(9).fill(2)},delayMs:0,eq:null};
function paSeats(){const s=[];for(let x=2;x<=22;x++)s.push({x,y:1.2,zone:x>=16?'under':'floor'});for(let x=17;x<=30;x++)s.push({x,y:5.5+(x-17)/13*3,zone:'balc'});return s}
function paSpl(cfg,p,withDelay){const {H,tilt,splays}=cfg;let e=0,ang=-tilt;const n=splays.length+1;
 for(let i=0;i<n;i++){if(i>0)ang-=splays[i-1];const by=H-(i+.5)*PAR.box,dx=p.x,dy=p.y-by,d=Math.hypot(dx,dy),th=Math.atan2(dy,dx)*180/Math.PI,da=th-ang;
  let g=Math.abs(da)<35?-6*(da/7)**2:-60;g=Math.max(g,-30);let sh=0;if(p.zone==='under'){const yAt=by+dy*(16/dx);if(yAt>PAR.slab[1]+.3)sh=-14}
  e+=Math.pow(10,(120-20*Math.log10(Math.max(d,1))+g+sh)/10)}
 if(withDelay&&p.zone==='under'){const d=Math.hypot(p.x-16,p.y-4.2);e+=Math.pow(10,(111-20*Math.log10(Math.max(d,1)))/10)}
 return 10*Math.log10(e)}
function paEval(cfg){const S=paSeats().map(p=>({...p,db:paSpl(cfg,p)})),m=S.filter(p=>p.zone!=='under'),mx=Math.max(...m.map(p=>p.db)),mn=Math.min(...m.map(p=>p.db));
 const toRear=Math.atan2(8.5-(cfg.H-.17),30)*180/Math.PI;return {S,mx,mn,spread:mx-mn,spill:-cfg.tilt-toRear}}
function paArrayTool(s){const C=PA.cfg;
 const ui=()=>{const n=C.splays.length+1,w=C.splays.length;
  trPanel(`<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><b style="color:var(--accent)">Line array design · side view</b><span id="paSpread" style="font-weight:700"></span></div>
  <canvas id="pac" width="540" height="230" style="width:100%;height:auto;border-radius:8px;display:block;margin:6px 0;background:#14151a"></canvas>
  <div class="small" id="paFb" style="min-height:1.3em"></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin:6px 0" class="small">
   <span>Trim <button data-pa="H:-.5">−</button> <b id="paH"></b> <button data-pa="H:.5">+</button></span>
   <span>Top tilt <button data-pa="tilt:-1">−</button> <b id="paT"></b> <button data-pa="tilt:1">+</button></span>
   <span>Boxes <button data-pa="n:-1">−</button> <b id="paN"></b> <button data-pa="n:1">+</button></span></div>
  <div class="small muted">Splay between boxes, top to bottom (0° to 10°)</div>
  <div style="display:flex;gap:3px;flex-wrap:wrap;margin:4px 0 8px">${C.splays.map((v,i)=>`<span style="display:inline-flex;flex-direction:column;align-items:center"><button data-pa="s${i}:1" style="padding:0 8px">▲</button><b>${v}°</b><button data-pa="s${i}:-1" style="padding:0 8px">▼</button></span>`).join('')}</div>
  <button id="paLock" class="primary" style="width:100%">Lock in the design (${TOUCH?'A':'E'})</button>`);
  document.querySelectorAll('#trpanel [data-pa]').forEach(b=>b.onclick=()=>{const [k,d]=b.dataset.pa.split(':'),v=+d;
   if(k==='H')C.H=clamp(C.H+v,6,12);else if(k==='tilt')C.tilt=clamp(C.tilt+v,-4,10);else if(k==='n'){const n=clamp(C.splays.length+1+v,6,12);while(C.splays.length+1<n)C.splays.push(C.splays[C.splays.length-1]||2);while(C.splays.length+1>n)C.splays.pop();ui();return}
   else{const i=+k.slice(1);C.splays[i]=clamp(C.splays[i]+v,0,10);ui();return}draw()});
  $('#paLock').onclick=lock;draw()};
 const draw=()=>{const c=$('#pac');if(!c)return;const x=c.getContext('2d'),W_=540,H_=230,sx=v=>14+v/31*(W_-28),sy=v=>H_-14-v/13*(H_-28),r=paEval(C);
  x.fillStyle='#14151a';x.fillRect(0,0,W_,H_);x.strokeStyle='#3a3b42';x.lineWidth=1;x.beginPath();x.moveTo(sx(0),sy(0));x.lineTo(sx(31),sy(0));x.lineTo(sx(31),sy(12));x.lineTo(sx(0),sy(12));x.stroke();
  x.fillStyle='#2a2b31';x.fillRect(sx(16),sy(5),sx(31)-sx(16),sy(4.5)-sy(5));x.beginPath();x.moveTo(sx(16),sy(5));x.lineTo(sx(30),sy(8.1));x.lineTo(sx(31),sy(8.1));x.lineTo(sx(31),sy(5));x.closePath();x.fill();
  // rays
  let ang=-C.tilt;for(let i=0;i<C.splays.length+1;i++){if(i>0)ang-=C.splays[i-1];const by=C.H-(i+.5)*PAR.box,a=ang*Math.PI/180,L=34;x.strokeStyle=`hsla(${200+i*14},70%,60%,.45)`;x.beginPath();x.moveTo(sx(0),sy(by));x.lineTo(sx(L*Math.cos(a)),sy(by+L*Math.sin(a)));x.stroke();
   x.fillStyle='#d9d4c7';x.save();x.translate(sx(0),sy(by));x.rotate(-a);x.fillRect(-6,-3,12,6);x.restore()}
  x.fillStyle='#9b978f';x.fillRect(sx(0)-6,sy(C.H)-4,14,3);
  // seat levels as colored dots
  r.S.forEach(p=>{const rel=p.db-r.mx;x.fillStyle=p.zone==='under'?'#555':rel>-3?'#82ad8b':rel>-6?'#b9c46a':rel>-9?'#d9a04a':'#c8664a';x.beginPath();x.arc(sx(p.x),sy(p.y),3.2,0,7);x.fill()});
  x.fillStyle='#9b978f';x.font='11px system-ui';x.fillText('stage',sx(0)+4,sy(0)-4);x.fillText('balcony',sx(24),sy(8.6)-4);x.fillText('under balcony',sx(16.5),sy(1.2)+12);
  $('#paSpread').textContent=`Coverage spread ${r.spread.toFixed(1)} dB`;$('#paH').textContent=C.H.toFixed(1)+' m';$('#paT').textContent=C.tilt+'° down';$('#paN').textContent=(C.splays.length+1)+' boxes';
  const fb=r.spill>3?'The top box is aiming over the last row. That energy hits the back wall and ceiling.':r.spread>9?(r.S[0].db-r.mn>9?'Front rows are blasted and the back is starving. Tighten the top angles, open up the bottom.':'Coverage is uneven. Tight angles at the top throw far; wide angles at the bottom cover the front.'):'Even coverage. Front to back is within '+r.spread.toFixed(1)+' dB.';
  $('#paFb').textContent=fb+' Seats under the balcony stay gray: the slab shadows them.'};
 const lock=()=>{const r=paEval(C);if(r.spread<=9&&r.spill<=3){trOk(s,`Locked in at ${r.spread.toFixed(1)} dB spread. ${s.why}`)}else trMiss(r.spill>3?'Too much energy over the last row. Bring the top box down.':`Spread is ${r.spread.toFixed(1)} dB. Get it to 9 or less.`)};
 ui();OV={live:false,update(){if(!$('#pac')){OV=null;return}if(just('a'))lock();if(just('b')){trPanelOff();OV=null}}}}
/* graphic EQ against pink noise on an RTA */
const PA_BANDS=['31','63','125','250','500','1k','2k','4k','8k','16k'],PA_ROOM=[2,4,7,1,0,-1,4,1,-3,-5],PA_TARGET=[3,2,1,0,0,0,0,0,-1,-2];
function paEqTool(s){const eq=PA.eq||(PA.eq=Array(10).fill(0));
 const ui=()=>{trPanel(`<b style="color:var(--accent)">System EQ · pink noise on the RTA</b><div class="small muted" style="margin:4px 0">Pull the room response onto the target curve (the white line). Cut before you boost.</div>
  <canvas id="eqc" width="540" height="160" style="width:100%;height:auto;border-radius:8px;display:block;background:#14151a"></canvas><div class="small" id="eqFb" style="min-height:1.3em;margin:4px 0"></div>
  <div style="display:grid;grid-template-columns:repeat(10,1fr);gap:3px;text-align:center" class="small">${PA_BANDS.map((b,i)=>`<div><button data-eq="${i}:1" style="width:100%;padding:2px 0">▲</button><div><b>${eq[i]>0?'+':''}${eq[i]}</b></div><button data-eq="${i}:-1" style="width:100%;padding:2px 0">▼</button><div class="muted">${b}</div></div>`).join('')}</div>
  <button id="eqLock" class="primary" style="width:100%;margin-top:8px">Lock in the EQ (${TOUCH?'A':'E'})</button>`);
  document.querySelectorAll('#trpanel [data-eq]').forEach(b=>b.onclick=()=>{const [i,d]=b.dataset.eq.split(':').map(Number);eq[i]=clamp(eq[i]+d,-12,6);ui()});$('#eqLock').onclick=lock;draw()};
 const draw=()=>{const c=$('#eqc');if(!c)return;const x=c.getContext('2d'),W_=540,H_=160,bw=(W_-20)/10,y=v=>H_/2-v*6;x.fillStyle='#14151a';x.fillRect(0,0,W_,H_);x.strokeStyle='#2a2b31';[-6,0,6].forEach(v=>{x.beginPath();x.moveTo(10,y(v));x.lineTo(W_-10,y(v));x.stroke()});
  PA_BANDS.forEach((b,i)=>{const m=PA_ROOM[i]+eq[i]+(Math.random()-.5)*.8,ok=Math.abs(PA_ROOM[i]+eq[i]-PA_TARGET[i])<=2;x.fillStyle=ok?'#82ad8b':'#d9a04a';x.fillRect(12+i*bw,Math.min(y(m),y(-10)),bw-6,Math.abs(y(m)-y(-10)))});
  x.strokeStyle='#ecebe7';x.lineWidth=2;x.beginPath();PA_TARGET.forEach((t,i)=>{const px=12+i*bw+(bw-6)/2;i?x.lineTo(px,y(t)):x.moveTo(px,y(t))});x.stroke();x.lineWidth=1;
  const off=PA_BANDS.filter((b,i)=>Math.abs(PA_ROOM[i]+eq[i]-PA_TARGET[i])>2);$('#eqFb').textContent=off.length?'Still off: '+off.join(', ')+' Hz.':'Response matches the target.'+(eq.some(v=>v>3)?' Watch those big boosts.':'')};
 const lock=()=>{const off=PA_BANDS.filter((b,i)=>Math.abs(PA_ROOM[i]+eq[i]-PA_TARGET[i])>2);if(!off.length&&!eq.some(v=>v>6)){trOk(s,'The room is tuned. '+s.why)}else trMiss('Still off at '+off.join(', ')+' Hz.')};
 ui();OV={live:false,update(){if(!$('#eqc')){OV=null;return}if(W.f%4===0)draw();if(just('a'))lock();if(just('b')){trPanelOff();OV=null}}}}
/* delay time from the actual array the player flew */
function paDelayPre(s){const Hc=PA.cfg.H-(PA.cfg.splays.length+1)*PAR.box/2,seat={x:20,y:1.2},dm=Math.hypot(seat.x,seat.y-Hc),dd=Math.hypot(seat.x-16,seat.y-4.2),ms=(dm-dd)/343*1000;
 s.base=ms;s.q=`Seats under the balcony are ${dm.toFixed(1)} m from your main array and ${dd.toFixed(1)} m from the delay speaker. Sound travels about 343 m per second. Set the delay so the mains arrive first, then add a few milliseconds so the sound still seems to come from the stage.`;
 s.target=[Math.round(ms+3),Math.round(ms+15)];s.fb=v=>v<ms?'The delay speaker arrives before the mains. People will hear the sound coming from the balcony.':v>ms+20?'Too late. You will hear an echo.':v<ms+3?'Lined up, but add a few ms so the image stays on stage.':'Delay speaker lands just after the mains. The image stays on stage.';PA.delayMs=0}
/* walk the room with an SPL meter: readings come from the array the player flew */
function paWalkReads(){const r=paEval(PA.cfg),norm=102-r.mx,at=x=>{const p={x,y:1.2,zone:x>=16?'under':'floor'};return Math.round(paSpl(PA.cfg,p,true)+norm)};return [at(3),at(11),at(20)]}
/* 3D: truss, motors, the two hangs and the delays */
function paBuild3D(kind){if(!TR.grp)return;const M=GEAR.M;
 const truss=(x0,x1,y,z)=>{const g=new THREE.Group(),L=x1-x0,e=.15;[[-e,-e],[e,-e],[-e,e],[e,e]].forEach(([a,b])=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,L,6).rotateZ(Math.PI/2),M.alu);m.position.set((x0+x1)/2,y+a,z+b);g.add(m)});
  for(let x=x0;x<x1;x+=.5){[[-e,-e,e,-e],[-e,e,e,e]].forEach(([a,b,c,d])=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.62,4),M.alu);m.position.set(x+.25,y+(a+c)/2,z+(b+d)/2);m.rotation.z=.8;g.add(m)})}TR.grp.add(g)};
 if(kind==='arrays'){truss(118,170,11.6,415);const C=PA.cfg;
  [122.5,165.5].forEach(px=>{const g=new THREE.Group();g.position.set(px,11.1,415.3);TR.grp.add(g);
   const bump=new THREE.Mesh(new THREE.BoxGeometry(1.0,.08,.7),M.steel);g.add(bump);[[-.4],[.4]].forEach(([dx])=>{const ch=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.5,6),M.steel);ch.position.set(dx,.25,0);g.add(ch);const mo=new THREE.Mesh(new THREE.BoxGeometry(.25,.3,.25),M.blk);mo.position.set(dx,.5,0);g.add(mo)});
   let y=-.06,ang=C.tilt*Math.PI/180;const n=C.splays.length+1;for(let i=0;i<n;i++){if(i>0)ang+=C.splays[i-1]*Math.PI/180;const b=new THREE.Group();b.position.set(0,y-.17,Math.sin(ang)*.0);b.rotation.x=ang;
    const cab=new THREE.Mesh(roundedBox(.95,.32,.55,.03,2),M.plast);b.add(cab);const gr=new THREE.Mesh(new THREE.BoxGeometry(.9,.27,.01),M.grilleDk);gr.position.z=.28;b.add(gr);[-.47,.47].forEach(dx=>{const r=new THREE.Mesh(new THREE.BoxGeometry(.03,.3,.5),M.steel);r.position.set(dx,0,0);b.add(r)});
    g.add(b);y-=.35*Math.cos(ang*.5)}})}
 if(kind==='delays'){const sl=new THREE.Mesh(new THREE.BoxGeometry(56,.5,14),mc('#5b4b40',.85));sl.position.set(144,4.75,451);TR.grp.add(sl);const rail=new THREE.Mesh(new THREE.BoxGeometry(56,1,.12),mc('#3a2f28',.8));rail.position.set(144,5.5,444.1);TR.grp.add(rail);
  [130,158].forEach(px=>{const g=new THREE.Group();g.position.set(px,4.15,444.6);g.rotation.x=.25;TR.grp.add(g);const c=new THREE.Mesh(roundedBox(.45,.6,.38,.03,2),M.plast);g.add(c);const f=new THREE.Mesh(new THREE.BoxGeometry(.4,.55,.01),M.grilleDk);f.position.z=.2;g.add(f)})}}
TP.pa1=[144,426];TP.pa2=[144,436];TP.pa3=[144,446.5];TP.rig=[144,416];TPN.rig='the rigging points';
TRAIN_JOBS.push({id:'pa',n:'Fly and tune the PA',ic:'🔊',stat:'AUD',xp:70,blurb:'Rig a line array, design the angles, time the delays, tune the room.',
 intro:'Tonight is a full concert in the theater. Fly the left and right line arrays, time the under-balcony delays, and tune the room before soundcheck.',
 steps:[
 {k:'ask',at:'rig',l:'Plan the pickup',t:'Plan the array pickup with the rigger',q:'How does a line array get flown?',o:['Two chain motors on the bumper, rated above the load, with a secondary safety, and the rigger signs off','One motor in the middle of the bumper','Rope it from the catwalk','Stack it on the stage and tilt it up'],a:0,why:'Two motors let you set the tilt. Rated loads, safeties, and the rigger has the final say.'},
 {k:'dial',at:'rig',l:'Add up the weight',t:'Total weight per hang',title:'Weight per hang',q:'Each box weighs 128 lb and the bumper weighs 90 lb. You plan 10 boxes per side. What does each hang weigh?',min:0,max:2400,step:10,start:600,unit:' lb',target:[1370,1370],fb:v=>v===1370?'1,370 lb per side. Two 1-ton motors carry it with room to spare.':'Check it: 10 × 128 + 90.',why:'Know the weight before anything leaves the floor.'},
 {k:'tool',tool:'array',at:'rig',l:'Design the array',t:'Design the array angles for even coverage',why:'Tight angles at the top throw to the back. Wider angles at the bottom cover the front rows.',put:'arrays'},
 {k:'ask',at:'rig',l:'Fly it',t:'Fly the arrays',q:'The motors are about to bring the arrays to trim. Who is allowed under them?',o:['Nobody. Clear the area until they are at trim and the safeties are on','Only the audio crew','Anyone in a hard hat','The rigger only, standing under it'],a:0,why:'Nobody stands under a moving load. Clear it, fly it, safety it.'},
 {k:'dial',at:'pa3',l:'Time the delays',t:'Set the under-balcony delay time',title:'Delay time',q:'',pre:paDelayPre,min:0,max:120,step:.5,unit:' ms',target:[40,60],fb:v=>'',why:'Mains first, then the delay a few ms later. The audience hears it from the stage.',put:'delays'},
 {k:'tool',tool:'eq',at:'foh',l:'Tune the room',t:'Tune the room with pink noise and the system EQ',why:'Tune the system first. Then every input you mix sounds the same as it did in your headphones.'},
 {k:'walk',pts:['pa1','pa2','pa3'],pn:['Front row','Mid house','Under the balcony'],read:[0,0,0],unitTxt:'{v} dBA',l:'Take an SPL reading',t:'Walk the room with the SPL meter',done:'Walk test done.'},
 {k:'ask',at:'foh',l:'Read the room',t:'Check the readings',q:'Your readings should be within a few dB front to back. If the room is even, what is the last check before soundcheck?',o:['Play a reference track and listen from several seats','Turn it all up 6 dB','Unplug the delays','Nothing, it is done'],a:0,why:'Numbers get you close. Your ears finish it.'}]});
window.__TR.PA=PA;

/* ================= HANGOUTS: the coffee shop and the Sunrise Diner =================
   Walk in from the street. Order at the counter, sit and unwind, listen to the jukebox,
   and swap stories with crew in the diner booths after a late strike. */
const hgLook=(shirt)=>({skin:pick(SKINS),hair:pick(HAIRS),style:rnd(0,3),shirt:shirt||pick(['#5b7fa8','#7f9a7a','#b07a6a','#c9a865','#6b5b8a','#3d4a63','#a8a39a'])});
const HG={built:{},inside:null,col:[],back:null,cozy:false,t:0,lights:[],peeps:[],seen:{}};
const HANG={
 coffee:{name:'Grounded Coffee',o:[-240,440],door:[240,173.4],open:[6*60,22*60],
  menu:[['Drip coffee',3,35,0],['Latte',5,45,0],['Cold brew',5,50,0],['Breakfast taco',6,30,1],['Blueberry muffin',4,20,0]]},
 diner:{name:'Sunrise Diner',o:[-240,520],door:[336,173.4],open:[0,24*60],
  menu:[['Waffle plate',9,40,1],['Two eggs and bacon',8,35,1],['Hash browns',4,20,0],['Coffee, bottomless',2,25,0],['Pecan pie slice',5,20,0],['The crew special',12,60,1]]}};
const DINER_STORIES=[
 ['Rosa','First broadcast I ever worked, the director said ready two and I punched two. Live. Ten minutes early. Learn the difference between ready and take before anything else.'],
 ['Marcus','We lost all power at a graduation once. Whole stadium. The EIC had a UPS on the switcher and a battery on the camera, so the stream stayed up for four minutes on one shot. Always ask where the UPS is.'],
 ['Keisha','Best advice I ever got: label both ends. Every cable. Every time. Future you will thank you at eleven at night.'],
 ['Dev','Never walk under a moving load. I watched a motor slip once. Nobody was under it because the rigger cleared the area. That is why the rule exists.'],
 ['Tasha','If the talent mic sounds bad, check the pack before the console. Ninety percent of the time it is a dead battery or a bad lav cable.'],
 ['Big Lou','Rain sleeves live in every case, even in August. The one time you leave them home, the sky opens up.'],
 ['Rosa','Over under. Not elbow wraps. You can tell who came up right by how their cables come off the truck.'],
 ['Marcus','When something breaks on a show, say it on comms once, calm, with your position first. Then fix it. Panic on comms spreads faster than the problem.']];
const COFFEE_BOARD=['WANTED: weekend stagehands for a concert series. Call the labor coordinator.','Camera ops: the rental house has two new zoom lenses in. Ask for a demo.','Tip: arrive 15 minutes before call. On time is late.','Free class Saturday: coiling cable the right way. Bring a cable.','Lost: one Sharpie, silver. Belongs to every A2 ever.','Lighting crew needed for the holiday show at the performing arts center.'];
function hgMat(c,r=.7,m=0){return mc(c,r,m)}
function hgBox(g,w,h,d,x,y,z,mat,ry=0){const m=new THREE.Mesh(BOXU,typeof mat==='string'?hgMat(mat):mat);m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;g.add(m);return m}
function hgCyl(g,r1,r2,h,x,y,z,mat,seg=16){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),typeof mat==='string'?hgMat(mat):mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m}
function hgText(lines,w,h,bg,fg,font){return canvasTex(w,h,(c)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=fg;c.textBaseline='top';lines.forEach((l,i)=>{c.font=l[1]||font;c.fillText(l[0],l[2]||20,l[3]!=null?l[3]:20+i*Math.round(h/(lines.length+1)))})})}
function hgLight(g,x,y,z,col,int,dist){const l=new THREE.PointLight(col,int,dist,1.6);l.position.set(x,y,z);g.add(l);HG.lights.push(l);
 const cord=hgCyl(g,.008,.008,.9,x,y+.6,z,'#111');const shade=hgCyl(g,.05,.22,.22,x,y+.12,z,hgMat('#2a2420',.5,.4),20);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8),new THREE.MeshBasicMaterial({color:0xffe2a8,toneMapped:false}));bulb.position.set(x,y,z);g.add(bulb);return l}
function hgSit(g,x,y,z,yaw,look,extra){const P_=person(look||hgLook(),{keep:true,pants:pick(['#2b3140','#3a3026','#26272d','#4a4f5a'])});scene.remove(P_.g);g.add(P_.g);P_.g.position.set(x,y-.47,z);P_.g.rotation.y=yaw;
 P_.hipL.rotation.x=P_.hipR.rotation.x=-1.45;P_.kneeL.rotation.x=P_.kneeR.rotation.x=1.5;P_.shL.rotation.x=P_.shR.rotation.x=-.7;P_.elL.rotation.x=P_.elR.rotation.x=-.9;HG.peeps.push(P_);return P_}
function hgStand(g,x,z,yaw,look,opt={}){const P_=person(look||hgLook(),{keep:true,...opt});scene.remove(P_.g);g.add(P_.g);P_.g.position.set(x,.25,z);P_.g.rotation.y=yaw;HG.peeps.push(P_);return P_}
const HG_STREET=()=>HG.street||(HG.street=canvasTex(512,256,(c)=>{const gr=c.createLinearGradient(0,0,0,170);gr.addColorStop(0,'#9cc3e0');gr.addColorStop(1,'#e8eef2');c.fillStyle=gr;c.fillRect(0,0,512,256);for(let i=0;i<14;i++){const w=30+Math.random()*50,h=60+Math.random()*110,x=i*38-10;c.fillStyle=['#6b7280','#8a8f99','#a39a8e','#5d6470'][i%4];c.fillRect(x,170-h,w,h);c.fillStyle='rgba(255,236,190,.55)';for(let y=170-h+8;y<165;y+=14)for(let k=x+5;k<x+w-8;k+=12)if(Math.random()<.5)c.fillRect(k,y,6,7)}c.fillStyle='#55585e';c.fillRect(0,170,512,86);c.fillStyle='#e9e2c8';for(let x=0;x<512;x+=40)c.fillRect(x,212,22,4);c.fillStyle='#8a8f99';c.fillRect(0,166,512,8);[['#5b7fa8',60],['#b07a6a',260],['#d9d4c7',400]].forEach(([col,x])=>{c.fillStyle=col;c.beginPath();c.roundRect(x,190,70,24,6);c.fill();c.fillStyle='#111';c.beginPath();c.arc(x+14,214,7,0,7);c.arc(x+56,214,7,0,7);c.fill()})}));
function hgWindow(g,w,h,x,y,z,ry){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:HG_STREET(),color:0xffffff,toneMapped:false}));m.position.set(x,y,z);m.rotation.y=ry;g.add(m);(HG.wins=HG.wins||[]).push(m);
 [-1,1].forEach(s=>hgBox(g,.08,h+.1,.12,x+Math.cos(ry)*s*w/2,y,z-Math.sin(ry)*s*w/2,'#2a2a2e',ry));hgBox(g,w,.1,.16,x,y-h/2,z,'#2a2a2e',ry);hgBox(g,w,.08,.12,x,y+h/2,z,'#2a2a2e',ry);return m}
function hgRoom(g,O,W_,D,H,floorMat,wallCol,id){const [ox,oz]=O;
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(W_,D).rotateX(-Math.PI/2),floorMat);fl.position.set(ox,.27,oz);fl.receiveShadow=true;g.add(fl);
 const wm=hgMat(wallCol,.92);[[W_,H,.3,ox,H/2,oz-D/2],[.3,H,D,ox-W_/2,H/2,oz],[.3,H,D,ox+W_/2,H/2,oz]].forEach(([a,b,c,x,y,z])=>hgBox(g,a,b,c,x,y,z,wm));
 const glass=new THREE.MeshPhysicalMaterial({color:0xcfe0ea,transparent:true,opacity:.12,roughness:.05,metalness:0,depthWrite:false});
 [-1,1].forEach(sd=>{const cx=ox+sd*(W_/4+.5),w=W_/2-1;hgBox(g,w,.9,.3,cx,.72,oz+D/2,wm);const gp=new THREE.Mesh(new THREE.PlaneGeometry(w,H-1.2),glass);gp.position.set(cx,1.17+(H-1.2)/2,oz+D/2);g.add(gp);for(let k=0;k<=3;k++)hgBox(g,.08,H-1.2,.1,cx-w/2+k*w/3,1.17+(H-1.2)/2,oz+D/2,'#2a2a2e')});
 [-1,1].forEach(sd=>hgBox(g,.14,H,.14,ox+sd*1,H/2,oz+D/2,'#2a2a2e'));
 const roof=new THREE.Mesh(BOXG,hgMat('#2b2621',.9));roof.scale.set(W_+.6,.3,D+.6);roof.position.set(ox,H+.15,oz);g.add(roof);ROOFS.push({m:roof,x0:ox-W_/2,z0:oz-D/2,x1:ox+W_/2,z1:oz+D/2,hang:id});
 const add=(x0,z0,x1,z1)=>{const c={x0,z0,x1,z1};HG.col.push(c)};add(ox-W_/2-.3,oz-D/2-.3,ox+W_/2+.3,oz-D/2+.15);add(ox-W_/2-.3,oz-D/2,ox-W_/2+.15,oz+D/2);add(ox+W_/2-.15,oz-D/2,ox+W_/2+.3,oz+D/2);
 add(ox-W_/2,oz+D/2-.15,ox-1,oz+D/2+.3);add(ox+1,oz+D/2-.15,ox+W_/2,oz+D/2+.3)}
function buildCoffee(){const g=new THREE.Group(),[ox,oz]=HANG.coffee.o;scene.add(g);
 const wood=new THREE.MeshStandardMaterial({map:TX.wood,color:0x9a7650,roughness:.6});hgRoom(g,HANG.coffee.o,16,12,4.2,wood,'#d9cbb5','coffee');
 hgBox(g,16,4.2,.12,ox,2.1,oz-5.84,M.brick);
 // counter along the back, pastry case, espresso machine, grinder, register
 hgBox(g,7,1.05,.8,ox-2,.8,oz-3.6,'#5d4330');hgBox(g,7.2,.06,.95,ox-2,1.35,oz-3.6,hgMat('#cfc9bf',.3,.1));HG.col.push({x0:ox-5.6,z0:oz-4.1,x1:ox+1.6,z1:oz-3.1});
 const em=hgBox(g,.75,.5,.5,ox-3.6,1.63,oz-3.75,hgMat('#bfc3c9',.25,.9));hgBox(g,.6,.08,.12,ox-3.6,1.48,oz-3.48,'#222');[-.18,.18].forEach(d=>hgCyl(g,.04,.04,.1,ox-3.6+d,1.42,oz-3.45,hgMat('#d8dbe0',.2,1)));
 hgCyl(g,.08,.1,.35,ox-2.6,1.55,oz-3.8,'#1c1c1e');hgCyl(g,.1,.06,.14,ox-2.6,1.8,oz-3.8,hgMat('#3b3326',.3,.1));
 const pc=hgBox(g,1.8,.7,.6,ox,1.7,oz-3.55,new THREE.MeshPhysicalMaterial({color:0xffffff,transmission:.9,roughness:.05,transparent:true,opacity:.35}));
 const pl=new THREE.PointLight(0xffe0b0,.8,2.5);pl.position.set(ox,1.85,oz-3.55);g.add(pl);HG.lights.push(pl);
 for(let i=0;i<8;i++)hgCyl(g,.07,.08,.07,ox-.7+(i%4)*.45,1.45+Math.floor(i/4)*.28,oz-3.55,pick(['#b9864f','#7a4a2a','#d6b073','#5a3a22']),10);
 hgBox(g,.35,.25,.3,ox+1.2,1.5,oz-3.6,'#222');
 for(let i=0;i<5;i++)hgCyl(g,.045,.04,.1,ox-1.4+i*.11,1.43,oz-3.3,'#efeae0',10);
 // chalk menu board
 const menu=new THREE.Mesh(new THREE.PlaneGeometry(3.4,1.5),new THREE.MeshStandardMaterial({map:hgText([['GROUNDED COFFEE','bold 30px Georgia',20,14],['Drip  3   ·   Latte  5','24px Georgia',20,62],['Cold brew  5   ·   Muffin  4','24px Georgia',20,98],['Breakfast taco  6','24px Georgia',20,134],['Ask about the crew discount','italic 20px Georgia',20,176]],512,226,'#1e2420','#eeeae0'),roughness:.9}));menu.position.set(ox-2,3.05,oz-5.76);g.add(menu);
 // tables and chairs
 [[-4.5,1],[-1.5,1.5],[1.5,1],[4.5,1.6],[-4,3.6]].forEach(([dx,dz],i)=>{const x=ox+dx,z=oz+dz;hgCyl(g,.38,.38,.04,x,1.02,z,hgMat('#3b2a1e',.45));hgCyl(g,.04,.04,.75,x,.65,z,'#1d1d1f');hgCyl(g,.22,.25,.03,x,.28,z,'#1d1d1f');
  [[.62,0],[-.62,0]].forEach(([cx,cz])=>{hgBox(g,.42,.05,.42,x+cx,.72,z+cz,'#6b4a32');hgBox(g,.04,.42,.42,x+cx+(cx>0?.2:-.2),.95,z+cz,'#6b4a32');[[-.17,-.17],[.17,-.17],[-.17,.17],[.17,.17]].forEach(([a,b])=>hgCyl(g,.018,.018,.45,x+cx+a,.5,z+cz+b,'#1d1d1f',6))});
  HG.col.push({x0:x-.4,z0:z-.4,x1:x+.4,z1:z+.4});hgCyl(g,.05,.04,.1,x+.1,1.09,z,'#efeae0',10);
  if(i<3)hgSit(g,x+(i%2?.62:-.62),.72,z,i%2?-Math.PI/2:Math.PI/2)});
 hgBox(g,.32,.02,.22,ox-1.5+.05,1.05,oz+1.5,'#2b2d33');const lap=hgBox(g,.32,.2,.01,ox-1.5+.05,1.15,oz+1.4,'#2b2d33');
 // window bar
 hgWindow(g,4,2,ox-7.83,2.2,oz+2,Math.PI/2);hgBox(g,6,.06,.45,ox+4.5,1.05,oz+5.5,'#5d4330');[3,4,5,6].forEach(d=>{hgCyl(g,.2,.2,.05,ox+d+.1-1,.78,oz+5.05,'#2a2a2e');hgCyl(g,.03,.03,.5,ox+d+.1-1,.5,oz+5.05,'#888',6)});
 // plants, shelf, rug, board, door mat
 [[-7.2,-5.2],[7.2,-5.2],[7.2,3]].forEach(([dx,dz])=>{hgCyl(g,.25,.2,.45,ox+dx,.5,oz+dz,'#c9b79c');const lf=new THREE.Mesh(new THREE.SphereGeometry(.45,10,8),hgMat('#3f6b3a',.8));lf.position.set(ox+dx,1.1,oz+dz);lf.scale.y=1.3;g.add(lf)});
 hgBox(g,2.2,.05,.35,ox+4.5,2.2,oz-5.6,'#5d4330');for(let i=0;i<6;i++)hgBox(g,.22,.3,.12,ox+3.6+i*.35,2.38,oz-5.6,pick(['#8a6a4a','#c9a865','#3b3f4a','#6b2f2a']));
 const rug=new THREE.Mesh(new THREE.PlaneGeometry(4,2.6).rotateX(-Math.PI/2),hgMat('#7a4a3a',.95));rug.position.set(ox+1,.28,oz+1.2);g.add(rug);
 const board=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.1),new THREE.MeshStandardMaterial({map:canvasTex(256,176,(c)=>{c.fillStyle='#a07a52';c.fillRect(0,0,256,176);for(let i=0;i<7;i++){c.save();c.translate(20+(i%4)*58,18+Math.floor(i/4)*80);c.rotate((Math.random()-.5)*.2);c.fillStyle=pick(['#f4efe1','#fff3a8','#cfe3f0','#f6d4d4']);c.fillRect(0,0,48,62);c.fillStyle='#555';for(let k=0;k<5;k++)c.fillRect(6,10+k*9,30+Math.random()*8,2);c.fillStyle='#c33';c.beginPath();c.arc(24,4,3,0,7);c.fill();c.restore()}}),roughness:.9}));board.position.set(ox+7.83,1.9,oz+.5);board.rotation.y=-Math.PI/2;g.add(board);
 hgStand(g,ox-2,oz-4.6,0,hgLook('#3b2a1e'));
 [[-4,0],[0,-1],[4,0]].forEach(([dx,dz])=>hgLight(g,ox+dx,3.2,oz+dz,0xffc98a,12,9));
 HG.st=HG.st||{};HG.st.coffee={counter:[ox-2,oz-2.7],seat:[ox+4.5,oz+4.7],board:[ox+7,oz+.5],door:[ox,oz+5.4]};return g}
function buildDiner(){const g=new THREE.Group(),[ox,oz]=HANG.diner.o;scene.add(g);
 const chk=new THREE.MeshStandardMaterial({map:canvasTex(256,256,(c)=>{for(let y=0;y<8;y++)for(let x=0;x<8;x++){c.fillStyle=(x+y)%2?'#efebe3':'#1f2024';c.fillRect(x*32,y*32,32,32)}},true),roughness:.35});chk.map.repeat.set(5,4);
 hgRoom(g,HANG.diner.o,18,12,4,chk,'#e9dcc2','diner');
 hgBox(g,18,1.1,.1,ox,.85,oz-5.8,'#2f6f73');hgBox(g,.1,1.1,12,ox-8.9,.85,oz,'#2f6f73');
 // long counter with stools
 hgBox(g,10,1.0,.7,ox-1,.78,oz-2,'#c9c3b8');hgBox(g,10.2,.07,.9,ox-1,1.31,oz-2,hgMat('#d4d7db',.25,.6));hgBox(g,10,.12,.72,ox-1,.33,oz-1.98,hgMat('#b8bcc2',.3,.9));HG.col.push({x0:ox-6.1,z0:oz-2.45,x1:ox+4.1,z1:oz-1.55});
 const stools=[];for(let i=0;i<8;i++){const x=ox-5.4+i*1.25,z=oz-1.1;hgCyl(g,.2,.2,.09,x,.8,z,hgMat('#2f6f73',.45));hgCyl(g,.04,.04,.5,x,.52,z,hgMat('#d4d7db',.25,.9),8);hgCyl(g,.18,.2,.03,x,.28,z,hgMat('#d4d7db',.25,.9));stools.push(x)}
 [1,4,6].forEach(i=>hgSit(g,stools[i],.85,oz-1.0,Math.PI));
 // kitchen line: griddle, waffle irons, coffee station, pie case, menu boards
 hgBox(g,3,.95,.8,ox-3,.75,oz-5.1,hgMat('#b8bcc2',.3,.8));hgBox(g,2.6,.05,.65,ox-3,1.25,oz-5.1,hgMat('#222',.4,.6));for(let i=0;i<3;i++){hgBox(g,.35,.18,.35,ox-.9+i*.45,1.35,oz-5.1,hgMat('#3a3b3f',.35,.8))}
 hgBox(g,1.4,1.2,.6,ox+2.3,.85,oz-5.1,hgMat('#b8bcc2',.3,.8));[0,.45].forEach(d=>{hgCyl(g,.1,.09,.2,ox+2+d,1.55,oz-5.1,new THREE.MeshPhysicalMaterial({color:0x2a1a10,transmission:.3,roughness:.1}));});
 const pie=hgBox(g,1,.6,.5,ox+3.4,1.65,oz-2,new THREE.MeshPhysicalMaterial({color:0xffffff,transmission:.9,transparent:true,opacity:.35,roughness:.05}));for(let i=0;i<3;i++)hgCyl(g,.18,.18,.07,ox+3.4,1.42+i*.0+.0,oz-2,'#b4793b',18);
 const menu=new THREE.Mesh(new THREE.PlaneGeometry(6,1.3),new THREE.MeshBasicMaterial({map:hgText([['SUNRISE DINER · OPEN 24 HOURS','bold 34px Arial',24,10],['Waffle plate 9   ·   Eggs & bacon 8   ·   Hash browns 4','25px Arial',24,62],['Bottomless coffee 2   ·   Pecan pie 5   ·   Crew special 12','25px Arial',24,100]],1024,160,'#202226','#f3e7c7'),toneMapped:false}));menu.position.set(ox-1.5,3.2,oz-5.78);g.add(menu);
 // booths along the window wall
 for(let i=0;i<4;i++){const x=ox-6+i*3.8,z=oz+4.2;hgBox(g,1.4,.06,.8,x,1.0,z,hgMat('#e9e4da',.35));hgCyl(g,.05,.05,.7,x,.64,z,hgMat('#bbb',.3,.9),8);
  [-.85,.85].forEach(d=>{hgBox(g,1.5,.45,.55,x,.5,z+d,hgMat('#2f6f73',.45));hgBox(g,1.5,.8,.15,x,1.05,z+d+(d>0?.22:-.22),hgMat('#2f6f73',.45))});HG.col.push({x0:x-.8,z0:z-1.2,x1:x+.8,z1:z+1.2});
  if(i===2){HG.crewBooth=[x,z];hgSit(g,x-.3,.75,z-.82,0);hgSit(g,x+.35,.75,z+.82,Math.PI);hgSit(g,x+.35,.75,z-.82,0);for(let k=0;k<3;k++)hgCyl(g,.13,.13,.02,x-.4+k*.4,1.04,z,'#f2efe8',14)}
  if(i===0)hgSit(g,x,.75,z+.82,Math.PI)}
 hgWindow(g,6,1.6,ox-8.83,2.4,oz+1,Math.PI/2);
 const neon=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.6),new THREE.MeshBasicMaterial({map:hgText([['OPEN 24 HRS','bold 54px Arial',16,10]],400,92,'#000','#ff9a3c'),transparent:true,blending:THREE.AdditiveBlending,toneMapped:false}));neon.position.set(ox+5,2.6,oz+5.7);neon.rotation.y=Math.PI;g.add(neon);HG.neon=neon;
 // jukebox
 const jb=new THREE.Group();jb.position.set(ox+8.3,.27,oz-4.2);jb.rotation.y=-Math.PI/2;g.add(jb);hgBox(jb,1,1.3,.6,0,.65,0,'#5b2c1e');const arch=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.6,24,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2),new THREE.MeshBasicMaterial({color:0xffb75e,toneMapped:false}));arch.position.y=1.3;jb.add(arch);HG.jukeArch=arch;
 hgBox(jb,.7,.4,.02,0,.95,.31,new THREE.MeshBasicMaterial({color:0x8fd3ff,toneMapped:false}));HG.col.push({x0:ox+7.8,z0:oz-4.8,x1:ox+8.9,z1:oz-3.6});
 hgStand(g,ox-3,oz-4.4,Math.PI,hgLook('#f2efe8'));hgStand(g,ox+1.5,oz-3.2,0,hgLook('#2f6f73'));
 [[-6,0],[-2,1],[2,0],[6,1],[0,-3.5]].forEach(([dx,dz])=>hgLight(g,ox+dx,3,oz+dz,0xffd9a0,10,8));
 HG.st.diner={counter:[ox-1,oz-.5],booth:[HG.crewBooth[0],HG.crewBooth[1]-1.8],jukebox:[ox+7.3,oz-4.2],door:[ox,oz+5.4]};return g}
function hangEnter(id){const H=HANG[id];if(!W||!H)return;if(W.p.inTruck)return;const c=W.clock%1440;if(c<H.open[0]||c>H.open[1]){toast(H.name+' is closed right now.');return}
 fadeTo(H.name,()=>{HG.st=HG.st||{};if(!HG.built[id])HG.built[id]=id==='coffee'?buildCoffee():id==='pool'?buildPool():id==='academy'?buildAcademy():buildDiner();HG.built[id].visible=true;HG.col.forEach(c=>COL.push(c));
  HG.cam=null;HG.back={x:W.p.x,z:W.p.z,yaw:W.p.yaw,ear:RADIO.ear};HG.inside=id;W.inside=id;const d=HG.st[id].door;W.p.x=d[0];W.p.z=d[1]-.6;W.p.yaw=Math.PI;CAM.yaw=0;
  if(id==='diner'||id==='pool')RADIO.ear=true;HG.nextIssue=null;setTasks();hud(true);if(id==='academy'){setTimeout(()=>lifeSay({P:HG.instructor},orientLeft().length?'Welcome in. Grab the open desk up front.':'Hey, good to see you. Take a seat.'),900)}else toast(id==='diner'?'Smells like coffee and waffles. The crew booth is in the back.':id==='pool'?'Click of balls and a band checking in the corner. Table one is open.':'Warm in here. Order at the counter or grab a seat by the window.')})}
function hangLeave(){const id=HG.inside;if(!id)return;stopCozy();HG.seated=null;if(PL.on)plClose();hgIssueClear();fadeTo('Back outside',()=>{HG.built[id].visible=false;HG.col.forEach(c=>{const i=COL.indexOf(c);if(i>=0)COL.splice(i,1)});const b=HG.back;W.p.x=b.x;W.p.z=Math.max(b.z,HANG[id].door[1])+1.6;W.p.yaw=0;W.wiCD=3;RADIO.ear=b.ear;HG.inside=null;W.inside=null;setTasks();hud(true)})}
function hangPay(cost){const k=G.mode==='owner'?'cash':'money';if((G[k]||0)<cost){const day=Math.floor(W.clock/1440)+':'+(G.day||0);if(HG.comp!==day){HG.comp=day;toast('Short on cash? This one is on the house.');return true}toast('Not enough cash for that.');return false}G[k]-=cost;save();hud(true);return true}
function hangOrder(id){const H=HANG[id];say([{who:id==='diner'?'Server':id==='pool'?'Bartender':'Barista',text:id==='diner'?'What can I get you, hon?':id==='pool'?'What\'ll it be?':'Hey! What are we having?',ch:H.menu.map(([n,c,e,fed])=>({t:`${n} · $${c}`,fn:()=>{if(!hangPay(c))return;W.p.energy=Math.min(100,W.p.energy+e);if(fed){W.p.fed=Math.max(W.p.fed||0,900);}beep(660,.12);toast(`${n}. Energy +${e}${fed?'. Well fed: you tire out slower for a while.':''}`)}})).concat([{t:'Just looking',fn:()=>{}}])}])}
function hangStory(){const s=DINER_STORIES[(HG.si=(HG.si||0)+1)%DINER_STORIES.length];const first=!HG.seen[s[1]];HG.seen[s[1]]=1;say([{who:s[0]+' · crew booth',text:s[1]}],()=>{if(first){xp(5,'Crew stories');}})}
function hangBoard(){say([{who:'Corkboard',text:COFFEE_BOARD.slice().sort(()=>Math.random()-.5).slice(0,3).join('   •   ')}])}
function hangJuke(){const gens=stations().map((s,i)=>[s,i]).filter(([s])=>s.kind==='gen'||s.kind==='talk');const cur=gens.findIndex(([s,i])=>i===RADIO.i);const nx=gens[(cur+1)%gens.length];if(!nx)return;radioSet(nx[1]);beep(880,.08);toast('Jukebox: '+esc(nx[0].name))}
/* sit and unwind: the camera drifts around the room, half an hour passes */
function startCozy(){HG.cozy=true;HG.t=0;document.body.classList.add('drift');const tip=pick(['Coil it over under.','Label both ends.','On time is late.','Say your position first on comms.','Check the pack before the console.','Rain sleeves in every case.']);toast('Taking a breather. Tap to get up. Crew tip: '+tip);
 W.clock+=30;W.p.energy=Math.min(100,W.p.energy+15);const off=e=>{if(!HG.cozy)return;stopCozy();document.removeEventListener('pointerdown',off,true);document.removeEventListener('keydown',off,true)};setTimeout(()=>{document.addEventListener('pointerdown',off,true);document.addEventListener('keydown',off,true)},400);OV={live:false,update(){}}}
function stopCozy(){if(!HG.cozy)return;HG.cozy=false;document.body.classList.remove('drift');OV=null}
function hangFrame(dt){const id=HG.inside;if(!id)return;HG.t+=dt;const night=W.clock%1440<6*60||W.clock%1440>19.5*60;
 sun.intensity*=.25;hemi.intensity*=.55;(HG.wins||[]).forEach(w=>w.material.color.setHex(night?0x27324a:0xffffff));
 if(HG.poolNeon)HG.poolNeon.material.opacity=.8+.2*Math.sin(HG.t*7)*Math.sin(HG.t*.9);hgIssueTick(dt);
 if(HG.jukeArch)HG.jukeArch.material.color.setHSL((HG.t*.05)%1,.8,.6);if(HG.neon)HG.neon.material.opacity=.85+.15*Math.sin(HG.t*9)*Math.sin(HG.t*1.3);
 HG.peeps.forEach((p,i)=>{p.shL.rotation.z=Math.sin(HG.t*1.2+i)*.06;p.g.rotation.y+=Math.sin(HG.t*.5+i)*.0006});
 if(PL.on){plFrame(dt);return}
 if(id==='academy'){if(HG.acadMk){HG.acadMk.visible=!HG.seated;HG.acadMk.rotation.y+=dt;HG.acadMk.scale.setScalar(1+.12*Math.sin(HG.t*4))}if(HG.instructor){HG.instructor.shR.rotation.x=-.4+Math.sin(HG.t*1.7)*.35;HG.instructor.g.rotation.y=Math.sin(HG.t*.3)*.5}if(acadFrame(dt))return}
 if(!HG.cozy){const [ox,oz]=HANG[id].o,p=W.p,tx=p.x*.75+ox*.25,tz=Math.min(p.z,oz+3);HG.cam=HG.cam||[tx,tz];HG.cam[0]+=(tx-HG.cam[0])*Math.min(1,dt*3);HG.cam[1]+=(tz-HG.cam[1])*Math.min(1,dt*3);camera.position.set(HG.cam[0],6.8,HG.cam[1]+8.2);camera.lookAt(HG.cam[0],1.1,HG.cam[1]-.6)}
 if(HG.cozy){const [ox,oz]=HANG[id].o,a=HG.t*.06;camera.position.set(ox+Math.cos(a)*5,2.4+Math.sin(HG.t*.2)*.3,oz+Math.sin(a)*3.5);camera.lookAt(ox+Math.cos(a+1.6)*2,1.2,oz+Math.sin(a+1.6)*1.5);PLAYER.g.visible=false}else if(PLAYER)PLAYER.g.visible=true}
function hangAction(){const id=HG.inside,S=HG.st[id],p=W.p,near=(q,r=1.6)=>q&&Math.hypot(q[0]-p.x,q[1]-p.z)<r;
 if(near(S.door,1.3))return {l:'Head back outside',fn:hangLeave};
 if(id==='academy'){if(HG.seated)return null;if(near(S.seat,1.3))return {l:'Sit down at your desk',fn:acadSit};if(near(S.teacher,1.8))return {l:'Talk to the instructor',fn:()=>say([{who:'Instructor',text:orientLeft().length?`Orientation first: ${orientLeft().map(certName).join(' and ')}. Your desk is front row, center.`:'Everything you learn here is what keeps people safe on a show. Pick any class from your desk.'}])};return null}
 if(HG.issue&&!HG.issue.helping&&near(HG.issue.spot,1.9))return {l:'Help: '+HG.issue.def.t,fn:hgIssueHelp};
 if(id==='pool'&&near(S.table,1.7))return {l:'Play 8-ball with Lou',fn:plOpen};
 if(near(S.counter,2))return {l:id==='diner'?'Order at the counter':'Order at the counter',fn:()=>hangOrder(id)};
 if(id==='coffee'&&near(S.seat,1.8))return {l:'Sit by the window and unwind',fn:startCozy};
 if(id==='coffee'&&near(S.board,1.6))return {l:'Read the corkboard',fn:hangBoard};
 if(id==='diner'&&near(S.booth,1.8))return {l:'Slide into the crew booth',fn:hangStory};
 if(id==='diner'&&near(S.jukebox,1.6))return {l:'Play the jukebox',fn:hangJuke};
 return null}
function hangTasks(T){const id=HG.inside,H=HANG[id];T.push({t:H.name});if(id==='academy'){const left=orientLeft();left.forEach(c=>T.push({t:'Required: '+certName(c)}));T.push({t:'Sit at your desk to start a class'});T.push({t:'Leave through the front door'});return}T.push({t:'Order at the counter'});
 if(id==='coffee'){T.push({t:'Sit by the window to unwind'});T.push({t:'Read the corkboard'})}else if(id==='pool'){T.push({t:'Play 8-ball on table one'})}else{T.push({t:'Swap stories in the crew booth'});T.push({t:'Play the jukebox'})}
 if(HG.issue)T.push({t:'Optional: help with '+HG.issue.def.t.toLowerCase()});
 T.push({t:'Leave through the front door'})}

/* ================= PINE STREET BILLIARDS: a pool hall with a real 8-ball table ================= */
HANG.pool={name:'Pine Street Billiards',o:[-240,610],door:[336,269.4],open:[11*60,1440],
 menu:[['Fountain soda',2,15,0],['Basket of wings',9,35,1],['Loaded nachos',7,30,1],['Coffee',2,25,0],['Pretzel bites',5,20,0]]};
function buildPool(){const g=new THREE.Group(),[ox,oz]=HANG.pool.o;scene.add(g);
 const fl=new THREE.MeshStandardMaterial({map:TX.wood,color:0x5a3e2a,roughness:.55});hgRoom(g,HANG.pool.o,20,14,4.2,fl,'#3b302b','pool');
 hgBox(g,20,1.2,.1,ox,.87,oz-6.8,'#5b2a22');hgBox(g,.1,1.2,14,ox-9.9,.87,oz,'#5b2a22');hgBox(g,.1,1.2,14,ox+9.9,.87,oz,'#5b2a22');
 const felt=hgMat('#1f6b4a',.85),rail=hgMat('#4a2a18',.45,.05);
 const table=(tx,tz)=>{const t=new THREE.Group();t.position.set(tx,.27,tz);g.add(t);hgBox(t,2.24,.05,1.12,0,.78,0,felt);
  [[0,.6,2.5,.12],[0,-.6,2.5,.12]].forEach(([x,z,w,d])=>hgBox(t,w,.1,d,x,.81,z,rail));[[1.18,0],[-1.18,0]].forEach(([x])=>hgBox(t,.12,.1,1.32,x,.81,0,rail));
  hgBox(t,2.3,.28,1.2,0,.6,0,rail);[[-1,-.45],[1,-.45],[-1,.45],[1,.45]].forEach(([x,z])=>hgBox(t,.16,.5,.16,x,.25,z,rail));
  [[-1.12,-.56],[0,-.58],[1.12,-.56],[-1.12,.56],[0,.58],[1.12,.56]].forEach(([x,z])=>{const pk=new THREE.Mesh(new THREE.CircleGeometry(.06,16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x050505}));pk.position.set(x,.811,z);t.add(pk)});
  [-.56,0,.56].forEach(x=>[-.6,.6].forEach(z=>hgBox(t,.03,.005,.03,x,.866,z,'#e8e1cc')));
  const sh=hgBox(t,1.6,.18,.4,0,2.55,0,hgMat('#244d3a',.5,.2));const L=new THREE.PointLight(0xfff0cf,10,4.5,1.6);L.position.set(0,2.35,0);t.add(L);HG.lights.push(L);
  HG.col.push({x0:tx-1.35,z0:tz-.75,x1:tx+1.35,z1:tz+.75});return t};
 PL.table=table(ox-3.8,oz-.6);table(ox+3.8,oz-.6);
 // rack on the decor table
 const t2=[ox+3.8,oz-.6];for(let i=0;i<15;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.0286,14,10),new THREE.MeshStandardMaterial({map:plBallTex(i+1),roughness:.25}));const row=Math.floor((Math.sqrt(8*i+1)-1)/2),k=i-row*(row+1)/2;b.position.set(t2[0]+.5+row*.05,.27+.8+.0286,t2[1]+(k-row/2)*.058);g.add(b)}
 // bar
 hgBox(g,7,1.05,.8,ox+5.5,.8,oz-5.3,'#3d2418');hgBox(g,7.2,.06,.95,ox+5.5,1.35,oz-5.3,hgMat('#6b4228',.35,.1));HG.col.push({x0:ox+1.9,z0:oz-5.8,x1:ox+9.1,z1:oz-4.8});
 for(let i=0;i<9;i++)hgCyl(g,.05,.05,.3,ox+3+i*.6,1.95,oz-6.55,pick(['#4a6b2f','#7a3b1e','#c9a865','#2f4a6b']),8);hgBox(g,6,.05,.3,ox+5.5,1.78,oz-6.6,'#3d2418');
 for(let i=0;i<5;i++){const x=ox+3+i*1.2;hgCyl(g,.19,.19,.08,x,.8,oz-4.5,hgMat('#7a2a22',.5));hgCyl(g,.035,.035,.5,x,.52,oz-4.5,'#888',8)}
 hgSit(g,ox+4.2,.85,oz-4.4,Math.PI);hgSit(g,ox+6.6,.85,oz-4.4,Math.PI);hgStand(g,ox+5.5,oz-6.1,0,hgLook('#1d1d1f'));
 // the little stage: two speakers on sticks, a mic, a mixer and the big TV
 hgBox(g,4.4,.3,3,ox-7.6,.42,oz-5.1,'#26272d');HG.col.push({x0:ox-9.9,z0:oz-6.7,x1:ox-5.4,z1:oz-3.6});
 [-9,-6.2].forEach(dx=>{hgCyl(g,.02,.02,1.5,ox+dx,1.3,oz-4,'#222',6);hgBox(g,.45,.7,.4,ox+dx,2.3,oz-4,'#1a1a1c');hgCyl(g,.14,.14,.02,ox+dx,2.2,oz-3.79,'#333',16)});
 hgCyl(g,.012,.012,1.4,ox-7.6,1.27,oz-4.6,'#222',6);hgCyl(g,.03,.02,.16,ox-7.6,2,oz-4.6,'#444',8);hgBox(g,.6,.08,.4,ox-8.6,1.0,oz-5.8,'#2b2d33');
 const tv=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.5),new THREE.MeshBasicMaterial({map:hgText([['FIGHT NIGHT · LIVE','bold 44px Arial',30,40],['Main card starts 9 PM','30px Arial',30,120]],512,290,'#13233d','#e9eef5'),toneMapped:false}));tv.position.set(ox,2.9,oz-6.72);g.add(tv);HG.poolTV=tv;
 const neon=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.7),new THREE.MeshBasicMaterial({map:hgText([['BILLIARDS','bold 70px Arial',20,6]],460,94,'#000','#5fd3ff'),transparent:true,blending:THREE.AdditiveBlending,toneMapped:false}));neon.position.set(ox+5.5,3.3,oz-6.72);g.add(neon);HG.poolNeon=neon;
 const dart=new THREE.Mesh(new THREE.CircleGeometry(.23,24),new THREE.MeshStandardMaterial({map:canvasTex(128,128,c=>{[['#111',64],['#c33',56],['#eee',48],['#111',30],['#2a7a3a',10],['#c33',5]].forEach(([col,r])=>{c.fillStyle=col;c.beginPath();c.arc(64,64,r,0,7);c.fill()})})}));dart.position.set(ox+9.83,1.75,oz+3);dart.rotation.y=-Math.PI/2;g.add(dart);
 hgStand(g,ox+3.2,oz+.7,-2.6,hgLook('#2f4a6b'));hgStand(g,ox+4.8,oz+.9,2.8,hgLook('#6b2f2a'));hgStand(g,ox-.4,oz+3,-2.4,hgLook('#3a3a3a'));
 [[-6,-.6],[0,2],[6,2],[-6,4]].forEach(([dx,dz])=>hgLight(g,ox+dx,3.3,oz+dz,0xffb46a,5,7));
 HG.st.pool={counter:[ox+5.5,oz-4],table:[ox-3.8,oz+.55],stage:[ox-7.6,oz-3.2],tv:[ox,oz-5.6],door:[ox,oz+6.4]};return g}

/* ---------- the table: real ball physics in table space (x along the length, y across) ---------- */
const PL={on:false,L:2.24,Wd:1.12,r:.0286,balls:[],aim:0,pow:.55,turn:'you',grp:{you:null,cpu:null},phase:'aim',wins:0,losses:0};
const PL_COL=['#f4f1e6','#e8b923','#1f4fb0','#c8312b','#5b2d86','#e46a1f','#1d6b3a','#7a1f1f','#111111','#e8b923','#1f4fb0','#c8312b','#5b2d86','#e46a1f','#1d6b3a','#7a1f1f'];
const PL_PK=[[-1.12,-.56,.06],[0,-.585,.055],[1.12,-.56,.06],[-1.12,.56,.06],[0,.585,.055],[1.12,.56,.06]];
function plBallTex(n){return canvasTex(128,64,c=>{const col=PL_COL[n];c.fillStyle=n>8?'#f4f1e6':col;c.fillRect(0,0,128,64);if(n>8){c.fillStyle=col;c.fillRect(0,18,128,28)}
 if(n>0)[32,96].forEach(x=>{c.fillStyle='#f4f1e6';c.beginPath();c.ellipse(x,32,9,11,0,0,7);c.fill();c.fillStyle='#111';c.font='bold 12px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(n),x,33)})})}
const plType=n=>n===0?'cue':n===8?'eight':n<8?'solid':'stripe';
function plRack(){const T=PL.table;PL.balls.forEach(b=>b.m&&T.remove(b.m));PL.balls=[];const r=PL.r,mk=(n,x,y)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),new THREE.MeshStandardMaterial({map:plBallTex(n),roughness:.22,metalness:0}));m.castShadow=true;m.rotation.set(Math.random()*6,Math.random()*6,0);T.add(m);PL.balls.push({n,x,y,vx:0,vy:0,in:false,m})};
 mk(0,-.56,0);const order=[1,9,2,10,8,3,11,7,14,4,5,13,15,6,12];let k=0;for(let row=0;row<5;row++)for(let j=0;j<=row;j++){mk(order[k++],.56+row*r*1.74,(j-row/2)*r*2.02)}
 PL.grp={you:null,cpu:null};PL.turn='you';PL.phase='aim';PL.aim=0;PL.msg='Break. Drag on the table to aim, set power, then Shoot.';plSync()}
function plSync(){const y=.78+.025+PL.r;PL.balls.forEach(b=>{b.m.visible=!b.in;b.m.position.set(b.x,y,b.y)})}
function plCue(){return PL.balls[0]}
function plStep(h){const B=PL.balls,r=PL.r,L2=PL.L/2,W2=PL.Wd/2;
 B.forEach(b=>{if(b.in)return;const sp=Math.hypot(b.vx,b.vy);if(sp>0){const ns=Math.max(0,sp-h*(.18+sp*.12));b.vx*=ns/sp;b.vy*=ns/sp;const dx=b.vx*h,dy=b.vy*h;b.x+=dx;b.y+=dy;
   const d=Math.hypot(dx,dy);if(d>0){const ax=new THREE.Vector3(dy,0,-dx).normalize();b.m.rotateOnWorldAxis(ax,d/r)}}
  for(const [px,py,pr] of PL_PK){if(Math.hypot(b.x-px,b.y-py)<pr){b.in=true;b.vx=b.vy=0;PL.shot.pot.push(b.n);beep(b.n===0?200:330,.06);return}}
  const nearPocket=PL_PK.some(([px,py])=>Math.hypot(b.x-px,b.y-py)<.1);
  if(!nearPocket){if(b.x>L2-r){b.x=L2-r;b.vx=-Math.abs(b.vx)*.78}if(b.x<-L2+r){b.x=-L2+r;b.vx=Math.abs(b.vx)*.78}if(b.y>W2-r){b.y=W2-r;b.vy=-Math.abs(b.vy)*.78}if(b.y<-W2+r){b.y=-W2+r;b.vy=Math.abs(b.vy)*.78}}
  else{b.x=clamp(b.x,-L2-.02,L2+.02);b.y=clamp(b.y,-W2-.02,W2+.02)}});
 for(let i=0;i<B.length;i++){const a=B[i];if(a.in)continue;for(let j=i+1;j<B.length;j++){const b=B[j];if(b.in)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<2*r&&d>0){const nx=dx/d,ny=dy/d,ov=2*r-d;a.x-=nx*ov/2;a.y-=ny*ov/2;b.x+=nx*ov/2;b.y+=ny*ov/2;
   const rv=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(rv>0){const imp=rv*.96;a.vx-=imp*nx;a.vy-=imp*ny;b.vx+=imp*nx;b.vy+=imp*ny;if(PL.shot.first==null&&(a.n===0||b.n===0))PL.shot.first=a.n===0?b.n:a.n;if(rv>.3)beep(1400+Math.random()*300,.015)}}}}}
function plMoving(){return PL.balls.some(b=>!b.in&&Math.hypot(b.vx,b.vy)>.004)}
function plShoot(){if(PL.phase!=='aim')return;const c=plCue(),v=.6+PL.pow*4.4;c.vx=Math.cos(PL.aim)*v;c.vy=Math.sin(PL.aim)*v;PL.phase='roll';PL.shot={pot:[],first:null,by:PL.turn};beep(900,.03);plUI()}
function plLeft(who){const g=PL.grp[who];if(!g)return 7;return PL.balls.filter(b=>!b.in&&plType(b.n)===g).length}
function plSettle(){const s=PL.shot,me=s.by,op=me==='you'?'cpu':'you',pot=s.pot,scratch=pot.includes(0);
 if(pot.includes(8)){const cleared=PL.grp[me]&&plLeft(me)===0&&!pot.filter(n=>n!==8&&plType(n)===PL.grp[me]).length?true:(PL.grp[me]&&plLeft(me)===0);const win=cleared&&!scratch;plOver(win?me:op,win?'8-ball down.':scratch?'Scratched on the 8.':'8-ball went early.');return}
 const objs=pot.filter(n=>n!==0);if(!PL.grp.you&&objs.length&&!scratch){const t=plType(objs[0]);PL.grp[me]=t;PL.grp[op]=t==='solid'?'stripe':'solid'}
 if(scratch){const c=plCue();c.in=false;c.vx=c.vy=0;c.x=-.56;c.y=0;while(PL.balls.some(b=>b!==c&&!b.in&&Math.hypot(b.x-c.x,b.y-c.y)<2*PL.r))c.y+=.06}
 const good=!scratch&&objs.some(n=>!PL.grp[me]||plType(n)===PL.grp[me]);
 PL.turn=good?me:op;PL.phase='aim';PL.msg=scratch?(me==='you'?'Scratch. Lou has the table.':'Lou scratched. Your shot.'):good?(me==='you'?'Nice. Keep shooting.':'Lou keeps the table.'):(PL.turn==='you'?'Your shot.':'Lou is up.');
 if(PL.lou){if(me==='cpu'){PL.lou.st=good?'yes':'no';PL.lou.t=0;plLouSay(good?pick(['Called it.','Corner pocket.','Too easy.','That\'s how it\'s done.']):scratch?'Aw, scratched.':pick(['Rattled it.','Ugh. Your table.','Should have played safe.','Rolled off.']))}else if(good&&Math.random()<.5)plLouSay(pick(['Nice shot.','Okay, okay.','Lucky.','Not bad, rookie.']))}
 if(PL.turn==='you'){const c=plCue();PL.aim=Math.atan2(-c.y,(c.x>0?-1:1)*.5);if(PL.lou){const far=plPos(plParam(c.x,c.y)+plPerim()/2);plLouGo(far[0],far[1]);if(PL.lou.st!=='yes'&&PL.lou.st!=='no')PL.lou.st='idle'}}plUI();if(PL.turn==='cpu')setTimeout(plCpu,900)}
function plOver(w,why){PL.phase='over';if(PL.lou){PL.lou.st=w==='cpu'?'yes':'no';PL.lou.t=0;plLouSay(w==='cpu'?'Good game. Rack \'em again?':'You got me. Here\'s your ten.')}if(w==='you'){PL.wins++;PL.msg=why+' You win!';xp(8,'Pool');const tip=10;hangPay(-tip);toast(`You beat Lou. He pays up the $${tip} side bet.`)}else{PL.losses++;PL.msg=why+' Lou wins this one.'}plUI()}
function plCpu(){if(!PL.on||PL.phase!=='aim'||PL.turn!=='cpu')return;plLouMake();const c=plCue(),r=PL.r,mine=PL.grp.cpu;const left=mine?plLeft('cpu'):7;
 const targets=PL.balls.filter(b=>!b.in&&b.n!==0&&(left===0?b.n===8:b.n!==8&&(!mine||plType(b.n)===mine)));let best=null;
 targets.forEach(b=>PL_PK.forEach(([px,py])=>{const dx=px-b.x,dy=py-b.y,dl=Math.hypot(dx,dy),gx=b.x-dx/dl*2*r,gy=b.y-dy/dl*2*r,ax=gx-c.x,ay=gy-c.y,al=Math.hypot(ax,ay);const cut=(ax*dx+ay*dy)/(al*dl);if(cut<.25)return;
  const blocked=PL.balls.some(o=>!o.in&&o!==c&&o!==b&&(()=>{const t=clamp(((o.x-c.x)*ax+(o.y-c.y)*ay)/(al*al),0,1);return Math.hypot(c.x+ax*t-o.x,c.y+ay*t-o.y)<2*r})());if(blocked)return;
  const sc=cut*2-al*.4-dl*.5;if(!best||sc>best.sc)best={sc,a:Math.atan2(ay,ax),d:al+dl}}));
 if(!best){const b=targets.sort((p,q)=>Math.hypot(p.x-c.x,p.y-c.y)-Math.hypot(q.x-c.x,q.y-c.y))[0]||PL.balls.find(b=>!b.in&&b.n);best={a:Math.atan2(b.y-c.y,b.x-c.x),d:1}}
 PL.aim=best.a+(Math.random()-.5)*.035;PL.pow=clamp(.25+best.d*.22,.25,.85);PL.msg='Lou is walking around to his shot...';plUI();const sp=plLouStand();plLouGo(sp[0],sp[1]);PL.lou.st='walk';PL.cpuT=0}


/* ================= ADV MEDIA ACADEMY: a real classroom you walk into ================= */
HANG.academy={name:'ADV Media Academy',o:[-240,700],door:[144,269.4],open:[7*60,22*60],menu:[]};
const ORIENT=['safety','wrap'];
function orientLeft(){if(!G||!G.needOrient)return [];return ORIENT.filter(id=>!((G.academy||{})[id]||{}).done)}
function buildAcademy(){const g=new THREE.Group(),[ox,oz]=HANG.academy.o;scene.add(g);
 const fl=new THREE.MeshStandardMaterial({color:0x8a8f96,roughness:.8});hgRoom(g,HANG.academy.o,18,14,4.2,fl,'#e7e3da','academy');
 hgBox(g,18,.12,.1,ox,1.1,oz-6.8,'#d9a04a');
 // projector screen and whiteboard at the front
 const scr=new THREE.Mesh(new THREE.PlaneGeometry(5.2,2.9),new THREE.MeshBasicMaterial({map:hgText([['ADV MEDIA ACADEMY','bold 46px Arial',40,40],['Today: Orientation','32px Arial',40,120],['Venue safety · Over-under wrap','28px Arial',40,170],['Phones down. Eyes up. Ask questions.','italic 24px Arial',40,240]],720,400,'#14171c','#ecebe7'),toneMapped:false}));scr.position.set(ox-1.5,2.45,oz-6.8);g.add(scr);HG.acadScreen=scr;
 hgBox(g,5.4,.08,.12,ox-1.5,3.95,oz-6.75,'#26272d');
 const wb=new THREE.Mesh(new THREE.PlaneGeometry(3.4,1.6),new THREE.MeshStandardMaterial({map:hgText([['SIGNAL FLOW','bold 30px Arial',20,16],['Source → Cable → Processing → Output','22px Arial',20,70],['LABEL BOTH ENDS','bold 26px Arial',20,120],['On time is late.','italic 22px Arial',20,170]],512,240,'#f5f4ef','#2a3a6b'),roughness:.4}));wb.position.set(ox+5,2.1,oz-6.8);g.add(wb);
 hgBox(g,1.4,1,.6,ox-1.5,.77,oz-5.2,'#3b3f4a');hgBox(g,.5,.04,.35,ox-1.5,1.3,oz-5.2,'#1d1d1f');
 const inst=hgStand(g,ox+.6,oz-5.4,0,{skin:'#c68a62',hair:'#2a2420',style:1,shirt:'#d9a04a'});HG.instructor=inst;
 // desks in rows; yours is front row center
 const desk=(x,z)=>{hgBox(g,1.3,.05,.6,x,1.0,z,'#cfc6b4');[[-.6,-.25],[.6,-.25],[-.6,.25],[.6,.25]].forEach(([a,b])=>hgCyl(g,.02,.02,.72,x+a,.63,z+b,'#2a2a2e',6));hgBox(g,.45,.05,.45,x,.72,z+.65,'#3b3f4a');hgBox(g,.45,.45,.05,x,.97,z+.88,'#3b3f4a');HG.col.push({x0:x-.7,z0:z-.35,x1:x+.7,z1:z+.35})};
 const rows=[-2.8,-.6,1.6],cols=[-5,-2.5,0,2.5,5];let k=0;rows.forEach((dz,ri)=>cols.forEach((dx,ci)=>{const x=ox+dx-1.5+1.5,z=oz+dz;desk(x,z);if(!(ri===0&&ci===2)&&(k++%3!==1))hgSit(g,x,.72,z+.65,Math.PI)}));
 HG.acadSeat=[ox,oz-2.8+.65];const mk=new THREE.Mesh(new THREE.TorusGeometry(.38,.04,8,28).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:0xd9a04a,toneMapped:false}));mk.position.set(ox,.33,oz-2.8+1.35);g.add(mk);HG.acadMk=mk;
 // gear along the side: road case, cable coils, a camera on sticks, a mic stand
 hgBox(g,1,.8,.7,ox+8,.67,oz+4,'#1d1d1f');for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.TorusGeometry(.22,.03,8,24),hgMat(i%2?'#2a2a2e':'#3a5a8a',.6));c.position.set(ox+8,1.1+i*.07,oz+4);c.rotation.x=Math.PI/2;g.add(c)}
 [0,2.094,4.189].forEach(a=>{const l=hgCyl(g,.015,.015,1.4,ox+7.6+Math.sin(a)*.25,.95,oz-3+Math.cos(a)*.25,'#2a2a2e',6);l.rotation.z=Math.sin(a)*.18;l.rotation.x=-Math.cos(a)*.18});hgBox(g,.5,.28,.24,ox+7.6,1.75,oz-3,'#26272d');hgCyl(g,.07,.08,.25,ox+7.6,1.75,oz-2.75,'#111',14).rotation.x=Math.PI/2;
 hgCyl(g,.012,.012,1.5,ox+7.6,1.0,oz,'#222',6);hgCyl(g,.18,.18,.02,ox+7.6,.29,oz,'#222',16);
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(4,.7),new THREE.MeshBasicMaterial({map:hgText([['CLASSROOM A','bold 44px Arial',20,12]],512,90,'#1b1c21','#d9a04a'),toneMapped:false}));sign.position.set(ox-6,3.6,oz-6.75);g.add(sign);
 [[-5,-3],[0,-3],[5,-3],[-5,2],[0,2],[5,2]].forEach(([dx,dz])=>hgLight(g,ox+dx,3.6,oz+dz,0xfff3e0,9,8));
 HG.st.academy={seat:HG.acadSeat,teacher:[ox+.6,oz-4.4],door:[ox,oz+6.4],counter:null};return g}
function acadSit(){HG.seated={t:0,phase:'in'};toast(TOUCH?'You take your seat. Tap to stand up.':'You take your seat. Move to stand up.')}
function acadStand(){HG.seated=null;HG.cam=null}
function acadChoose(){const A=G.academy||{},left=orientLeft();const req=left.map(id=>COURSES.find(c=>c.id===id)).filter(Boolean);
 const rest=COURSES.filter(c=>!left.includes(c.id));const mk=c=>({t:`${c.ic} ${c.n}${(A[c.id]||{}).done?' · ✓':''}${left.includes(c.id)?' · Required':''}`,sub:c.blurb,fn:()=>{HG.seated.phase='class';HG.seated.co=c.id;startCourse(c.id)}});
 say([{who:'Instructor',text:req.length?`Welcome to orientation. You need ${req.map(c=>c.n).join(' and ')} before you go on site. Which one first?`:'Good to see you. What are we working on today?',ch:req.map(mk).concat(rest.slice(0,8).map(mk)).concat([{t:'Just sitting in for a minute',fn:()=>{}}])}])}
function acadFrame(dt){const S=HG.seated;if(!S)return false;S.t+=dt;const [sx,sz]=HG.acadSeat;const scr=HG.acadScreen.position;
 if(S.phase==='in'){const k=Math.min(1,S.t/1.2),e=k*k*(3-2*k);const from=new THREE.Vector3(sx,6,sz+7),to=new THREE.Vector3(sx,1.55,sz+.15);camera.position.lerpVectors(from,to,e);camera.lookAt(scr.x,scr.y-.2,scr.z);PLAYER.g.visible=k<.6;if(k>=1){S.phase='zoom';S.t=0}}
 else if(S.phase==='zoom'){const k=Math.min(1,S.t/1.3),e=k*k;camera.position.set(sx+(scr.x-sx)*e*.55,1.55+(scr.y-1.55)*e*.5,sz+.15+(scr.z+2.6-sz-.15)*e);camera.lookAt(scr.x,scr.y-.2*(1-e),scr.z);PLAYER.g.visible=false;if(k>=1&&!S.asked){S.asked=1;S.phase='wait';acadChoose()}}
 else{camera.position.set(sx,1.55,sz+.15);camera.lookAt(scr.x,scr.y-.2,scr.z);PLAYER.g.visible=false;if(S.phase==='wait'&&!DLG&&!OV){S.asked=0;S.phase='sit'}if(S.phase==='class'&&!OV&&!DLG){S.phase='sit';const left=orientLeft();if(G.needOrient&&!left.length&&!G.orientDone){G.orientDone=1;save();setTimeout(()=>{say([{who:'Instructor',text:'That\'s orientation. You\'re cleared to go on site. Your boss will call with your first job.'}],()=>{W.ringAt=W.secs+20;setTasks()})},400)}}
  if(S.phase==='sit'){const ax=axes();if(Math.hypot(ax.x,ax.y)>.3)acadStand();else if(just('a')){S.phase='zoom';S.t=0}}}
 return true}

/* ---------- Lou: a real opponent who walks the table, leans in, strokes and reacts ---------- */
const PLA=()=>PL.L/2+.42,PLB=()=>PL.Wd/2+.42;
function plPerim(){return 4*PLA()+4*PLB()}
function plPos(s){const A=PLA(),B=PLB(),P_=plPerim();s=((s%P_)+P_)%P_;if(s<2*A)return [-A+s,-B];s-=2*A;if(s<2*B)return [A,-B+s];s-=2*B;if(s<2*A)return [A-s,B];s-=2*A;return [-A,B-s]}
function plParam(x,y){const A=PLA(),B=PLB();const c=[[Math.abs(y+B),x+A],[Math.abs(x-A),2*A+y+B],[Math.abs(y-B),2*A+2*B+(A-x)],[Math.abs(x+A),4*A+2*B+(B-y)]];c.sort((a,b)=>a[0]-b[0]);return c[0][1]}
function plLouMake(){if(PL.lou)return;const P_=person({skin:'#8d5a3b',hair:'#2a2420',style:2,shirt:'#3a5a3a'},{keep:true,cap:'#1d1d1f',pants:'#2b3140'});scene.remove(P_.g);PL.table.add(P_.g);
 const cue=new THREE.Mesh(new THREE.CylinderGeometry(.006,.013,1.45,8),hgMat('#c9a865',.4));cue.position.set(.28,.85,.08);cue.rotation.z=.12;P_.g.add(cue);
 PL.lou={P:P_,cue,s:plParam(0,-PLB()),tgt:plParam(0,-PLB()),st:'idle',t:0};P_.g.rotation.order='YXZ'}
function plLouGo(x,y){PL.lou.tgt=plParam(x,y)}
function plLouFrame(dt){const L=PL.lou;if(!L)return;const g=L.P.g,P_=plPerim();let d=L.tgt-L.s;d=((d%P_)+P_+P_/2)%P_-P_/2;const step=Math.min(Math.abs(d),1.3*dt);L.s+=Math.sign(d)*step;const walking=Math.abs(d)>.02;
 const [x,y]=plPos(L.s);g.position.set(x,-.02,y);const c=plCue();let face=Math.atan2(c.x-x,c.y-y);if(walking){const [x2,y2]=plPos(L.s+Math.sign(d)*.1);face=Math.atan2(x2-x,y2-y)}
 let df=face-g.rotation.y;while(df>Math.PI)df-=6.283;while(df<-Math.PI)df+=6.283;g.rotation.y+=df*Math.min(1,dt*6);L.t+=dt;
 const lean=L.st==='aim'&&!walking;g.rotation.x+=((lean?.55:0)-g.rotation.x)*Math.min(1,dt*5);g.position.y=-.02-(lean?.12:0);L.cue.visible=!lean;
 if(lean){L.P.shL.rotation.x=-1.35;L.P.shR.rotation.x=-.75+Math.sin(L.t*5)*.25;L.P.elR.rotation.x=-.9;L.P.elL.rotation.x=-.2;L.P.hipL.rotation.x=L.P.hipR.rotation.x=-.5}
 else if(L.st==='yes'){L.P.shR.rotation.x=-2.6+Math.sin(L.t*10)*.2;L.P.elR.rotation.x=-.4;L.P.shL.rotation.x=-.2;L.P.hipL.rotation.x=L.P.hipR.rotation.x=0;if(L.t>1.4)L.st='idle'}
 else if(L.st==='no'){L.P.shL.rotation.x=L.P.shR.rotation.x=-2.2;L.P.elL.rotation.x=L.P.elR.rotation.x=-2;L.P.hipL.rotation.x=L.P.hipR.rotation.x=0;if(L.t>1.4)L.st='idle'}
 else animP(L.P,walking?1.3:0,dt);L.walking=walking}
function plLouSay(t){if(PL.lou&&typeof lifeSay==='function')lifeSay({P:PL.lou.P},t)}
function plLouStand(){const c=plCue(),dx=Math.cos(PL.aim),dy=Math.sin(PL.aim),A=PLA(),B=PLB();const tx=Math.abs(dx)>1e-4?(dx>0?(c.x+A)/dx:(c.x-A)/dx):9,ty=Math.abs(dy)>1e-4?(dy>0?(c.y+B)/dy:(c.y-B)/dy):9,t=Math.min(tx,ty);return [c.x-dx*t,c.y-dy*t]}
/* aim guide: line from the cue ball to what it hits first, plus a ghost ball */
function plGuide(){if(!PL.line){const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);PL.line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.7}));PL.table.add(PL.line);
  PL.ghost=new THREE.Mesh(new THREE.RingGeometry(PL.r*.85,PL.r,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7}));PL.table.add(PL.ghost);
  PL.stick=new THREE.Mesh(new THREE.CylinderGeometry(.006,.012,1.4,10),hgMat('#c9a865',.4));PL.table.add(PL.stick)}
 const show=PL.phase==='aim';PL.line.visible=PL.ghost.visible=show&&PL.turn==='you';PL.stick.visible=show&&(PL.turn==='you'||(PL.lou&&PL.lou.st==='aim'));if(!show)return;const c=plCue(),dx=Math.cos(PL.aim),dy=Math.sin(PL.aim),r=PL.r;
 let t=3;PL.balls.forEach(b=>{if(b.in||b===c)return;const fx=b.x-c.x,fy=b.y-c.y,pr=fx*dx+fy*dy;if(pr<0)return;const perp=Math.hypot(fx-dx*pr,fy-dy*pr);if(perp<2*r){const tt=pr-Math.sqrt(4*r*r-perp*perp);if(tt<t)t=tt}});
 const L2=PL.L/2-r,W2=PL.Wd/2-r;[dx?((dx>0?L2:-L2)-c.x)/dx:9,dy?((dy>0?W2:-W2)-c.y)/dy:9].forEach(v=>{if(v>0&&v<t)t=v});
 const y=.78+.025+r,P=PL.line.geometry.attributes.position;P.setXYZ(0,c.x,y,c.y);P.setXYZ(1,c.x+dx*t,y,c.y+dy*t);P.needsUpdate=true;PL.ghost.position.set(c.x+dx*t,.78+.03,c.y+dy*t);
 const back=.03+PL.pow*.18+(PL.turn==='cpu'&&PL.lou&&PL.lou.st==='aim'?(Math.sin(PL.lou.t*5)*.5+.5)*.12:0);PL.stick.position.set(c.x-dx*(.7+back+r),y+.03,c.y-dy*(.7+back+r));PL.stick.rotation.set(0,0,0);PL.stick.rotation.z=Math.PI/2;PL.stick.rotation.y=-PL.aim;PL.stick.rotateZ(-.05)}
function plFrame(dt){if(!PL.on)return;plLouFrame(dt);
 if(PL.turn==='cpu'&&PL.phase==='aim'&&PL.lou&&(PL.lou.st==='walk'||PL.lou.st==='aim')){if(PL.lou.st==='walk'&&!PL.lou.walking&&PL.cpuT>.3){PL.lou.st='aim';PL.lou.t=0;PL.msg='Lou leans in...';const m=$('#plmsg');if(m)m.textContent=PL.msg}PL.cpuT+=dt;if(PL.lou.st==='aim'&&PL.lou.t>1.6){plShoot()}}if(PL.phase==='roll'){for(let i=0;i<12;i++)plStep(Math.min(dt,.033)/12);plSync();if(!plMoving()){PL.balls.forEach(b=>{b.vx=b.vy=0});plSettle()}}
 if(PL.phase==='aim'&&PL.turn==='you'){const ax=axes();PL.aim+=(-ax.x)*dt*.9*(K.run?.25:1);if(ax.y)PL.pow=clamp(PL.pow-ax.y*dt*.5,.05,1);const sl=$('#plpow');if(sl&&ax.y)sl.value=Math.round(PL.pow*100);if(just('hb')||just('a'))plShoot()}
 plGuide();const T=PL.table.position;camera.position.set(T.x,T.y+2.75,T.z+1.25);camera.lookAt(T.x,T.y+.8,T.z+.05);if(just('b'))plClose()}
function plUI(){let R=$('#plroot');if(!R){R=document.createElement('div');R.id='plroot';document.body.appendChild(R)}R.hidden=false;const g=PL.grp.you;
 R.innerHTML=`<div class="pl-top"><b>8-ball vs Lou</b><span class="small muted">You ${PL.wins} · Lou ${PL.losses}</span><span>${g?`You: ${g==='solid'?'solids 1 to 7':'stripes 9 to 15'} (${plLeft('you')} left) · Lou: ${plLeft('cpu')} left`:'Table is open'}</span><span id="plmsg" style="color:var(--accent)">${esc(PL.msg||'')}</span><span style="flex:1"></span><button id="plx">Leave table</button></div>
 <div class="pl-ctl">${PL.phase==='over'?`<button id="plnew" class="primary">Rack 'em again</button>`:`<label class="small muted">Power <input id="plpow" type="range" min="5" max="100" value="${Math.round(PL.pow*100)}"></label><button id="plshoot" class="primary" ${PL.turn==='you'&&PL.phase==='aim'?'':'disabled'}>Shoot</button>`}<span class="small muted">${TOUCH?'Drag on the table to aim':'Move the mouse or A/D to aim, W/S power, Space to shoot'}</span></div>`;
 $('#plx').onclick=plClose;const s=$('#plshoot');if(s)s.onclick=plShoot;const pw=$('#plpow');if(pw)pw.oninput=()=>{PL.pow=pw.value/100};const n=$('#plnew');if(n)n.onclick=()=>{plRack();plUI()}}
function plPoint(e){const rc=new THREE.Raycaster(),v=new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);rc.setFromCamera(v,camera);const T=PL.table.position,pl=new THREE.Plane(new THREE.Vector3(0,1,0),-(T.y+.8));const p=new THREE.Vector3();if(!rc.ray.intersectPlane(pl,p))return null;return [p.x-T.x,p.z-T.z]}
function plPtr(e){if(!PL.on||PL.phase!=='aim'||PL.turn!=='you')return;if(e.type==='pointermove'&&e.pointerType!=='mouse'&&!e.buttons)return;const q=plPoint(e);if(!q)return;const c=plCue();PL.aim=Math.atan2(q[1]-c.y,q[0]-c.x)}
function plOpen(){if(!PL.table)return;PL.on=true;if(!PL.balls.length)plRack();plLouMake();PL.lou.g=PL.lou.P.g;PL.lou.P.g.visible=true;OV={live:false,update(){}};PLAYER.g.visible=false;renderer.domElement.addEventListener('pointermove',plPtr);renderer.domElement.addEventListener('pointerdown',plPtr);plUI();toast('Lou racks them up. Loser buys the next round.')}
function plClose(){PL.on=false;if(PL.lou){PL.lou.st='idle';const p=plPos(plParam(0,-PLB()));PL.lou.s=PL.lou.tgt=plParam(0,-PLB());PL.lou.P.g.position.set(p[0],-.02,p[1]);PL.lou.P.g.rotation.x=0}const R=$('#plroot');if(R)R.hidden=true;OV=null;PLAYER.g.visible=true;renderer.domElement.removeEventListener('pointermove',plPtr);renderer.domElement.removeEventListener('pointerdown',plPtr);HG.cam=null}

/* ================= AV PROBLEMS AT THE HANGOUTS: help out for a tip, or keep hanging out ================= */
const HG_ISSUES={
 coffee:[
  {spot:'board',t:'Open mic: the vocal mic is squealing',who:'Barista',q:[
   {text:'Every time she leans in, it screams. What do you look at first?',ch:[['Where the speakers point compared to the mic',1,'Right. The speaker is aimed straight back at the mic.'],['Turn the master up so she cuts through',0,'Louder made it worse.'],['Swap the mic cable',0,'Cable is fine. Still squealing.']]},
   {text:'Speaker is firing right at the mic. Now what?',ch:[['Move the speaker in front of the mic line and pull the vocal down a touch',1,''],['Point the mic at the speaker so it hears itself better',0,'Ouch. Way worse.'],['Unplug the speaker',0,'Now nobody can hear her.']]}]},
  {spot:'counter',t:'The menu screen says NO SIGNAL',who:'Barista',q:[
   {text:'The menu TV just says no signal. What first?',ch:[['Check the input on the TV and the HDMI at the little player',1,'The HDMI got knocked half out when they cleaned.'],['Reboot the Wi-Fi',0,'Wi-Fi is fine, still no signal.'],['Order a new TV',0,'Let\'s not.']]},
   {text:'Cable is half out. Fix it how?',ch:[['Reseat it and strain-relieve the cable with a tie so it stays put',1,''],['Hold it in place with tape over the port',0,'It slips again a minute later.']]}]},
  {spot:'seat',t:'The music is only coming out of one speaker',who:'Manager',q:[
   {text:'Only the left speaker plays. What do you check?',ch:[['The balance on the amp and the cable to the right speaker',1,'Balance knob is fine. The right speaker wire came loose at the amp.'],['Turn the music up',0,'Still one side.'],['Change the playlist',0,'Same thing.']]},
   {text:'Loose speaker wire at the amp. Next?',ch:[['Power the amp down, reconnect the wire with the right polarity, power up',1,''],['Twist it back on with the amp running',0,'Pop. That was loud. Shut it off first.']]}]}],
 diner:[
  {spot:'counter',t:'The game is on but the TV has no sound',who:'Server',q:[
   {text:'Picture is fine, no sound. What first?',ch:[['Mute, and whether the audio is set to the TV speakers or an output',1,'Audio output is set to optical. There is no soundbar anymore.'],['Unplug the cable box',0,'Now there is no picture either.']]},
   {text:'Set to optical with nothing connected. Fix?',ch:[['Switch audio output back to the TV speakers',1,''],['Turn the volume all the way up',0,'Still nothing. The sound is going out the optical port.']]}]},
  {spot:'jukebox',t:'The jukebox has a loud hum',who:'Cook',q:[
   {text:'Constant low hum, even between songs. What is it?',ch:[['A ground loop between the jukebox and the amp',1,'The amp is on a different outlet across the room.'],['A bad song',0,'It hums between songs too.'],['Feedback',0,'No mic in the system. It is not feedback.']]},
   {text:'Two outlets on different circuits. Fix?',ch:[['Put both on the same outlet strip, or use an isolator. Never lift the safety ground on the power cord',1,''],['Snap the ground pin off the plug',0,'Never. That ground is there to keep people safe.']]}]}],
 pool:[
  {spot:'stage',t:'The band\'s bass DI is buzzing',who:'Bartender',q:[
   {text:'Band is checking. The bass has a nasty buzz through the PA. First move?',ch:[['Try the ground lift on the DI box',1,'Buzz is gone with the lift on.'],['Turn the bass channel down',0,'Quieter buzz is still a buzz.'],['Ask the player to play harder',0,'He looked at you funny.']]},
   {text:'Lift fixed it. Anything else?',ch:[['Tell the band, leave it lifted for the show, and mark it on the patch notes',1,''],['Unplug the PA ground instead',0,'No. Lift the audio ground on the DI only.']]}]},
  {spot:'stage',t:'The karaoke wireless mic keeps cutting out',who:'Karaoke host',q:[
   {text:'Mic drops out every few seconds. What do you check?',ch:[['Battery level on the mic and the RF meter on the receiver',1,'Battery shows one bar.'],['Turn up the mic channel',0,'The dropouts are still there, just louder in between.']]},
   {text:'One bar on the battery. Then?',ch:[['Fresh batteries, and make sure the receiver antennas are up and in sight of the stage',1,''],['Hold the mic closer to your mouth',0,'Does not fix a dying battery.']]}]},
  {spot:'tv',t:'The fight feed froze on the big TV',who:'Bartender',q:[
   {text:'Main card is about to start and the stream is frozen. First?',ch:[['Check the streaming box network and restart the app',1,'The box dropped off Wi-Fi.'],['Change the TV input back and forth',0,'Still frozen.']]},
   {text:'Box keeps dropping Wi-Fi. Best fix for tonight?',ch:[['Run a network cable to it if you can, then restart the stream',1,''],['Move the TV',0,'The TV was never the problem.']]}]}]};
function hgIssueTick(dt){const id=HG.inside;if(!id||!HG_ISSUES[id]||PL.on||HG.cozy&&false)return;
 if(HG.issue){HG.issue.t+=dt;if(HG.issue.mk){HG.issue.mk.scale.setScalar(1+.15*Math.sin(HG.t*5));HG.issue.mk.rotation.y+=dt}
  if(HG.issue.t>100&&!HG.issue.helping){toast(`Someone sorted out the ${HG.issue.def.t.toLowerCase().replace(/^[^:]*: /,'')}.`);hgIssueClear()}return}
 HG.nextIssue=(HG.nextIssue==null?25+Math.random()*25:HG.nextIssue)-dt;if(HG.nextIssue>0)return;HG.nextIssue=70+Math.random()*80;
 const def=pick(HG_ISSUES[id]),S=HG.st[id][def.spot];if(!S)return;const mk=new THREE.Mesh(new THREE.TorusGeometry(.45,.05,8,32).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:0xd9a04a,toneMapped:false}));mk.position.set(S[0],.35,S[1]);HG.built[id].add(mk);
 HG.issue={def,t:0,mk,spot:S};setTasks();tickerPush(`<b>🔧 ${esc(HANG[id].name)}:</b> ${esc(def.t)}. Walk over to the marker to help, or keep hanging out.`,()=>{});beep(520,.12)}
function hgIssueClear(){const I=HG.issue;if(!I)return;if(I.mk&&I.mk.parent)I.mk.parent.remove(I.mk);HG.issue=null;setTasks()}
function hgIssueHelp(){const I=HG.issue;if(!I)return;I.helping=true;let miss=0;const step=k=>{const q=I.def.q[k];if(!q){const tip=miss?8:15;hangPay(-tip);xp(miss?8:15,'Helped with AV');beep(990,.12);say([{who:I.def.who,text:miss?`That did it. Thanks for sticking with it. Here's $${tip} for your trouble.`:`You're a lifesaver. Here's $${tip}, and your next one is on us.`}],()=>{hgIssueClear()});return}
  say([{who:I.def.who,text:q.text,ch:q.ch.map(([t,ok,res])=>({t,fn:()=>{if(ok){if(res)say([{who:I.def.who,text:res}],()=>step(k+1));else step(k+1)}else{miss++;beep(260,.1);say([{who:I.def.who,text:res||'Hmm, that did not fix it.'}],()=>step(k))}}})).concat([{t:'Actually, I am off the clock. Keep hanging out.',fn:()=>{I.helping=false}}])}])};step(0)}



/* ================= LENS CARE: dust, smudges and rain on the front element =================
   The real routine: blow off grit with a blower first, then lens tissue with a drop of fluid,
   circles from the center out. Wiping grit across the glass scratches it. Never wipe on air. */
const LENS={cv:null,ctx:null,dust:0,init:0,tool:null,onAir:()=>false,onWipe:null,scratch:0,last:0};
function lensAttach(host,onAir){const cv=document.createElement('canvas');cv.width=320;cv.height=180;cv.className='lensdirt';host.appendChild(cv);LENS.cv=cv;LENS.ctx=cv.getContext('2d');LENS.onAir=onAir||(()=>false);LENS.dust=0;LENS.init=0;LENS.tool=null;LENS.specks=[];
 const at=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/r.width*320,(e.clientY-r.top)/r.height*180]};let down=false,lp=null;
 cv.onpointerdown=e=>{if(LENS.tool!=='tissue')return;down=true;lp=at(e);cv.setPointerCapture(e.pointerId);lensRub(lp,lp)};cv.onpointermove=e=>{if(!down)return;const p=at(e);lensRub(lp,p);lp=p};cv.onpointerup=cv.onpointercancel=()=>{down=false}}
function lensDetach(){if(LENS.cv){const sp=LENS.cv.nextSibling;if(sp&&sp.className==='lensspecks')sp.remove();LENS.cv.remove()}LENS.cv=null;LENS.tool=null;LENS.specks=[];LENS.init=0}
function lensDirty(kind){const c=LENS.ctx;if(!c)return;const R=Math.random;
 if(kind==='dust'||kind==='confetti'){const n=kind==='dust'?55:30;for(let i=0;i<n;i++)LENS.specks.push({x:R()*320,y:R()*180,r:kind==='dust'?.6+R()*1.4:2+R()*3,c:kind==='dust'?`rgba(30,26,20,${.35+R()*.4})`:pick(['#d9a04a','#c8312b','#1f4fb0','#ecebe7','#5fd3ff'])});LENS.dust+=1}
 else if(kind==='smudge'){for(let i=0;i<5+R()*4;i++){const x=60+R()*200,y=30+R()*120,rx=14+R()*30,ry=10+R()*22;const g=c.createRadialGradient(x,y,0,x,y,rx);g.addColorStop(0,'rgba(235,230,220,.26)');g.addColorStop(1,'rgba(235,230,220,0)');c.save();c.translate(x,y);c.rotate(R()*3);c.scale(1,ry/rx);c.translate(-x,-y);c.fillStyle=g;c.beginPath();c.arc(x,y,rx,0,7);c.fill();c.restore()}
  c.strokeStyle='rgba(240,235,225,.18)';c.lineWidth=1;const fx=80+R()*160,fy=50+R()*80;for(let k=0;k<9;k++){c.beginPath();c.ellipse(fx,fy,6+k*2.2,4+k*1.6,.4,0,7);c.stroke()}}
 else if(kind==='rain'){for(let i=0;i<26;i++){const x=R()*320,y=R()*180,r=2+R()*6;const g=c.createRadialGradient(x-r*.3,y-r*.3,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.6,'rgba(170,190,210,.25)');g.addColorStop(1,'rgba(60,70,80,.35)');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()}}
 lensDraw();LENS.init=Math.max(LENS.init,lensCount(true))}
function lensDraw(){/* specks live on top of the smear layer and are drawn each frame */}
function lensCount(force){if(!LENS.ctx)return 0;const now=performance.now();if(!force&&LENS.cc!=null&&now-LENS.ct<250)return LENS.cc;LENS.ct=now;LENS.cc=(()=>{const d=LENS.ctx.getImageData(0,0,320,180).data;let n=0;for(let i=3;i<d.length;i+=16)if(d[i]>14)n++;return n})();return LENS.cc}
function lensLeft(){if(!LENS.ctx)return 0;const smear=LENS.init?lensCount()/LENS.init:0;return Math.max(smear,LENS.specks.length?1:0)}
function lensDirtyNow(){return LENS.specks.length>0||(LENS.init&&lensCount()/LENS.init>.08)}
function lensRub(a,b){const c=LENS.ctx;if(LENS.onAir()){LENS.onAir.warn&&LENS.onAir.warn();}if(LENS.specks.length){LENS.scratch++;if(performance.now()-LENS.last>1500){LENS.last=performance.now();toast('Grit on the glass. Use the blower before you wipe, or you will scratch the front element.');beep(220,.1)}return}
 c.save();c.globalCompositeOperation='destination-out';c.lineCap='round';c.lineWidth=22;c.strokeStyle='rgba(0,0,0,.55)';c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();c.restore();LENS.ct=0;if(LENS.onWipe)LENS.onWipe()}
function lensBlow(){if(!LENS.ctx)return;if(LENS.onAir()&&LENS.onAir.warn)LENS.onAir.warn();const k=Math.ceil(LENS.specks.length*.55);LENS.specks.sort(()=>Math.random()-.5).splice(0,Math.max(k,LENS.specks.length<6?LENS.specks.length:0));beep(140,.18);if(!LENS.specks.length)toast(LENS.init&&lensCount()/LENS.init>.08?'Grit is off. Now lens tissue, circles from the center out.':'Dust is off the glass.')}
function lensFrame(){const cv=LENS.cv;if(!cv)return;cv.style.pointerEvents=LENS.tool==='tissue'?'auto':'none';cv.style.cursor=LENS.tool==='tissue'?'grab':'';
 const c=LENS.ctx;if(!LENS.base){LENS.base=document.createElement('canvas');LENS.base.width=320;LENS.base.height=180}
 // specks are drawn on a second canvas sitting on top
 let sp=cv.nextSibling&&cv.nextSibling.className==='lensspecks'?cv.nextSibling:null;if(!sp){sp=document.createElement('canvas');sp.width=320;sp.height=180;sp.className='lensspecks';cv.after(sp)}const s=sp.getContext('2d');s.clearRect(0,0,320,180);LENS.specks.forEach(p=>{s.fillStyle=p.c;s.beginPath();s.arc(p.x,p.y,p.r,0,7);s.fill()});
 const left=lensLeft();cv.style.filter=left>.08?'blur(.6px)':''}
function lensTools(){return `<span class="lenstools"><button data-lens="blow">💨 Blower</button><button data-lens="tissue">🧻 Lens tissue</button></span>`}
function lensWire(root){root.querySelectorAll('[data-lens]').forEach(b=>b.onclick=()=>{const t=b.dataset.lens;if(t==='blow'){lensBlow();return}LENS.tool=LENS.tool==='tissue'?null:'tissue';root.querySelectorAll('[data-lens=tissue]').forEach(x=>x.classList.toggle('on',LENS.tool==='tissue'));if(LENS.tool==='tissue')toast(TOUCH?'Rub the picture in circles to wipe.':'Drag across the picture in circles to wipe.')})}

/* ================= MERIDIAN M8 DIGITAL CONSOLE (fictional model, real behavior) =================
   Every knob drives a real Web Audio node: preamp gain, high-pass, 4-band EQ, compressor, pan, fader,
   aux sends (pre-fader, for monitors), DCAs and the main bus. A synthesized band plays through it,
   and the meters read the actual signal. */
const CS_DEF=[
 {n:'Kick',src:'kick',lvl:-30,col:'#c8664a'},{n:'Snare',src:'snare',lvl:-34,col:'#c8664a'},{n:'Hi-hat',src:'hat',lvl:-42,col:'#c8664a'},
 {n:'Bass DI',src:'bass',lvl:-36,col:'#5b7fa8'},{n:'Guitar',src:'gtr',lvl:-38,col:'#7f9a7a'},{n:'Keys',src:'keys',lvl:-34,col:'#b49ad1'},
 {n:'Lead vox',src:'vox',lvl:-46,col:'#d9a04a'},{n:'BG vox',src:'bgv',lvl:-48,col:'#d9a04a'}];
const CS={on:false,ready:false,sel:6,listen:0,task:0,done:{},scene:null,ch:[],aux:[],dca:[{n:'DCA 1',v:0,m:false},{n:'DCA 2',v:0,m:false}],main:{v:0,m:false},t0:0,peaks:[],rms:[],grMax:0};
const db2g=d=>d<=-90?0:Math.pow(10,d/20),g2db=g=>g<=1e-6?-120:20*Math.log10(g);
function csBuild(){if(CS.ready)return;audioInit();if(!AC)return;const A=AC;
 CS.out=A.createGain();CS.out.gain.value=.9;CS.out.connect(A.destination);
 CS.mainBus=A.createGain();CS.mainF=A.createGain();CS.mainBus.connect(CS.mainF);CS.mainAn=A.createAnalyser();CS.mainAn.fftSize=1024;CS.mainF.connect(CS.mainAn);
 CS.aux=[0,1].map(i=>{const b=A.createGain(),m=A.createGain();b.connect(m);const an=A.createAnalyser();an.fftSize=1024;m.connect(an);return {n:i?'Drum fill':'Vox wedge',bus:b,m,an,v:0,mute:false}});
 CS.listenG=[CS.mainF,CS.aux[0].m,CS.aux[1].m].map((src,i)=>{const g=A.createGain();g.gain.value=i===0?1:0;src.connect(g).connect(CS.out);return g});
 CS.ch=CS_DEF.map((d,i)=>{const c={...d,i,gain:0,p48:false,hpf:{on:false,f:80},eq:[{t:'lowshelf',f:100,g:0},{t:'peaking',f:400,g:0,q:1.2},{t:'peaking',f:2500,g:0,q:1.2},{t:'highshelf',f:8000,g:0}],
  comp:{th:0,ratio:1},pan:0,fader:-90,mute:false,send:[-90,-90],dca:[false,false]};
  c.src=A.createGain();c.src.gain.value=db2g(d.lvl);c.trim=A.createGain();c.trim.gain.value=1;c.preAn=A.createAnalyser();c.preAn.fftSize=2048;
  c.hpfN=A.createBiquadFilter();c.hpfN.type='highpass';c.hpfN.frequency.value=10;c.hpfN.Q.value=.707;
  c.eqN=c.eq.map(b=>{const f=A.createBiquadFilter();f.type=b.t;f.frequency.value=b.f;f.gain.value=0;if(b.q)f.Q.value=b.q;return f});
  c.compN=A.createDynamicsCompressor();c.compN.threshold.value=0;c.compN.ratio.value=1;c.compN.knee.value=6;c.compN.attack.value=.01;c.compN.release.value=.15;
  c.muteN=A.createGain();c.panN=A.createStereoPanner?A.createStereoPanner():A.createGain();c.faderN=A.createGain();c.faderN.gain.value=0;c.postAn=A.createAnalyser();c.postAn.fftSize=2048;
  c.src.connect(c.trim);c.trim.connect(c.preAn);let n=c.trim.connect(c.hpfN);c.eqN.forEach(f=>{n=n.connect(f)});n.connect(c.compN);c.compN.connect(c.muteN);c.muteN.connect(c.panN).connect(c.faderN);c.faderN.connect(c.postAn);c.faderN.connect(CS.mainBus);
  c.sendN=[0,1].map(k=>{const s=A.createGain();s.gain.value=0;c.muteN.connect(s);s.connect(CS.aux[k].bus);return s});
  c.buf=new Float32Array(2048);return c});
 CS.mx=CS.ch.map(()=>-120);CS.peaks=CS.ch.map(()=>-120);CS.hold=CS.ch.map(()=>-120);CS.rms=CS.ch.map(()=>-120);CS.ready=true;csApplyAll()}
const CS_SONGS=[{"id":"hydrogen","t":"Hydrogen","g":"Dance pop","bpm":132,"dur":101.8182,"ch":["Drums","Drum breaks","Hi-hat","Minilogue","Beeps","FX + sweeps","Lead vox","BG vox"],"cr":"Everything is Free by Software-Entwicklungskit. CC0 (public domain).","band":true},{"id":"lithium","t":"Lithium","g":"House / EDM","bpm":124,"dur":92.9032,"ch":["Kick","Beats + snare","Hats + cymbals","Synth bass","Synths","Pads + keys","Lead vox","BG vox"],"cr":"Everything is Free by Software-Entwicklungskit. CC0 (public domain).","band":true},{"id":"caesium","t":"Caesium","g":"UK garage","bpm":130,"dur":103.3846,"ch":["Kick","Garage beat","Hats","Minilogue","FX + scratch","BG vox echo","Lead vox","BG vox"],"cr":"Everything is Free by Software-Entwicklungskit. CC0 (public domain).","band":true},{"id":"potassium","t":"Potassium","g":"Hip-hop / trap","bpm":90,"dur":106.6667,"ch":["Kick","Snare + beats","Hats","Pad + bass","Mallet + synth","Keys + FX","Lead vox","BG vox"],"cr":"Everything is Free by Software-Entwicklungskit. CC0 (public domain).","band":true},{"id":"beethoven","t":"String Quartet Op. 18 No. 1, I. Allegro con brio","g":"Classical","bpm":176.0,"dur":100.0,"ch":["Violin I","Violin II","Viola","Cello","Main pair L","Main pair R","Hall L","Hall R"],"cr":"Ludwig van Beethoven, 1801 (public domain). Rendered from the score with FluidR3 GM samples by Frank Wen, CC BY 3.0.","band":false}];

/* real multitrack songs: 8 stems per song, looped in sync, into the same channel strips */
function csStopSong(){(CS.srcs||[]).forEach(s=>{try{s.stop()}catch(e){}});CS.srcs=null}
async function csLoadSong(id){csStopSong();CS.song=null;CS.ch.forEach((c,i)=>{c.n=CS_DEF[i].n;c.src.gain.value=db2g(CS_DEF[i].lvl)});if(id==='band'){CS.songId='band';csResetPeaks();csRender();return}
 const S=CS_SONGS.find(s=>s.id===id);if(!S)return;CS.songId=id;CS.loading=0;csRender();
 const bufs=[];try{for(let i=0;i<8;i++){const r=await fetch(`music/${id}/${i}.mp3`);if(!r.ok)throw new Error(r.status);bufs[i]=await AC.decodeAudioData(await r.arrayBuffer());CS.loading=i+1;const L=$('#csload');if(L)L.textContent=`Loading stems ${i+1}/8`}}catch(e){CS.loading=null;toast('Could not load that song. Check your connection.');CS.songId='band';csRender();return}
 if(CS.songId!==id)return;CS.loading=null;CS.song=S;const t=AC.currentTime+.15;
 CS.srcs=bufs.map((b,i)=>{const s=AC.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=Math.min(b.duration,S.dur);s.connect(CS.ch[i].src);s.start(t);return s});
 CS.ch.forEach((c,i)=>{c.n=S.ch[i];c.src.gain.value=db2g(-36)});CS.ch.forEach((c,i)=>{if(/ L$/.test(c.n))c.pan=-1;else if(/ R$/.test(c.n))c.pan=1;csApply(c)});csResetPeaks();csRender();toast(`${S.t}: ${S.g}, ${S.bpm} BPM`)}
function csResetPeaks(){CS.mx=CS.ch.map(()=>-120)}
/* ---------- the band: a loop at 96 BPM in A minor ---------- */
const CS_BPM=96,CS_SONG=[[57,45],[53,41],[60,48],[55,43]];// chord root midi (keys), bass midi
const mtf=m=>440*Math.pow(2,(m-69)/12);
function csNoise(){if(CS.nb)return CS.nb;const b=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return CS.nb=b}
function csEnv(g,t,a,peak,dec){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dec)}
function csKick(t){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(45,t+.12);csEnv(g,t,.002,1,.35);o.connect(g).connect(CS.ch[0].src);o.start(t);o.stop(t+.4)}
function csSnare(t){const n=AC.createBufferSource();n.buffer=csNoise();const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1800;bp.Q.value=.7;const g=AC.createGain();csEnv(g,t,.001,.9,.18);n.connect(bp).connect(g).connect(CS.ch[1].src);n.start(t,Math.random()*.5);n.stop(t+.25);
 const o=AC.createOscillator(),g2=AC.createGain();o.frequency.value=190;csEnv(g2,t,.001,.5,.1);o.connect(g2).connect(CS.ch[1].src);o.start(t);o.stop(t+.15)}
function csHat(t,acc){const n=AC.createBufferSource();n.buffer=csNoise();const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=7000;const g=AC.createGain();csEnv(g,t,.001,acc?.9:.5,.05);n.connect(hp).connect(g).connect(CS.ch[2].src);n.start(t,Math.random()*.5);n.stop(t+.08)}
function csTone(ch,type,f,t,dur,peak,lp){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;let n=o;if(lp){const l=AC.createBiquadFilter();l.type='lowpass';l.frequency.value=lp;n=o.connect(l)}csEnv(g,t,.01,peak,dur);n.connect(g).connect(CS.ch[ch].src);o.start(t);o.stop(t+dur+.1);return o}
function csVoice(ch,f,t,dur,peak,form){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=5.2;lg.gain.value=f*.012;lfo.connect(lg).connect(o.frequency);
 const sum=AC.createGain();form.forEach(([ff,q,a])=>{const b=AC.createBiquadFilter();b.type='bandpass';b.frequency.value=ff;b.Q.value=q;const ga=AC.createGain();ga.gain.value=a;o.connect(b).connect(ga).connect(sum)});
 const box=AC.createBiquadFilter();box.type='peaking';box.frequency.value=320;box.Q.value=1.4;box.gain.value=7;const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.06);g.gain.setValueAtTime(peak,t+dur-.08);g.gain.linearRampToValueAtTime(0,t+dur);
 sum.connect(box).connect(g).connect(CS.ch[ch].src);o.start(t);lfo.start(t);o.stop(t+dur+.05);lfo.stop(t+dur+.05)}
const CS_MEL=[[0,69,2],[2,72,1],[3,71,1],[4,69,2],[6,67,2],[8,65,3],[11,64,1],[12,67,2],[14,71,2]];
function csSchedule(){if(!CS.on||!AC||(CS.songId&&CS.songId!=='band'))return;const spb=60/CS_BPM/4,now=AC.currentTime;if(!CS.next||CS.next<now)CS.next=now+.1;
 while(CS.next<now+.25){const s=CS.step||0,bar=Math.floor(s/16)%4,st=s%16,t=CS.next,[kr,br]=CS_SONG[bar];
  if(st===0||st===8||(st===10&&bar%2))csKick(t);if(st===4||st===12)csSnare(t);if(st%2===0)csHat(t,st%4===0);
  if([0,3,6,8,11,14].includes(st))csTone(3,'sawtooth',mtf(br),t,.22,.9,420);
  if([2,6,10,14].includes(st))[0,4,7].forEach((iv,k)=>csTone(4,'square',mtf(kr+iv-(k?0:0)),t+k*.012,.16,.33,2400));
  if(st===0)[0,3,7,12].forEach(iv=>csTone(5,'triangle',mtf(kr+iv+(bar===1||bar===2?(iv===3?1:0):0)),t,spb*15,.28));
  CS_MEL.forEach(([at,m,len])=>{if(at===st&&bar%2===0)csVoice(6,mtf(m+(bar===2?-2:0)),t,len*spb*2,.9,[[730,6,1],[1090,7,.6],[2440,9,.25]])});
  if(st===0&&bar%2===1)csVoice(7,mtf(kr+12+4),t,spb*12,.8,[[300,6,1],[870,6,.5],[2240,8,.2]]);
  CS.step=s+1;CS.next+=spb}}
/* stage rumble and hum on the open mics, which the high-pass should remove */
function csRumble(){[6,7,4,1].forEach(i=>{const o=AC.createOscillator();o.frequency.value=58;const g=AC.createGain();g.gain.value=.22;o.connect(g).connect(CS.ch[i].src);o.start();
 const n=AC.createBufferSource();n.buffer=csNoise();n.loop=true;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=90;const g2=AC.createGain();g2.gain.value=.35;n.connect(lp).connect(g2).connect(CS.ch[i].src);n.start();(CS.rum=CS.rum||[]).push(o,n)})}
/* ---------- apply the model to the nodes ---------- */
function csApply(c){const t=AC.currentTime;c.trim.gain.setTargetAtTime(db2g(c.gain),t,.02);c.hpfN.frequency.setTargetAtTime(c.hpf.on?c.hpf.f:10,t,.02);
 c.eq.forEach((b,k)=>{c.eqN[k].frequency.setTargetAtTime(b.f,t,.02);c.eqN[k].gain.setTargetAtTime(b.g,t,.02)});
 c.compN.threshold.setTargetAtTime(c.comp.th,t,.02);c.compN.ratio.setTargetAtTime(c.comp.ratio,t,.02);
 c.muteN.gain.setTargetAtTime(c.mute?0:1,t,.01);if(c.panN.pan)c.panN.pan.setTargetAtTime(c.pan,t,.02);
 let d=c.fader;c.dca.forEach((on,k)=>{if(on){d+=CS.dca[k].v;if(CS.dca[k].m)d=-120}});c.faderN.gain.setTargetAtTime(db2g(d),t,.02);
 c.sendN.forEach((s,k)=>s.gain.setTargetAtTime(db2g(c.send[k]),t,.02))}
function csApplyAll(){if(!CS.ready)return;CS.ch.forEach(csApply);const t=AC.currentTime;CS.mainF.gain.setTargetAtTime(CS.main.m?0:db2g(CS.main.v),t,.02);CS.aux.forEach(a=>a.m.gain.setTargetAtTime(a.mute?0:db2g(a.v),t,.02));
 CS.listenG.forEach((g,i)=>g.gain.setTargetAtTime(CS.listen===i?1:0,t,.03))}
function csPeak(an,buf){an.getFloatTimeDomainData(buf);let p=0,s=0;for(let i=0;i<buf.length;i++){const v=Math.abs(buf[i]);if(v>p)p=v;s+=buf[i]*buf[i]}return [g2db(p),g2db(Math.sqrt(s/buf.length))]}
function csMeter(){CS.ch.forEach((c,i)=>{const [p]=csPeak(c.preAn,c.buf);CS.peaks[i]=Math.max(p,CS.peaks[i]-1.2);CS.hold[i]=Math.max(CS.hold[i]-.08,p);if(CS.mx)CS.mx[i]=Math.max(CS.mx[i],p);const [pp]=csPeak(c.postAn,c.buf);CS.rms[i]=Math.max(pp,CS.rms[i]-.06)});
 const v=CS.ch[6];CS.gr=v.compN.reduction;CS.grMax=Math.max(-(CS.gr||0),CS.grMax*.995)}
/* ---------- the lessons, checked against the real console state ---------- */
const CS_TASKS=[
 {t:'Gain staging',d:'Bring up the preamp gain on all 8 inputs until each one peaks between -24 and -10 dBFS on the meter. No red.',ck:()=>{const off=CS.ch.filter((c,i)=>CS.mx[i]<-24||CS.mx[i]>-10);return off.length?'Still off: '+off.map(c=>c.n+' ('+(CS.mx[c.i]<-100?'not heard yet, let it play':Math.round(CS.mx[c.i]))+')').join(', '):''}},
 {t:'High-pass filters',d:'Turn on the HPF for the vocals, guitar, keys, snare and hat, set between 80 and 200 Hz. Leave the kick and bass open. Listen to the rumble disappear.',ck:()=>{const need=[1,2,4,5,6,7],bad=need.filter(i=>!CS.ch[i].hpf.on||CS.ch[i].hpf.f<80||CS.ch[i].hpf.f>200).map(i=>CS.ch[i].n);[0,3].forEach(i=>{if(CS.ch[i].hpf.on&&CS.ch[i].hpf.f>45)bad.push(CS.ch[i].n+' (too high)')});return bad.length?'Check: '+bad.join(', '):''}},
 {t:'Clean up the vocal',d:'The lead vocal sounds boxy. Find the build-up with the low-mid band (between 200 and 500 Hz) and cut it 2 to 8 dB.',ck:()=>{const b=CS.ch[6].eq[1];return b.f>=200&&b.f<=500&&b.g<=-2&&b.g>=-8?'':'Use band 2 (low-mid) on Lead vox: frequency 200 to 500 Hz, cut 2 to 8 dB.'}},
 {t:'Compress the vocal',d:'Set the lead vocal compressor to a 3:1 or 4:1 ratio and pull the threshold down until it reduces 2 to 8 dB on the loud notes.',ck:()=>{const c=CS.ch[6].comp;if(c.ratio<2.5||c.ratio>6)return 'Ratio should be about 3:1 to 4:1.';return CS.grMax>=2&&CS.grMax<=9?'':`Gain reduction is ${CS.grMax.toFixed(1)} dB. Aim for 2 to 8.`}},
 {t:'Balance the mix',d:'Bring up the faders. The lead vocal sits on top, kick and bass are solid underneath, the band supports it. Listen on Main, then press Check after a few bars.',ck:()=>{const r=CS.rms,v=r[6];if(v<-60)return 'Lead vocal fader is down.';const issues=[];
  const live=i=>CS.hold[i]>-70;if(CS.song&&!live(6))return 'The lead vocal is not singing in this section. Check again when she comes in.';
  CS.ch.forEach((c,i)=>{if(i!==6&&live(i)&&r[i]>v+3)issues.push(c.n+' is louder than the lead vocal')});[0,3].forEach(i=>{if(live(i)&&r[i]<v-12)issues.push(CS.ch[i].n+' is buried')});[4,5].forEach(i=>{if(live(i)&&r[i]<v-15)issues.push(CS.ch[i].n+' is buried')});if(live(7)&&r[7]>v-3)issues.push('BG vox is too close to the lead');if(live(2)&&r[2]>v-4)issues.push('hi-hat is too loud');return issues.join(', ')}},
 {t:'Wedge mix for the singer',d:'Aux 1 is the singer\'s wedge. Send lots of lead vocal, some keys, and no drums. Use Listen: Vox wedge to hear it.',ck:()=>{const s=i=>CS.ch[i].send[0],e=[];if(s(6)<-6)e.push('more lead vocal');if(s(5)<-24||s(5)>-2)e.push('keys a little under the vocal');if([0,1,2].some(i=>s(i)>-40))e.push('drums out of the wedge');if(CS.aux[0].v<-12||CS.aux[0].mute)e.push('bring up the Aux 1 master');return e.length?'Wedge needs: '+e.join(', '):''}},
 {t:'Drum fill for the drummer',d:'Aux 2 is the drum fill. Send kick, snare and bass, a little lead vocal, nothing else loud.',ck:()=>{const s=i=>CS.ch[i].send[1],e=[];[0,1,3].forEach(i=>{if(s(i)<-12)e.push('more '+CS.ch[i].n)});if(s(6)<-30||s(6)>-4)e.push('a little lead vocal');if(CS.aux[1].v<-12||CS.aux[1].mute)e.push('bring up the Aux 2 master');return e.length?'Fill needs: '+e.join(', '):''}},
 {t:'DCAs',d:'Put kick, snare and hi-hat on DCA 1 and both vocals on DCA 2, so you can ride whole groups with one fader.',ck:()=>{const e=[];[0,1,2].forEach(i=>{if(!CS.ch[i].dca[0])e.push(CS.ch[i].n+' to DCA 1')});[6,7].forEach(i=>{if(!CS.ch[i].dca[1])e.push(CS.ch[i].n+' to DCA 2')});return e.length?'Assign: '+e.join(', '):''}},
 {t:'Save the scene',d:'Store this as the show scene, so a power blip or a bumped knob never costs you the mix.',ck:()=>CS.scene?'':'Press Save scene.'}];
/* ---------- UI ---------- */
function csKnob(id,label,val){return `<div class="cs-k"><span class="muted">${label}</span><div><button data-k="${id}:-1">−</button><b>${val}</b><button data-k="${id}:1">+</button></div></div>`}
function csFmtF(f){return f>=1000?(f/1000).toFixed(f>=10000?0:1)+'k':Math.round(f)+''}
function csSelHTML(){const c=CS.ch[CS.sel];
 return `<div class="cs-sel"><div class="cs-selhead"><b style="color:${c.col}">${c.i+1} · ${esc(c.n)}</b><span class="small muted">Selected channel</span></div>
 <div class="cs-sec"><h4>Preamp</h4>${csKnob('gain','Gain',c.gain+' dB')}<button data-t="p48" class="${c.p48?'on':''}">48V</button></div>
 <div class="cs-sec"><h4>High-pass</h4><button data-t="hpf" class="${c.hpf.on?'on':''}">HPF ${c.hpf.on?'on':'off'}</button>${csKnob('hpf','Freq',csFmtF(c.hpf.f)+' Hz')}</div>
 <div class="cs-sec cs-eq"><h4>EQ</h4><canvas id="cseq" width="420" height="110"></canvas><div class="cs-bands">${c.eq.map((b,k)=>`<div><span class="muted">${['Low','Lo-mid','Hi-mid','High'][k]}</span>${csKnob('ef'+k,'Hz',csFmtF(b.f))}${csKnob('eg'+k,'dB',(b.g>0?'+':'')+b.g)}</div>`).join('')}</div></div>
 <div class="cs-sec"><h4>Compressor</h4>${csKnob('th','Thresh',c.comp.th+' dB')}${csKnob('ra','Ratio',c.comp.ratio+':1')}<div class="cs-gr"><span class="muted">GR</span><canvas id="csgr" width="120" height="14"></canvas></div></div>
 <div class="cs-sec"><h4>Sends and routing</h4>${csKnob('s0','Aux 1',c.send[0]<=-90?'off':c.send[0]+' dB')}${csKnob('s1','Aux 2',c.send[1]<=-90?'off':c.send[1]+' dB')}${csKnob('pan','Pan',c.pan===0?'C':(c.pan<0?'L':'R')+Math.round(Math.abs(c.pan)*100))}<div><button data-t="d0" class="${c.dca[0]?'on':''}">DCA 1</button><button data-t="d1" class="${c.dca[1]?'on':''}">DCA 2</button></div></div></div>`}
function csStrip(kind,i,name,col,v,mute,sel){return `<div class="cs-strip ${sel?'sel':''}" data-strip="${kind}${i}"><div class="cs-nm" style="border-color:${col}">${esc(name)}</div><canvas class="cs-mt" id="mt_${kind}${i}" width="12" height="150"></canvas>
 <input type="range" class="cs-fd" min="-90" max="10" step="1" value="${v}" data-f="${kind}${i}"><div class="cs-db">${v<=-90?'-∞':v}</div><button data-m="${kind}${i}" class="${mute?'mute':''}">MUTE</button>${kind==='c'?`<button data-sel="${i}" class="${sel?'on':''}">SEL</button>`:''}</div>`}
function csRender(){const R=$('#csroot');if(!R)return;const T=CS_TASKS[CS.task];
 R.innerHTML=`<div class="cs-top"><b>MERIDIAN M8</b><span class="small muted">digital mixing console</span><label class="cs-song"><span class="small muted">Song</span><select id="cssong"><option value="band"${CS.songId==='band'||!CS.songId?' selected':''}>Rehearsal band (synth)</option>${CS_SONGS.map(s=>`<option value="${s.id}"${CS.songId===s.id?' selected':''}>${esc(s.g)}: ${esc(s.t)}</option>`).join('')}</select></label><span id="csload" class="small" style="color:var(--accent)">${CS.loading!=null?'Loading stems '+CS.loading+'/8':''}</span><span style="flex:1"></span><span class="small muted">Listen</span>${['Main','Vox wedge','Drum fill'].map((n,i)=>`<button data-l="${i}" class="${CS.listen===i?'on':''}">${n}</button>`).join('')}<button data-sv="1">Save scene</button><button id="csx">Close</button></div>
 <div class="cs-task">${T?`<b>${CS.task+1}/${CS_TASKS.length} · ${esc(T.t)}</b><span>${esc(T.d)}</span><span id="cshint" class="small" style="color:var(--accent)"></span><button id="csck" class="primary">Check</button>`:`<b>All lessons done.</b><span>Mix by ear now. The band keeps playing.</span>`}</div>
 ${CS.song?`<div class="small muted cs-cred">${esc(CS.song.cr)}</div>`:''}<div class="cs-body">${csSelHTML()}<div class="cs-bank">${CS.ch.map(c=>csStrip('c',c.i,c.n,c.col,c.fader,c.mute,c.i===CS.sel)).join('')}<div class="cs-gap"></div>${CS.dca.map((d,i)=>csStrip('d',i,d.n,'#9b978f',d.v,d.m,false)).join('')}${CS.aux.map((a,i)=>csStrip('a',i,'Aux '+(i+1),'#82ad8b',a.v,a.mute,false)).join('')}${csStrip('m',0,'Main LR','#ecebe7',CS.main.v,CS.main.m,false)}</div></div>`;
 csWire()}
function csTweak(id,d,c){const st={gain:[0,60,1],hpf:[20,400,0],th:[-40,0,1],ra:[1,20,0],s0:[-91,10,1],s1:[-91,10,1],pan:[-1,1,.1]};
 if(id==='gain'){c.gain=clamp(c.gain+d,0,60);if(CS.mx)CS.mx[c.i]=-120}else if(id==='hpf')c.hpf.f=clamp(Math.round(c.hpf.f*Math.pow(1.12,d)),20,400);else if(id==='th')c.comp.th=clamp(c.comp.th+d,-40,0);
 else if(id==='ra'){const R=[1,1.5,2,3,4,6,8,10,20];c.comp.ratio=R[clamp(R.indexOf(c.comp.ratio)+d,0,R.length-1)]}
 else if(id==='s0'||id==='s1'){const k=+id[1];let v=c.send[k];v=v<=-90?(d>0?-40:-90):v+d*2;c.send[k]=v<-40?-90:clamp(v,-40,10)}
 else if(id==='pan')c.pan=clamp(Math.round((c.pan+d*.1)*10)/10,-1,1);
 else if(id[0]==='e'){const k=+id[2];if(id[1]==='f')c.eq[k].f=clamp(Math.round(c.eq[k].f*Math.pow(1.12,d)),20,18000);else c.eq[k].g=clamp(c.eq[k].g+d,-15,15)}}
function csWire(){const R=$('#csroot');const c=()=>CS.ch[CS.sel];
 const rep=(el,fn)=>{let t=null;const go=()=>{fn();t=setTimeout(go,t?70:380)};el.onpointerdown=e=>{e.preventDefault();go()};el.onpointerup=el.onpointerleave=el.onpointercancel=()=>{clearTimeout(t);t=null;csRender()}};
 R.querySelectorAll('[data-k]').forEach(b=>{const [id,d]=b.dataset.k.split(':');rep(b,()=>{csTweak(id,+d,c());csApply(c());const v=b.parentElement.querySelector('b');if(v){const cc=c();v.textContent=id==='gain'?cc.gain+' dB':id==='hpf'?csFmtF(cc.hpf.f)+' Hz':id==='th'?cc.comp.th+' dB':id==='ra'?cc.comp.ratio+':1':id[0]==='s'?(cc.send[+id[1]]<=-90?'off':cc.send[+id[1]]+' dB'):id==='pan'?(cc.pan===0?'C':(cc.pan<0?'L':'R')+Math.round(Math.abs(cc.pan)*100)):id[1]==='f'?csFmtF(cc.eq[+id[2]].f):((cc.eq[+id[2]].g>0?'+':'')+cc.eq[+id[2]].g)}})});
 R.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const x=c(),t=b.dataset.t;if(t==='p48')x.p48=!x.p48;if(t==='hpf')x.hpf.on=!x.hpf.on;if(t==='d0')x.dca[0]=!x.dca[0];if(t==='d1')x.dca[1]=!x.dca[1];csApply(x);csRender()});
 R.querySelectorAll('[data-sel]').forEach(b=>b.onclick=()=>{CS.sel=+b.dataset.sel;csRender()});
 R.querySelectorAll('[data-strip]').forEach(s=>s.querySelector('.cs-nm').onclick=()=>{const k=s.dataset.strip;if(k[0]==='c'){CS.sel=+k.slice(1);csRender()}});
 R.querySelectorAll('[data-f]').forEach(f=>f.oninput=()=>{const k=f.dataset.f,v=+f.value,i=+k.slice(1);if(k[0]==='c')CS.ch[i].fader=v;else if(k[0]==='d')CS.dca[i].v=v;else if(k[0]==='a')CS.aux[i].v=v;else CS.main.v=v;f.nextElementSibling.textContent=v<=-90?'-∞':v;csApplyAll()});
 R.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const k=b.dataset.m,i=+k.slice(1);const o=k[0]==='c'?CS.ch[i]:k[0]==='d'?CS.dca[i]:k[0]==='a'?CS.aux[i]:CS.main;if(k[0]==='c'||k[0]==='a')o.mute=!o.mute;else o.m=!o.m;csApplyAll();csRender()});
 R.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{CS.listen=+b.dataset.l;csApplyAll();csRender()});
 const sv=R.querySelector('[data-sv]');if(sv)sv.onclick=()=>{CS.scene=JSON.stringify({ch:CS.ch.map(x=>({gain:x.gain,hpf:x.hpf,eq:x.eq,comp:x.comp,pan:x.pan,fader:x.fader,send:x.send,dca:x.dca})),dca:CS.dca,aux:CS.aux.map(a=>a.v),main:CS.main});try{localStorage.setItem('sd_cs_scene',CS.scene)}catch(e){}toast('Scene saved: Show.');beep(880,.08)};
 const ck=$('#csck');if(ck)ck.onclick=csCheck;$('#csx').onclick=csClose;const so=$('#cssong');if(so)so.onchange=()=>csLoadSong(so.value)}
function csCheck(){const T=CS_TASKS[CS.task];if(!T)return;if(CS.song&&!CS.song.band){$('#cshint').textContent='The lessons use a band layout. Pick a band song or the rehearsal band. This one is for free mixing.';return}if(CS.loading!=null)return;const h=T.ck();if(h){$('#cshint').textContent=h;beep(260,.12);CS.miss=(CS.miss||0)+1;return}beep(990,.12);CS.task++;toast('Done: '+T.t);if(CS.task>=CS_TASKS.length){csRender();if(CS.onDone)setTimeout(()=>{const f=CS.onDone;CS.onDone=null;f(CS.miss||0)},600);return}csRender()}
function csDraw(){if(!CS.on)return;const m=(id,db,hold)=>{const cv=document.getElementById(id);if(!cv)return;const x=cv.getContext('2d'),H=cv.height,y=d=>H-(clamp(d,-60,0)+60)/60*H;x.fillStyle='#0c0c0e';x.fillRect(0,0,12,H);
  const top=y(db);const g=x.createLinearGradient(0,H,0,0);g.addColorStop(0,'#5f9a6a');g.addColorStop(.7,'#82ad8b');g.addColorStop(.85,'#d9a04a');g.addColorStop(1,'#c8664a');x.fillStyle=g;x.fillRect(2,top,8,H-top);if(hold!=null){x.fillStyle='#ecebe7';x.fillRect(2,y(hold)-1,8,2)}
  x.fillStyle='#ffffff33';[-6,-18,-30].forEach(d=>x.fillRect(0,y(d),12,1))};
 CS.ch.forEach((c,i)=>m('mt_c'+i,CS.peaks[i],CS.hold[i]));const pk=an=>{const b=new Float32Array(1024);an.getFloatTimeDomainData(b);let p=0;for(const v of b)p=Math.max(p,Math.abs(v));return g2db(p)};
 m('mt_m0',pk(CS.mainAn));CS.aux.forEach((a,i)=>m('mt_a'+i,pk(a.an)));CS.dca.forEach((d,i)=>{const mem=CS.ch.filter(c=>c.dca[i]);m('mt_d'+i,mem.length?Math.max(...mem.map(c=>CS.peaks[c.i])):-90)});
 const gr=document.getElementById('csgr');if(gr){const x=gr.getContext('2d');x.fillStyle='#0c0c0e';x.fillRect(0,0,120,14);const r=CS.sel===6?-CS.gr:-CS.ch[CS.sel].compN.reduction;x.fillStyle='#d9a04a';x.fillRect(120-clamp(r,0,20)*6,2,clamp(r,0,20)*6,10)}
 const eq=document.getElementById('cseq');if(eq){const c=CS.ch[CS.sel],x=eq.getContext('2d'),Wd=420,H=110,N=120,fr=new Float32Array(N),mag=new Float32Array(N),ph=new Float32Array(N),tot=new Float32Array(N);for(let i=0;i<N;i++)fr[i]=20*Math.pow(1000,i/(N-1));
  [c.hpfN,...c.eqN].forEach(f=>{f.getFrequencyResponse(fr,mag,ph);for(let i=0;i<N;i++)tot[i]+=g2db(mag[i])});x.fillStyle='#0f1013';x.fillRect(0,0,Wd,H);x.strokeStyle='#26272d';[100,1000,10000].forEach(f=>{const px=Math.log(f/20)/Math.log(1000)*Wd;x.beginPath();x.moveTo(px,0);x.lineTo(px,H);x.stroke()});x.beginPath();x.moveTo(0,H/2);x.lineTo(Wd,H/2);x.stroke();
  x.strokeStyle=c.col;x.lineWidth=2;x.beginPath();for(let i=0;i<N;i++){const px=i/(N-1)*Wd,py=H/2-clamp(tot[i],-18,18)/18*(H/2-4);i?x.lineTo(px,py):x.moveTo(px,py)}x.stroke();x.lineWidth=1;x.fillStyle='#9b978f';x.font='10px system-ui';['100','1k','10k'].forEach((t,k)=>x.fillText(t,Math.log([100,1000,10000][k]/20)/Math.log(1000)*Wd+3,H-4))}
 requestAnimationFrame(csDraw)}
function csOpen(onDone){csBuild();if(!CS.ready){toast('Audio is not available on this device.');return}CS.onDone=onDone||null;
 if(!CS.started){CS.started=true;csRumble();CS.timer=setInterval(csSchedule,25);setInterval(()=>{if(CS.on)csMeter()},30)}CS.on=true;CS.prevRadio=RADIO.i;if(RADIO.i>=0)radioSet(-1,true);
 let R=$('#csroot');if(!R){R=document.createElement('div');R.id='csroot';document.body.appendChild(R)}R.hidden=false;OV={live:false,update(){if(just('b'))csClose()}};
 if(AC.state==='suspended')AC.resume();CS.out.gain.setTargetAtTime(.9,AC.currentTime,.05);csRender();requestAnimationFrame(csDraw)}
function csClose(){CS.on=false;const R=$('#csroot');if(R)R.hidden=true;if(CS.out)CS.out.gain.setTargetAtTime(0,AC.currentTime,.05);OV=null;if(CS.prevRadio>=0)radioSet(CS.prevRadio,true)}
/* training job: mix a band on the console */
TRAIN_JOBS.push({id:'console',n:'Mix a band on the console',ic:'🎛️',stat:'AUD',xp:80,blurb:'Gain staging, HPF, EQ, compression, monitor mixes, DCAs, scenes on a working desk.',
 intro:'The band is on stage and playing. Sit down at the console at front of house and build the mix from the ground up. Wear headphones if you can.',
 steps:[{k:'get',at:'foh',l:'Sit down at the console',t:'Get to the console at front of house'},{k:'tool',tool:'console',at:'foh',l:'Mix the band',t:'Work through the console lessons',why:'Gain first, then filters and EQ, then dynamics, then balance. Monitors and scenes before doors.'}]});

window.__CS=CS;window.__csOpen=csOpen;
ROLE_CERTS.A1=[...(ROLE_CERTS.A1||[]),'hands-console'];

/* ================= LUMEN 24 LIGHTING CONSOLE (fictional model, real workflow) =================
   Patch fixtures to DMX addresses from the plot, select fixtures, set intensity, color, position and gobo
   in the programmer, record cues with fade times, and run the cue stack on the stage manager's calls.
   Every fixture is a real light in the 3D theater. */
const LX_TYPES={leko:{fp:1,n:'Ellipsoidal (dimmer)'},par:{fp:5,n:'LED wash RGBW, 5 ch'},mover:{fp:8,n:'Moving spot, 8 ch'}};
const LX_FIX=[
 ...[128,136,144,152,160].map((x,i)=>({id:i+1,t:'leko',n:'Front '+(i+1),pos:[x+(x<144?-6:x>144?6:0),9.2,428],aim:[x,1,410],plot:i+1})),
 {id:6,t:'leko',n:'Center special',pos:[144,9.2,430],aim:[144,1,411],plot:6},
 ...[126,138,150,162].map((x,i)=>({id:7+i,t:'par',n:'Back '+(i+1),pos:[x,8.2,402.6],aim:[x,1,410],plot:11+i*5})),
 {id:11,t:'mover',n:'Spot L',pos:[134,8.2,406.5],plot:41},{id:12,t:'mover',n:'Spot R',pos:[154,8.2,406.5],plot:51}];
const LX_GROUPS={Front:[1,2,3,4,5,6],Back:[7,8,9,10],Movers:[11,12],All:[1,2,3,4,5,6,7,8,9,10,11,12]};
const LX_COLORS={White:[1,1,1],Amber:[1,.6,.15],Red:[1,.08,.05],Blue:[.1,.25,1],Lavender:[.65,.45,1],Green:[.15,1,.3],Congo:[.35,.05,.9],Cyan:[.1,.9,1]};
const LX_POS={Podium:[154,409.2],Center:[144,409],Drums:[144,405],'Stage left':[128,410],'Stage right':[160,410]};
const LX={on:false,built:false,addr:{},sel:[],prog:{},cues:[],cur:-1,fade:3,out:{},from:null,to:null,ft:0,fd:0,gm:1,bo:false,task:0,miss:0,objs:{}};
function lxBlank(f){return f.t==='leko'?{i:0}:f.t==='par'?{i:0,c:[1,1,1]}:{i:0,c:[1,1,1],p:[144,409],g:0,z:.5}}
function lxInit(){LX_FIX.forEach(f=>{LX.addr[f.id]=f.id<=3?f.id:0;LX.out[f.id]=lxBlank(f)});LX.addr[7]=0;}
lxInit();
/* ---------- 3D rig ---------- */
function lxBuild3D(){if(LX.built||!TR.grp)return;LX.built=true;const g=new THREE.Group();TR.grp.add(g);LX.g=g;const M=GEAR.M;
 const truss=(x0,x1,y,z)=>{[[-.15,-.15],[.15,-.15],[-.15,.15],[.15,.15]].forEach(([a,b])=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,x1-x0,6).rotateZ(Math.PI/2),M.alu);m.position.set((x0+x1)/2,y+a,z+b);g.add(m)});for(let x=x0;x<x1;x+=.6){const m=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.42,4),M.alu);m.position.set(x+.3,y,z+.15);m.rotation.z=.8;g.add(m)}};
 truss(118,170,8.5,402.6);truss(118,170,8.5,406.5);truss(120,168,9.5,428);
 LX_FIX.forEach(f=>{const o={};const tgt=f.aim||[f.pos[0],1,409];
  const L=new THREE.SpotLight(0xffffff,0,60,f.t==='leko'?.17:f.t==='par'?.42:.12,f.t==='leko'?.25:.6,1.2);L.castShadow=false;L.position.set(...f.pos);L.target.position.set(...tgt);g.add(L,L.target);o.L=L;
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.08,1,1,24,1,true).translate(0,-.5,0).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));beam.position.set(...f.pos);g.add(beam);o.beam=beam;
  const body=new THREE.Group();body.position.set(f.pos[0],f.pos[1]-.25,f.pos[2]);g.add(body);o.body=body;
  if(f.t==='leko'){const lk=GEAR.bake(GEAR.leko().g);body.add(lk);body.lookAt(...tgt)}
  else if(f.t==='par'){const c=new THREE.Mesh(new THREE.CylinderGeometry(.16,.13,.28,16).rotateX(Math.PI/2),M.blk);body.add(c);const lens=new THREE.Mesh(new THREE.CircleGeometry(.14,16),new THREE.MeshBasicMaterial({color:0x222222,toneMapped:false}));lens.position.z=.141;body.add(lens);o.lens=lens;body.lookAt(...tgt)}
  else{const base=new THREE.Mesh(new THREE.BoxGeometry(.4,.16,.3),M.blk);base.position.y=.1;body.add(base);const yoke=new THREE.Group();body.add(yoke);[-.2,.2].forEach(x=>{const a=new THREE.Mesh(new THREE.BoxGeometry(.04,.36,.12),M.blk);a.position.set(x,-.15,0);yoke.add(a)});const head=new THREE.Group();head.position.y=-.3;yoke.add(head);const hd=new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,.42,16).rotateX(Math.PI/2),M.blk);head.add(hd);const lens=new THREE.Mesh(new THREE.CircleGeometry(.11,16),new THREE.MeshBasicMaterial({color:0x222222,toneMapped:false}));lens.position.z=.215;head.add(lens);o.lens=lens;o.head=head;o.yoke=yoke}
  LX.objs[f.id]=o})}
function lxAimOf(f,v){return f.t==='mover'?[v.p[0],1,v.p[1]]:(f.aim||[f.pos[0],1,409])}
function lxRender(){if(!LX.built)return;const dark=LX.bo?0:LX.gm;
 LX_FIX.forEach(f=>{const o=LX.objs[f.id],v=LX.out[f.id];if(!o||!v)return;const patched=lxPatchedOk(f.id);const I=patched?v.i*dark:0,c=v.c||[1,.82,.6];const tgt=lxAimOf(f,v);
  const col=f.t==='leko'?new THREE.Color(1,.83,.62):new THREE.Color(c[0],c[1],c[2]);o.L.color.copy(col);o.L.intensity=I*(f.t==='leko'?140:f.t==='par'?110:180);o.L.target.position.set(...tgt);
  if(f.t==='mover'){o.L.angle=.06+(v.z||.5)*.16;o.body.lookAt(tgt[0],o.body.position.y,tgt[2]);o.head.lookAt(...tgt);o.yoke.rotation.set(0,0,0)}
  const from=new THREE.Vector3(...f.pos),to=new THREE.Vector3(...tgt),d=from.distanceTo(to),r=Math.tan(o.L.angle)*d;o.beam.position.copy(from);o.beam.lookAt(to);o.beam.scale.set(r,r,d);o.beam.material.color.copy(col);o.beam.material.opacity=I*(f.t==='mover'?.09:f.t==='par'?.05:.035);
  if(o.lens)o.lens.material.color.copy(col).multiplyScalar(.15+I*1.2)})}
/* ---------- patch ---------- */
function lxRange(id){const f=LX_FIX.find(x=>x.id===id),a=LX.addr[id];return a?[a,a+LX_TYPES[f.t].fp-1]:null}
function lxOverlaps(){const bad=new Set();LX_FIX.forEach(a=>LX_FIX.forEach(b=>{if(a.id>=b.id)return;const A=lxRange(a.id),B=lxRange(b.id);if(A&&B&&A[0]<=B[1]&&B[0]<=A[1]){bad.add(a.id);bad.add(b.id)}}));return bad}
function lxPatchedOk(id){const f=LX_FIX.find(x=>x.id===id);return LX.addr[id]===f.plot}
/* ---------- programmer and playback ---------- */
function lxLive(id){const base=LX.out[id];const p=LX.prog[id];return p?{...base,...p,c:p.c||base.c,p:p.p||base.p}:base}
function lxSet(fn){LX.sel.forEach(id=>{const f=LX_FIX.find(x=>x.id===id);const cur=lxLive(id);LX.prog[id]={...(LX.prog[id]||{}),...fn(f,cur)}});lxApplyProg()}
function lxApplyProg(){Object.keys(LX.prog).forEach(id=>{LX.out[id]={...lxLive(+id)}})}
function lxSnapshot(){const s={};LX_FIX.forEach(f=>{s[f.id]=JSON.parse(JSON.stringify(lxLive(f.id)))});return s}
function lxRecord(){const n=LX.cues.length+1;LX.cues.push({n,fade:LX.fade,s:lxSnapshot(),label:LX.nextLabel||''});LX.prog={};LX.cur=LX.cues.length-1;LX.base=LX.cues[LX.cur].s;toast(`Recorded cue ${n} (${LX.fade}s fade)`);beep(880,.08)}
function lxGo(idx){const q=LX.cues[idx];if(!q)return;LX.from=JSON.parse(JSON.stringify(LX.out));LX.to=q.s;LX.ft=0;LX.fd=Math.max(.05,q.fade);LX.cur=idx;LX.prog={}}
function lxTick(dt){if(LX.to){LX.ft+=dt;const k=Math.min(1,LX.ft/LX.fd),e=k*k*(3-2*k);LX_FIX.forEach(f=>{const a=LX.from[f.id],b=LX.to[f.id];const o={...b,i:a.i+(b.i-a.i)*e};if(a.c&&b.c)o.c=a.c.map((v,j)=>v+(b.c[j]-v)*e);if(a.p&&b.p)o.p=a.p.map((v,j)=>v+(b.p[j]-v)*e);LX.out[f.id]=o});if(k>=1)LX.to=null}
 lxRender()}
/* ---------- lessons ---------- */
const lxCue=n=>LX.cues[n-1];
const LX_TASKS=[
 {t:'Patch the rig',d:'Open Patch. Set every fixture to the start address on the light plot. Each fixture takes as many channels as its footprint, and nothing can overlap.',ck:()=>{const off=LX_FIX.filter(f=>!lxPatchedOk(f.id));const ov=lxOverlaps();return off.length?'Not on the plot yet: '+off.map(f=>f.n+' (plot '+f.plot+')').join(', ')+(ov.size?'. Overlapping addresses!':''):''}},
 {t:'Front wash, cue 1',d:'Select the Front group, bring intensity to 70 to 90 percent, then Record. That is cue 1.',ck:()=>{const q=lxCue(1);if(!q)return 'Record cue 1.';const bad=LX_GROUPS.Front.filter(id=>q.s[id].i<.7||q.s[id].i>.9);return bad.length?'Cue 1 front levels should be 70 to 90 percent.':''}},
 {t:'Blue backlight, cue 2',d:'Keep the front wash. Select the Back group, pick a blue, bring them to at least 60 percent, then Record cue 2.',ck:()=>{const q=lxCue(2);if(!q)return 'Record cue 2.';const bad=LX_GROUPS.Back.filter(id=>{const v=q.s[id];return v.i<.6||v.c[2]<.7||v.c[0]>.35});if(bad.length)return 'Back pars in cue 2 need to be blue and at least 60 percent.';return LX_GROUPS.Front.some(id=>q.s[id].i<.5)?'The front wash dropped out of cue 2.':''}},
 {t:'Podium special, cue 3',d:'Select the Movers. Set them white, full, and aim both at the podium. Then Record cue 3.',ck:()=>{const q=lxCue(3);if(!q)return 'Record cue 3.';const bad=LX_GROUPS.Movers.filter(id=>{const v=q.s[id];return v.i<.8||Math.hypot(v.p[0]-154,v.p[1]-409.2)>1.6||v.c[2]<.8||v.c[0]<.8||v.c[1]<.8});return bad.length?'Both movers: white, 80 percent or more, aimed at the podium.':''}},
 {t:'Blackout, cue 4',d:'Set the fade time to 4 seconds. Select All, take intensity to zero, and Record cue 4.',ck:()=>{const q=lxCue(4);if(!q)return 'Record cue 4.';if(LX_FIX.some(f=>q.s[f.id].i>.02))return 'Something is still on in cue 4.';return q.fade>=3&&q.fade<=5?'':'Cue 4 needs about a 4 second fade.'}},
 {t:'Run the show',d:'The stage manager calls the cues. Wait for the standby, then press GO exactly on "go". Four cues.',run:true}];
/* ---------- UI ---------- */
function lxHTML(){const T=LX_TASKS[LX.task],tab=LX.tab||'prog';
 const sel=LX.sel,one=sel.length?LX_FIX.find(f=>f.id===sel[0]):null,v=one?lxLive(one.id):null;
 const top=`<div class="cs-top"><b>LUMEN 24</b><span class="small muted">lighting console</span><span style="flex:1"></span>${['patch','prog','cues'].map(t=>`<button data-tab="${t}" class="${tab===t?'on':''}">${{patch:'Patch',prog:'Programmer',cues:'Cue list'}[t]}</button>`).join('')}<button id="lxx">Close</button></div>
 <div class="cs-task">${T?`<b>${LX.task+1}/${LX_TASKS.length} · ${esc(T.t)}</b><span>${esc(T.d)}</span><span id="lxhint" class="small" style="color:var(--accent)"></span>${T.run?`<button id="lxrun" class="primary">Start the calls</button>`:`<button id="lxck" class="primary">Check</button>`}`:`<b>Lighting lessons done.</b><span>Build your own looks. The rig is yours.</span>`}</div>`;
 let body='';
 if(tab==='patch'){const ov=lxOverlaps();body=`<div class="lx-patch"><div class="lx-plot"><b>Light plot</b>${LX_FIX.map(f=>`<div class="small">${f.id}. ${esc(f.n)} · ${LX_TYPES[f.t].n} · addr <b>${f.plot}</b></div>`).join('')}</div><div class="lx-plist">${LX_FIX.map(f=>{const r=lxRange(f.id);return `<div class="lx-prow ${ov.has(f.id)?'bad':lxPatchedOk(f.id)?'ok':''}"><span>${f.id}. ${esc(f.n)}</span><span class="muted small">${LX_TYPES[f.t].fp} ch</span><span><button data-pa="${f.id}:-10">−10</button><button data-pa="${f.id}:-1">−</button><b>${LX.addr[f.id]||'—'}</b><button data-pa="${f.id}:1">+</button><button data-pa="${f.id}:10">+10</button></span><span class="small muted">${r?r[0]+'–'+r[1]:'unpatched'}</span></div>`}).join('')}</div></div>`}
 else if(tab==='cues'){body=`<div class="lx-cues"><div class="lx-qlist">${LX.cues.length?LX.cues.map((q,i)=>`<div class="lx-q ${i===LX.cur?'cur':''}"><b>Q${q.n}</b><span class="small muted">fade ${q.fade}s</span><span class="small">${LX_FIX.filter(f=>q.s[f.id].i>.02).length} fixtures on</span></div>`).join(''):'<div class="muted small">No cues recorded yet.</div>'}</div><div class="lx-play"><button id="lxback">BACK</button><button id="lxgo" class="primary lx-big">GO</button><div class="small muted">Next: Q${Math.min(LX.cur+2,LX.cues.length)||'-'}</div></div></div>`}
 else{body=`<div class="lx-prog"><div class="lx-fix"><div class="small muted">Fixtures</div><div class="lx-grid">${LX_FIX.map(f=>`<button data-fx="${f.id}" class="${sel.includes(f.id)?'on':''}">${f.id}<br><span class="small">${esc(f.n)}</span></button>`).join('')}</div><div class="small muted" style="margin-top:6px">Groups</div><div>${Object.keys(LX_GROUPS).map(g=>`<button data-gr="${g}">${g}</button>`).join('')}<button data-gr="">Clear</button></div></div>
  <div class="lx-attr">${one?`<div class="cs-sec"><h4>Intensity</h4><input type="range" id="lxint" min="0" max="100" value="${Math.round(v.i*100)}" style="flex:1;accent-color:#d9a04a"><b id="lxiv">${Math.round(v.i*100)}%</b><button data-iv="0">0</button><button data-iv="50">50</button><button data-iv="80">80</button><button data-iv="100">Full</button></div>
   ${one.t!=='leko'?`<div class="cs-sec"><h4>Color</h4>${Object.entries(LX_COLORS).map(([n,c])=>`<button data-col="${n}" style="border-color:rgb(${c.map(x=>Math.round(x*255)).join(',')})">${n}</button>`).join('')}</div>`:''}
   ${one.t==='mover'?`<div class="cs-sec"><h4>Position</h4><canvas id="lxpad" width="240" height="120" style="border-radius:6px;background:#0f1013;touch-action:none"></canvas><div>${Object.keys(LX_POS).map(n=>`<button data-pos="${n}">${n}</button>`).join('')}</div></div><div class="cs-sec"><h4>Beam</h4><span class="small muted">Gobo</span>${['Open','Dots','Breakup'].map((n,i)=>`<button data-gobo="${i}" class="${v.g===i?'on':''}">${n}</button>`).join('')}<span class="small muted">Zoom</span><button data-zm="-1">Narrow</button><button data-zm="1">Wide</button></div>`:''}`:'<div class="muted small">Select a fixture or a group to start programming.</div>'}
  <div class="cs-sec"><h4>Record</h4><span class="small muted">Fade</span><button data-fd="-1">−</button><b>${LX.fade}s</b><button data-fd="1">+</button><button id="lxrec" class="primary">Record Q${LX.cues.length+1}</button><button id="lxclr">Release programmer</button><span class="small muted">Grand master</span><input type="range" id="lxgm" min="0" max="100" value="${Math.round(LX.gm*100)}" style="width:90px;accent-color:#d9a04a"><button id="lxbo" class="${LX.bo?'mute':''}">Blackout</button></div></div></div>`}
 return top+body}
function lxUI(){const R=$('#lxroot');if(!R)return;R.innerHTML=lxHTML();const q=(s)=>R.querySelectorAll(s);
 q('[data-tab]').forEach(b=>b.onclick=()=>{LX.tab=b.dataset.tab;lxUI()});$('#lxx').onclick=lxClose;
 q('[data-pa]').forEach(b=>b.onclick=()=>{const [id,d]=b.dataset.pa.split(':').map(Number);LX.addr[id]=clamp((LX.addr[id]||0)+d,0,512);lxUI()});
 q('[data-fx]').forEach(b=>b.onclick=()=>{const id=+b.dataset.fx;LX.sel=LX.sel.includes(id)?LX.sel.filter(x=>x!==id):[...LX.sel,id];lxUI()});
 q('[data-gr]').forEach(b=>b.onclick=()=>{LX.sel=b.dataset.gr?LX_GROUPS[b.dataset.gr].slice():[];lxUI()});
 const it=$('#lxint');if(it)it.oninput=()=>{lxSet(()=>({i:it.value/100}));$('#lxiv').textContent=it.value+'%'};
 q('[data-iv]').forEach(b=>b.onclick=()=>{lxSet(()=>({i:b.dataset.iv/100}));lxUI()});
 q('[data-col]').forEach(b=>b.onclick=()=>{lxSet(f=>f.t==='leko'?{}:{c:LX_COLORS[b.dataset.col].slice()});lxUI()});
 q('[data-pos]').forEach(b=>b.onclick=()=>{lxSet(f=>f.t==='mover'?{p:LX_POS[b.dataset.pos].slice()}:{});lxUI()});
 q('[data-gobo]').forEach(b=>b.onclick=()=>{lxSet(f=>f.t==='mover'?{g:+b.dataset.gobo}:{});lxUI()});
 q('[data-zm]').forEach(b=>b.onclick=()=>{lxSet((f,c)=>f.t==='mover'?{z:clamp((c.z||.5)+b.dataset.zm*.2,0,1)}:{})});
 q('[data-fd]').forEach(b=>b.onclick=()=>{LX.fade=clamp(LX.fade+ +b.dataset.fd,0,20);lxUI()});
 const rec=$('#lxrec');if(rec)rec.onclick=()=>{lxRecord();lxUI()};const cl=$('#lxclr');if(cl)cl.onclick=()=>{LX.prog={};if(LX.cur>=0)LX.out=JSON.parse(JSON.stringify(LX.cues[LX.cur].s));toast('Programmer released.');lxUI()};
 const gm=$('#lxgm');if(gm)gm.oninput=()=>{LX.gm=gm.value/100};const bo=$('#lxbo');if(bo)bo.onclick=()=>{LX.bo=!LX.bo;lxUI()};
 const go=$('#lxgo');if(go)go.onclick=()=>{lxGo(LX.cur+1);lxUI()};const bk=$('#lxback');if(bk)bk.onclick=()=>{lxGo(Math.max(0,LX.cur-1));lxUI()};
 const ck=$('#lxck');if(ck)ck.onclick=lxCheck;const rn=$('#lxrun');if(rn)rn.onclick=lxRunShow;
 const pad=$('#lxpad');if(pad){const draw=()=>{const x=pad.getContext('2d'),sx=v=>(v-118)/52*240,sz=v=>(v-400)/16*120;x.fillStyle='#0f1013';x.fillRect(0,0,240,120);x.fillStyle='#2a2b31';x.fillRect(sx(120),sz(402),sx(168)-sx(120),sz(414)-sz(402));x.fillStyle='#9b978f';x.font='10px system-ui';x.fillText('stage (audience at bottom)',6,12);Object.entries(LX_POS).forEach(([n,p])=>{x.fillStyle='#55575f';x.beginPath();x.arc(sx(p[0]),sz(p[1]),3,0,7);x.fill()});
   LX.sel.forEach(id=>{const f=LX_FIX.find(z=>z.id===id);if(f.t!=='mover')return;const p=lxLive(id).p;x.fillStyle='#d9a04a';x.beginPath();x.arc(sx(p[0]),sz(p[1]),6,0,7);x.fill()})};
  const mv=e=>{const r=pad.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*240,pz=(e.clientY-r.top)/r.height*120;lxSet(f=>f.t==='mover'?{p:[118+px/240*52,400+pz/120*16]}:{});draw()};pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);mv(e);pad.onpointermove=mv};pad.onpointerup=()=>{pad.onpointermove=null};draw()}}
function lxCheck(){const T=LX_TASKS[LX.task];const h=T.ck();if(h){$('#lxhint').textContent=h;LX.miss++;beep(260,.12);return}beep(990,.12);toast('Done: '+T.t);LX.task++;lxUI()}
/* the stage manager calls the cue stack: standby, then go */
function lxRunShow(){if(LX.cues.length<4){$('#lxhint').textContent='Record cues 1 to 4 first.';return}LX.tab='cues';LX.to=null;LX.cur=-1;LX.out=JSON.parse(JSON.stringify(LX.cues[3].s));lxUI();let n=0,score=0;
 const call=()=>{if(n>=4){const ok=score>=3;toast(ok?'Clean show. Every cue on time.':`You hit ${score} of 4 cues on time.`);if(ok){LX.task++;lxUI();if(LX.onDone){const f=LX.onDone;LX.onDone=null;setTimeout(()=>f(LX.miss),500)}}else lxUI();return}
  const q=n+1;const sb=`Standby lighting cue ${q}.`;$('#lxhint').textContent='SM: '+sb;speakLine(sb,{voice:hostVoice('sm',0)},()=>{});
  const wait=2500+Math.random()*2500;LX.window=null;setTimeout(()=>{const g=`Lighting cue ${q}, go.`;$('#lxhint').textContent='SM: '+g;speakLine(g,{voice:hostVoice('sm',0)},()=>{});LX.window=performance.now()+300},wait);
  const go=$('#lxgo');if(go)go.onclick=()=>{const now=performance.now();if(!LX.window){toast('Early. Wait for the go.');beep(260,.1)}else if(now<LX.window+1600){score++;beep(990,.08);toast('Cue '+q+': on time.')}else{toast('Cue '+q+': late.');beep(440,.1)}lxGo(n);LX.window=null;n++;setTimeout(call,1800)}};
 call()}
function lxOpen(onDone){lxBuild3D();LX.on=true;LX.onDone=onDone||null;let R=$('#lxroot');if(!R){R=document.createElement('div');R.id='lxroot';document.body.appendChild(R)}R.hidden=false;LX.tab=LX.tab||(LX.task===0?'patch':'prog');lxUI();OV={live:false,update(){if(just('b'))lxClose()}}}
function lxClose(){LX.on=false;const R=$('#lxroot');if(R)R.hidden=true;OV=null}
/* view from the house while the console is up; house lights down */
function lxFrame(dt){if(!LX.built)return;lxTick(dt);if(!LX.on)return;THEATER_LIGHTS.forEach(l=>l.intensity*=.08);sun.intensity*=.1;hemi.intensity*=.15;camera.position.set(144,6.2,450);camera.lookAt(144,-1.5,409)}
TRAIN_JOBS.push({id:'lightdesk',n:'Program the lighting console',ic:'🎚️',stat:'LGT',xp:80,blurb:'Patch the rig, program looks, record cues with fades, run the show on calls.',
 intro:'The rig is hung: six front lights, four LED backlights and two moving spots. Sit at the lighting console at front of house and program tonight\'s show.',
 steps:[{k:'get',at:'foh',l:'Sit down at the lighting console',t:'Get to the lighting console at front of house'},{k:'tool',tool:'lxdesk',at:'foh',l:'Program the show',t:'Patch, program and run the cues',why:'Patch to the plot, build looks in the programmer, record cues with fades, and take them on the call.'}]});

window.__LX=LX;window.__lxOpen=lxOpen;Object.assign(ROLE_CERTS,{L1:[...(ROLE_CERTS.L1||[]),'hands-lightdesk']});

/* ================= CAMERA OPERATING: a real broadcast camera on a fluid head =================
   2/3-inch sensor and a 20x zoom (8.5 to 170 mm). Zoom sets the field of view from real optics,
   focus uses a real depth-of-field calculation, and iris, ND, gain and shutter set exposure in stops. */
const CO={on:false,yaw:0,pitch:0,vy:0,vp:0,f:8.5,focus:6,N:11,nd:2,gain:0,shut:60,K:5600,task:0,miss:0,tally:0,call:null,fov0:null,pos:[135,2.15,447],peeps:null,t:0,bf:false,stopsCache:0,blur:0};
const CO_SENSOR=[9.59,5.39],CO_NDS=[0,2,4,6],CO_SHUT=[30,50,60,100,120,250,500,1000];
const coVfov=f=>2*Math.atan(CO_SENSOR[1]/(2*f))*180/Math.PI;
function coStops(){return (CO.ext?-2:0)+Math.log2(16/(CO.N*CO.N))+Math.log2(60/CO.shut)+CO.gain/6-CO_NDS[CO.nd]}
function coSubDist(p){return Math.hypot(p[0]-CO.pos[0],p[1]-CO.pos[1],p[2]-CO.pos[2])}
function coBlurPx(dist){const f=CO.f,s=dist*1000,sf=Math.max(CO.focus*1000,f*1.5);const c=(f*f/(CO.N*(sf-f)))*Math.abs(s-sf)/s;return clamp(c/CO_SENSOR[0]*innerWidth*.5,0,14)}
/* performers on stage */
function coPeople(){if(CO.peeps)return;const mk=(x,z,yaw,shirt)=>{const P_=person(hgLook(shirt),{keep:true});scene.remove(P_.g);TR.grp.add(P_.g);P_.g.position.set(x,1,z);P_.g.rotation.y=yaw;return P_};
 CO.peeps={singer:mk(144,410.6,0,'#7a2f4a'),gtr:mk(151,408.6,-.3,'#2f4a6b'),drum:mk(144,404.4,0,'#3a3a3a')};
 const d=CO.peeps.drum;d.g.position.y=1.3-.47;d.hipL.rotation.x=d.hipR.rotation.x=-1.45;d.kneeL.rotation.x=d.kneeR.rotation.x=1.5;
 const gt=CO.peeps.gtr;const body=new THREE.Mesh(new THREE.BoxGeometry(.38,.12,.05),mc('#8a4b22',.5));body.position.set(.05,1.05,.22);body.rotation.z=.4;gt.g.add(body);const neck=new THREE.Mesh(new THREE.BoxGeometry(.5,.04,.03),mc('#3b2a1e',.6));neck.position.set(-.3,1.2,.22);neck.rotation.z=.4;gt.g.add(neck)}
function coSinger(){return CO.peeps&&CO.peeps.singer.g.position}
function coAnimPeople(dt){if(!CO.peeps)return;const s=CO.peeps.singer,t=CO.t;let vx=0;if(CO.walk){const nx=144+Math.sin((t-CO.walk)*.32)*6;vx=nx-s.g.position.x;s.g.position.x=nx;s.g.rotation.y=vx>0?.9:-.9}else{s.g.rotation.y=Math.sin(t*.4)*.25}
 const sw=Math.abs(vx)>.001?Math.sin(t*7)*.5:0;s.hipL.rotation.x=sw;s.hipR.rotation.x=-sw;s.shR.rotation.x=-1.1+Math.sin(t*1.3)*.1;s.elR.rotation.x=-1.2;
 const g=CO.peeps.gtr;g.shL.rotation.x=-.9;g.shR.rotation.x=-.6+Math.sin(t*9)*.15;const d=CO.peeps.drum;d.shL.rotation.x=-.8+Math.abs(Math.sin(t*6.3))*.5;d.shR.rotation.x=-.8+Math.abs(Math.sin(t*3.1))*.5}
/* framing: where a subject lands in the frame */
function coProj(x,y,z){const v=new THREE.Vector3(x,y,z).project(camera);return v}
function coFrameOf(P_){const p=P_.g.position,feet=coProj(p.x,p.y,p.z),head=coProj(p.x,p.y+1.78,p.z),eye=coProj(p.x,p.y+1.62,p.z);return {hf:(head.y-feet.y)/2,cx:(head.x+feet.x)/2,top:head.y,eye:eye.y,inFront:head.z<1}}
const CO_SHOTS={
 wide:{call:'Camera 2, give me a wide of the whole stage.',ck:()=>{const a=coProj(131,1.5,410),b=coProj(157,1.5,410);return Math.abs(a.x)<.98&&Math.abs(b.x)<.98&&(b.x-a.x)>1.15?'':'Get both ends of the stage in, and fill the frame.'}},
 med:{call:'Camera 2, medium shot on the singer. Waist up.',who:'singer',ck:()=>{const r=coFrameOf(CO.peeps.singer);if(Math.abs(r.cx)>.25)return 'Center the singer.';if(r.hf<1.1)return 'Too wide. Waist up.';if(r.hf>2.4)return 'Too tight for a medium.';return r.top<.4||r.top>1.05?'Watch the headroom.':''}},
 tight:{call:'Camera 2, tight on the singer. Head and shoulders.',who:'singer',ck:()=>{const r=coFrameOf(CO.peeps.singer);if(Math.abs(r.cx)>.2)return 'Center her.';if(r.hf<2.3)return 'Tighter. Head and shoulders. Use the 2x extender if you run out of zoom.';if(r.hf>6)return 'Too tight. You cut off her chin.';return r.eye<.05||r.eye>.75?'Put her eyes in the upper third.':''}},
 gtr:{call:'Camera 2, find the guitar player. Medium shot.',who:'gtr',ck:()=>{const r=coFrameOf(CO.peeps.gtr);if(Math.abs(r.cx)>.25)return 'Center the guitar player.';if(r.hf<1)return 'Too wide. Waist up.';return r.hf>2.6?'Too tight for a medium.':''}}};
const CO_TASKS=[
 {t:'White balance',d:'The stage is lit with tungsten. Set the color temperature to match the light (around 3200 K) so skin looks right.',ck:()=>CO.K>=3000&&CO.K<=3400?'':'Set color temperature between 3000 K and 3400 K.'},
 {t:'Clean the lens',d:'Dust and a fingerprint on the front element. The real routine: blower first to get the grit off, then lens tissue in small circles from the center out. Never wipe grit across the glass.',dirt:['dust','smudge'],ck:()=>LENS.specks.length?'Blow the dust off first.':lensDirtyNow()?'Still smudged. Keep wiping in circles.':''},
 {t:'Expose the shot',d:'Get the exposure meter to zero (within half a stop). Keep the shutter at 1/60 for this 30p show and gain at 6 dB or less. Use iris and ND.',ck:()=>{const s=coStops();if(CO.shut<50||CO.shut>100)return 'Shutter should be 1/60 (1/50 to 1/100 is acceptable).';if(CO.gain>6)return 'Too much gain. You are adding noise. Open the iris or drop ND instead.';return Math.abs(s)<=.5?'':`Exposure is ${s>0?'+':''}${s.toFixed(1)} stops.`}},
 {t:'Set focus the broadcast way',d:'Zoom all the way in on the singer\'s face (at least 120 mm), focus sharp on her eyes, then zoom back out. A good lens holds focus through the zoom.',ck:()=>CO.bf?'':(CO.f<120?'Zoom in to at least 120 mm first.':'Focus sharp on her, then press Check.'),hook:()=>{if(CO.f>=120&&coBlurPx(coSubDist([coSinger().x,coSinger().y+1.6,coSinger().z]))<1.2)CO.bf=true}},
 {t:'Take the calls',d:'The director calls shots. You are 37 m from the stage, so tight shots need the 2x extender (it costs 2 stops of light). Frame it, press Ready, and when your tally goes red you are on air. Hold it steady and in focus until the director moves on.',calls:['wide','med','tight','gtr']},
 {t:'Follow the singer',d:'She is going to walk the stage. Stay with her in a medium shot, smooth and centered, while you are on air.',follow:true}];
/* ---------- UI ---------- */
function coHTML(){const T=CO_TASKS[CO.task];return `<div id="covf"><div class="co-safe"></div><div class="co-cross"></div><div id="cotally"></div><div id="cocall"></div><div id="conoise"></div><div id="cotint"></div></div>
 <div class="co-bar"><span id="coinfo"></span><span class="co-meter"><i id="coexp"></i></span><span id="cozeb"></span></div>
 <div class="co-task">${T?`<b>${CO.task+1}/${CO_TASKS.length} · ${esc(T.t)}</b><span>${esc(T.d)}</span><span id="cohint" style="color:var(--accent)"></span>${T.calls||T.follow?`<button id="costart" class="primary">${T.follow?'Start':'Start the calls'}</button><button id="coready">Ready</button>`:`<button id="cock" class="primary">Check</button>`}`:'<b>Camera lessons done.</b><span>Practice your shots.</span>'}<button id="cox">Close</button></div>
 <div class="co-ctl">${[['Zoom','zw','W','zt','T'],['Focus','fn','Near','ff','Far'],['Iris','io','Open','ic','Close'],['Gain','g-','−','g+','+'],['WB','k-','Cooler K−','k+','K+']].map(([n,a,al,b,bl])=>`<div class="co-g"><span>${n}</span><button data-c="${a}">${al}</button><button data-c="${b}">${bl}</button></div>`).join('')}
 <div class="co-g"><span>EXT</span><button data-c="ext">2x extender</button></div><div class="co-g"><span>Lens</span>${lensTools()}</div><div class="co-g"><span>ND</span><button data-c="nd">Cycle ND</button></div><div class="co-g"><span>Shutter</span><button data-c="sh">Cycle</button></div><div class="small muted">Drag the picture or use WASD / arrows to pan and tilt</div></div>`}
function coUI(){let R=$('#coroot');if(!R){R=document.createElement('div');R.id='coroot';document.body.appendChild(R)}R.hidden=false;R.innerHTML=coHTML();
 const rep=(el,fn)=>{let t=null;const go=()=>{fn();t=setTimeout(go,t?45:300)};el.onpointerdown=e=>{e.preventDefault();go()};el.onpointerup=el.onpointerleave=el.onpointercancel=()=>{clearTimeout(t);t=null}};
 R.querySelectorAll('[data-c]').forEach(b=>{const c=b.dataset.c;const fn=()=>{if(c==='zw')CO.f=Math.max(8.5,CO.f/1.05);if(c==='zt')CO.f=Math.min(CO.ext?340:170,CO.f*1.05);if(c==='ext'){CO.ext=!CO.ext;CO.f=CO.ext?Math.min(340,CO.f*2):Math.max(8.5,CO.f/2)}if(c==='fn')CO.focus=Math.max(.8,CO.focus/1.04);if(c==='ff')CO.focus=Math.min(120,CO.focus*1.04);
  const NS=[1.8,2,2.8,4,5.6,8,11,16,22];if(c==='io')CO.N=NS[Math.max(0,NS.indexOf(CO.N)-1)];if(c==='ic')CO.N=NS[Math.min(NS.length-1,NS.indexOf(CO.N)+1)];if(c==='g-')CO.gain=Math.max(-3,CO.gain-3);if(c==='g+')CO.gain=Math.min(36,CO.gain+3);if(c==='k-')CO.K=Math.max(2000,CO.K-100);if(c==='k+')CO.K=Math.min(9000,CO.K+100);
  if(c==='nd')CO.nd=(CO.nd+1)%4;if(c==='sh')CO.shut=CO_SHUT[(CO_SHUT.indexOf(CO.shut)+1)%CO_SHUT.length]};
  if(['zw','zt','fn','ff','k-','k+'].includes(c))rep(b,fn);else b.onclick=fn});
 const vf=$('#covf');vf.onpointerdown=e=>{vf.setPointerCapture(e.pointerId);let lx=e.clientX,ly=e.clientY;vf.onpointermove=m=>{const k=coVfov(CO.f)/innerHeight*Math.PI/180;CO.vy-=(m.clientX-lx)*k*.9/Math.max(.016,CO.dt||.016)*.06;CO.vp-=(m.clientY-ly)*k*.9/Math.max(.016,CO.dt||.016)*.06;lx=m.clientX;ly=m.clientY}};vf.onpointerup=()=>{vf.onpointermove=null};
 if(LENS.cv&&LENS.host==='co'){const sp=LENS.cv.nextSibling;$('#covf').appendChild(LENS.cv);if(sp&&sp.className==='lensspecks')$('#covf').appendChild(sp)}else{lensDetach();lensAttach($('#covf'),()=>CO.tally===2);LENS.host='co';LENS.onAir.warn=()=>{if(!CO.warned){CO.warned=1;CO.miss++;toast('Never wipe the lens while your tally is red. You are on air.');setTimeout(()=>CO.warned=0,3000)}}}lensWire(R);
 {const T_=CO_TASKS[CO.task];if(T_&&T_.dirt&&CO.dirtied!==CO.task){CO.dirtied=CO.task;T_.dirt.forEach(lensDirty)}}
 const ck=$('#cock');if(ck)ck.onclick=coCheck;const st=$('#costart');if(st)st.onclick=coStartCalls;const rd=$('#coready');if(rd)rd.onclick=coReady;$('#cox').onclick=coClose}
function coCheck(){const T=CO_TASKS[CO.task];const h=T.ck();if(h){$('#cohint').textContent=h;CO.miss++;beep(260,.12);return}beep(990,.12);toast('Done: '+T.t);CO.task++;coUI()}
function coSay(t){$('#cocall').textContent='Director: '+t;speakLine(t,{voice:hostVoice('director',1)},()=>{})}
function coStartCalls(){const T=CO_TASKS[CO.task];if(T.follow){CO.walk=CO.t;CO.tally=2;CO.follow={on:0,tot:0,start:CO.t};coSay('Stay with her. You are on air.');return}CO.queue=T.calls.slice();CO.score=0;coNext()}
function coNext(){if(CO.queue&&CO.queue.length===2&&!CO.smudged){CO.smudged=1;CO.tally=0;lensDirty(pick(['smudge','dust']));CO.waitClean=true;coSay('Camera 2, you have something on your lens. Clean it now, I am staying off you.');$('#cohint').textContent='Blower first if there is dust, then tissue. Your tally is off, so you are safe to clean.';return}
 const k=CO.queue&&CO.queue.shift();CO.tally=0;if(!k){const ok=CO.score>=3;coSay(ok?'Nice work, camera 2. Clear.':'Clear. Let\'s run those again.');if(ok){CO.task++;setTimeout(coUI,1200)}else setTimeout(()=>{CO.queue=null;coUI()},1500);return}CO.call=k;CO.tally=1;coSay(CO_SHOTS[k].call)}
function coReady(){if(CO.waitClean){$('#cohint').textContent='Clean your lens first.';return}if(!CO.call)return;if(lensDirtyNow()){$('#cohint').textContent='Your lens is dirty. Clean it before you go on air.';return}const h=CO_SHOTS[CO.call].ck();const who=CO_SHOTS[CO.call].who;const sharp=who?coBlurPx(coSubDist(coSubPos(who)))<1.6:true;if(h||!sharp){$('#cohint').textContent=h||'It is soft. Fix your focus.';CO.miss++;beep(260,.1);return}
 coSay('Take two.');CO.tally=2;CO.hold={t:0,bad:0};$('#cohint').textContent='You are on air. Hold it steady.'}
function coSubPos(who){const p=CO.peeps[who].g.position;return [p.x,p.y+1.6,p.z]}
function coFrame(dt){if(!CO.on)return;CO.t+=dt;lensFrame();if(CO.waitClean&&!lensDirtyNow()){CO.waitClean=false;coSay('Thanks, two. Back to it.');setTimeout(coNext,1600)}CO.dt=dt;coAnimPeople(dt);const ax=axes();const sl=Math.max(.15,Math.min(1,20/CO.f));CO.vy+=(-ax.x)*dt*1.6*sl;CO.vp+=(-ax.y)*dt*1.1*sl;
 CO.vy*=Math.pow(.02,dt);CO.vp*=Math.pow(.02,dt);CO.yaw+=CO.vy*dt;CO.pitch=clamp(CO.pitch+CO.vp*dt,-.6,.4);
 const fv=coVfov(CO.f);if(CO.fov0==null)CO.fov0=camera.fov;camera.fov=fv;camera.updateProjectionMatrix();camera.position.set(...CO.pos);camera.rotation.set(CO.pitch,CO.yaw,0,'YXZ');
 const stops=coStops();renderer.toneMappingExposure*=Math.pow(2,clamp(stops,-4,4)*.85);
 const sp=coSinger();const target=CO.call&&CO_SHOTS[CO.call].who?coSubPos(CO_SHOTS[CO.call].who):sp?[sp.x,sp.y+1.6,sp.z]:[144,2.6,410];const blur=coBlurPx(coSubDist(target));renderer.domElement.style.filter=blur>.3?`blur(${blur.toFixed(1)}px)`:'';
 const T=CO_TASKS[CO.task];if(T&&T.hook)T.hook();
 const tint=$('#cotint');if(tint){const dK=(CO.K-3200)/2400;tint.style.background=dK>0?'#ff8a1f':'#3a7bff';tint.style.opacity=clamp(Math.abs(dK)*.28,0,.32)}const nz=$('#conoise');if(nz)nz.style.opacity=clamp(CO.gain/36,0,.5);
 const info=$('#coinfo');if(info)info.textContent=`${Math.round(CO.f)} mm  ·  F${CO.N}  ·  ND ${['CLEAR','1/4','1/16','1/64'][CO.nd]}${CO.ext?'  ·  EXT 2x':''}  ·  ${CO.gain>=0?'+':''}${CO.gain} dB  ·  1/${CO.shut}  ·  ${CO.K} K  ·  focus ${CO.focus<10?CO.focus.toFixed(1):Math.round(CO.focus)} m`;
 const em=$('#coexp');if(em){em.style.left=(50+clamp(stops,-3,3)/3*48)+'%';em.style.background=Math.abs(stops)<=.5?'#82ad8b':'#d9a04a'}const zb=$('#cozeb');if(zb)zb.textContent=stops>1?'ZEBRA: highlights clipping':stops<-1.5?'UNDER':'';
 const tl=$('#cotally');if(tl)tl.style.borderColor=CO.tally===2?'#e0463a':CO.tally===1?'#5fae6c':'transparent';
 if(CO.tally===2&&CO.hold&&CO.call){CO.hold.t+=dt;const mv=Math.abs(CO.vy)+Math.abs(CO.vp);const bad=CO_SHOTS[CO.call].ck()||mv>.06*sl;if(bad)CO.hold.bad+=dt;if(CO.hold.t>3.2){if(CO.hold.bad<.8){CO.score++;beep(990,.08)}else{CO.miss++;toast('That shot drifted on air.')}CO.hold=null;CO.call=null;$('#cohint').textContent='';setTimeout(coNext,900)}}
 if(CO.follow){const r=coFrameOf(CO.peeps.singer);CO.follow.tot+=dt;if(Math.abs(r.cx)<.25&&r.hf>1&&r.hf<2.8&&coBlurPx(coSubDist(coSubPos('singer')))<2.2)CO.follow.on+=dt;$('#cohint').textContent=`On her ${Math.round(100*CO.follow.on/Math.max(.1,CO.follow.tot))}% of the time`;
  if(CO.t-CO.follow.start>14){const pct=CO.follow.on/CO.follow.tot;CO.walk=null;CO.tally=0;const f=CO.follow;CO.follow=null;if(pct>=.7){coSay('Beautiful. Clear.');CO.task++;setTimeout(()=>{coUI();if(CO.onDone){const d=CO.onDone;CO.onDone=null;d(CO.miss)}},1200)}else{coSay(`You were on her ${Math.round(pct*100)} percent of the time. Again.`);CO.miss++}}}}
function coOpen(onDone){coPeople();CO.on=true;CO.onDone=onDone||null;if(CO.task===0){CO.yaw=Math.atan2(-(144-CO.pos[0]),-(410-CO.pos[2]));CO.pitch=-.03}coUI();OV={live:false,update(){if(just('b'))coClose()}};toast('You are on Camera 2. Wear the headset: the director calls your shots.')}
function coClose(){CO.on=false;lensDetach();LENS.host=null;CO.dirtied=null;CO.tally=0;CO.walk=null;CO.follow=null;const R=$('#coroot');if(R)R.hidden=true;renderer.domElement.style.filter='';if(CO.fov0!=null){camera.fov=CO.fov0;camera.updateProjectionMatrix()}OV=null}
TRAIN_JOBS.push({id:'camop',n:'Operate a broadcast camera',ic:'📹',stat:'CAM',xp:80,blurb:'White balance, exposure, focus, framing on the director\'s calls, following talent.',
 intro:'You are Camera 2 tonight, on the riser in the house. The band is on stage. Set up your camera, then take the director\'s calls.',
 steps:[{k:'get',at:'cam',l:'Get on the camera',t:'Get on Camera 2 in the house'},{k:'tool',tool:'camop',at:'cam',l:'Run Camera 2',t:'Set up the camera and take the calls',why:'Balance, expose and focus before the show. Then frame fast, hold steady on air, and stay with the talent.'}]});

window.__CO=CO;Object.assign(ROLE_CERTS,{CAM:[...(ROLE_CERTS.CAM||[]),'hands-camop']});
window.__PL=PL;window.__HG=HG;window.__hang=hangEnter;window.__hgHelp=()=>hgIssueHelp();
window.__LIFE=LIFE;
window.__setCam=y=>{CAM.yaw=y};
window.__acad={sit:()=>acadSit(),left:()=>orientLeft()};
window.__LENS=LENS;window.__lensCount=()=>[LENS.specks.length,LENS.init?lensCount()/LENS.init:0];
window.__lensRub=(a,b)=>lensRub(a,b);
window.__GD=GD;window.__enterGarden=()=>enterGarden();
