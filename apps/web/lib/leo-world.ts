import * as THREE from "three";
export type WorldKind = "explorer" | "archipelago" | "celebration";
/** Original procedural assets: no remote models, textures or runtime font loads. */
export function createLeoWorld(kind: WorldKind) {
  const root = new THREE.Group();
  root.name = "LeoExplorer";
  const animated: THREE.Object3D[] = [];
  const material = (color: string, metalness = 0, roughness = 0.8) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const brass = material("#c49b60", 0.78, 0.28),
    stone = material("#5d6254", 0.05, 0.95),
    moss = material("#49664d", 0, 0.95),
    ivory = material("#efe6cd", 0.1, 0.55),
    terracotta = material("#d87549", 0.18, 0.5);
  stone.flatShading = true;
  moss.flatShading = true;
  function mesh(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    parent: THREE.Object3D = root,
  ) {
    const m = new THREE.Mesh(geo, mat);
    parent.add(m);
    return m;
  }
  function island(x: number, z: number, scale: number, height: number) {
    const g = new THREE.Group();
    g.position.set(x, -0.8, z);
    g.scale.setScalar(scale);
    root.add(g);
    g.name = "TerrainBase";
    const geo = new THREE.CylinderGeometry(2.5, 1.5, height, 9, 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i),
        py = p.getY(i),
        pz = p.getZ(i);
      p.setXYZ(
        i,
        px + Math.sin(px * 3 + pz * 5) * 0.12,
        py,
        pz + Math.cos(pz * 4 + px * 2) * 0.12,
      );
    }
    geo.computeVertexNormals();
    mesh(geo, stone, g);
    const top = mesh(new THREE.CylinderGeometry(2.46, 2.5, 0.12, 9), moss, g);
    top.position.y = height / 2 + 0.04;
    return { group: g, top: height / 2 + 0.12 };
  }
  function tree(
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    s: number,
  ) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    parent.add(g);
    const trunk = mesh(
      new THREE.CylinderGeometry(0.045, 0.065, 0.6, 6),
      stone,
      g,
    );
    trunk.position.y = 0.3;
    for (let i = 0; i < 3; i++) {
      const t = mesh(new THREE.ConeGeometry(0.36 - i * 0.06, 0.7, 7), moss, g);
      t.position.y = 0.55 + i * 0.22;
    }
    g.name = "ForestPine";
  }
  function mountain(
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
  ) {
    const geo = new THREE.ConeGeometry(r, h, 5);
    geo.translate(0, h / 2, 0);
    const m = mesh(geo, stone, parent);
    m.position.set(x, y, z);
    m.rotation.y = x * 0.7;
    const snow = mesh(
      new THREE.ConeGeometry(r * 0.29, h * 0.28, 5),
      ivory,
      parent,
    );
    snow.position.set(x, y + h * 0.86, z);
    snow.rotation.y = m.rotation.y;
    m.name = "MountainRidge";
  }
  function trail(parent: THREE.Group, y: number) {
    const points = [];
    for (let i = 0; i < 24; i++) {
      const t = i / 23;
      points.push(
        new THREE.Vector3(
          -2.05 + t * 3.9,
          y,
          0.65 + Math.sin(t * Math.PI * 2) * 0.36,
        ),
      );
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const path = mesh(
      new THREE.TubeGeometry(curve, 48, 0.035, 5, false),
      ivory,
      parent,
    );
    path.name = "Trail";
  }
  const base = island(0, 0, 1, 1.05);
  trail(base.group, base.top + 0.04);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const rock = mesh(
      new THREE.IcosahedronGeometry(0.12 + (i % 3) * 0.035, 0),
      stone,
      base.group,
    );
    rock.position.set(Math.cos(a) * 2.2, base.top + 0.02, Math.sin(a) * 2.05);
    rock.scale.set(1, 0.45 + (i % 2) * 0.4, 0.8);
    rock.rotation.y = a;
  }

  if (kind === "celebration") {
    const platform = mesh(
      new THREE.CylinderGeometry(1.5, 1.6, 0.18, 64),
      ivory,
      base.group,
    );
    platform.position.y = base.top + 0.07;
    const arch = new THREE.Group();
    arch.position.set(0, base.top + 0.16, -0.25);
    base.group.add(arch);
    arch.name = "CelebrationArch";
    const ring = mesh(
      new THREE.TorusGeometry(1.15, 0.055, 10, 100, Math.PI),
      brass,
      arch,
    );
    ring.position.y = 0.95;
    for (const x of [-1.15, 1.15]) {
      const stem = mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.95, 10),
        brass,
        arch,
      );
      stem.position.set(x, 0.475, 0);
    }
    for (let i = 0; i < 26; i++) {
      const a = (i / 25) * Math.PI;
      const flower = mesh(
        new THREE.IcosahedronGeometry(0.1 + (i % 3) * 0.025, 0),
        i % 3 === 0 ? terracotta : ivory,
        arch,
      );
      flower.position.set(Math.cos(a) * 1.17, Math.sin(a) * 1.17 + 0.95, 0.04);
      flower.scale.y = 0.7;
    }
    const glow = new THREE.MeshBasicMaterial({ color: "#ffddb1" });
    for (let i = 0; i < 15; i++) {
      const t = i / 14;
      const bulb = mesh(
        new THREE.SphereGeometry(0.033, 8, 6),
        glow,
        base.group,
      );
      bulb.position.set(
        -2 + t * 4,
        base.top + 2.7 - Math.sin(t * Math.PI) * 0.55,
        0.6,
      );
      animated.push(bulb);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      tree(base.group, Math.cos(a) * 2.1, base.top, Math.sin(a) * 1.7, 0.6);
    }
  } else if (kind === "archipelago") {
    mountain(base.group, -0.5, base.top, -0.7, 0.95, 1.8);
    mountain(base.group, 0.7, base.top, -0.8, 0.75, 1.2);
    for (let i = 0; i < 7; i++)
      tree(
        base.group,
        -1.8 + i * 0.55,
        base.top,
        Math.sin(i) * 0.4 + 0.1,
        0.38 + (i % 3) * 0.12,
      );
    const sea = new THREE.MeshStandardMaterial({
      color: "#327978",
      metalness: 0.25,
      roughness: 0.32,
      transparent: true,
      opacity: 0.75,
    });
    const water = mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.04, 80), sea);
    water.position.y = -1.6;
    water.name = "IslandWater";
    const small = island(2.8, -1.4, 0.38, 0.7);
    mountain(small.group, 0, small.top, 0, 0.8, 1);
    tree(small.group, 0.6, small.top, 0.5, 0.65);
    for (let i = 0; i < 3; i++) {
      const wave = mesh(
        new THREE.TorusGeometry(2.7 + i * 0.4, 0.008, 4, 100),
        ivory,
      );
      wave.rotation.x = Math.PI / 2;
      wave.position.y = -1.55;
      animated.push(wave);
    }
  } else {
    mountain(base.group, -1.2, base.top, -1.15, 0.8, 1.15);
    mountain(base.group, 0.15, base.top, -1.65, 0.65, 1.55);
    tree(base.group, -1.8, base.top, -0.15, 0.42);
    tree(base.group, 1.8, base.top, -0.85, 0.55);
    tree(base.group, 1.3, base.top, -1.4, 0.4);
    const compass = new THREE.Group();
    compass.name = "Compass";
    compass.position.set(0.1, base.top + 0.1, 0.3);
    compass.rotation.z = 0.05;
    base.group.add(compass);
    const body = mesh(
      new THREE.CylinderGeometry(1.13, 1.15, 0.24, 96),
      brass,
      compass,
    );
    body.position.y = 0.12;
    body.name = "CompassBody";
    const bezel = mesh(
      new THREE.TorusGeometry(1.06, 0.075, 12, 96),
      brass,
      compass,
    );
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = 0.27;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 768;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#173a33";
      ctx.fillRect(0, 0, 768, 768);
      ctx.translate(384, 384);
      for (let i = 0; i < 120; i++) {
        const angle = (i / 120) * Math.PI * 2;
        ctx.save();
        ctx.rotate(angle);
        ctx.strokeStyle = i % 10 === 0 ? "#f0e5c9" : "#94a28c";
        ctx.lineWidth = i % 10 === 0 ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(0, -320);
        ctx.lineTo(0, i % 10 === 0 ? -288 : -305);
        ctx.stroke();
        ctx.restore();
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ead8ae";
      ctx.font = "32px Georgia";
      for (const [label, x, y] of [
        ["N", 0, -245],
        ["E", 245, 0],
        ["S", 0, 245],
        ["W", -245, 0],
      ] as const)
        ctx.fillText(label, x, y);
      ctx.font = "italic 58px Georgia";
      ctx.fillText("leo", 0, 155);
      ctx.font = "12px sans-serif";
      ctx.fillText("FIND YOUR EXTRAORDINARY", 0, 205);
      ctx.strokeStyle = "#7c917b";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 225, 0, Math.PI * 2);
      ctx.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const face = mesh(
      new THREE.CircleGeometry(0.98, 96),
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.68,
        metalness: 0.08,
      }),
      compass,
    );
    face.rotation.x = -Math.PI / 2;
    face.position.y = 0.252;
    face.name = "CompassDial";
    const needle = new THREE.Group();
    needle.name = "CompassNeedle";
    needle.position.y = 0.3;
    compass.add(needle);
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.75);
    shape.lineTo(0.12, 0);
    shape.lineTo(0, 0.15);
    shape.lineTo(-0.12, 0);
    shape.closePath();
    const arrow = mesh(new THREE.ShapeGeometry(shape), terracotta, needle);
    arrow.rotation.x = -Math.PI / 2;
    const south = mesh(new THREE.ShapeGeometry(shape), ivory, needle);
    south.rotation.set(-Math.PI / 2, 0, Math.PI);
    const pin = mesh(new THREE.SphereGeometry(0.075, 16, 12), brass, needle);
    pin.scale.y = 0.5;
    animated.push(needle);
    const glass = mesh(
      new THREE.CircleGeometry(0.98, 64),
      new THREE.MeshPhysicalMaterial({
        color: "#dbe9df",
        transparent: true,
        opacity: 0.07,
        metalness: 0.3,
        roughness: 0.12,
        depthWrite: false,
      }),
      compass,
    );
    glass.rotation.x = -Math.PI / 2;
    glass.position.y = 0.39;
    glass.name = "CompassGlass";
    const crown = mesh(
      new THREE.TorusGeometry(0.2, 0.055, 8, 32),
      brass,
      compass,
    );
    crown.position.set(0, 0.15, -1.35);
    crown.rotation.x = Math.PI / 2;
  }
  // Soft baked contact shadow keeps the transparent scene inexpensive to render.
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 128;
  const ctx = shadowCanvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 5, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,.5)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadow = mesh(
    new THREE.PlaneGeometry(10, 8),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.7;
  root.rotation.y = -0.25;
  return {
    root,
    animate: (time: number) => {
      for (const [i, obj] of animated.entries()) {
        if (obj.name === "CompassNeedle")
          obj.rotation.y = Math.sin(time * 0.55) * 0.11;
        else if (kind === "celebration")
          obj.scale.setScalar(0.88 + Math.sin(time * 0.8 + i) * 0.12);
        else obj.scale.setScalar(1 + Math.sin(time * 0.5 + i) * 0.012);
      }
    },
  };
}
