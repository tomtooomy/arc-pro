import * as THREE from 'three';

export function initGlobe(canvas) {
  if (!canvas) return;
  const parent = canvas.parentElement;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 2, 0.1, 100);
  camera.position.set(0, 0.6, 7.2);

  const N = 1100;
  const positions = new Float32Array(N * 3);
  const phi = Math.PI * (Math.sqrt(5) - 1);
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = phi * i;
    positions[i * 3 + 0] = Math.cos(t) * r * 2.4;
    positions[i * 3 + 1] = y * 2.4;
    positions[i * 3 + 2] = Math.sin(t) * r * 2.4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const accent = () => {
    const css = getComputedStyle(document.documentElement).getPropertyValue('--arc-400').trim() || '#36d2ff';
    return new THREE.Color(css);
  };

  const mat = new THREE.PointsMaterial({ color: accent(), size: 0.025, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(geo, mat);
  scene.add(points);

  const arcGroup = new THREE.Group();
  scene.add(arcGroup);

  function spawnArc() {
    const i = Math.floor(Math.random() * N) * 3;
    const j = Math.floor(Math.random() * N) * 3;
    const a = new THREE.Vector3(positions[i], positions[i + 1], positions[i + 2]);
    const b = new THREE.Vector3(positions[j], positions[j + 1], positions[j + 2]);
    const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(3.4);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const pts = curve.getPoints(40);
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const m = new THREE.LineBasicMaterial({ color: accent(), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending });
    const line = new THREE.Line(g, m);
    line.userData.t = 0;
    arcGroup.add(line);
  }

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(2.45, 48, 48),
    new THREE.MeshBasicMaterial({ color: accent(), transparent: true, opacity: 0.04, side: THREE.BackSide })
  );
  scene.add(halo);

  let raf = 0;
  const clock = new THREE.Clock();
  function loop() {
    const dt = clock.getDelta();
    points.rotation.y += dt * 0.08;
    halo.rotation.y -= dt * 0.05;
    arcGroup.rotation.y = points.rotation.y;
    for (const line of [...arcGroup.children]) {
      line.userData.t += dt * 0.55;
      const t = line.userData.t;
      const lm = line.material;
      lm.opacity = Math.sin(Math.min(t, Math.PI)) * 0.7;
      if (t > Math.PI) { arcGroup.remove(line); line.geometry.dispose(); lm.dispose(); }
    }
    if (arcGroup.children.length < 14 && Math.random() < 0.18) spawnArc();
    const c = accent();
    mat.color = c; halo.material.color = c;
    arcGroup.children.forEach(l => l.material.color = c);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }

  function resize() {
    const w = parent.clientWidth;
    const h = parent.clientHeight || 640;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(parent);
  resize();
  loop();

  let tx = 0, ty = 0;
  parent.addEventListener('mousemove', (e) => {
    const r = parent.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 0.6;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 0.4;
  });
  setInterval(() => {
    points.rotation.x += (ty - points.rotation.x) * 0.02;
    points.position.x += (tx - points.position.x) * 0.05;
  }, 16);
}
