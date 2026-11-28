import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game'), menu = $('menu'), gameHud = $('gameHud'), hotbar = $('hotbar');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bd8f1);
scene.fog = new THREE.Fog(0x9bd8f1, 38, 100);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .1, 180);
camera.position.set(7, 7, 12);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true;
scene.add(new THREE.HemisphereLight(0xe4f6ff, 0x65834c, 2));
const sun = new THREE.DirectionalLight(0xfff3d4, 2.2); sun.position.set(25, 40, 15); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);
const mats = {
  grass:new THREE.MeshLambertMaterial({color:0x70b83f}), dirt:new THREE.MeshLambertMaterial({color:0x8c6544}), stone:new THREE.MeshLambertMaterial({color:0x92999b}),
  wood:new THREE.MeshLambertMaterial({color:0x9c7047}), glass:new THREE.MeshLambertMaterial({color:0x9be5ef,transparent:true,opacity:.58}),
  lamp:new THREE.MeshStandardMaterial({color:0xffd75d,emissive:0xffb52b,emissiveIntensity:.7}), leaves:new THREE.MeshLambertMaterial({color:0x459443})
};
const cube = new THREE.BoxGeometry(1,1,1), blocks = new Map();
const key=(x,y,z)=>`${x},${y},${z}`;
function addBlock(x,y,z,type,save=true){const k=key(x,y,z); if(blocks.has(k))return; const mesh=new THREE.Mesh(cube,mats[type]||mats.grass);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;mesh.userData={x,y,z,type};scene.add(mesh);blocks.set(k,mesh);if(save)scheduleSave();}
function clearBlocks(){for(const mesh of blocks.values())scene.remove(mesh);blocks.clear();}
function heightAt(x,z){return Math.floor(2+Math.sin(x*.22)*.45+Math.cos(z*.2)*.5);}
function makeWorld(park=false){clearBlocks();const extent=park?22:20;for(let x=-extent;x<=extent;x++)for(let z=-extent;z<=extent;z++){const h=park?0:heightAt(x,z);for(let y=-2;y<=h;y++)addBlock(x,y,z,y===h?'grass':y>h-2?'dirt':'stone',false);}
  // Small, original starter park landmarks for the preset world.
  if(park){for(let x=-7;x<=7;x++){addBlock(x,1,-7,'stone',false);addBlock(x,1,7,'stone',false);}for(let z=-7;z<=7;z++){addBlock(-7,1,z,'stone',false);addBlock(7,1,z,'stone',false);}for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)addBlock(x,1,z,'dirt',false);}
  for(let i=0;i<11;i++){const x=-15+(i*13)%30,z=-15+(i*17)%30;if(Math.abs(x)<4&&Math.abs(z)<4)continue;const y=(park?0:heightAt(x,z))+1;for(let yy=y;yy<y+3;yy++)addBlock(x,yy,z,'wood',false);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)addBlock(x+dx,y+3,z+dz,'leaves',false);}
  camera.position.set(7,park?5:7,12);camera.lookAt(0,2,0);scheduleSave();}

const controls=new PointerLockControls(camera,document.body);
let activeGame=false,selected=0,worldType='empty',isPhoto=false;
const types=['grass','dirt','stone','wood','glass','lamp'];
const slots=[...document.querySelectorAll('.slot')];
function selectSlot(n){selected=(n+slots.length)%slots.length;slots.forEach((s,i)=>s.classList.toggle('active',i===selected));}
function toast(msg){const el=$('toast');el.textContent=msg;el.style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.opacity=0,1800);}
function showPanel(id){for(const panel of document.querySelectorAll('.menu-card'))panel.classList.add('hidden');if(id)$(id).classList.remove('hidden');menu.classList.remove('hidden');}
function enterGame(lock=true){menu.classList.add('hidden');activeGame=true;gameHud.classList.remove('hidden');hotbar.classList.remove('hidden');if(innerWidth<700)$('mobileControls').classList.remove('hidden');if(lock&&!('ontouchstart'in window))controls.lock();else toast('화면을 드래그해 둘러보세요');}
function leaveGame(){activeGame=false;controls.unlock();menu.classList.remove('hidden');gameHud.classList.add('hidden');hotbar.classList.add('hidden');$('mobileControls').classList.add('hidden');document.body.classList.remove('photo-mode');isPhoto=false;showPanel('pausePanel');saveWorld();}
controls.addEventListener('lock',()=>{$('crosshair').style.display='block';});
controls.addEventListener('unlock',()=>{$('crosshair').style.display='none';if(activeGame&&!isPhoto){menu.classList.remove('hidden');showPanel('pausePanel');}});
$('soloButton').onclick=()=>showPanel('modePanel');
$('friendsButton').onclick=()=>{showPanel('modePanel');$('friendRoomButton').classList.remove('hidden');toast('친구와 온라인으로 함께하는 기능은 아직 준비 중이에요.');};
$('creativeButton').onclick=()=>{worldType='empty';$('friendRoomButton').classList.add('hidden');showPanel('worldPanel');};
$('friendRoomButton').onclick=()=>toast('온라인 방 기능은 아직 준비 중이에요.');
$('otherModeButton').onclick=()=>toast('크리에이티브 건축 모드에서 먼저 만나봐요!');
$('emptyWorldButton').onclick=()=>{makeWorld(false);enterGame();};
$('mumuWorldButton').onclick=()=>{worldType='park';makeWorld(true);enterGame();};
$('continueButton').onclick=()=>{if(loadWorld()){enterGame();toast('이전 작품을 불러왔어요!');}};
$('resumeButton').onclick=()=>enterGame();
$('saveHomeButton').onclick=()=>{saveWorld();activeGame=false;controls.unlock();gameHud.classList.add('hidden');hotbar.classList.add('hidden');$('mobileControls').classList.add('hidden');showPanel('homePanel');toast('작품이 저장되었어요!');};
$('saveButton').onclick=leaveGame;
$('helpButton').onclick=()=>showPanel('helpPanel');
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>showPanel(b.dataset.back==='mode'?'modePanel':'homePanel'));
let soundOn=false;$('soundButton').onclick=()=>{soundOn=!soundOn;$('soundButton').textContent=soundOn?'♫ 소리 끄기':'♫ 소리 켜기';toast('배경음악은 다음 업데이트에서 만나요.');};

function saveWorld(){try{const data={version:1,worldType,blocks:[...blocks.values()].map(m=>[m.userData.x,m.userData.y,m.userData.z,m.userData.type]),player:[camera.position.x,camera.position.y,camera.position.z]};localStorage.setItem('movingplayz-blockcraft-world',JSON.stringify(data));$('continueButton').classList.remove('hidden');}catch(e){toast('저장 공간이 부족해 저장하지 못했어요.');}}
let saveTimer;function scheduleSave(){clearTimeout(saveTimer);saveTimer=setTimeout(saveWorld,450);}
function loadWorld(){try{const data=JSON.parse(localStorage.getItem('movingplayz-blockcraft-world'));if(!data?.blocks)return false;clearBlocks();worldType=data.worldType||'empty';for(const [x,y,z,type] of data.blocks)addBlock(x,y,z,type,false);if(data.player)camera.position.set(...data.player);$('continueButton').classList.remove('hidden');return true;}catch{return false;}}
if(localStorage.getItem('movingplayz-blockcraft-world'))$('continueButton').classList.remove('hidden');else makeWorld(false);

const raycaster=new THREE.Raycaster();raycaster.far=7;const center=new THREE.Vector2(0,0);
function targetBlock(){raycaster.setFromCamera(center,camera);return raycaster.intersectObjects([...blocks.values()],false)[0];}
function breakBlock(){const hit=targetBlock();if(!hit)return;const {x,y,z}=hit.object.userData;if(y<=-2)return;scene.remove(hit.object);blocks.delete(key(x,y,z));scheduleSave();}
function placeBlock(){const hit=targetBlock();if(!hit)return;const p=hit.object.position.clone().add(hit.face.normal);const x=Math.round(p.x),y=Math.round(p.y),z=Math.round(p.z);if(camera.position.distanceTo(new THREE.Vector3(x,y,z))<1.25)return;addBlock(x,y,z,types[selected]);}
canvas.addEventListener('mousedown',e=>{if(!activeGame)return;if(e.button===0)breakBlock();if(e.button===2)placeBlock();});document.addEventListener('contextmenu',e=>e.preventDefault());
slots.forEach((s,i)=>s.onclick=()=>selectSlot(i));
addEventListener('keydown',e=>{if(/^Digit[1-6]$/.test(e.code))selectSlot(Number(e.code.slice(-1))-1);if(e.code==='Escape'&&activeGame&&!isPhoto){setTimeout(()=>{if(!controls.isLocked)leaveGame();},0);}});

// Basic creative movement and jumping. Pointer-lock mouse controls desktop; touch devices use the on-screen pad.
const keys={};addEventListener('keydown',e=>keys[e.code]=true);addEventListener('keyup',e=>keys[e.code]=false);
let vy=0,groundY=2;function terrainFloor(x,z){return worldType==='park'?1:heightAt(Math.round(x),Math.round(z))+1.65;}
function updateMovement(dt){if(!activeGame)return;const f=(keys.KeyW?1:0)-(keys.KeyS?1:0),r=(keys.KeyD?1:0)-(keys.KeyA?1:0);if(f||r){const speed=keys.ShiftLeft?8:5;controls.moveForward(f*speed*dt);controls.moveRight(r*speed*dt);}if(keys.Space&&camera.position.y<=terrainFloor(camera.position.x,camera.position.z)+.08)vy=7;vy-=18*dt;camera.position.y+=vy*dt;groundY=terrainFloor(camera.position.x,camera.position.z);if(camera.position.y<groundY){camera.position.y=groundY;vy=0;}}
for(const btn of document.querySelectorAll('[data-move]')){const code={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD'}[btn.dataset.move];const down=e=>{e.preventDefault();keys[code]=true;};const up=e=>{e.preventDefault();keys[code]=false;};btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointerleave',up);}
$('mobileJump').onclick=()=>{keys.Space=true;setTimeout(()=>keys.Space=false,120);};$('mobilePlace').onclick=placeBlock;$('mobileBreak').onclick=breakBlock;

$('photoButton').onclick=()=>openPhoto();$('photoModeButton').onclick=()=>openPhoto();
function openPhoto(){isPhoto=true;document.body.classList.add('photo-mode');$('photoOverlay').classList.remove('hidden');if(controls.isLocked)controls.unlock();}
$('exitPhotoButton').onclick=()=>{$('photoOverlay').classList.add('hidden');document.body.classList.remove('photo-mode');isPhoto=false;if(activeGame&&!('ontouchstart'in window))controls.lock();};
$('takePhotoButton').onclick=()=>{renderer.render(scene,camera);const a=document.createElement('a');a.download=`mumu-world-${new Date().toISOString().slice(0,10)}.png`;a.href=renderer.domElement.toDataURL('image/png');a.click();toast('멋진 작품을 사진으로 저장했어요!');};

let prev=performance.now();function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-prev)/1000,.05);prev=now;if(controls.isLocked)updateMovement(dt);else if(activeGame&&'ontouchstart'in window)updateMovement(dt);renderer.render(scene,camera);}requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
