import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

const canvas = document.getElementById('game');
const startScreen = document.getElementById('startScreen');
const playButton = document.getElementById('playButton');
const hotbar = document.getElementById('hotbar');
const crosshair = document.getElementById('crosshair');
const toast = document.getElementById('toast');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 28, 70);

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 200);
camera.position.set(8, 12, 18);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;

scene.add(new THREE.HemisphereLight(0xddeeff, 0x557744, 2.2));
const sun = new THREE.DirectionalLight(0xfff4c9, 2.4);
sun.position.set(30, 50, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = sun.shadow.camera.bottom = -40;
sun.shadow.camera.right = sun.shadow.camera.top = 40;
scene.add(sun);

const materials = {
  grass: new THREE.MeshLambertMaterial({ color: 0x67a72e }),
  dirt: new THREE.MeshLambertMaterial({ color: 0x825f3d }),
  stone: new THREE.MeshLambertMaterial({ color: 0x858585 }),
  wood: new THREE.MeshLambertMaterial({ color: 0x95643b }),
  leaves: new THREE.MeshLambertMaterial({ color: 0x3f9638 })
};
const box = new THREE.BoxGeometry(1, 1, 1);
const blocks = new Map();

function key(x, y, z) { return `${x},${y},${z}`; }
function addBlock(x, y, z, type) {
  const k = key(x, y, z);
  if (blocks.has(k)) return;
  const mesh = new THREE.Mesh(box, materials[type]);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData = { type, x, y, z };
  scene.add(mesh);
  blocks.set(k, mesh);
}

const SIZE = 18;
function terrainHeight(x, z) {
  return Math.floor(3 + Math.sin(x * .28) * 1.1 + Math.cos(z * .24) * 1.2 + Math.sin((x + z) * .16));
}
for (let x = -SIZE; x <= SIZE; x++) {
  for (let z = -SIZE; z <= SIZE; z++) {
    const h = terrainHeight(x, z);
    for (let y = -2; y <= h; y++) {
      const type = y === h ? 'grass' : y > h - 3 ? 'dirt' : 'stone';
      addBlock(x, y, z, type);
    }
  }
}

for (let i = 0; i < 18; i++) {
  const x = -13 + ((i * 7) % 27);
  const z = -13 + ((i * 11) % 27);
  if (Math.abs(x) < 3 && Math.abs(z) < 3) continue;
  const h = terrainHeight(x, z) + 1;
  for (let y = h; y < h + 4; y++) addBlock(x, y, z, 'wood');
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    if (Math.abs(dx) + Math.abs(dz) < 4) addBlock(x + dx, h + 3 + (Math.abs(dx) === 2 || Math.abs(dz) === 2 ? 0 : 1), z + dz, 'leaves');
  }
}

const controls = new PointerLockControls(camera, document.body);
playButton.addEventListener('click', () => controls.lock());
controls.addEventListener('lock', () => {
  startScreen.classList.add('hidden');
  hotbar.style.display = 'flex';
  crosshair.style.display = 'block';
});
controls.addEventListener('unlock', () => {
  if (!document.hidden) startScreen.classList.remove('hidden');
  hotbar.style.display = 'none';
  crosshair.style.display = 'none';
});

const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (/^Digit[1-5]$/.test(e.code)) selectSlot(Number(e.code.slice(-1)) - 1);
});
addEventListener('keyup', e => keys[e.code] = false);

let selected = 0;
const types = ['grass', 'dirt', 'stone', 'wood', 'leaves'];
const slots = [...document.querySelectorAll('.slot')];
function selectSlot(index) {
  selected = (index + slots.length) % slots.length;
  slots.forEach((slot, i) => slot.classList.toggle('active', i === selected));
}
slots.forEach((slot, i) => slot.addEventListener('click', () => selectSlot(i)));

const raycaster = new THREE.Raycaster();
const center = new THREE.Vector2(0, 0);
let velocityY = 0;
let grounded = false;

function solidAt(x, y, z) { return blocks.has(key(Math.round(x), Math.round(y), Math.round(z))); }
function canOccupy(pos) {
  const feet = [pos.x, pos.y - 1.55, pos.z];
  const head = [pos.x, pos.y + 0.45, pos.z];
  for (const p of [feet, head]) {
    if (solidAt(p[0] - .25, p[1], p[2] - .25) || solidAt(p[0] + .25, p[1], p[2] - .25) ||
        solidAt(p[0] - .25, p[1], p[2] + .25) || solidAt(p[0] + .25, p[1], p[2] + .25)) return false;
  }
  return true;
}

canvas.addEventListener('mousedown', e => {
  if (!controls.isLocked) return;
  raycaster.setFromCamera(center, camera);
  raycaster.far = 6;
  const hit = raycaster.intersectObjects([...blocks.values()], false)[0];
  if (!hit) return;
  if (e.button === 0) {
    const { x, y, z } = hit.object.userData;
    if (Math.abs(x) > SIZE || Math.abs(z) > SIZE) return;
    scene.remove(hit.object);
    blocks.delete(key(x, y, z));
  } else if (e.button === 2) {
    const p = hit.object.position.clone().add(hit.face.normal);
    const x = Math.round(p.x), y = Math.round(p.y), z = Math.round(p.z);
    if (Math.abs(camera.position.x - x) < .8 && Math.abs(camera.position.z - z) < .8 && camera.position.y - y < 1.8) return;
    addBlock(x, y, z, types[selected]);
  }
});
canvas.addEventListener('contextmenu', e => e.preventCancel && e.preventCancel());
document.addEventListener('contextmenu', e => e.preventDefault());

let last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - last) / 1000, .05);
  last = now;
  if (controls.isLocked) {
    const forward = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
    const right = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    if (forward || right) {
      const speed = keys.ShiftLeft ? 8 : 5;
      const old = camera.position.clone();
      controls.moveForward(forward * speed * dt);
      controls.moveRight(right * speed * dt);
      if (!canOccupy(camera.position)) camera.position.copy(old);
    }
    velocityY -= 20 * dt;
    camera.position.y += velocityY * dt;
    grounded = false;
    if (!canOccupy(camera.position)) {
      if (velocityY < 0) grounded = true;
      camera.position.y -= velocityY * dt;
      velocityY = 0;
    }
    if (keys.Space && grounded) { velocityY = 8; grounded = false; }
    if (camera.position.y < -10) camera.position.set(8, 12, 18);
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

function showToast(text) { toast.textContent = text; toast.style.opacity = 1; clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.style.opacity = 0, 1000); }
