// 3D 보기 (three.js — CDN 에서 불러옴, 인터넷 연결 필요)
//  stl/NN_1.stl · NN_2.stl : 인벤터 조립품에서 부품마다 조립 위치 그대로 내보낸 것 (mm, Y 위)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';

const p2 = (n) => String(n).padStart(2, '0');

export function mountViewer(host, d) {
  host.innerHTML = `<div class="v3d"><canvas></canvas>
    <div class="v3d-bar">
      <button class="btn sm on" data-m="asm">조립</button><button class="btn sm" data-m="exp">분해</button>
      <button class="btn sm" data-m="p1">부품①</button><button class="btn sm" data-m="p2">부품②</button>
      <button class="btn sm" data-m="xr" title="부품① 을 반투명하게">투명</button></div>
    <div class="v3d-legend"><i class="c1"></i>부품① <i class="c2"></i>부품②</div>
    <div class="v3d-hint">드래그: 회전 · 휠/핀치: 확대 · 오른쪽 드래그(두 손가락): 이동</div></div>`;
  const canvas = host.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 5000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
  const dl = new THREE.DirectionalLight(0xffffff, 2.0); dl.position.set(-60, 160, 120); scene.add(dl);
  const dl2 = new THREE.DirectionalLight(0xffffff, 0.7); dl2.position.set(120, 40, -80); scene.add(dl2);

  const mat1 = new THREE.MeshStandardMaterial({ color: 0xb9c3cc, metalness: 0.15, roughness: 0.55, transparent: true });
  const mat2 = new THREE.MeshStandardMaterial({ color: 0xe9d64a, metalness: 0.1, roughness: 0.5 });
  const meshes = [];
  let alive = true, raf = 0, explode = 0, target = 0, mode = 'asm', xr = false;
  let dir = new THREE.Vector3(0, 1, 0), dist = 30;

  const resize = () => {
    const w = canvas.clientWidth || 600, h = canvas.clientHeight || 400;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(canvas);

  const loader = new STLLoader();
  const load = (k) => new Promise((ok, ng) => loader.load(`stl/${p2(d.no)}_${k}.stl`, ok, undefined, ng));
  Promise.all([load(1), load(2)]).then(([g1, g2]) => {
    if (!alive) return;
    [g1, g2].forEach((g, i) => {
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, i ? mat2 : mat1);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), new THREE.LineBasicMaterial({ color: 0x2f3b43, transparent: true, opacity: 0.45 }));
      const grp = new THREE.Group(); grp.add(m, e); scene.add(grp); meshes.push(grp);
    });
    const box = new THREE.Box3().setFromObject(scene);
    const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    scene.children.forEach((o) => { if (o.isGroup) o.position.sub(c); });
    // 분해 방향: 부품② 중심 - 부품① 중심 (없으면 위)
    const b1 = new THREE.Box3().setFromObject(meshes[0]).getCenter(new THREE.Vector3());
    const b2 = new THREE.Box3().setFromObject(meshes[1]).getCenter(new THREE.Vector3());
    dir = b2.clone().sub(b1); if (dir.length() < 1) dir.set(0, 1, 0); dir.normalize();
    dist = Math.max(sz.x, sz.y, sz.z) * 0.9;
    meshes[1].userData.base = meshes[1].position.clone();
    const r = Math.max(sz.x, sz.y, sz.z);
    camera.position.set(r * 1.3, r * 1.1, r * 1.9); camera.near = r / 50; camera.far = r * 50; camera.updateProjectionMatrix();
    controls.target.set(0, 0, 0); controls.update();
    resize(); loop();
  }).catch(() => {
    if (alive) host.querySelector('.v3d').insertAdjacentHTML('beforeend', '<div class="v3d-err">3D 파일을 불러오지 못했습니다.</div>');
  });

  const apply = () => {
    if (meshes.length < 2) return;
    meshes[0].visible = mode !== 'p2';
    meshes[1].visible = mode !== 'p1';
    target = mode === 'exp' ? 1 : 0;
    mat1.opacity = xr ? 0.35 : 1; mat1.depthWrite = !xr;
    host.querySelectorAll('[data-m]').forEach((b) => b.classList.toggle('on', b.dataset.m === mode || (b.dataset.m === 'xr' && xr)));
  };
  host.querySelector('.v3d-bar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    if (b.dataset.m === 'xr') xr = !xr; else mode = b.dataset.m;
    apply();
  });
  function loop() {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    explode += (target - explode) * 0.12;
    if (meshes[1]?.userData.base) meshes[1].position.copy(meshes[1].userData.base).addScaledVector(dir, explode * dist);
    controls.update();
    renderer.render(scene, camera);
  }
  return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); };
}
