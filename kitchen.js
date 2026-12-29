import * as T from './vendor/three.module.min.js';
const { sin, cos, pow, PI, exp } = Math,
  tau = 2 * PI;
const clamp = (t) => Math.min(1, Math.max(0, t));
const ease = (t) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
let seed = 5296;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const drops = Array.from({ length: 18 }, (_, j) => [
  (tau * (j + random() * 0.5)) / 18,
  0.038 + 0.036 * random(),
  0.34 + random() * 0.92,
]);
function drip(a) {
  let edge = 0.35 + 0.09 * sin(8 * a) + 0.11 * cos(6 * a);
  for (const [u, width, depth] of drops) {
    const d = (sin((a - u) * 0.5) * 2) / width;
    edge -= depth * exp(-0.5 * d * d);
  }
  return edge;
}
// A gently flattened ring, with small deviations shared by the pastry and its coating.
function point(a, b, offset = 0) {
  const shape =
    0.6 +
    0.016 * sin(6 * a) +
    0.014 * sin(3 * a + 2 * b) +
    0.008 * cos(11 * a + 4 * b) +
    0.004 * cos(21 * a - 3 * b);
  const radius = 0.985 + 0.011 * sin(4 * a) + (shape + offset) * cos(b);
  const z =
    (shape * 0.83 + offset) * sin(b) * (1 + 0.14 * cos(b) ** 2) +
    0.018 * cos(5 * a);
  return new T.Vector3(radius * cos(a), radius * sin(a), z);
}
function shell(iced) {
  const geometry = new T.BufferGeometry();
  const vertices = [],
    indices = [],
    coords = [],
    cols = 216,
    rows = 80;
  for (let i = 0; i <= cols; i++) {
    const a = (tau * i) / cols,
      outer = drip(a),
      inner = PI - 0.12 + 0.26 * cos(8 * a);
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      let b = t * tau,
        offset = 0.002 * random();
      if (iced) {
        const lip = 5;
        const angle = Math.min(1, Math.min(j, rows - j) / lip) * PI * 0.5;
        b = T.MathUtils.lerp(outer, inner, clamp((j - lip) / (rows - lip * 2)));
        b +=
          j < lip
            ? -0.068 * cos(angle)
            : j > rows - lip
              ? 0.068 * cos(angle)
              : 0;
        offset =
          -0.006 +
          0.062 * sin(angle) +
          0.004 * sin(23 * a + 3 * b) +
          0.005 * sin(6 * a - 9 * b);
      }
      vertices.push(...point(a, b, offset).toArray());
      coords.push(i / cols, b / tau);
      if (i < cols && j < rows) {
        const v = i * (rows + 1) + j,
          u = v + rows + 1;
        indices.push(v, u, v + 1, u, u + 1, v + 1);
      }
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
// Warm fried crust with a lighter proof line and grain at three spatial scales.
function pastryMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext('2d');
  const pixels = c.createImageData(1024, 512);
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 1024; x++) {
      const a = (tau * x) / 1024,
        b = (tau * y) / 512;
      const band = exp(
        -((sin(b) * 8 + 0.3 * cos(4 * a) + 0.22 * sin(8 * a)) ** 2),
      );
      const grain =
        (random() - 0.5) * 35 +
        5 * sin(34 * a + 1.4 * cos(19 * b)) +
        7 * cos(12 * a - 8 * b) +
        5 * sin(29 * b + 3 * sin(7 * a));
      const cavity = 0.75 + 0.25 * ease((cos(b) + 1) * 1.85);
      const k = 4 * (x + y * 1024);
      pixels.data[k] = (221 + 22 * band + grain) * cavity;
      pixels.data[k + 1] = (117 + 64 * band + grain) * cavity;
      pixels.data[k + 2] = (39 + 48 * band + grain * 0.6) * cavity;
      pixels.data[k + 3] = 255;
    }
  c.putImageData(pixels, 0, 0);
  for (let i = 0; i < 5300; i++) {
    const u = random() * 1024,
      v = random() * 512,
      r = 0.2 + random() ** 3 * 2.8;
    c.fillStyle = 'rgba(255,227,155,.28)';
    c.beginPath();
    c.ellipse(u, v + r * 0.38, r, r * 0.73, 0, 0, tau);
    c.fill();
    c.fillStyle = 'rgba(94,34,5,.32)';
    c.beginPath();
    c.ellipse(u, v, r, r * 0.69, 0, 0, tau);
    c.fill();
  }
  const crust = new T.CanvasTexture(canvas);
  crust.wrapS = crust.wrapT = T.RepeatWrapping;
  crust.colorSpace = T.SRGBColorSpace;
  const bump = crust.clone();
  bump.colorSpace = T.NoColorSpace;
  bump.needsUpdate = true;
  return new T.MeshStandardMaterial({
    map: crust,
    bumpMap: bump,
    bumpScale: 0.021,
    roughness: 0.73,
  });
}
// Three diffused studio lights and long rectangular reflections on the glossy surface.
function icingMaterial() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
 varying vec3 vN;varying vec3 vP;
 void main(){vP=position;vN=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,
    fragmentShader: `
 varying vec3 vN;varying vec3 vP;
 float softbox(vec3 r,vec3 d,float w,float h){
 vec3 ray=r-normalize(d);
 return exp(-pow(abs(ray.x/w),4.)-pow(abs(ray.y/h),4.)-ray.z*ray.z*12.);
 }
 void main(){
 vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 float diffuse=max(dot(n,normalize(vec3(-.5,.84,.82))),0.);
 float edge=pow(1.-abs(n.z),3.);
 vec3 base=mix(vec3(.52,.016,.074),vec3(1.,.26,.47),.15+diffuse*.84);
 base*=.61+.39*smoothstep(.28,.76,length(vP.xy));
 base+=.09*edge+vec3(.14,.028,.038)*max(0.,-n.y);
 float sheen=.42*softbox(r,vec3(-.6,.8,.34),.37,.17)
 +.57*softbox(r,vec3(.86,.22,.44),.085,.38)
 +.92*softbox(r,vec3(-.48,.72,.51),.25,.036)
 +.48*softbox(r,vec3(.35,.75,-.5),.41,.09)
 +.16*pow(max(0.,dot(r,normalize(vec3(-.6,.8,.45)))),7.);
 gl_FragColor=vec4(base+sheen,1.);
 #include <colorspace_fragment>
 }`,
  });
}
function toppings() {
  const points = [];
  for (let j = 0; j < 2200 && points.length < 190; j++) {
    const a = random() * tau,
      b = 0.48 + random() * 2.16;
    const pos = point(a, b, 0.081);
    if (points.some((s) => s.pos.distanceToSquared(pos) < 0.018)) continue;
    const normal = point(a + 0.002, b, 0.06)
      .sub(point(a - 0.002, b, 0.06))
      .cross(point(a, b + 0.002, 0.06).sub(point(a, b - 0.002, 0.06)))
      .normalize();
    points.push({
      pos,
      normal,
      twist: random() * PI,
      delay: random() * 0.2,
      reach: 0.65 + random() * 0.68,
    });
  }
  const sugar = new T.InstancedMesh(
    new T.CapsuleGeometry(0.027, 0.096, 4, 9),
    new T.MeshStandardMaterial({ roughness: 0.24 }),
    points.length,
  );
  const shadows = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 6),
    new T.MeshBasicMaterial({
      color: 0x831534,
      transparent: true,
      opacity: 0.29,
      depthWrite: false,
    }),
    points.length,
  );
  const sample = new T.Object3D();
  sugar.frustumCulled = shadows.frustumCulled = false;
  const color = [0xfff5de, 0xfc3153, 0xffbd13, 0x2fc7cd, 0xfa116c, 0xfff3c4];
  points.forEach(({ pos, normal, twist }, i) => {
    sugar.setColorAt(i, new T.Color(color[i % color.length]));
    sample.position.copy(pos).addScaledVector(normal, -0.018);
    sample.lookAt(normal.clone().add(sample.position));
    sample.rotateZ(twist);
    sample.scale.set(0.035, 0.084, 0.012);
    sample.updateMatrix();
    shadows.setMatrixAt(i, sample.matrix);
  });
  function fall(t) {
    points.forEach(({ pos, normal, twist, delay, reach }, j) => {
      const distance = 1 - ease((t - 0.52 - delay) / 0.25);
      sample.position.copy(pos);
      sample.position.z += reach * distance;
      sample.lookAt(normal.clone().add(sample.position));
      sample.rotateZ(twist + distance * 4);
      sample.scale.setScalar(1 - distance);
      sample.updateMatrix();
      sugar.setMatrixAt(j, sample.matrix);
    });
    sugar.instanceMatrix.needsUpdate = true;
    shadows.material.opacity = 0.25 * ease((t - 0.82) / 0.15);
  }
  return { sugar, shadows, fall };
}
export function build(host, context) {
  const renderer = new T.WebGLRenderer({
    canvas: context.canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1.92, 1.92, 1.92, -1.92, 0.1, 20);
  camera.position.z = 6;
  const food = new T.Group();
  const base = new T.Mesh(shell(false), pastryMaterial());
  const coating = new T.Mesh(shell(true), icingMaterial());
  const { sugar, shadows, fall } = toppings();
  food.add(base, coating, sugar, shadows);
  scene.add(food, new T.HemisphereLight(0xfff9f5, 0xffb6bb, 1.8));
  for (const [x, y, z, power] of [
    [-2, 4, 5, 2.1],
    [3, 2, -2, 2.3],
    [4, -1, 3, 0.68],
  ]) {
    const l = new T.DirectionalLight(0xfff6eb, power);
    l.position.set(x, y, z);
    scene.add(l);
  }
  let spin = 0,
    last = 0,
    progress = 0,
    raf;
  function draw(t) {
    progress = t;
    const glaze = ease((t - 0.17) / 0.39);
    coating.visible = t > 0.17;
    food.scale.setScalar(1 - 0.1 * sin(glaze * PI));
    coating.position.z = (1 - glaze) * 1.27;
    coating.scale.setScalar((0.74 + 0.26 * glaze) * ease((t - 0.17) / 0.12));
    base.position.z = -0.37 * (1 - glaze);
    sugar.visible = t > 0.52;
    if (sugar.visible) fall(t);
    shadows.visible = t > 0.82;
    food.rotation.set(
      -0.85 - 0.2 * sin(PI * t),
      -0.28 + 0.63 * t,
      spin + t * 1.75,
    );
    renderer.render(scene, camera);
  }
  function rotate() {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        draw(progress);
      });
  }
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    'aria-label',
    'Трёхмерный пончик. Поворачивайте перетаскиванием или стрелками влево и вправо.',
  );
  canvas.onpointerdown = (e) => {
    last = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      spin += (e.clientX - last) * 0.017;
      last = e.clientX;
      rotate();
    }
  };
  canvas.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      spin += e.key === 'ArrowLeft' ? -0.2 : 0.2;
      rotate();
    }
  };
  new ResizeObserver(() => {
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    rotate();
  }).observe(host);
  host.append(canvas);
  host.querySelector('img').hidden = true;
  host.querySelector('figcaption').hidden = false;
  return draw;
}
