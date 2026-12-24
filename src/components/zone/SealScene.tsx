"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { useMedia } from "@/hooks/useMedia";
import { audio } from "@/lib/audio";
import { arc, dodge, inMouth, isTap, nextFree, type FingerState, type Vec2 } from "@/lib/seal";
import { loadGltf } from "../three/ModelStage";

// The sealed case: a cursed suitcase bound by five paper talismans, and five of Sukuna's fingers
// roaming the arena. Grab a finger and drop it in (or just tap it) to burn one talisman; the
// fifth breaks the seal, the lid opens, and the parent hands over to the domain expansion.

export interface SealSceneProps {
  readonly fingers: number;
  /** Increment to send the next roaming finger into the case (keyboard path). */
  readonly summon: number;
  /** Send every remaining finger in at once. */
  readonly skip: boolean;
  readonly reducedMotion: boolean;
  readonly onReady: () => void;
  readonly onError: () => void;
  /** First touch of a finger: a user gesture, so the parent can unlock audio. */
  readonly onGrab: () => void;
  readonly onSealed: (sealed: number) => void;
  /** The lid has opened. */
  readonly onOpened: () => void;
}

const SUITCASE_URL = "/models/suitcase.glb";
const FINGER_URL = "/models/finger.glb";
const RED = new THREE.Color("#e5524a");
const CASE_TILT = 0.62;
const FLY_S = 0.75;
const BURN_S = 0.8;
const SHAKE_S = 0.6;
const OPEN_HOLD_MS = 1500;
const WANDER_SPEED = 0.55;
const DODGE_REACH = 1.25;
const DODGE_PUSH = 3.4;
const PARTICLES = 46;
// Where the fingers start, as fractions of the half-viewport.
const STARTS: readonly Vec2[] = [
  { x: -0.62, y: 0.3 },
  { x: 0.6, y: 0.36 },
  { x: -0.7, y: -0.28 },
  { x: 0.68, y: -0.22 },
  { x: 0.05, y: 0.55 },
];

interface FingerRuntime {
  state: FingerState;
  pos: THREE.Vector2;
  vel: THREE.Vector2;
  phase: number;
  hover: boolean;
  flight: { from: Vec2; t: number; delay: number } | null;
}

interface Layout {
  readonly vw: number;
  readonly vh: number;
  readonly caseWidth: number;
  readonly casePos: Vec2;
  readonly mouth: Vec2;
  readonly dropRadius: number;
  readonly fingerLength: number;
}

function layoutFor(vw: number, vh: number): Layout {
  const caseWidth = Math.min(vw * 0.42, vh * 0.42, 3.6);
  const casePos = { x: 0, y: -vh * 0.12 };
  return {
    vw,
    vh,
    caseWidth,
    casePos,
    mouth: { x: casePos.x, y: casePos.y + caseWidth * 0.12 },
    dropRadius: caseWidth * 0.62,
    fingerLength: Math.min(vw * 0.3, Math.max(0.8, Math.min(1.3, vh * 0.2))),
  };
}

const GLOW_STOPS = ["rgba(255,80,70,1)", "rgba(200,20,30,0.55)", "rgba(120,0,10,0)"] as const;
// A pool of shadow under each finger, so pale skin reads against the red jelly.
const SHADOW_STOPS = ["rgba(8,0,2,0.9)", "rgba(8,0,2,0.55)", "rgba(8,0,2,0)"] as const;

/** A soft round glow (or shadow), drawn once and shared by the aura, the fingers and the embers. */
function glowTexture(stops: readonly [string, string, string] = GLOW_STOPS): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, stops[0]);
    g.addColorStop(0.35, stops[1]);
    g.addColorStop(1, stops[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** A paper talisman (ofuda): cream paper, a red frame and the seal's kanji running down it. */
function ofudaTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#efe4cc";
    ctx.fillRect(0, 0, 128, 512);
    ctx.strokeStyle = "#a3161f";
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 108, 492);
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 88, 472);
    ctx.fillStyle = "#a3161f";
    ctx.font = "600 62px 'Shippori Mincho', 'Hiragino Mincho ProN', 'Yu Mincho', serif";
    ctx.textAlign = "center";
    ["封", "印", "呪", "禁"].forEach((k, i) => ctx.fillText(k, 64, 104 + i * 104));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Scales a model so its widest side is `size`, centred on the origin; returns its fitted box. */
function fitTo(object: THREE.Object3D, size: number, axis: "x" | "max"): THREE.Box3 {
  object.position.set(0, 0, 0);
  object.scale.setScalar(1);
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  const dims = box.getSize(new THREE.Vector3());
  const span = axis === "x" ? dims.x : Math.max(dims.x, dims.y, dims.z);
  object.scale.setScalar(size / (span || 1));
  object.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(object);
  const center = fitted.getCenter(new THREE.Vector3());
  object.position.sub(center);
  object.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(object);
}

function Suitcase({
  gltf,
  layout,
  sealed,
  fingers,
  broken,
  reducedMotion,
  onOpened,
}: {
  gltf: GLTF;
  layout: Layout;
  sealed: number;
  fingers: number;
  broken: boolean;
  reducedMotion: boolean;
  onOpened: () => void;
}) {
  const rig = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const aura = useRef<THREE.Sprite>(null);
  const glow = useMemo(() => glowTexture(), []);
  const paper = useMemo(ofudaTexture, []);
  const burn = useRef<number[]>(Array.from({ length: fingers }, () => 0));
  const breakAt = useRef<number | null>(null);
  const opened = useRef(false);

  const { box, mixer, action } = useMemo(() => {
    const b = fitTo(gltf.scene, layout.caseWidth, "x");
    const m = new THREE.AnimationMixer(gltf.scene);
    const clip = gltf.animations[0];
    const a = clip ? m.clipAction(clip) : null;
    if (a) {
      a.setLoop(THREE.LoopOnce, 1);
      a.clampWhenFinished = true;
      a.play();
      a.paused = true;
      a.time = 0;
    }
    m.update(0);
    return { box: b, mixer: m, action: a };
  }, [gltf, layout.caseWidth]);

  const talismans = useMemo(() => {
    const size = box.getSize(new THREE.Vector3());
    const w = size.x * 0.12;
    const h = Math.min(size.z * 0.92, w * 4);
    return Array.from({ length: fingers }, (_, i) => ({
      x: (i - (fingers - 1) / 2) * size.x * 0.17,
      y: box.max.y + 0.004 + i * 0.0015,
      tilt: (i % 2 ? 1 : -1) * (0.12 + (i % 3) * 0.06),
      w,
      h,
    }));
  }, [box, fingers]);
  const paperRefs = useRef<(THREE.Mesh | null)[]>([]);

  useEffect(() => {
    if (!broken) return;
    breakAt.current = performance.now();
    if (reducedMotion) {
      if (action) {
        action.paused = false;
        action.time = action.getClip().duration;
        mixer.update(0);
      }
      opened.current = true;
      onOpened();
    }
  }, [broken, reducedMotion, action, mixer, onOpened]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    // Talismans burn one by one as fingers come home.
    paperRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const target = i < sealed ? 1 : 0;
      burn.current[i] = reducedMotion ? target : Math.min(target, burn.current[i] + dt / BURN_S);
      const b = burn.current[i];
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = 1 - b;
      mat.color.setRGB(1 - b * 0.8, 1 - b * 0.95, 1 - b * 0.95);
      mat.emissiveIntensity = b > 0 && b < 1 ? Math.sin(b * Math.PI) * 2 : 0;
      mesh.position.y = talismans[i].y + b * 0.25;
      mesh.visible = b < 1;
    });
    const g = rig.current;
    if (g) {
      // A cursed object never sits still: a slow breath, and a shudder each time a seal burns.
      const unrest = sealed / fingers;
      g.position.x = layout.casePos.x + (reducedMotion ? 0 : Math.sin(t * 23) * 0.006 * unrest);
      g.rotation.z = reducedMotion ? 0 : Math.sin(t * 0.9) * 0.025 + Math.sin(t * 31) * 0.004 * unrest;
    }
    const since = breakAt.current === null ? -1 : (performance.now() - breakAt.current) / 1000;
    if (since >= 0 && !reducedMotion) {
      if (g && since < SHAKE_S) g.position.x += Math.sin(since * 90) * 0.04 * (1 - since / SHAKE_S);
      if (action && since >= SHAKE_S && action.paused) {
        action.paused = false;
        audio.slash();
      }
      if (!opened.current && since >= SHAKE_S + OPEN_HOLD_MS / 1000) {
        opened.current = true;
        onOpened();
      }
    }
    mixer.update(Math.min(dt, 0.05));
    if (light.current) {
      const open = since >= SHAKE_S ? Math.min(1, (since - SHAKE_S) / 0.8) : 0;
      light.current.intensity = 2 + (sealed / fingers) * 4 + open * 60;
    }
    if (aura.current) {
      const pulse = 0.55 + Math.sin(t * 2.2) * 0.12 + (sealed / fingers) * 0.25 + (since >= 0 ? Math.min(1, since) * 0.6 : 0);
      aura.current.scale.setScalar(layout.caseWidth * (1.9 + pulse * 0.5));
      (aura.current.material as THREE.SpriteMaterial).opacity = Math.min(1, pulse);
    }
  });

  return (
    <group ref={rig} position={[layout.casePos.x, layout.casePos.y, 0]} rotation={[CASE_TILT, -0.18, 0]}>
      <sprite ref={aura} position={[0, 0, -0.6]} renderOrder={-1}>
        <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <primitive object={gltf.scene} />
      <pointLight ref={light} position={[0, box.max.y * 0.5, 0]} color="#ff2a2a" distance={layout.caseWidth * 4} decay={1.4} />
      {talismans.map((p, i) => (
        <mesh
          key={i}
          ref={(m) => {
            paperRefs.current[i] = m;
          }}
          position={[p.x, p.y, 0]}
          rotation={[-Math.PI / 2, 0, p.tilt]}
        >
          <planeGeometry args={[p.w, p.h]} />
          <meshStandardMaterial map={paper} transparent emissive={RED} emissiveIntensity={0} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/** Cursed energy rising off the case. */
function Embers({ layout, glow }: { layout: Layout; glow: THREE.Texture }) {
  const points = useRef<THREE.Points>(null);
  const seeds = useMemo(() => Array.from({ length: PARTICLES }, () => [Math.random(), Math.random(), Math.random()]), []);
  const positions = useMemo(() => new Float32Array(PARTICLES * 3), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    seeds.forEach(([a, b, c], i) => {
      const life = (t * (0.18 + c * 0.2) + a) % 1;
      positions[i * 3] = layout.casePos.x + (b - 0.5) * layout.caseWidth * 1.1 + Math.sin(t + i) * 0.08;
      positions[i * 3 + 1] = layout.casePos.y + life * layout.vh * 0.45;
      positions[i * 3 + 2] = (c - 0.5) * 0.8;
    });
    const geo = points.current?.geometry;
    if (geo) (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  });
  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial map={glow} size={0.12} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.8} />
    </points>
  );
}

function Fingers({
  gltf,
  layout,
  count,
  summon,
  skip,
  reducedMotion,
  onGrab,
  onSealed,
}: {
  gltf: GLTF;
  layout: Layout;
  count: number;
  summon: number;
  skip: boolean;
  reducedMotion: boolean;
  onGrab: () => void;
  onSealed: (sealed: number) => void;
}) {
  const { camera, gl, pointer } = useThree();
  const glow = useMemo(() => glowTexture(), []);
  const shadow = useMemo(() => glowTexture(SHADOW_STOPS), []);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const halos = useRef<(THREE.Sprite | null)[]>([]);
  const held = useRef<{ i: number; at: Vec2; t: number; id: number } | null>(null);
  const pointerOn = useRef(false);
  const sealedCount = useRef(0);
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);

  const runtime = useRef<FingerRuntime[]>(
    STARTS.slice(0, count).map((s, i) => ({
      state: "free",
      pos: new THREE.Vector2(s.x * layout.vw * 0.5, s.y * layout.vh * 0.5),
      vel: new THREE.Vector2(),
      phase: i * 1.7,
      hover: false,
      flight: null,
    })),
  );

  // One clone per finger, each with its own material so it can glow on its own.
  const models = useMemo(
    () =>
      runtime.current.map(() => {
        const m = gltf.scene.clone(true);
        m.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.emissive = RED.clone();
          mat.emissiveIntensity = 0;
          mesh.material = mat;
        });
        const holder = new THREE.Group();
        holder.add(m);
        fitTo(m, layout.fingerLength, "max");
        return holder;
      }),
    [gltf, layout.fingerLength],
  );

  const fly = (i: number, delay = 0) => {
    const f = runtime.current[i];
    if (!f || f.state === "sealed" || f.state === "flying") return;
    f.state = "flying";
    f.flight = { from: { x: f.pos.x, y: f.pos.y }, t: 0, delay };
  };

  useEffect(() => {
    if (summon === 0) return;
    const i = nextFree(runtime.current.map((f) => f.state));
    if (i >= 0) fly(i);
  }, [summon]);

  useEffect(() => {
    if (!skip) return;
    runtime.current.forEach((f, i) => fly(i, i * 0.12));
  }, [skip]);

  // Pointer bookkeeping on the canvas itself: R3F keeps the last position after the pointer leaves.
  useEffect(() => {
    const el = gl.domElement;
    // Fingers dodge a hovering mouse. A touch has no hover: it lands where it means to, so free
    // fingers hold still for it instead of fleeing the spot the player is reaching for.
    const on = (e: PointerEvent) => {
      pointerOn.current = e.pointerType === "mouse";
    };
    const off = () => {
      pointerOn.current = false;
    };
    const release = (e: PointerEvent) => {
      const h = held.current;
      if (!h || e.pointerId !== h.id) return;
      held.current = null;
      document.body.style.cursor = "";
      const f = runtime.current[h.i];
      if (!f || f.state !== "held") return;
      const tap = isTap(h.at, { x: e.clientX, y: e.clientY }, performance.now() - h.t);
      if (tap || inMouth({ x: f.pos.x, y: f.pos.y }, layout.mouth, layout.dropRadius)) {
        fly(h.i);
        return;
      }
      f.state = "free";
      f.vel.set(0, 0);
    };
    el.addEventListener("pointermove", on);
    el.addEventListener("pointerleave", off);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      el.removeEventListener("pointermove", on);
      el.removeEventListener("pointerleave", off);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
    // fly reads only refs; layout changes are picked up on the next press.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, layout]);

  const grab = (i: number) => (e: ThreeEvent<PointerEvent>) => {
    const f = runtime.current[i];
    if (!f || f.state !== "free") return;
    e.stopPropagation();
    f.state = "held";
    held.current = { i, at: { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY }, t: performance.now(), id: e.pointerId };
    gl.domElement.setPointerCapture?.(e.pointerId);
    document.body.style.cursor = "grabbing";
    audio.tick();
    onGrab();
  };

  const hover = (i: number, on: boolean) => () => {
    const f = runtime.current[i];
    if (!f) return;
    f.hover = on;
    if (!held.current) document.body.style.cursor = on && f.state === "free" ? "grab" : "";
  };

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;
    ray.setFromCamera(pointer, camera);
    const world = ray.ray.intersectPlane(plane, hit) && pointerOn.current ? { x: hit.x, y: hit.y } : null;
    const mx = layout.vw / 2 - layout.fingerLength * 0.55;
    // The top edge sits below the fixed nav.
    const top = layout.vh / 2 - layout.fingerLength * 0.45 - layout.vh * 0.1;
    const bottom = -layout.vh / 2 + layout.fingerLength * 0.45 + layout.vh * 0.08;

    runtime.current.forEach((f, i) => {
      const g = groups.current[i];
      if (!g) return;
      if (f.state === "held" && world) {
        f.pos.lerp(new THREE.Vector2(world.x, world.y), Math.min(1, dt * 18));
      } else if (f.state === "free" && !reducedMotion) {
        const ang = f.phase + t * 0.45 + Math.sin(t * 0.8 + f.phase * 2) * 1.2;
        const push = dodge({ x: f.pos.x, y: f.pos.y }, world, DODGE_REACH, DODGE_PUSH);
        const want = new THREE.Vector2(Math.cos(ang) * WANDER_SPEED + push.x, Math.sin(ang) * WANDER_SPEED + push.y);
        f.vel.lerp(want, Math.min(1, dt * 2.5));
        f.pos.addScaledVector(f.vel, dt);
        // Walls, and the case itself: roaming fingers stay out of it until someone puts them in.
        if (Math.abs(f.pos.x) > mx) {
          f.pos.x = Math.sign(f.pos.x) * mx;
          f.vel.x *= -1;
        }
        if (f.pos.y > top || f.pos.y < bottom) {
          f.pos.y = Math.min(top, Math.max(bottom, f.pos.y));
          f.vel.y *= -1;
        }
        const dx = f.pos.x - layout.casePos.x;
        const dy = f.pos.y - layout.casePos.y;
        if (Math.abs(dx) < layout.caseWidth * 0.62 && Math.abs(dy) < layout.caseWidth * 0.45) f.vel.y += dt * 6;
      } else if (f.state === "flying" && f.flight) {
        const fl = f.flight;
        if (fl.delay > 0) fl.delay -= dt;
        else fl.t = reducedMotion ? 1 : Math.min(1, fl.t + dt / FLY_S);
        const p = arc(fl.from, layout.mouth, layout.caseWidth * 0.5, easeInOut(fl.t));
        f.pos.set(p.x, p.y);
        if (fl.t >= 1) {
          f.state = "sealed";
          f.flight = null;
          sealedCount.current += 1;
          audio.pop();
          onSealed(sealedCount.current);
        }
      }

      g.visible = f.state !== "sealed";
      g.position.set(f.pos.x, f.pos.y, f.state === "held" ? 0.6 : 0);
      const flying = f.state === "flying" && f.flight ? f.flight.t : 0;
      const target = f.state === "held" ? 1.25 : f.hover ? 1.14 : 1;
      const s = THREE.MathUtils.lerp(g.scale.x, target * (1 - flying * 0.65), Math.min(1, dt * 10));
      g.scale.setScalar(s);
      if (!reducedMotion) {
        g.rotation.y += dt * (0.7 + flying * 8);
        g.rotation.z = Math.sin(t * 0.9 + f.phase) * 0.5 + Math.atan2(f.vel.y, f.vel.x) * 0.2;
      }
      const lit = f.state === "held" ? 0.9 : f.hover ? 0.55 : 0.12 + Math.sin(t * 3 + f.phase) * 0.08;
      g.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && mesh.userData.hit !== true) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, lit, Math.min(1, dt * 8));
        }
      });
      const halo = halos.current[i];
      if (halo) (halo.material as THREE.SpriteMaterial).opacity = 0.25 + lit * 0.6;
    });
  });

  return (
    <>
      {models.map((model, i) => (
        <group
          key={i}
          ref={(g) => {
            groups.current[i] = g;
          }}
          onPointerDown={grab(i)}
          onPointerOver={hover(i, true)}
          onPointerOut={hover(i, false)}
        >
          <sprite scale={layout.fingerLength * 1.6} position={[0, 0, -0.35]}>
            <spriteMaterial map={shadow} transparent depthWrite={false} />
          </sprite>
          <sprite
            ref={(s) => {
              halos.current[i] = s;
            }}
            scale={layout.fingerLength * 1.2}
            position={[0, 0, -0.3]}
          >
            <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
          <primitive object={model} />
          {/* A generous, invisible hit area: the finger itself is thin. */}
          <mesh userData={{ hit: true }}>
            <sphereGeometry args={[layout.fingerLength * 0.5, 12, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      ))}
      <Embers layout={layout} glow={glow} />
    </>
  );
}

function Scene(props: SealSceneProps & { suitcase: GLTF; finger: GLTF }) {
  const viewport = useThree((s) => s.viewport);
  const layout = useMemo(() => layoutFor(viewport.width, viewport.height), [viewport.width, viewport.height]);
  const [sealed, setSealed] = useState(0);
  const { onSealed } = props;

  const handleSealed = (n: number) => {
    setSealed(n);
    onSealed(n);
  };

  return (
    <>
      <hemisphereLight args={["#f6e9e4", "#2a0508", 1.2]} />
      <directionalLight position={[2, 4, 5]} intensity={1.8} />
      <directionalLight position={[-4, 1, -2]} intensity={3} color="#e5524a" />
      <Suitcase
        gltf={props.suitcase}
        layout={layout}
        sealed={sealed}
        fingers={props.fingers}
        broken={sealed >= props.fingers}
        reducedMotion={props.reducedMotion}
        onOpened={props.onOpened}
      />
      <Fingers
        gltf={props.finger}
        layout={layout}
        count={props.fingers}
        summon={props.summon}
        skip={props.skip}
        reducedMotion={props.reducedMotion}
        onGrab={props.onGrab}
        onSealed={handleSealed}
      />
    </>
  );
}

export default function SealScene(props: SealSceneProps) {
  const phone = useMedia("(max-width: 767px)");
  const [models, setModels] = useState<{ suitcase: GLTF; finger: GLTF } | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const { onReady, onError } = props;

  useEffect(() => {
    let alive = true;
    Promise.all([loadGltf(SUITCASE_URL), loadGltf(FINGER_URL)])
      .then(([suitcase, finger]) => {
        if (!alive) return;
        setModels({ suitcase, finger });
        onReady();
      })
      .catch((err: unknown) => {
        console.error("Sealed case models failed to load", err);
        if (alive) onError();
      });
    return () => {
      alive = false;
    };
  }, [onReady, onError]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="absolute inset-0">
      {models && (
        <Canvas
          frameloop={visible ? "always" : "never"}
          dpr={[1, 1.5]}
          camera={{ fov: 32, position: [0, 0, 10] }}
          gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
          // Phones: the game has its own stage, so it keeps every touch (a vertical drag moves the
          // finger instead of scrolling away mid-catch). Larger screens: the canvas fills the
          // chapter, so vertical swipes still scroll the page.
          style={{ touchAction: phone ? "none" : "pan-y" }}
        >
          <Scene {...props} suitcase={models.suitcase} finger={models.finger} />
        </Canvas>
      )}
    </div>
  );
}
