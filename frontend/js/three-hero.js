/* ═══════════════════════════════════════════
   IRONFORGE GYM — Three.js Hero Scene
   ═══════════════════════════════════════════ */

function initHeroScene() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x131313);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.z = 5;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // ── Particle System ──
  const isMobile = window.innerWidth < 768;
  const particleCount = isMobile ? 500 : 2000;
  const particleGeometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);

  const fireRed = new THREE.Color(0xFF562C);
  const gold = new THREE.Color(0xFFB300);
  const dim = new THREE.Color(0x444444);

  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    // Sphere distribution
    const radius = 3 + Math.random() * 2;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos((Math.random() * 2) - 1);

    positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i3 + 2] = radius * Math.cos(phi);

    // Color: mix of fire-red, gold, and dim
    const r = Math.random();
    let color;
    if (r < 0.4) color = fireRed;
    else if (r < 0.6) color = gold;
    else color = dim;

    colors[i3] = color.r;
    colors[i3 + 1] = color.g;
    colors[i3 + 2] = color.b;
  }

  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const particleMaterial = new THREE.PointsMaterial({
    size: isMobile ? 0.04 : 0.03,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    sizeAttenuation: true
  });

  const particles = new THREE.Points(particleGeometry, particleMaterial);
  scene.add(particles);

  // ── Wireframe Torus (Barbell-like shape) ──
  const torusGeometry = new THREE.TorusGeometry(1.2, 0.3, 16, 50);
  const torusMaterial = new THREE.MeshBasicMaterial({
    color: 0xFF562C,
    wireframe: true,
    transparent: true,
    opacity: 0.4
  });
  const torus = new THREE.Mesh(torusGeometry, torusMaterial);
  scene.add(torus);

  // Second torus (rotated) for depth
  const torus2Geometry = new THREE.TorusGeometry(1.5, 0.15, 16, 50);
  const torus2Material = new THREE.MeshBasicMaterial({
    color: 0xFFB300,
    wireframe: true,
    transparent: true,
    opacity: 0.2
  });
  const torus2 = new THREE.Mesh(torus2Geometry, torus2Material);
  torus2.rotation.x = Math.PI / 2;
  scene.add(torus2);

  // ── Inner ring ──
  const ringGeometry = new THREE.RingGeometry(0.5, 0.7, 32);
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0xFF562C,
    wireframe: true,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(ringGeometry, ringMaterial);
  scene.add(ring);

  // ── Mouse Parallax ──
  let mouseX = 0, mouseY = 0;
  let targetMouseX = 0, targetMouseY = 0;

  document.addEventListener('mousemove', (e) => {
    targetMouseX = (e.clientX / window.innerWidth - 0.5) * 0.5;
    targetMouseY = (e.clientY / window.innerHeight - 0.5) * 0.5;
  });

  // ── Animation Loop ──
  function animate() {
    requestAnimationFrame(animate);

    // Smooth mouse follow
    mouseX += (targetMouseX - mouseX) * 0.05;
    mouseY += (targetMouseY - mouseY) * 0.05;

    // Rotate particles
    particles.rotation.y += 0.001;
    particles.rotation.x = mouseY * 0.3;
    particles.position.x = mouseX * 0.5;

    // Rotate torus shapes
    torus.rotation.x += 0.003;
    torus.rotation.y += 0.005;

    torus2.rotation.y += 0.002;
    torus2.rotation.z += 0.003;

    ring.rotation.z += 0.004;
    ring.rotation.x = mouseY * 0.5;

    renderer.render(scene, camera);
  }

  animate();

  // ── Resize Handler ──
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', initHeroScene);
