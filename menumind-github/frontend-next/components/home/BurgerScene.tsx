"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { BURGER_LAYERS, type BurgerLayerId } from "@/lib/burger";

/**
 * Procedural exploded burger. Every layer is generated in code (no model files):
 * lathe-turned buns with toasted vertex shading and instanced sesame seeds, a
 * ruffled lettuce leaf, textured tomato slices, a draped cheese slice, a seared
 * patty with crust texture and grill marks, glossy sauce with onion rings.
 * Layer screen positions are written into `overlay` each frame for DOM labels.
 */

export type BurgerOverlay = {
  labels: Map<BurgerLayerId, HTMLElement>;
  paths: Map<BurgerLayerId, SVGPathElement>;
};

type Built = { object: THREE.Object3D; materials: THREE.MeshStandardMaterial[] };

/** Deterministic pseudo-random numbers so the burger looks the same every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d")!, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function setVertexColors(geometry: THREE.BufferGeometry, colorAt: (p: THREE.Vector3, i: number) => THREE.Color) {
  const pos = geometry.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    colorAt(p, i).toArray(colors, i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

const bread = () =>
  new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.6,
    sheen: 0.22,
    sheenRoughness: 0.6,
    envMapIntensity: 0.6,
    sheenColor: new THREE.Color("#ffd49a"),
    side: THREE.DoubleSide,
  });

/* ---------- Buns ---------- */

const TOP_PROFILE: Array<[number, number]> = [
  [0.001, 0],
  [0.97, 0],
  [1.03, 0.05],
  [1.05, 0.16],
  [1.01, 0.34],
  [0.91, 0.52],
  [0.74, 0.67],
  [0.5, 0.77],
  [0.24, 0.82],
  [0.001, 0.835],
];

function topBunHeight(r: number) {
  // Interpolate the dome part of the profile (radius descending).
  const dome = TOP_PROFILE.slice(3);
  for (let i = 0; i < dome.length - 1; i++) {
    const [r0, y0] = dome[i];
    const [r1, y1] = dome[i + 1];
    if (r <= r0 && r >= r1) return y0 + ((r0 - r) / (r0 - r1)) * (y1 - y0);
  }
  return 0.835;
}

function buildTopBun(): Built {
  const geometry = new THREE.LatheGeometry(TOP_PROFILE.map(([x, y]) => new THREE.Vector2(x, y)), 128);
  const pale = new THREE.Color("#dc9d52");
  const toasted = new THREE.Color("#8a4318");
  const crumb = new THREE.Color("#f2d9a6");
  setVertexColors(geometry, (p) => {
    if (p.y < 0.01) return crumb.clone();
    const t = smooth(0.12, 0.78, p.y);
    return pale.clone().lerp(toasted, Math.min(1, t * 0.95 + 0.08 + Math.sin(p.x * 9 + p.z * 7) * 0.03));
  });
  geometry.computeVertexNormals();
  const material = bread();
  const bun = new THREE.Mesh(geometry, material);
  const group = new THREE.Group();
  group.add(bun);

  // Sesame seeds, sitting on and aligned with the dome surface.
  const random = seeded(17);
  const count = 140;
  const seedGeo = new THREE.SphereGeometry(0.034, 10, 8);
  seedGeo.scale(1, 0.42, 0.62);
  const seedMat = new THREE.MeshPhysicalMaterial({ color: "#f5e9c9", roughness: 0.45, sheen: 0.4 });
  const seeds = new THREE.InstancedMesh(seedGeo, seedMat, count);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt(random()) * 0.9;
    const a = random() * Math.PI * 2;
    const h = topBunHeight(r);
    const slope = (topBunHeight(Math.max(0, r - 0.01)) - topBunHeight(Math.min(1.04, r + 0.01))) / 0.02;
    const normal = new THREE.Vector3(Math.cos(a) * slope, 1, Math.sin(a) * slope).normalize();
    dummy.position.set(Math.cos(a) * r, h, Math.sin(a) * r).addScaledVector(normal, 0.008);
    dummy.quaternion.setFromUnitVectors(up, normal);
    dummy.rotateY(random() * Math.PI);
    dummy.updateMatrix();
    seeds.setMatrixAt(i, dummy.matrix);
  }
  group.add(seeds);
  return { object: group, materials: [material, seedMat] };
}

function buildBottomBun(): Built {
  const profile: Array<[number, number]> = [
    [0.001, 0],
    [0.93, 0],
    [1.0, 0.04],
    [1.03, 0.14],
    [1.01, 0.26],
    [0.95, 0.32],
    [0.001, 0.32],
  ];
  const geometry = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 128);
  const base = new THREE.Color("#9c501f");
  const side = new THREE.Color("#cf8a44");
  const crumb = new THREE.Color("#f2d9a6");
  setVertexColors(geometry, (p) => {
    const r = Math.hypot(p.x, p.z);
    if (p.y > 0.315 && r < 0.96) return crumb.clone().lerp(new THREE.Color("#e8c98e"), Math.sin(p.x * 11) * 0.2 + 0.2);
    return base.clone().lerp(side, smooth(0, 0.3, p.y));
  });
  geometry.computeVertexNormals();
  const material = bread();
  return { object: new THREE.Mesh(geometry, material), materials: [material] };
}

/* ---------- Lettuce ---------- */

function buildLettuce(): Built {
  const group = new THREE.Group();
  const materials: THREE.MeshStandardMaterial[] = [];
  [0, 1].forEach((layer) => {
    const outer = 1.2 - layer * 0.06;
    const geometry = new THREE.RingGeometry(0.01, outer, 200, 12);
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const r = Math.hypot(x, y);
      const a = Math.atan2(y, x) + layer * 0.6;
      const edge = Math.pow(r / outer, 2);
      const wave = 1 + edge * (0.05 * Math.sin(a * 7) + 0.03 * Math.sin(a * 13 + 1));
      pos.setXYZ(i, x * wave, y * wave, edge * (0.08 * Math.sin(a * 11) + 0.045 * Math.sin(a * 23 + 1.3)) - edge * 0.05);
    }
    geometry.rotateX(-Math.PI / 2);
    const pale = new THREE.Color("#c3dd8a");
    const deep = new THREE.Color("#4c8a2b");
    setVertexColors(geometry, (p) => {
      const r = Math.hypot(p.x, p.z) / outer;
      return pale.clone().lerp(deep, Math.min(1, Math.max(0, smooth(0.15, 0.95, r) - Math.max(0, p.y) * 2.2)));
    });
    geometry.computeVertexNormals();
    const material = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.42,
      sheen: 0.35,
      sheenColor: new THREE.Color("#e9ffc8"),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = layer * 0.035;
    group.add(mesh);
    materials.push(material);
  });
  return { object: group, materials };
}

/* ---------- Tomato ---------- */

function buildTomato(): Built {
  const face = canvasTexture(256, (ctx, s) => {
    const c = s / 2;
    ctx.fillStyle = "#c92a19";
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = "#e2503a";
    ctx.beginPath();
    ctx.arc(c, c, c * 0.92, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      ctx.save();
      ctx.translate(c + Math.cos(a) * c * 0.48, c + Math.sin(a) * c * 0.48);
      ctx.rotate(a);
      ctx.fillStyle = "#f6a083";
      ctx.beginPath();
      ctx.ellipse(0, 0, c * 0.32, c * 0.21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f5d27e";
      for (let k = 0; k < 6; k++) {
        ctx.beginPath();
        ctx.ellipse((k - 2.5) * c * 0.07, Math.sin(k * 2) * c * 0.06, c * 0.03, c * 0.018, 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = "#e86a4f";
    ctx.beginPath();
    ctx.arc(c, c, c * 0.16, 0, Math.PI * 2);
    ctx.fill();
  });
  const sideMat = new THREE.MeshPhysicalMaterial({ color: "#c2261a", roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.15 });
  const faceMat = new THREE.MeshPhysicalMaterial({ map: face, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.25, envMapIntensity: 0.4 });
  const geometry = new THREE.CylinderGeometry(0.46, 0.46, 0.1, 64);
  const group = new THREE.Group();
  [0, 1, 2].forEach((i) => {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const slice = new THREE.Mesh(geometry, [sideMat, faceMat, faceMat]);
    slice.position.set(Math.cos(a) * 0.5, i * 0.012, Math.sin(a) * 0.5);
    slice.rotation.y = i * 1.7;
    group.add(slice);
  });
  return { object: group, materials: [sideMat, faceMat] };
}

/* ---------- Cheese ---------- */

function buildCheese(): Built {
  const geometry = new THREE.BoxGeometry(1.92, 0.035, 1.92, 56, 1, 56);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const d = Math.hypot(x, z);
    const sag = d > 0.88 ? Math.pow(d - 0.88, 1.6) * 0.62 : 0;
    pos.setY(i, pos.getY(i) - sag + Math.sin(x * 4) * Math.cos(z * 3) * 0.008);
  }
  geometry.rotateY(Math.PI / 4);
  geometry.computeVertexNormals();
  const material = new THREE.MeshPhysicalMaterial({
    color: "#f2b234",
    roughness: 0.38,
    clearcoat: 0.3,
    clearcoatRoughness: 0.3,
    sheen: 0.3,
    sheenColor: new THREE.Color("#ffe39c"),
  });
  return { object: new THREE.Mesh(geometry, material), materials: [material] };
}

/* ---------- Patty ---------- */

function buildPatty(): Built {
  const random = seeded(29);
  const crust = canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = "#5b301a";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const shade = random();
      ctx.fillStyle = shade > 0.6 ? "rgba(140,78,40,0.55)" : shade > 0.3 ? "rgba(40,20,10,0.5)" : "rgba(170,100,55,0.35)";
      ctx.beginPath();
      ctx.arc(random() * s, random() * s, 1 + random() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grill marks
    ctx.strokeStyle = "rgba(25,12,6,0.85)";
    ctx.lineCap = "round";
    for (let k = -4; k <= 4; k++) {
      ctx.lineWidth = s * 0.028;
      ctx.beginPath();
      ctx.moveTo(s * 0.5 + k * s * 0.1 - s, s * 0.5 - s);
      ctx.lineTo(s * 0.5 + k * s * 0.1 + s, s * 0.5 + s);
      ctx.stroke();
    }
  });
  const geometry = new THREE.CylinderGeometry(1.06, 1.1, 0.34, 140, 6);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.5) continue; // cap centres stay put
    const a = Math.atan2(z, x);
    const bump = 1 + 0.022 * Math.sin(a * 17 + y * 9) + 0.016 * Math.sin(a * 31 + 1.7) + 0.01 * Math.sin(a * 53 + y * 21);
    pos.setX(i, x * bump);
    pos.setZ(i, z * bump);
  }
  geometry.computeVertexNormals();
  const dark = new THREE.Color("#3f2213");
  const light = new THREE.Color("#7a4426");
  setVertexColors(geometry, (p) => dark.clone().lerp(light, 0.5 + 0.5 * Math.sin(Math.atan2(p.z, p.x) * 23 + p.y * 30)));
  const sideMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const capMat = new THREE.MeshStandardMaterial({ map: crust, bumpMap: crust, bumpScale: 2.2, roughness: 0.72 });
  return { object: new THREE.Mesh(geometry, [sideMat, capMat, capMat]), materials: [sideMat, capMat] };
}

/* ---------- Onion & sauce ---------- */

function buildOnionSauce(): Built {
  const group = new THREE.Group();
  const sauceGeo = new THREE.CircleGeometry(0.98, 160);
  const pos = sauceGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    const a = Math.atan2(y, x);
    const k = 1 + (r / 0.98) * (0.06 * Math.sin(a * 9) + 0.03 * Math.sin(a * 17 + 0.4));
    pos.setXYZ(i, x * k, y * k, (1 - r) * 0.05);
  }
  sauceGeo.rotateX(-Math.PI / 2);
  sauceGeo.computeVertexNormals();
  const sauceMat = new THREE.MeshPhysicalMaterial({
    color: "#a3260f",
    roughness: 0.5,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
    envMapIntensity: 0.25,
    side: THREE.DoubleSide,
  });
  group.add(new THREE.Mesh(sauceGeo, sauceMat));


  const onionMat = new THREE.MeshPhysicalMaterial({ color: "#f1e2ee", roughness: 0.32, clearcoat: 0.5, sheen: 0.4, sheenColor: new THREE.Color("#ffffff") });
  const skinMat = new THREE.MeshPhysicalMaterial({ color: "#8c3b7c", roughness: 0.35, clearcoat: 0.5 });
  [
    [0.3, -0.25, 0.4],
    [-0.35, 0.2, 0.32],
    [0.18, 0.38, 0.24],
  ].forEach(([x, z, radius], i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.034, 12, 72), onionMat);
    ring.rotation.x = Math.PI / 2;
    ring.scale.z = 0.7;
    ring.position.set(x, 0.07 + i * 0.012, z);
    const skin = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.03, 0.012, 8, 72), skinMat);
    skin.rotation.x = Math.PI / 2;
    skin.position.copy(ring.position);
    group.add(ring, skin);
  });
  return { object: group, materials: [sauceMat, onionMat, skinMat] };
}

const BUILDERS: Record<BurgerLayerId, () => Built> = {
  "top-bun": buildTopBun,
  lettuce: buildLettuce,
  tomato: buildTomato,
  cheese: buildCheese,
  patty: buildPatty,
  "onion-sauce": buildOnionSauce,
  "bottom-bun": buildBottomBun,
};

/* ---------- Scene ---------- */

function Environment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    // Soft studio reflections generated in code (no HDR download).
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function GroundShadow({ y }: { y: number }) {
  const contact = useMemo(() => {
    const t = canvasTexture(128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0, "rgba(80,48,28,0.5)");
      g.addColorStop(0.5, "rgba(80,48,28,0.16)");
      g.addColorStop(1, "rgba(80,48,28,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    });
    return t;
  }, []);
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.2, 4.2]} />
        <shadowMaterial transparent opacity={0.09} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <planeGeometry args={[3.2, 3.2]} />
        <meshBasicMaterial map={contact} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

type SceneProps = {
  hovered: MutableRefObject<BurgerLayerId | null>;
  onHover: (id: BurgerLayerId | null) => void;
  onSelect: (id: BurgerLayerId) => void;
  overlay: MutableRefObject<BurgerOverlay>;
  animate: boolean;
};

const HIGHLIGHT = new THREE.Color("#ff9f6b");
const NO_GLOW = new THREE.Color(0, 0, 0);

function Burger({ hovered, onHover, onSelect, overlay, animate }: SceneProps) {
  const root = useRef<THREE.Group>(null);
  const layerRefs = useRef<Array<THREE.Group | null>>([]);
  const pointer = useRef({ x: 0, y: 0 });
  const scroll = useRef(0);
  const { camera, size, gl } = useThree();

  const layers = useMemo(
    () =>
      BURGER_LAYERS.map((layer) => {
        const built = BUILDERS[layer.id]();
        built.object.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        return { ...layer, ...built };
      }),
    [],
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onScroll = () => {
      scroll.current = Math.min(1, window.scrollY / (window.innerHeight * 0.8));
    };
    onScroll();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const center = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  const edge = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const g = root.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    if (animate) {
      g.rotation.y += delta * 0.18;
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0.12 + pointer.current.y * 0.12, 0.05);
      g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, -pointer.current.x * 0.07, 0.05);
    }
    // Exploded at the top of the page; the layers settle together as you scroll.
    const explode = animate ? 1 - scroll.current * 0.55 : 1;
    right.setFromMatrixColumn(camera.matrixWorld, 0);

    layers.forEach((layer, i) => {
      const group = layerRefs.current[i];
      if (!group) return;
      const float = animate ? Math.sin(t * 0.9 + i * 0.8) * 0.035 : 0;
      group.position.y = layer.y * explode + float;
      const isHover = hovered.current === layer.id;
      group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x, isHover ? 1.06 : 1, 0.15));
      for (const m of layer.materials) {
        m.emissive.lerp(isHover ? HIGHLIGHT : NO_GLOW, 0.2);
        m.emissiveIntensity = 0.22;
      }

      // Overlay: leader line from the layer's right edge to its label.
      group.getWorldPosition(center);
      edge.copy(center).addScaledVector(right, 1.12);
      center.project(camera);
      edge.project(camera);
      const ex = ((edge.x + 1) / 2) * size.width;
      const ey = ((1 - edge.y) / 2) * size.height;
      const flip = ex > size.width - 150;
      const lx = flip ? ex - 2.2 * (ex - ((center.x + 1) / 2) * size.width) - 28 : ex + 28;
      const path = overlay.current.paths.get(layer.id);
      if (path) path.setAttribute("d", `M${ex.toFixed(1)} ${ey.toFixed(1)} C${(ex + (flip ? -14 : 14)).toFixed(1)} ${ey.toFixed(1)} ${(lx + (flip ? 14 : -14)).toFixed(1)} ${ey.toFixed(1)} ${lx.toFixed(1)} ${ey.toFixed(1)}`);
      const label = overlay.current.labels.get(layer.id);
      if (label) label.style.transform = `translate(${lx.toFixed(1)}px, ${ey.toFixed(1)}px) translate(${flip ? "-100%" : "0"}, -50%)`;
    });
  });

  const setCursor = (on: boolean) => {
    gl.domElement.style.cursor = on ? "pointer" : "";
  };

  return (
    <group ref={root} position={[0, -1.22, 0]} scale={0.92}>
      {layers.map((layer, i) => (
        <group
          key={layer.id}
          ref={(el) => {
            layerRefs.current[i] = el;
          }}
          position={[0, layer.y, 0]}
          onPointerOver={(e) => {
            e.stopPropagation();
            hovered.current = layer.id;
            onHover(layer.id);
            setCursor(true);
          }}
          onPointerOut={() => {
            if (hovered.current === layer.id) {
              hovered.current = null;
              onHover(null);
            }
            setCursor(false);
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(layer.id);
          }}
        >
          <primitive object={layer.object} />
        </group>
      ))}
      <GroundShadow y={-0.32} />
    </group>
  );
}

/** Golden crumbs drifting upward. */
function Crumbs({ animate }: { animate: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const count = 90;
  const { positions, speeds } = useMemo(() => {
    const random = seeded(7);
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions.set([(random() - 0.5) * 4.4, random() * 4 - 1.8, (random() - 0.5) * 3], i * 3);
      speeds[i] = 0.04 + random() * 0.1;
    }
    return { positions, speeds };
  }, []);
  useFrame((_, delta) => {
    if (!animate || !ref.current) return;
    const attr = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = attr.getY(i) + speeds[i] * delta;
      if (y > 2.3) y = -1.8;
      attr.setY(i, y);
    }
    attr.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.03} color="#c58a4a" transparent opacity={0.6} sizeAttenuation depthWrite={false} />
    </points>
  );
}

export default function BurgerScene(props: SceneProps & { active: boolean }) {
  const { active, ...rest } = props;
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 1.15, 7.2], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      onCreated={({ camera, gl }) => {
        camera.lookAt(0, -0.05, 0);
        gl.toneMappingExposure = 1.05;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
      }}
      aria-hidden
    >
      <Environment />
      <hemisphereLight args={["#fff6e8", "#d9bfa5", 0.75]} />
      <directionalLight
        position={[1.4, 8.5, 2.6]}
        intensity={2.2}
        color="#ffe9d2"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-4, 2.5, -3]} intensity={0.9} color="#fff1dc" />
      <Burger {...rest} />
      <Crumbs animate={rest.animate} />
    </Canvas>
  );
}
