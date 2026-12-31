// 3D picture for "No AI in regulated outcomes", without words: the die is locked in glass,
// the robots do creative (brush), asset (gem) and QA (magnifier) work outside.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const RED = new THREE.Color('#FF4D6A');

export async function start(box) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab';
  box.appendChild(gl.domElement);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(gl);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(3, 5, 6); scene.add(key);
  const rim = new THREE.PointLight('#5B93FF', 40); rim.position.set(-4, 2, -3); scene.add(rim);

  const mat = (color, o) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, ...o });
  const add = (to, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); to.add(o); return o; };

  // the vault: glass, its edges, a base and a padlock
  const vault = new THREE.Group(); scene.add(vault);
  const glass = new THREE.Mesh(new RoundedBoxGeometry(2, 2, 2, 5, 0.12), new THREE.MeshPhysicalMaterial({
    color: '#5C97F5', roughness: 0.05, transparent: true, opacity: 0.09, depthWrite: false, clearcoat: 1, envMapIntensity: 1.2
  }));
  vault.add(glass);
  // light streaks on the panes, so the glass reads as glass
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const st = sc.getContext('2d');
  st.fillStyle = '#fff'; [[40, 34], [92, 12]].forEach(([x, w]) => { st.beginPath(); st.moveTo(x + 90, 0); st.lineTo(x + 90 + w, 0); st.lineTo(x - 60 + w, 256); st.lineTo(x - 60, 256); st.fill(); });
  const streak = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false });
  [0, 1].forEach((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), streak); m.rotation.y = i * Math.PI / 2; m.position.set(i ? 1.006 : 0, 0, i ? 0 : 1.006); vault.add(m); });
  const edge = new THREE.LineBasicMaterial({ color: '#2F6FDE', transparent: true, opacity: 0.6 });
  vault.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.96, 1.96, 1.96)), edge));
  const base = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.42, 2.2, 4, 0.08), new THREE.MeshStandardMaterial({ color: '#2456B8', roughness: 0.35, metalness: 0.3 }));
  base.position.y = -1.22; vault.add(base);
  const gold = mat('#FFC233', { metalness: 0.55, roughness: 0.25 }), dark = mat('#0A1C38');
  const lock = new THREE.Group(); lock.position.set(0, -1.02, 1.2); vault.add(lock);
  add(lock, new RoundedBoxGeometry(0.62, 0.5, 0.24, 5, 0.09), gold);
  add(lock, new THREE.TorusGeometry(0.19, 0.055, 14, 32, Math.PI), mat('#DCE6F5', { metalness: 0.8, roughness: 0.2 }), 0, 0.25, 0);
  add(lock, new THREE.CylinderGeometry(0.065, 0.065, 0.03, 20), dark, 0, 0.04, 0.12).rotation.x = Math.PI / 2;
  add(lock, new THREE.BoxGeometry(0.05, 0.15, 0.03), dark, 0, -0.05, 0.12);

  // soft shadow on the page, so the scene stands on the white and does not float
  const fc = document.createElement('canvas'); fc.width = fc.height = 256; const fx = fc.getContext('2d');
  const fg = fx.createRadialGradient(128, 128, 20, 128, 128, 128); fg.addColorStop(0, 'rgba(10,28,56,.5)'); fg.addColorStop(0.5, 'rgba(10,28,56,.2)'); fg.addColorStop(1, 'rgba(10,28,56,0)');
  fx.fillStyle = fg; fx.fillRect(0, 0, 256, 256);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fc), transparent: true, depthWrite: false, toneMapped: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.45; floor.renderOrder = -1; scene.add(floor);

  // the die
  const die = new THREE.Group(); vault.add(die);
  die.add(new THREE.Mesh(new RoundedBoxGeometry(1.08, 1.08, 1.08, 6, 0.16), new THREE.MeshPhysicalMaterial({ color: '#E0002B', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12 })));
  const pip = new THREE.SphereGeometry(0.1, 20, 14), white = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.4 });
  const SPOTS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
  [[1, 'z', 1], [6, 'z', -1], [2, 'x', 1], [5, 'x', -1], [3, 'y', 1], [4, 'y', -1]].forEach(([n, axis, dir]) => SPOTS[n].forEach(([a, b]) => {
    const m = new THREE.Mesh(pip, white), [u, v] = ['x', 'y', 'z'].filter((k) => k !== axis);
    m.position[axis] = dir * 0.535; m.position[u] = a * 0.27; m.position[v] = b * 0.27; m.scale[axis] = 0.18; die.add(m);
  }));

  // the robots, each with its job in hand
  const shell = mat('#BCD2F7'), blue = mat('#2F6FDE'), steel = mat('#C9D6EA', { metalness: 0.7 });
  const brush = () => {
    const g = new THREE.Group();
    add(g, new THREE.CylinderGeometry(0.05, 0.035, 0.6, 16), mat('#F08A24'), 0, -0.2, 0);
    add(g, new THREE.CylinderGeometry(0.085, 0.06, 0.16, 20), steel, 0, 0.17, 0);
    const tip = add(g, new THREE.SphereGeometry(0.12, 24, 18), mat('#FF3D7F'), 0, 0.36, 0); tip.scale.set(0.85, 1.6, 0.6);
    g.rotation.z = -0.4; return g;
  };
  const gem = () => {
    const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: '#25D3E8', roughness: 0.08, metalness: 0.15, clearcoat: 1, flatShading: true, envMapIntensity: 2.5 });
    add(g, new THREE.CylinderGeometry(0.17, 0.3, 0.15, 8), m, 0, 0.17, 0);
    add(g, new THREE.ConeGeometry(0.3, 0.38, 8), m, 0, -0.095, 0).rotation.x = Math.PI;
    g.rotation.z = -0.12; return g;
  };
  const lens = () => {
    const g = new THREE.Group(), ok = mat('#1FC46B');
    add(g, new THREE.TorusGeometry(0.25, 0.05, 16, 40), gold, 0, 0.1, 0);
    add(g, new THREE.CylinderGeometry(0.24, 0.24, 0.02, 36), mat('#FFFFFF'), 0, 0.1, -0.01).rotation.x = Math.PI / 2;
    add(g, new THREE.CylinderGeometry(0.05, 0.06, 0.36, 16), blue, 0, -0.37, 0);
    add(g, new RoundedBoxGeometry(0.06, 0.16, 0.05, 3, 0.02), ok, -0.075, 0.06, 0.03).rotation.z = 0.75;
    add(g, new RoundedBoxGeometry(0.06, 0.28, 0.05, 3, 0.02), ok, 0.04, 0.105, 0.03).rotation.z = -0.65;
    g.rotation.z = 0.25; return g;
  };
  const bots = [brush, gem, lens].map((tool) => {
    const g = new THREE.Group(), eyes = new THREE.MeshBasicMaterial({ color: '#5CE1FF', toneMapped: false });
    add(g, new RoundedBoxGeometry(0.86, 0.66, 0.6, 6, 0.2), shell);
    add(g, new RoundedBoxGeometry(0.68, 0.4, 0.12, 5, 0.06), dark, 0, -0.01, 0.27);
    [-1, 1].forEach((d) => {
      add(g, new THREE.SphereGeometry(0.075, 20, 16), eyes, d * 0.16, 0, 0.32).scale.set(0.85, 1.25, 0.35);
      add(g, new THREE.CylinderGeometry(0.12, 0.12, 0.1, 24), blue, d * 0.46, 0, 0).rotation.z = Math.PI / 2;
    });
    add(g, new THREE.CylinderGeometry(0.022, 0.022, 0.2, 10), steel, 0, 0.42, 0);
    add(g, new THREE.SphereGeometry(0.07, 18, 14), eyes, 0, 0.54, 0);
    add(g, new RoundedBoxGeometry(0.46, 0.3, 0.38, 5, 0.12), blue, 0, -0.46, 0);
    const held = tool(); held.scale.setScalar(1.05); g.add(held);
    scene.add(g); return { g, held, eyes };
  });

  let turn = 0, pull = 0, last = null, seen = false, raf = 0, clock = 0, before = 0;
  const el = gl.domElement;
  el.addEventListener('pointerdown', (e) => { last = e.clientX; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
  el.addEventListener('pointermove', (e) => { if (last === null) return; pull += (e.clientX - last) * 0.009; last = e.clientX; if (still) frame(0); });
  ['pointerup', 'pointercancel'].forEach((n) => el.addEventListener(n, () => { last = null; el.style.cursor = 'grab'; }));

  function frame(dt) {
    clock += dt; if (last === null && !still) pull *= Math.pow(0.25, dt); turn += (pull - turn) * Math.min(1, dt * 8 || 1);
    vault.rotation.y = -0.32 + Math.sin(clock * 0.45) * 0.2 + turn;
    die.rotation.set(0.5 + clock * 0.38, 0.6 + clock * 0.55, 0); die.position.y = Math.sin(clock * 1.1) * 0.06;
    let hit = 0;
    bots.forEach(({ g, held, eyes }, i) => {
      const a = clock * 0.42 + i * Math.PI * 2 / 3 + 0.35, side = Math.cos(a), front = Math.sin(a);
      const bump = Math.pow(Math.abs(side), 26); hit = Math.max(hit, bump);       // each robot tries the glass at the side, and is turned away
      g.position.set(side * (2.4 - 0.5 * bump), 0.14 - front * (front > 0 ? 0.92 : 1.6) + Math.sin(clock * 1.6 + i) * 0.05, front * 1.6);
      g.rotation.set(0, -side * 0.45 * (1 - bump * 0.5), -side * bump * 0.22);
      const swing = Math.tanh(side * 5); held.position.set(swing * 0.64, -0.3 - 0.5 * (1 - swing * swing), 0.36);   // the tool swaps hands below the face
      eyes.color.set('#5CE1FF').lerp(RED, bump);
    });
    edge.opacity = 0.6 + hit * 0.4; edge.color.set('#2F6FDE').lerp(RED, hit * 0.9);
    gl.render(scene, camera);
  }
  function loop(now) { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - before) / 1000); before = now; frame(dt); }
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    gl.setSize(w, h, false); camera.aspect = w / h;
    const far = Math.max(3.36 / (0.268 * camera.aspect), 2.7 / 0.268); camera.position.set(0, far * 0.12, far); camera.lookAt(0, -0.22, 0); camera.updateProjectionMatrix(); frame(0);
  };
  const ro = new ResizeObserver(size); ro.observe(box); size();
  const io = new IntersectionObserver(([e]) => { const on = e.isIntersecting && !still; if (on === seen) return; seen = on; cancelAnimationFrame(raf); if (on) { before = performance.now(); raf = requestAnimationFrame(loop); } }); io.observe(box);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); pm.dispose(); gl.dispose(); };
}