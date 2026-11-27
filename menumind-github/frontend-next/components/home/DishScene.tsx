"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";

/**
 * Procedural 3D dish: a ceramic bowl of rice with the real ingredients of the
 * featured dish floating around it. Ingredient screen positions are written each
 * frame into `overlay` so the DOM can draw hand-drawn connector lines and labels.
 */

export type OverlayHandles = {
  /** ingredient name -> connector path (SVG) */
  paths: Map<string, SVGPathElement>;
  /** ingredient name -> floating label */
  labels: Map<string, HTMLElement>;
};

type Kind = "drumstick" | "grains" | "dollop" | "onion" | "threads" | "anise" | "chili" | "leaf" | "cube" | "lemon" | "garlic" | "fish" | "pebble";

function kindFor(name: string): Kind {
  const n = name.toLowerCase();
  if (/chicken|mutton|lamb|meat/.test(n)) return "drumstick";
  if (/rice|noodle/.test(n)) return "grains";
  if (/yogurt|curd|cream|butter/.test(n)) return "dollop";
  if (/onion|shallot/.test(n)) return "onion";
  if (/saffron/.test(n)) return "threads";
  if (/chil+i|pepper masala|capsicum|bell pepper/.test(n)) return "chili";
  if (/mint|coriander|leaf|leaves|methi|herb|parsley|chutney/.test(n)) return "leaf";
  if (/paneer|tofu|cheese/.test(n)) return "cube";
  if (/lemon|lime/.test(n)) return "lemon";
  if (/garlic|ginger/.test(n)) return "garlic";
  if (/fish|prawn/.test(n)) return "fish";
  if (/spice|masala|anise|cardamom|pepper|seed/.test(n)) return "anise";
  return "pebble";
}

const mat = (color: string, roughness = 0.65, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

function buildIngredient(kind: Kind): THREE.Object3D {
  const g = new THREE.Group();
  switch (kind) {
    case "drumstick": {
      const meat = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.2, 8, 16), mat("#a5552c", 0.55));
      meat.scale.set(1, 1, 0.85);
      const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 10), mat("#efe6d4", 0.4));
      bone.position.y = 0.24;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), mat("#efe6d4", 0.4));
      knob.position.y = 0.34;
      g.add(meat, bone, knob);
      g.rotation.z = 0.9;
      break;
    }
    case "grains": {
      const geo = new THREE.CapsuleGeometry(0.018, 0.07, 4, 8);
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(geo, mat(i % 4 === 0 ? "#e7a43c" : "#f4ecdc", 0.5));
        m.position.set((Math.random() - 0.5) * 0.22, (Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.16);
        m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        g.add(m);
      }
      break;
    }
    case "dollop": {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.1, 28), mat("#d9876b", 0.45));
      const cream = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat("#fbf8f0", 0.3));
      cream.position.y = 0.05;
      g.add(cup, cream);
      break;
    }
    case "onion": {
      const ringGeo = new THREE.TorusGeometry(0.12, 0.022, 10, 36);
      [0, 1].forEach((i) => {
        const ring = new THREE.Mesh(ringGeo, mat(i ? "#b96a8a" : "#8e4a6b", 0.5));
        ring.scale.setScalar(1 - i * 0.32);
        ring.rotation.x = Math.PI / 2.4;
        g.add(ring);
      });
      break;
    }
    case "threads": {
      const geo = new THREE.CylinderGeometry(0.006, 0.01, 0.22, 6);
      for (let i = 0; i < 7; i++) {
        const t = new THREE.Mesh(geo, mat(i % 2 ? "#c4321e" : "#e0582a", 0.5));
        t.rotation.set(Math.random() * 2, Math.random() * 2, Math.random() * 2);
        g.add(t);
      }
      break;
    }
    case "anise": {
      const geo = new THREE.ConeGeometry(0.035, 0.14, 8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const p = new THREE.Mesh(geo, mat("#6b3a22", 0.7));
        p.position.set(Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07);
        p.rotation.set(Math.PI / 2, 0, -a + Math.PI / 2);
        p.lookAt(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
        p.rotateX(Math.PI / 2);
        g.add(p);
      }
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), mat("#4a2816", 0.7)));
      g.rotation.x = 0.5;
      break;
    }
    case "chili": {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.16, 0.05, 0),
        new THREE.Vector3(-0.05, 0.02, 0.02),
        new THREE.Vector3(0.08, -0.04, 0),
        new THREE.Vector3(0.17, -0.12, -0.02),
      ]);
      const body = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.035, 10), mat("#b8321f", 0.35));
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.06, 8), mat("#4f7a3a", 0.6));
      stem.position.set(-0.19, 0.07, 0);
      stem.rotation.z = 1.1;
      g.add(body, stem);
      break;
    }
    case "leaf": {
      const shape = new THREE.Shape();
      shape.moveTo(0, -0.14);
      shape.quadraticCurveTo(0.11, -0.02, 0, 0.16);
      shape.quadraticCurveTo(-0.11, -0.02, 0, -0.14);
      const leaf = new THREE.Mesh(new THREE.ShapeGeometry(shape, 16), mat("#5e8a4e", 0.55, { side: THREE.DoubleSide }));
      const leaf2 = leaf.clone();
      leaf2.rotation.z = 0.7;
      leaf2.position.x = 0.06;
      leaf2.scale.setScalar(0.8);
      g.add(leaf, leaf2);
      break;
    }
    case "cube": {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.17, 2, 2, 2), mat("#f0dcb4", 0.6));
      const char = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.04, 0.172), mat("#9b5a2a", 0.7));
      char.position.y = 0.06;
      g.add(cube, char);
      g.rotation.set(0.4, 0.6, 0.2);
      break;
    }
    case "lemon": {
      const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 32), mat("#f1d264", 0.35));
      const rind = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 8, 40), mat("#d9b23a", 0.4));
      rind.rotation.x = Math.PI / 2;
      g.add(slice, rind);
      g.rotation.x = 1.1;
      break;
    }
    case "garlic": {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), mat("#f3ece0", 0.55));
      bulb.scale.set(1, 0.85, 1);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 12), mat("#e8dcc7", 0.6));
      tip.position.y = 0.11;
      g.add(bulb, tip);
      break;
    }
    case "fish": {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), mat("#e6a77c", 0.5));
      body.scale.set(1.6, 0.6, 0.45);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 3), mat("#d38b5f", 0.5));
      tail.position.x = -0.22;
      tail.rotation.z = Math.PI / 2;
      g.add(body, tail);
      break;
    }
    default: {
      g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 1), mat("#c9a27a", 0.7)));
    }
  }
  return g;
}

/** Lathe-profile bowl: terracotta glaze outside, ivory inside. */
function Bowl() {
  const outer = useMemo(() => {
    const pts = [
      [0.0, 0.0],
      [0.42, 0.0],
      [0.46, 0.04],
      [0.5, 0.06],
      [0.78, 0.22],
      [0.98, 0.48],
      [1.04, 0.62],
      [1.02, 0.66],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 96);
  }, []);
  const inner = useMemo(() => {
    const pts = [
      [0.98, 0.64],
      [0.93, 0.48],
      [0.74, 0.27],
      [0.45, 0.14],
      [0.0, 0.12],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 96);
  }, []);
  return (
    <group>
      <mesh geometry={outer}>
        <meshStandardMaterial color="#c9714f" roughness={0.38} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={inner}>
        <meshStandardMaterial color="#f6efe2" roughness={0.45} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.645, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.01, 0.022, 12, 120]} />
        <meshStandardMaterial color="#efe3cf" roughness={0.35} />
      </mesh>
    </group>
  );
}

/** ~900 instanced rice grains heaped into a dome, saffron-streaked. */
function RiceMound() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = 1100;
  // Slim, long grains read as basmati rather than sprinkles.
  const geometry = useMemo(() => new THREE.CapsuleGeometry(0.012, 0.075, 3, 6), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.55 }), []);

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const palette = ["#f7f1e4", "#f4ead6", "#f7f1e4", "#efe2c6", "#f4ead6", "#f7f1e4", "#ebd9b5", "#e8b25a", "#d99a4a"];
    for (let i = 0; i < count; i++) {
      // Points on a flattened dome; denser toward the middle.
      const r = Math.sqrt(Math.random()) * 0.92;
      const a = Math.random() * Math.PI * 2;
      const height = 0.55 + 0.32 * Math.cos((r / 0.92) * (Math.PI / 2)) + Math.random() * 0.03;
      dummy.position.set(Math.cos(a) * r, height, Math.sin(a) * r);
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(palette[Math.floor(Math.random() * palette.length)]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  return <instancedMesh ref={ref} args={[geometry, material, count]} />;
}

/** Garnish on top of the rice: mint leaves and fried onion. */
function Garnish() {
  const items = useMemo(() => {
    const out: THREE.Object3D[] = [];
    for (let i = 0; i < 5; i++) {
      const leaf = buildIngredient("leaf");
      const a = (i / 5) * Math.PI * 2 + 0.3;
      leaf.position.set(Math.cos(a) * 0.35, 0.86 - (i % 2) * 0.04, Math.sin(a) * 0.35);
      leaf.rotation.set(-Math.PI / 2.4, a, 0);
      leaf.scale.setScalar(0.55);
      out.push(leaf);
    }
    const onionMat = mat("#8a4a22", 0.7);
    for (let i = 0; i < 26; i++) {
      const bit = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12, Math.PI * 1.2), onionMat);
      const r = Math.random() * 0.7;
      const a = Math.random() * Math.PI * 2;
      bit.position.set(Math.cos(a) * r, 0.86 - r * 0.25, Math.sin(a) * r);
      bit.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      out.push(bit);
    }
    return out;
  }, []);
  return (
    <group>
      {items.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </group>
  );
}

/** Spice specks drifting upward. */
function SpiceDust({ animate }: { animate: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const count = 160;
  const { positions, colors, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const palette = ["#c9714f", "#9a5a3c", "#d9c7a1", "#5e8a4e", "#e9a23b"].map((c) => new THREE.Color(c));
    for (let i = 0; i < count; i++) {
      positions.set([(Math.random() - 0.5) * 4.2, Math.random() * 3 - 0.6, (Math.random() - 0.5) * 3], i * 3);
      colors.set(palette[i % palette.length].toArray(), i * 3);
      speeds[i] = 0.05 + Math.random() * 0.12;
    }
    return { positions, colors, speeds };
  }, []);

  useFrame((_, delta) => {
    if (!animate || !ref.current) return;
    const attr = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = attr.getY(i) + speeds[i] * delta;
      if (y > 2.4) y = -0.6;
      attr.setY(i, y);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.035} vertexColors transparent opacity={0.75} sizeAttenuation depthWrite={false} />
    </points>
  );
}

/** Soft contact shadow under the bowl (radial gradient texture). */
function ContactShadow() {
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, "rgba(70,45,30,0.42)");
    g.addColorStop(0.55, "rgba(70,45,30,0.14)");
    g.addColorStop(1, "rgba(70,45,30,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0]}>
      <planeGeometry args={[3.4, 3.4]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

type SceneProps = {
  ingredients: string[];
  hovered: MutableRefObject<string | null>;
  onHover: (name: string | null) => void;
  onSelectDish: () => void;
  overlay: MutableRefObject<OverlayHandles>;
  animate: boolean;
};

function Composition({ ingredients, hovered, onHover, onSelectDish, overlay, animate }: SceneProps) {
  const root = useRef<THREE.Group>(null);
  const floaters = useRef<Array<THREE.Group | null>>([]);
  const pointer = useRef({ x: 0, y: 0 });
  const scroll = useRef(0);
  const { camera, size, gl } = useThree();

  const items = useMemo(
    () =>
      ingredients.slice(0, 8).map((name, i, all) => {
        const angle = (i / all.length) * Math.PI * 2 + 0.4;
        return {
          name,
          object: (() => {
            const o = buildIngredient(kindFor(name));
            o.scale.multiplyScalar(1.5);
            return o;
          })(),
          angle,
          radius: 1.28 + (i % 2) * 0.16,
          height: 0.3 + ((i * 37) % 5) * 0.15,
          phase: i * 1.7,
        };
      }),
    [ingredients],
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onScroll = () => {
      scroll.current = Math.min(1, window.scrollY / window.innerHeight);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const world = useMemo(() => new THREE.Vector3(), []);
  const bowlAnchor = useMemo(() => new THREE.Vector3(), []);

  const toScreen = (v: THREE.Vector3) => {
    v.project(camera);
    return [((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height] as const;
  };

  useFrame((state, delta) => {
    const g = root.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    if (animate) {
      g.rotation.y += delta * 0.12;
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0.08 + pointer.current.y * 0.12, 0.05);
      g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, -pointer.current.x * 0.08, 0.05);
      g.position.y = THREE.MathUtils.lerp(g.position.y, -scroll.current * 0.9, 0.1);
      g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, 1 - scroll.current * 0.18, 0.1));
    }

    bowlAnchor.set(0, 0.8, 0);
    g.localToWorld(bowlAnchor);
    const [bx, by] = toScreen(bowlAnchor);

    items.forEach((item, i) => {
      const f = floaters.current[i];
      if (!f) return;
      const bob = animate ? Math.sin(t * 0.9 + item.phase) * 0.07 : 0;
      f.position.set(Math.cos(item.angle) * item.radius, item.height + bob, Math.sin(item.angle) * item.radius);
      if (animate) f.rotation.y += delta * 0.4;
      const target = hovered.current === item.name ? 1.35 : 1;
      f.scale.setScalar(THREE.MathUtils.lerp(f.scale.x, target, 0.15));

      f.getWorldPosition(world);
      const behind = world.clone().sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3())) < 0;
      const [x, y] = toScreen(world);
      const path = overlay.current.paths.get(item.name);
      if (path) {
        // Hand-drawn feel: bowed curve from the ingredient to the rice.
        const mx = (x + bx) / 2 + (y - by) * 0.18;
        const my = (y + by) / 2 - (x - bx) * 0.18;
        path.setAttribute("d", `M${x.toFixed(1)} ${y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`);
        path.style.opacity = behind ? "0" : hovered.current === item.name ? "1" : "0.35";
      }
      const label = overlay.current.labels.get(item.name);
      if (label) label.style.transform = `translate(${x.toFixed(1)}px, ${(y - 34).toFixed(1)}px) translateX(-50%)`;
    });
  });

  const setCursor = (pointer: boolean) => {
    gl.domElement.style.cursor = pointer ? "pointer" : "";
  };

  return (
    <group ref={root} position={[0, -0.1, 0]}>
      <group
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onSelectDish();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setCursor(true);
        }}
        onPointerOut={() => setCursor(false)}
      >
        <Bowl />
        <RiceMound />
        <Garnish />
      </group>
      {items.map((item, i) => (
        <group
          key={item.name}
          ref={(el) => {
            floaters.current[i] = el;
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            hovered.current = item.name;
            onHover(item.name);
            setCursor(true);
          }}
          onPointerOut={() => {
            if (hovered.current === item.name) {
              hovered.current = null;
              onHover(null);
            }
            setCursor(false);
          }}
          onPointerDown={(e) => {
            // Touch screens have no hover: a tap shows the name.
            if (e.pointerType !== "mouse") {
              e.stopPropagation();
              hovered.current = item.name;
              onHover(item.name);
            }
          }}
        >
          <primitive object={item.object} />
          {/* Generous invisible hit area so small ingredients are easy to hover. */}
          <mesh visible={false}>
            <sphereGeometry args={[0.26, 8, 8]} />
          </mesh>
        </group>
      ))}
      <ContactShadow />
    </group>
  );
}

export default function DishScene(props: SceneProps & { active: boolean }) {
  const { active, animate, ...rest } = props;
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 2.25, 5.1], fov: 36 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      onCreated={({ camera }) => camera.lookAt(0, 0.45, 0)}
      aria-hidden
    >
      <hemisphereLight args={["#fff8ee", "#d9c7a1", 1.1]} />
      <directionalLight position={[3, 5, 4]} intensity={2.1} color="#ffe6cc" />
      <directionalLight position={[-4, 2, -2]} intensity={0.5} color="#f2d7c8" />
      <ambientLight intensity={0.25} />
      <Composition {...rest} animate={animate} />
      <SpiceDust animate={animate} />
    </Canvas>
  );
}
