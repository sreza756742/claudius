import * as THREE from './vendor/three/three.module.min.js';

const colors = {
  ceramic: 0xdfe4f2,
  white: 0xf5f5ff,
  midnight: 0x182349,
  blue: 0x3340ff,
  sky: 0x9daaff,
};

function material(color, options = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: .34, metalness: .19, ...options });
}

function mesh(parent, geometry, surface, position = [0, 0, 0], scale = [1, 1, 1]) {
  const shape = new THREE.Mesh(geometry, surface);
  shape.position.set(...position);
  shape.scale.set(...scale);
  parent.add(shape);
  return shape;
}

function createShadow(parent) {
  const image = document.createElement('canvas');
  image.width = image.height = 64;
  const context = image.getContext('2d');
  const fade = context.createRadialGradient(32, 32, 3, 32, 32, 32);
  fade.addColorStop(0, '#050612cc');
  fade.addColorStop(.52, '#080a19a0');
  fade.addColorStop(1, '#080a1900');
  context.fillStyle = fade;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  const shadow = mesh(parent, new THREE.PlaneGeometry(4.6, 3.65), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }), [.18, -1.46, -.1]);
  shadow.rotation.x = -Math.PI / 2;
}

function createStand(scene) {
  createShadow(scene);
  const lower = material(colors.midnight, { roughness: .38, metalness: .29 });
  const top = material(0x495bd4, { roughness: .32, metalness: .26 });
  mesh(scene, new THREE.CylinderGeometry(1.62, 1.80, .20, 80), lower, [0, -1.33, 0]);
  mesh(scene, new THREE.CylinderGeometry(1.57, 1.65, .11, 80), top, [0, -1.20, 0]);
  mesh(scene, new THREE.CylinderGeometry(1.47, 1.47, .012, 80), lower, [0, -1.134, 0]);
  const pipe = mesh(scene, new THREE.TorusGeometry(1.63, .014, 10, 88), new THREE.MeshBasicMaterial({ color: 0x6676ee }), [0, -1.24, 0]);
  pipe.rotation.x = Math.PI / 2;
  const track = material(colors.sky, { metalness: .3 });
  for (const radius of [1.12, 1.39]) {
    const ring = mesh(scene, new THREE.TorusGeometry(radius, .009, 8, 88), track, [0, -1.122, 0]);
    ring.rotation.x = Math.PI / 2;
  }
}

function createRobot(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const sphere = new THREE.SphereGeometry(1, 56, 36);
  const ceramic = material(colors.ceramic, { roughness: .29, clearcoat: .56, clearcoatRoughness: .23 });
  const rubber = material(0x272e5c, { roughness: .37, metalness: .2 });
  const glass = material(0x1d2653, { roughness: .23, metalness: .22, clearcoat: .72 });
  const aluminium = material(0xa4b0dc, { roughness: .27, metalness: .48 });
  const lumen = new THREE.MeshBasicMaterial({ color: 0x99a9ff });

  mesh(root, sphere, ceramic, [0, 0, 0], [1.33, 1.025, .87]);
  mesh(root, sphere, rubber, [-.07, -.02, .53], [1.10, .756, .38]);
  mesh(root, sphere, glass, [-.07, -.02, .60], [1.064, .719, .348]);
  const gasket = mesh(root, new THREE.TorusGeometry(1, .018, 10, 96), aluminium, [-.07, -.02, .66], [1.045, .699, 1]);
  gasket.rotation.z = -.012;

  const eye = new THREE.Group();
  eye.position.set(-.29, .06, .90);
  root.add(eye);
  mesh(eye, sphere, rubber, [0, 0, 0], [.477, .477, .075]);
  mesh(eye, new THREE.TorusGeometry(.401, .025, 15, 72), aluminium, [0, 0, .076]);
  mesh(eye, new THREE.TorusGeometry(.316, .025, 15, 72), lumen, [0, 0, .079]);
  mesh(eye, new THREE.TorusGeometry(.264, .012, 12, 72), new THREE.MeshBasicMaterial({ color: 0x414fba }), [0, 0, .079]);
  mesh(eye, sphere, glass, [0, 0, .067], [.241, .241, .05]);
  const aperture = mesh(eye, sphere, new THREE.MeshBasicMaterial({ color: 0xc3ceff }), [-.026, .024, .117], [.081, .081, .022]);
  mesh(eye, sphere, new THREE.MeshBasicMaterial({ color: 0xf2f6ff }), [-.077, .098, .116], [.031, .031, .012]);

  const vents = [];
  for (const [offset, width] of [[.16, .235], [0, .30], [-.16, .235]]) {
    const slot = mesh(root, new THREE.CapsuleGeometry(.018, width), lumen, [.48, offset - .065, .890 - (offset < 0 ? .017 : 0)]);
    slot.rotation.z = Math.PI / 2;
    slot.rotation.x = -.05;
    vents.push(slot);
  }

  const side = mesh(root, new THREE.CylinderGeometry(.345, .43, .165, 40), rubber, [1.22, -.035, -.025]);
  side.rotation.z = Math.PI / 2;
  const cap = mesh(root, new THREE.CylinderGeometry(.267, .314, .105, 40), ceramic, [1.335, -.035, -.025]);
  cap.rotation.z = Math.PI / 2;
  const trim = mesh(root, new THREE.TorusGeometry(.25, .016, 12, 60), aluminium, [1.392, -.035, -.025]);
  trim.rotation.y = Math.PI / 2;

  const antenna = new THREE.CubicBezierCurve3(new THREE.Vector3(.58, .82, -.16), new THREE.Vector3(.70, 1.02, -.17), new THREE.Vector3(.78, 1.15, -.17), new THREE.Vector3(.94, 1.19, -.16));
  mesh(root, new THREE.TubeGeometry(antenna, 22, .045, 10, false), aluminium);
  mesh(root, sphere, material(colors.white, { roughness: .23 }), [.95, 1.20, -.16], [.115, .115, .115]);
  return { root, eye, aperture, vents, lumen };
}

export function mountReceptionist(canvas, host) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, .1, 50);
  camera.position.set(2.6, 2.45, 7.6);
  camera.lookAt(0, .02, 0);

  scene.add(new THREE.HemisphereLight(0xc5d4ff, 0x45426c, 2.35));
  const key = new THREE.DirectionalLight(0xfaf4ff, 3.05);
  key.position.set(-4, 6, 4);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x869bff, 2.8);
  fill.position.set(1, 2, -5);
  scene.add(fill);

  createStand(scene);
  const { root, eye, aperture, vents, lumen } = createRobot(scene);
  let state = 'ready';
  let pointerX = 0;
  let pointerY = 0;
  let paused = false;
  let frame = 0;
  let lastFrame = 0;
  let phase = 0;

  function render() {
    const speaking = state === 'speaking';
    const ringing = state === 'ringing';
    const listening = state === 'listening';
    const float = Math.sin(phase * 1.58);
    const pulse = .5 + .5 * Math.sin(phase * (speaking ? 9 : 3.5));
    root.position.y = .14 + .095 * float + (ringing ? .057 * Math.sin(phase * 10) : 0);
    root.rotation.y = .17 + .13 * pointerX + .09 * Math.sin(phase * .95);
    root.rotation.x = -.04 - .055 * pointerY + .02 * float;
    root.rotation.z = -.095 + .039 * float;
    eye.position.y = .057 + .047 * pointerY;
    const focus = speaking ? 1 + .25 * pulse : listening ? .83 : 1;
    aperture.scale.set(.081 * focus, .081 * focus, .022);
    lumen.color.setHex(ringing ? 0xffc873 : listening ? 0xc2cbff : colors.sky);
    vents.forEach((vent, index) => { vent.scale.y = speaking ? .68 + .44 * Math.sin(phase * 8 + index * 1.3) ** 2 : 1; });
    renderer.render(scene, camera);
  }

  function advance(time) {
    frame = 0;
    if (paused || document.hidden) return;
    const elapsed = time - lastFrame;
    if (elapsed >= 30) {
      phase += Math.min(elapsed, 55) / 1000;
      lastFrame = time;
      render();
    }
    schedule();
  }

  function schedule() {
    if (!frame && !paused && !document.hidden) frame = requestAnimationFrame(advance);
  }

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    const halfHeight = Math.max(1.94, 2.15 / aspect);
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  }

  new ResizeObserver(resize).observe(host);
  host.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || paused) return;
    const area = host.getBoundingClientRect();
    pointerX = (event.clientX - area.left) / area.width * 2 - 1;
    pointerY = 1 - (event.clientY - area.top) / area.height * 2;
  });
  host.addEventListener('pointerleave', () => { pointerX = pointerY = 0; });
  document.addEventListener('visibilitychange', schedule);
  resize();
  schedule();

  return {
    setState(next) { state = next; if (paused && !renderer.getContext().isContextLost()) render(); },
    setPaused(next) {
      paused = next;
      if (paused) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        lastFrame = performance.now();
        schedule();
      }
    },
  };
}
