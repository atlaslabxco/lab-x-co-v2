// 3D picture for "No AI in regulated outcomes": the die is sealed in glass, the AI tags stay outside.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export async function start(box) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { await Promise.all([document.fonts.load('700 60px Figtree'), document.fonts.load('750 60px Saira')]); } catch (e) {}
  const gl = new THREE.WebGLRenderer({ antialias: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab';
  box.appendChild(gl.domElement);

  const scene = new THREE.Scene();
  const sky = document.createElement('canvas'); sky.width = sky.height = 512; const sx = sky.getContext('2d');
  const glow = sx.createRadialGradient(256, 250, 10, 256, 256, 330); glow.addColorStop(0, '#3A72D8'); glow.addColorStop(0.45, '#17376F'); glow.addColorStop(1, '#0A1C38');
  sx.fillStyle = glow; sx.fillRect(0, 0, 512, 512); scene.background = new THREE.CanvasTexture(sky); scene.background.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(gl);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(3, 5, 6); scene.add(key);
  const rim = new THREE.PointLight('#5B93FF', 40); rim.position.set(-4, 2, -3); scene.add(rim);

  const label = (text, w, h, bg, fg, font) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
    const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    let s = c.height * 0.62; do { x.font = font.replace('$', s); s -= 2; } while (x.measureText(text).width > c.width * 0.88);
    x.fillText(text, c.width / 2, c.height * 0.53);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  };

  // the vault: glass, its edges, and a base that names what is inside
  const vault = new THREE.Group(); scene.add(vault);
  const glass = new THREE.Mesh(new RoundedBoxGeometry(2, 2, 2, 5, 0.12), new THREE.MeshPhysicalMaterial({
    color: '#E4EEFF', roughness: 0.03, transmission: 1, thickness: 0.35, ior: 1.18, clearcoat: 1, envMapIntensity: 2.4
  }));
  vault.add(glass);
  // light streaks on the panes, so the glass reads as glass
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const st = sc.getContext('2d');
  st.fillStyle = '#fff'; [[40, 34], [92, 12]].forEach(([x, w]) => { st.beginPath(); st.moveTo(x + 90, 0); st.lineTo(x + 90 + w, 0); st.lineTo(x - 60 + w, 256); st.lineTo(x - 60, 256); st.fill(); });
  const streak = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false });
  [0, 1].forEach((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), streak); m.rotation.y = i * Math.PI / 2; m.position.set(i ? 1.006 : 0, 0, i ? 0 : 1.006); vault.add(m); });
  const edge = new THREE.LineBasicMaterial({ color: '#BBD2FF', transparent: true, opacity: 0.6 });
  vault.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.96, 1.96, 1.96)), edge));
  const base = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.42, 2.2, 4, 0.08), new THREE.MeshStandardMaterial({ color: '#2456B8', roughness: 0.35, metalness: 0.3 }));
  base.position.y = -1.22; vault.add(base);
  const sign = label('Regulated outcomes', 1.96, 0.3, '#FFFFFF', '#0A1C38', '750 $px Saira, sans-serif');
  sign.position.set(0, -1.22, 1.106); vault.add(sign);

  // the die
  const die = new THREE.Group(); vault.add(die);
  die.add(new THREE.Mesh(new RoundedBoxGeometry(1.08, 1.08, 1.08, 6, 0.16), new THREE.MeshPhysicalMaterial({ color: '#E0002B', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12 })));
  const pip = new THREE.SphereGeometry(0.1, 20, 14), white = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.4 });
  const SPOTS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
  [[1, 'z', 1], [6, 'z', -1], [2, 'x', 1], [5, 'x', -1], [3, 'y', 1], [4, 'y', -1]].forEach(([n, axis, dir]) => SPOTS[n].forEach(([a, b]) => {
    const m = new THREE.Mesh(pip, white), [u, v] = ['x', 'y', 'z'].filter((k) => k !== axis);
    m.position[axis] = dir * 0.535; m.position[u] = a * 0.27; m.position[v] = b * 0.27; m.scale[axis] = 0.18; die.add(m);
  }));

  // the AI tags
  const tags = ['AI: creative', 'AI: asset', 'AI: QA'].map((t) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.5, 0.16, 4, 0.08), new THREE.MeshStandardMaterial({ color: '#4C86F0', roughness: 0.3 })));
    const p = label(t, 1.34, 0.35, '#FFFFFF', '#0A1C38', '700 $px Figtree, sans-serif'); p.position.z = 0.086; g.add(p);
    g.scale.setScalar(1.12); scene.add(g); return g;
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
    tags.forEach((g, i) => {
      const a = clock * 0.42 + i * Math.PI * 2 / 3 + 0.35, side = Math.cos(a), front = Math.sin(a);
      const bump = Math.pow(Math.abs(side), 26); hit = Math.max(hit, bump);       // each tag tries the glass at the side, and is turned away
      g.position.set(side * (2.5 - 0.42 * bump), 0.12 - front * 1.82, front * 1.6);
      g.rotation.set(0, side * 0.28, -side * bump * 0.12);
    });
    edge.opacity = 0.6 + hit * 0.4; edge.color.set('#BBD2FF').lerp(new THREE.Color('#FF4D6A'), hit * 0.9);
    gl.render(scene, camera);
  }
  function loop(now) { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - before) / 1000); before = now; frame(dt); }
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    gl.setSize(w, h, false); camera.aspect = w / h;
    const far = Math.max(3.42 / (0.268 * camera.aspect), 2.62 / 0.268); camera.position.set(0, far * 0.12, far); camera.lookAt(0, -0.12, 0); camera.updateProjectionMatrix(); frame(0);
  };
  const ro = new ResizeObserver(size); ro.observe(box); size();
  const io = new IntersectionObserver(([e]) => { const on = e.isIntersecting && !still; if (on === seen) return; seen = on; cancelAnimationFrame(raf); if (on) { before = performance.now(); raf = requestAnimationFrame(loop); } }); io.observe(box);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); pm.dispose(); gl.dispose(); };
}