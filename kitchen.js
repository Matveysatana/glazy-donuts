import * as T from './vendor/three.module.min.js';

// A toroidal pastry with an irregular edge. The glaze only covers the upper arc.
const tau = Math.PI * 2;
function surface(angle, section, icing = false) {
  const r =
    0.535 +
    0.014 * Math.sin(angle * 5 + section) +
    0.009 * Math.cos(angle * 11 - section * 4) +
    (icing ? 0.043 : 0);
  const radius = 0.99 + r * Math.cos(section);
  return new T.Vector3(
    radius * Math.cos(angle),
    radius * Math.sin(angle),
    r * 0.89 * Math.sin(section) + 0.019 * Math.sin(angle * 4),
  );
}
function mesh(icing) {
  const points = [],
    indices = [],
    cols = 160,
    rows = 64;
  for (let col = 0; col <= cols; col++) {
    const a = (tau * col) / cols;
    const edge =
      0.26 -
      0.85 * Math.pow((1 + Math.sin(11 * a + 0.7 * Math.sin(a * 5))) / 2, 5) -
      0.18 * Math.cos(a * 7);
    for (let row = 0; row <= rows; row++) {
      const b = icing
        ? edge + ((Math.PI - edge - 0.12) * row) / rows
        : (tau * row) / rows;
      const p = surface(a, b, icing);
      points.push(p.x, p.y, p.z);
      if (col < cols && row < rows) {
        const i = col * (rows + 1) + row,
          j = i + rows + 1;
        indices.push(i, j, i + 1, j, j + 1, i + 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
export function createDonut(host, reduced, context) {
  const renderer = new T.WebGLRenderer({
    canvas: context.canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2.1, 2.1, 2.1, -2.1, 0.1, 25);
  camera.position.z = 7;
  const pastry = new T.Group();
  scene.add(pastry);
  const bread = new T.Mesh(
    mesh(false),
    new T.MeshStandardMaterial({ color: 0xde7a29, roughness: 0.76 }),
  );
  const glaze = new T.Mesh(
    mesh(true),
    new T.MeshPhysicalMaterial({
      color: 0xff3981,
      roughness: 0.25,
      clearcoat: 0.55,
      side: T.DoubleSide,
    }),
  );
  const edge = new T.Mesh(glaze.geometry, glaze.material);
  edge.scale.set(0.986, 0.986, 1);
  edge.position.z = -0.025;
  glaze.add(edge);
  const sugar = new T.InstancedMesh(
    new T.CapsuleGeometry(0.024, 0.088, 4, 8),
    new T.MeshStandardMaterial({ roughness: 0.3 }),
    155,
  );
  const sample = new T.Object3D();
  let seed = 234;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let i = 0; i < sugar.count; i++) {
    const a = rand() * tau,
      b = 0.46 + rand() * 2.16;
    sample.position.copy(surface(a, b, true));
    const normal = new T.Vector3(
      Math.cos(b) * Math.cos(a),
      Math.cos(b) * Math.sin(a),
      Math.sin(b),
    ).normalize();
    sample.position.addScaledVector(normal, 0.022);
    sample.lookAt(normal.add(sample.position));
    sample.rotateZ(rand() * tau);
    sample.updateMatrix();
    sugar.setMatrixAt(i, sample.matrix);
    sugar.setColorAt(
      i,
      new T.Color([0xffdc32, 0x61e5ea, 0xfff8e1, 0xd61747, 0x7e2337][i % 5]),
    );
  }
  pastry.add(bread, glaze, sugar);
  scene.add(new T.HemisphereLight(0xfff9f4, 0xffafd0, 1.85));
  for (const [x, y, z, p] of [
    [-4, 5, 5, 2.5],
    [4, -1, 2, 1],
    [1, 3, -4, 2.5],
  ]) {
    const light = new T.DirectionalLight(0xffffff, p);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    '3D strawberry donut. Drag or use left and right arrows to turn it.',
  );
  let spin = 0,
    tilt = -1.08,
    target = 0,
    progress = 0,
    frame = 0,
    last = 0;
  function paint() {
    const d = target - progress;
    progress =
      reduced.matches || Math.abs(d) < 0.002 ? target : progress + 0.105 * d;
    bread.position.z = -0.72 + 0.36 * progress;
    glaze.position.z = 0.18 * (1 - Math.max(0, progress - 1));
    sugar.position.z = 1.04 - 1.04 * Math.max(0, progress - 1);
    pastry.rotation.set(tilt, 0, spin + progress * 0.85);
    renderer.render(scene, camera);
    frame = progress !== target ? requestAnimationFrame(paint) : 0;
  }
  function draw() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  const resize = new ResizeObserver(() => {
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    draw();
  });
  resize.observe(host);
  canvas.onpointerdown = (e) => {
    last = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      spin += (e.clientX - last) * 0.017;
      last = e.clientX;
      draw();
    }
  };
  canvas.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      spin += e.key === 'ArrowLeft' ? -0.22 : 0.22;
      draw();
    }
  };
  host.append(canvas);
  host.querySelector('img').hidden = true;
  host.querySelector('figcaption').hidden = false;
  return (step) => {
    target = step;
    draw();
  };
}
