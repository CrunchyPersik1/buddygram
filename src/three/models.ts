import * as THREE from 'three';

export type BuiltGift = { root: THREE.Group; update: (t: number) => void };

/* ---------------------------- материалы ---------------------------- */

type MatOpts = Partial<THREE.MeshPhysicalMaterialParameters>;

const mat = (color: number, p: MatOpts = {}) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.5,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.7,
    ...p,
  });

const gold = () => mat(0xffc61a, { metalness: 0.95, roughness: 0.2, clearcoat: 0.4, envMapIntensity: 1.7 });
const goldDeep = () => mat(0xe8a20c, { metalness: 0.95, roughness: 0.32, envMapIntensity: 1.4 });
const silver = () => mat(0xcfd8e3, { metalness: 1, roughness: 0.16, envMapIntensity: 1.9 });
const gemBlue = () =>
  mat(0x8fdcf7, {
    metalness: 0.25,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.4,
    flatShading: true,
  });

/* ---------------------------- хелперы ---------------------------- */

function put(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  pos: [number, number, number] = [0, 0, 0],
  rot?: [number, number, number],
  scale?: [number, number, number],
) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  parent.add(m);
  return m;
}

function base() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  return { root, body };
}

const SPH = new THREE.SphereGeometry(1, 28, 20);
SPH.userData.shared = true;

/** мягкое парение — как у подарков в Telegram */
function floatBody(body: THREE.Group, t: number, amp = 0.02, speed = 1.4) {
  body.position.y = Math.sin(t * speed) * amp;
}

/* ---------------------------- сердце ---------------------------- */

function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.66);
  s.bezierCurveTo(0.32, -0.36, 0.66, -0.06, 0.66, 0.28);
  s.bezierCurveTo(0.66, 0.54, 0.48, 0.68, 0.31, 0.68);
  s.bezierCurveTo(0.14, 0.68, 0.04, 0.55, 0, 0.43);
  s.bezierCurveTo(-0.04, 0.55, -0.14, 0.68, -0.31, 0.68);
  s.bezierCurveTo(-0.48, 0.68, -0.66, 0.54, -0.66, 0.28);
  s.bezierCurveTo(-0.66, -0.06, -0.32, -0.36, 0, -0.66);
  return s;
}

function heartModel(): BuiltGift {
  const { root, body } = base();
  const geo = new THREE.ExtrudeGeometry(heartShape(), {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.085,
    bevelSegments: 6,
    curveSegments: 30,
  });
  geo.center();
  put(body, geo, mat(0xf03c8e, { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5 }));

  // золотой бант поперёк сердца (сердце после center() занимает z от -0.25 до 0.25)
  const g = gold();
  for (const side of [-1, 1]) {
    const loop = put(body, new THREE.TorusGeometry(0.25, 0.07, 14, 44), g, [side * 0.24, 0.06, 0.27]);
    loop.scale.set(1, 0.72, 0.4);
    loop.rotation.z = side * 0.16;
  }
  put(body, SPH, g, [0, 0.06, 0.29], undefined, [0.092, 0.092, 0.05]);
  for (const side of [-1, 1]) {
    const tail = put(body, new THREE.BoxGeometry(0.12, 0.4, 0.06), g, [side * 0.19, -0.24, 0.25]);
    tail.rotation.z = side * 0.42;
    tail.rotation.y = side * 0.25;
  }

  return {
    root,
    update: (t) => {
      body.rotation.y = Math.sin(t * 0.8) * 0.32;
      const k = 1 + Math.sin(t * 2.1) * 0.035;
      body.scale.setScalar(k);
      floatBody(body, t);
    },
  };
}

/* ---------------------------- мишка ---------------------------- */

function bearModel(): BuiltGift {
  const { root, body } = base();
  const fur = mat(0xb07a45, { roughness: 0.78, clearcoat: 0.12, envMapIntensity: 0.75 });
  const furDark = mat(0x8a5a2e, { roughness: 0.8, clearcoat: 0.1, envMapIntensity: 0.7 });
  const cream = mat(0xf2dcc2, { roughness: 0.75, clearcoat: 0.1 });
  const dark = mat(0x3b2314, { roughness: 0.35, clearcoat: 0.6 });

  // туловище
  put(body, SPH, fur, [0, -0.24, 0], undefined, [0.36, 0.34, 0.3]);
  put(body, SPH, cream, [0, -0.24, 0.24], undefined, [0.19, 0.2, 0.1]);

  // голова
  const head = new THREE.Group();
  head.position.set(0, 0.26, 0.02);
  body.add(head);
  put(head, SPH, fur, [0, 0, 0], undefined, [0.39, 0.36, 0.34]);
  for (const side of [-1, 1]) {
    put(head, SPH, fur, [side * 0.29, 0.26, -0.02], undefined, [0.125, 0.125, 0.085]);
    put(head, SPH, cream, [side * 0.29, 0.26, 0.05], undefined, [0.065, 0.065, 0.05]);
  }
  put(head, SPH, cream, [0, -0.09, 0.27], undefined, [0.17, 0.135, 0.12]);
  put(head, SPH, dark, [0, -0.04, 0.36], undefined, [0.058, 0.046, 0.04]);
  for (const side of [-1, 1]) {
    put(head, SPH, dark, [side * 0.14, 0.06, 0.3], undefined, [0.042, 0.048, 0.03]);
    put(head, SPH, mat(0xffffff, { roughness: 0.2 }), [side * 0.128, 0.08, 0.325], undefined, [0.016, 0.016, 0.01]);
  }

  // лапы
  for (const side of [-1, 1]) {
    const arm = put(body, SPH, fur, [side * 0.37, -0.18, 0.06], undefined, [0.115, 0.23, 0.115]);
    arm.rotation.z = side * 0.42;
    put(body, SPH, furDark, [side * 0.16, -0.5, 0.14], undefined, [0.14, 0.115, 0.19]);
    put(body, SPH, cream, [side * 0.16, -0.5, 0.3], undefined, [0.075, 0.06, 0.02]);
  }

  return {
    root,
    update: (t) => {
      body.rotation.y = Math.sin(t * 0.6) * 0.3;
      head.rotation.z = Math.sin(t * 0.9) * 0.06;
      head.rotation.y = Math.sin(t * 0.45) * 0.12;
      floatBody(body, t, 0.025);
    },
  };
}

/* ---------------------------- коробка ---------------------------- */

function giftBoxModel(): BuiltGift {
  const { root, body } = base();
  const boxMat = mat(0xee5f14, { roughness: 0.4, clearcoat: 0.5, envMapIntensity: 0.6 });
  const ribbonMat = mat(0xffc22e, { roughness: 0.32, clearcoat: 0.7, envMapIntensity: 0.9 });
  const lidMat = mat(0xe08a2a, { roughness: 0.36, clearcoat: 0.5, metalness: 0.15, envMapIntensity: 0.7 });
  const bowMat = mat(0xd01f1f, { roughness: 0.26, clearcoat: 0.8, clearcoatRoughness: 0.08, envMapIntensity: 0.8 });

  put(body, new THREE.BoxGeometry(0.62, 0.56, 0.62), boxMat, [0, -0.1, 0]);
  // жёлтые ленты по четырём граням
  put(body, new THREE.BoxGeometry(0.15, 0.57, 0.64), ribbonMat, [0, -0.1, 0]);
  put(body, new THREE.BoxGeometry(0.64, 0.57, 0.15), ribbonMat, [0, -0.1, 0]);
  // крышка
  put(body, new THREE.BoxGeometry(0.7, 0.11, 0.7), lidMat, [0, 0.235, 0]);
  put(body, new THREE.BoxGeometry(0.16, 0.12, 0.71), ribbonMat, [0, 0.235, 0]);
  put(body, new THREE.BoxGeometry(0.71, 0.12, 0.16), ribbonMat, [0, 0.235, 0]);

  // бант
  for (const side of [-1, 1]) {
    const loop = put(body, new THREE.TorusGeometry(0.185, 0.058, 16, 40), bowMat, [side * 0.19, 0.45, 0]);
    loop.scale.set(1.15, 0.6, 0.45);
    loop.rotation.z = side * 0.32;
  }
  put(body, SPH, bowMat, [0, 0.4, 0.01], undefined, [0.072, 0.072, 0.068]);
  for (const side of [-1, 1]) {
    const tail = put(body, new THREE.BoxGeometry(0.1, 0.26, 0.055), bowMat, [side * 0.13, 0.26, 0.1]);
    tail.rotation.z = side * 0.5;
  }

  return {
    root,
    update: (t) => {
      body.rotation.y = Math.sin(t * 0.55) * 0.42;
      body.rotation.x = Math.sin(t * 0.8) * 0.03;
      floatBody(body, t, 0.025);
    },
  };
}

/* ---------------------------- роза ---------------------------- */

function roseHead(color: number, size = 1, dark = 0.72) {
  const g = new THREE.Group();
  const petalMat = mat(color, { roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.15 });
  const innerMat = mat(
    new THREE.Color(color).multiplyScalar(dark).getHex(),
    { roughness: 0.36, clearcoat: 0.6 },
  );

  // три кольца лепестков, каждое повёрнуто — получается спираль бутона
  const rings: Array<[number, number, number, number, number]> = [
    [6, 0.125, 0.0, 0.105, 0.0],
    [5, 0.082, 0.075, 0.085, 0.6],
    [4, 0.045, 0.135, 0.062, 1.1],
  ];
  rings.forEach(([count, radius, y, scl, phase], ringIndex) => {
    const m = ringIndex === 0 ? petalMat : innerMat;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + phase;
      const p = put(
        g,
        SPH,
        m,
        [Math.cos(a) * radius, y, Math.sin(a) * radius],
        undefined,
        [scl * 0.78, scl * 1.25, scl * 0.7],
      );
      // лепесток отклоняется наружу от центра
      p.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
      p.scale.multiplyScalar(size);
    }
  });
  put(g, SPH, innerMat, [0, 0.18, 0], undefined, [0.045 * size, 0.042 * size, 0.045 * size]);
  return g;
}

function roseModel(): BuiltGift {
  const { root, body } = base();
  const stemMat = mat(0x2e8b3e, { roughness: 0.6 });
  const leafMat = mat(0x3aa34c, { roughness: 0.55, side: THREE.DoubleSide });

  put(body, new THREE.CylinderGeometry(0.024, 0.032, 0.54, 12), stemMat, [0, -0.3, 0]);

  const head = roseHead(0xd8203c, 1.55, 0.7);
  head.position.set(0, 0.24, 0);
  body.add(head);

  // листья подняты вверх, а не лежат блинами
  for (const side of [-1, 1]) {
    const leaf = put(body, SPH, leafMat, [side * 0.19, -0.24, 0], [0, 0, side * 0.85], [0.155, 0.022, 0.06]);
    leaf.rotation.y = side * 0.4;
  }
  // капля росы на лепестке
  put(body, SPH, mat(0x8fd8ff, { roughness: 0.05, clearcoat: 1, envMapIntensity: 2 }), [0.11, 0.3, 0.2], undefined, [0.036, 0.042, 0.026]);

  return {
    root,
    update: (t) => {
      body.rotation.y = Math.sin(t * 0.6) * 0.42;
      body.rotation.z = Math.sin(t * 0.85) * 0.04;
      floatBody(body, t, 0.022);
    },
  };
}

/* ---------------------------- тортик ---------------------------- */

function cakeModel(): BuiltGift {
  const { root, body } = base();
  const cream = mat(0xf6efe3, { roughness: 0.6, clearcoat: 0.2 });
  const icing = mat(0xfffdf8, { roughness: 0.45, clearcoat: 0.4 });
  const cherry = mat(0xd31b3c, { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 });
  const candleMat = mat(0xf6c8d8, { roughness: 0.5 });

  put(body, new THREE.CylinderGeometry(0.44, 0.42, 0.36, 36), cream, [0, -0.14, 0]);
  put(body, new THREE.CylinderGeometry(0.455, 0.445, 0.1, 36), icing, [0, 0.06, 0]);
  // тарелка
  put(body, new THREE.CylinderGeometry(0.5, 0.5, 0.035, 36), silver(), [0, -0.33, 0]);

  // вишенки по кругу
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    put(body, SPH, cherry, [Math.cos(a) * 0.32, 0.13, Math.sin(a) * 0.32], undefined, [0.062, 0.058, 0.062]);
  }

  // свечи
  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * 0.15;
    const z = Math.sin(a) * 0.15;
    put(body, new THREE.CylinderGeometry(0.026, 0.026, 0.2, 10), candleMat, [x, 0.21, z]);
    put(body, new THREE.CylinderGeometry(0.027, 0.027, 0.012, 10), mat(0xe8352e, { roughness: 0.4 }), [x, 0.31, z]);
    const fl = put(
      body,
      new THREE.ConeGeometry(0.038, 0.11, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xff8c00, emissiveIntensity: 1.6, roughness: 0.5 }),
      [x, 0.37, z],
    );
    flames.push(fl);
  }

  return {
    root,
    update: (t) => {
      body.rotation.y = Math.sin(t * 0.5) * 0.35;
      floatBody(body, t, 0.018);
      flames.forEach((f, i) => {
        f.scale.set(1, 0.8 + Math.abs(Math.sin(t * 9 + i)) * 0.5, 1);
      });
    },
  };
}

/* ---------------------------- букет ---------------------------- */

function bouquetModel(): BuiltGift {
  const { root, body } = base();
  const leafMat = mat(0x2e8b3e, { roughness: 0.55, side: THREE.DoubleSide });
  const stemMat = mat(0x357a3a, { roughness: 0.6 });

  // зелень за цветами — короткие листья, торчат из-за бутонов
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const g = new THREE.Group();
    g.rotation.y = -a;
    g.position.y = -0.06;
    body.add(g);
    put(g, SPH, leafMat, [0.26, 0, 0], [0, 0, 0.55], [0.13, 0.02, 0.055]);
  }

  const heads: Array<[number, number, number, number, number]> = [
    [0, 0.3, 0.03, 0xd6316f, 1.0],
    [-0.22, 0.1, 0.07, 0xffc93c, 0.9],
    [0.22, 0.07, 0.06, 0xff7a2f, 0.9],
    [-0.07, 0.08, -0.19, 0xffc93c, 0.78],
    [0.1, 0.05, -0.18, 0xd6316f, 0.78],
  ];
  for (const [x, y, z, c, s] of heads) {
    put(body, new THREE.CylinderGeometry(0.012, 0.016, 0.3, 8), stemMat, [x * 0.55, y - 0.2, z * 0.55], [x * 0.4, 0, -x * 0.5]);
    const h = roseHead(c, s, 0.74);
    h.position.set(x, y, z);
    h.rotation.set(0.3, Math.random() * Math.PI * 2, 0);
    body.add(h);
  }

  // лента-перевязка
  put(body, new THREE.TorusGeometry(0.12, 0.026, 10, 30), mat(0xff6f9c, { roughness: 0.4, clearcoat: 0.6 }), [0, -0.24, 0], [Math.PI / 2, 0, 0]);

  return {
    root,
    update: (t) => {
      body.rotation.y = Math.sin(t * 0.5) * 0.4;
      body.rotation.z = Math.sin(t * 0.9) * 0.03;
      floatBody(body, t, 0.022);
    },
  };
}

/* ---------------------------- ракета ---------------------------- */

function rocketModel(): BuiltGift {
  const { root, body } = base();
  const white = mat(0xf7f9fc, { roughness: 0.34, clearcoat: 0.5, envMapIntensity: 0.55 });
  const red = mat(0xd0181a, { roughness: 0.32, clearcoat: 0.55, envMapIntensity: 0.6 });
  const blue = mat(0x1f8fd0, { roughness: 0.2, clearcoat: 1, envMapIntensity: 1.4 });
  const steel = mat(0x9aa6b8, { metalness: 0.85, roughness: 0.3, envMapIntensity: 1.1 });

  const ship = new THREE.Group();
  ship.rotation.z = -0.62; // летит вверх-вправо
  body.add(ship);

  put(ship, new THREE.CylinderGeometry(0.17, 0.19, 0.52, 28), white, [0, 0, 0]);
  put(ship, new THREE.ConeGeometry(0.17, 0.26, 28), red, [0, 0.39, 0]);
  put(ship, new THREE.CylinderGeometry(0.19, 0.19, 0.04, 28), red, [0, 0.25, 0]);
  put(ship, new THREE.CylinderGeometry(0.16, 0.17, 0.06, 28), steel, [0, -0.28, 0]);

  // иллюминатор
  put(ship, new THREE.SphereGeometry(0.085, 22, 16), blue, [0, 0.09, 0.155]);
  put(ship, new THREE.TorusGeometry(0.092, 0.02, 10, 26), red, [0, 0.09, 0.155]);

  // стабилизаторы — скошенные треугольные плавники
  const finShape = new THREE.Shape();
  finShape.moveTo(0.12, 0.08);
  finShape.lineTo(0.12, -0.24);
  finShape.lineTo(0.36, -0.31);
  finShape.lineTo(0.29, -0.01);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  finGeo.translate(0, 0, -0.0225);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const g = new THREE.Group();
    g.rotation.y = -a;
    g.position.y = -0.16;
    ship.add(g);
    put(g, finGeo, red);
  }

  const flame = put(
    ship,
    new THREE.ConeGeometry(0.14, 0.4, 18),
    new THREE.MeshStandardMaterial({ color: 0xff8a1f, emissive: 0xff4400, emissiveIntensity: 1.2, roughness: 0.6 }),
    [0, -0.55, 0],
    [Math.PI, 0, 0],
  );
  const core = put(
    ship,
    new THREE.ConeGeometry(0.07, 0.24, 14),
    new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffb300, emissiveIntensity: 1.7, roughness: 0.5 }),
    [0, -0.51, 0],
    [Math.PI, 0, 0],
  );

  return {
    root,
    update: (t) => {
      body.rotation.y = Math.sin(t * 0.45) * 0.45;
      body.position.y = Math.sin(t * 1.7) * 0.03;
      flame.scale.set(1, 0.85 + Math.abs(Math.sin(t * 13)) * 0.4, 1);
      core.scale.set(1, 0.9 + Math.abs(Math.sin(t * 18)) * 0.3, 1);
    },
  };
}

/* ---------------------------- шампанское ---------------------------- */

function champagneModel(): BuiltGift {
  const { root, body } = base();
  const glass = mat(0x1e6b34, { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.9 });
  const foil = mat(0xe8b93d, { metalness: 0.9, roughness: 0.25, envMapIntensity: 1.6 });
  const label = mat(0xfff4d6, { roughness: 0.6 });
  const corkMat = mat(0xc79a5b, { roughness: 0.75 });

  const bottle = new THREE.Group();
  bottle.rotation.z = 0.42; // наклонена, пробка вылетает
  body.add(bottle);

  const pts = [
    new THREE.Vector2(0, -0.66),
    new THREE.Vector2(0.21, -0.66),
    new THREE.Vector2(0.23, -0.58),
    new THREE.Vector2(0.23, 0.02),
    new THREE.Vector2(0.18, 0.2),
    new THREE.Vector2(0.09, 0.32),
    new THREE.Vector2(0.075, 0.46),
    new THREE.Vector2(0.1, 0.52),
    new THREE.Vector2(0.1, 0.58),
    new THREE.Vector2(0, 0.58),
  ];
  put(bottle, new THREE.LatheGeometry(pts, 40), glass);
  put(bottle, new THREE.CylinderGeometry(0.102, 0.098, 0.14, 24), foil, [0, 0.53, 0]);
  put(bottle, new THREE.CylinderGeometry(0.105, 0.105, 0.2, 24), label, [0, -0.16, 0]);

  // пробка в полёте
  const cork = put(body, new THREE.CylinderGeometry(0.062, 0.05, 0.12, 16), corkMat, [0.4, 0.62, 0.06]);
  cork.rotation.set(0.4, 0.2, -0.9);

  // брызги
  const drops: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const r = 0.1 + (i % 3) * 0.05;
    drops.push(
      put(body, SPH, mat(0xfff8d8, { roughness: 0.1, clearcoat: 1, envMapIntensity: 2 }), [
        0.34 + Math.cos(a) * r,
        0.54 + Math.sin(a) * r * 0.8,
        0.06 + Math.sin(a) * r * 0.5,
      ], undefined, [0.022, 0.022, 0.022]),
    );
  }

  return {
    root,
    update: (t) => {
      body.rotation.y = Math.sin(t * 0.5) * 0.4;
      body.position.y = Math.sin(t * 1.5) * 0.025;
      cork.position.y = 0.62 + Math.sin(t * 1.2) * 0.03;
      cork.rotation.z = -0.9 + Math.sin(t * 1.6) * 0.12;
      drops.forEach((d, i) => {
        d.position.y += Math.sin(t * 3 + i) * 0.0009;
      });
    },
  };
}

/* ---------------------------- кубок ---------------------------- */

function cupModel(): BuiltGift {
  const { root, body } = base();
  const g = gold();

  const pts = [
    new THREE.Vector2(0, -0.5),
    new THREE.Vector2(0.12, -0.5),
    new THREE.Vector2(0.1, -0.42),
    new THREE.Vector2(0.055, -0.2),
    new THREE.Vector2(0.09, -0.1),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.42, 0.24),
    new THREE.Vector2(0.4, 0.46),
    new THREE.Vector2(0.36, 0.46),
    new THREE.Vector2(0.37, 0.24),
    new THREE.Vector2(0.32, 0.06),
    new THREE.Vector2(0, 0.02),
  ];
  put(body, new THREE.LatheGeometry(pts, 44), g);

  // ручки-кольца
  for (const side of [-1, 1]) {
    put(body, new THREE.TorusGeometry(0.145, 0.028, 14, 40), g, [side * 0.44, 0.26, 0]);
  }

  // ножка и основание
  put(body, new THREE.CylinderGeometry(0.1, 0.1, 0.06, 24), goldDeep(), [0, -0.52, 0]);
  put(body, new THREE.CylinderGeometry(0.22, 0.24, 0.13, 28), mat(0x5a2a2a, { roughness: 0.5, clearcoat: 0.4 }), [0, -0.6, 0]);
  put(body, new THREE.CylinderGeometry(0.235, 0.235, 0.03, 28), goldDeep(), [0, -0.66, 0]);

  return {
    root,
    update: (t) => {
      body.rotation.y = Math.sin(t * 0.5) * 0.45;
      body.rotation.z = Math.sin(t * 0.7) * 0.05;
      floatBody(body, t, 0.018);
    },
  };
}

/* ---------------------------- кольцо ---------------------------- */

function ringModel(): BuiltGift {
  const { root, body } = base();
  const band = silver();
  const stone = mat(0x9be3ff, {
    metalness: 0.2,
    roughness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.6,
    flatShading: true,
  });

  put(body, new THREE.TorusGeometry(0.34, 0.055, 20, 60), band, [0, -0.1, 0]);

  // каст с четырьмя лапками
  put(body, new THREE.CylinderGeometry(0.055, 0.075, 0.14, 12), band, [0, 0.24, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    put(body, new THREE.CylinderGeometry(0.014, 0.018, 0.16, 8), band, [Math.cos(a) * 0.1, 0.34, Math.sin(a) * 0.1]);
  }

  const stoneGroup = new THREE.Group();
  stoneGroup.position.set(0, 0.42, 0);
  body.add(stoneGroup);
  put(stoneGroup, new THREE.OctahedronGeometry(0.17, 0), stone, [0, 0, 0], [0, Math.PI / 4, 0], [1, 1.15, 1]);

  return {
    root,
    update: (t) => {
      body.rotation.y = Math.sin(t * 0.7) * 0.55;
      body.rotation.z = Math.sin(t * 0.9) * 0.04;
      floatBody(body, t, 0.02);
      const k = 1 + Math.sin(t * 2.4) * 0.05;
      stoneGroup.scale.setScalar(k);
    },
  };
}

/* ---------------------------- алмаз ---------------------------- */

function gemModel(): BuiltGift {
  const { root, body } = base();
  const light = gemBlue();
  const deep = mat(0x4fb8e8, { metalness: 0.3, roughness: 0.05, clearcoat: 1, envMapIntensity: 2.2, flatShading: true });

  put(body, new THREE.CylinderGeometry(0.28, 0.48, 0.24, 8), light, [0, 0.26, 0], [0, Math.PI / 8, 0]);
  put(body, new THREE.CylinderGeometry(0.28, 0.28, 0.02, 8), light, [0, 0.38, 0], [0, Math.PI / 8, 0]);
  put(body, new THREE.ConeGeometry(0.48, 0.6, 8), deep, [0, -0.17, 0], [Math.PI, Math.PI / 8, 0]);

  return {
    root,
    update: (t) => {
      body.rotation.y = Math.sin(t * 0.55) * 0.5;
      floatBody(body, t, 0.025, 1.5);
    },
  };
}

/* ---------------------------- сборка ---------------------------- */

const BUILDERS: Record<string, () => BuiltGift> = {
  heart: heartModel,
  bear: bearModel,
  gift: giftBoxModel,
  rose: roseModel,
  cake: cakeModel,
  bouquet: bouquetModel,
  rocket: rocketModel,
  champagne: champagneModel,
  cup: cupModel,
  ring: ringModel,
  gem: gemModel,
};

export function buildGift(id: string): BuiltGift {
  const make = BUILDERS[id] ?? heartModel;
  return make();
}

export const GIFT_IDS = Object.keys(BUILDERS);
