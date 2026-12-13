// Interactive 3D Pose & Camera Mannequin using Three.js (public/three.mjs)
// Provides real-time visual feedback for Pose Presets and Camera Angles in Media Studio.
import * as THREE from './three.mjs';

export function createPoseMannequin(container, onOrbitChange = null) {
 if (!container) return null;
 let renderer, scene, camera, root, torso, head, lArm, rArm, lLeg, rLeg;
 let rafId = 0, yaw = 0.55, pitch = 0.15, distance = 4.2, dragging = false, lastX = 0, lastY = 0;

 try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
 } catch {
  container.innerHTML = '<div style="padding:16px;color:#a9b0c0;font-size:12px;">3D mannequin preview requires WebGL.</div>';
  return null;
 }

 const w = container.clientWidth || 280;
 const h = container.clientHeight || 210;
 renderer.setSize(w, h);
 renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
 container.prepend(renderer.domElement);

 scene = new THREE.Scene();
 camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);

 const keyLight = new THREE.DirectionalLight(0xffe6bd, 2.0);
 keyLight.position.set(-3, 5, 4);
 const fillLight = new THREE.DirectionalLight(0x7ca6ff, 0.85);
 fillLight.position.set(4, 2, 2);
 const rimLight = new THREE.DirectionalLight(0xffb84d, 1.1);
 rimLight.position.set(0, 4, -4);
 scene.add(keyLight, fillLight, rimLight, new THREE.AmbientLight(0x404860, 0.9));

 const grid = new THREE.GridHelper(4, 8, 0x3b4254, 0x222632);
 grid.position.y = -1.35;
 scene.add(grid);

 const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.55, metalness: 0.05 });
 const armorMat = new THREE.MeshStandardMaterial({ color: 0x3a4152, roughness: 0.45, metalness: 0.3 });
 const accentMat = new THREE.MeshStandardMaterial({ color: 0xf5a623, roughness: 0.35, metalness: 0.65 });

 root = new THREE.Group();
 scene.add(root);

 // Pelvis
 const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.26, 12), armorMat);
 pelvis.position.y = -0.15;
 root.add(pelvis);

 // Torso pivot
 torso = new THREE.Group();
 torso.position.y = 0;
 root.add(torso);

 const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.62, 12), armorMat);
 chest.position.y = 0.32;
 torso.add(chest);

 const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.12, 12), accentMat);
 belt.position.y = -0.02;
 torso.add(belt);

 // Head
 head = new THREE.Group();
 head.position.y = 0.72;
 torso.add(head);
 const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
 cranium.position.y = 0.16;
 head.add(cranium);
 const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.12), accentMat);
 visor.position.set(0, 0.21, 0.18);
 head.add(visor);

 // Limbs
 function makeLimb(mat, rTop, rBot, len) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 10), mat);
  m.position.y = -len / 2;
  g.add(m);
  return g;
 }

 lArm = makeLimb(skinMat, 0.11, 0.09, 0.68);
 lArm.position.set(-0.44, 0.56, 0);
 rArm = makeLimb(skinMat, 0.11, 0.09, 0.68);
 rArm.position.set(0.44, 0.56, 0);
 torso.add(lArm, rArm);

 lLeg = makeLimb(armorMat, 0.13, 0.1, 0.92);
 lLeg.position.set(-0.18, -0.25, 0);
 rLeg = makeLimb(armorMat, 0.13, 0.1, 0.92);
 rLeg.position.set(0.18, -0.25, 0);
 root.add(lLeg, rLeg);

 function updateCamera() {
  const x = distance * Math.sin(yaw) * Math.cos(pitch);
  const y = distance * Math.sin(pitch) + 0.15;
  const z = distance * Math.cos(yaw) * Math.cos(pitch);
  camera.position.set(x, y, z);
  camera.lookAt(0, 0.15, 0);
 }

 const dom = renderer.domElement;
 dom.style.cursor = 'grab';
 dom.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; dom.style.cursor = 'grabbing'; });
 window.addEventListener('pointerup', () => { dragging = false; dom.style.cursor = 'grab'; });
 window.addEventListener('pointermove', e => {
  if (!dragging) return;
  yaw -= (e.clientX - lastX) * 0.01;
  pitch = Math.max(-0.6, Math.min(1.25, pitch + (e.clientY - lastY) * 0.01));
  lastX = e.clientX; lastY = e.clientY;
  updateCamera();
  if (onOrbitChange) {
   let degYaw = Math.round((yaw * 180) / Math.PI) % 360;
   if (degYaw > 180) degYaw -= 360;
   if (degYaw < -180) degYaw += 360;
   const degPitch = Math.round((pitch * 180) / Math.PI);
   onOrbitChange(degYaw, degPitch);
  }
 });

 function tick() {
  rafId = requestAnimationFrame(tick);
  renderer.render(scene, camera);
 }
 updateCamera();
 tick();

 return {
  setPose(joints) {
   if (!joints) return;
   torso.rotation.set(joints.torsoLean || 0, joints.torsoTwist || 0, 0);
   head.rotation.set(joints.headPitch || 0, joints.headYaw || 0, 0);
   if (joints.lArm) lArm.rotation.set(...joints.lArm);
   if (joints.rArm) rArm.rotation.set(...joints.rArm);
   if (joints.lLeg) lLeg.rotation.set(...joints.lLeg);
   if (joints.rLeg) rLeg.rotation.set(...joints.rLeg);
  },
  setCameraAngle(degPitch = 10, degYaw = 32) {
   pitch = (degPitch * Math.PI) / 180;
   yaw = (degYaw * Math.PI) / 180;
   updateCamera();
  },
  destroy() {
   cancelAnimationFrame(rafId);
   renderer.dispose();
  }
 };
}
