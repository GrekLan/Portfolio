"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export interface ModelStageProps {
  /** GLB compressed with meshopt (see README → 3D models). */
  readonly url: string;
  /** Animation clip name to loop; falls back to the first clip. */
  readonly clip?: string;
  /** Rim light colour: Gojo blue or shrine red. */
  readonly rim: string;
  /** Rest angle around Y, in radians. */
  readonly turn?: number;
  /** Positioning for the wrapper; it defaults to filling its positioned parent. */
  readonly className?: string;
  readonly label: string;
}

const MODEL_HEIGHT = 2.3;
const FOLLOW = 0.06;
const MAX_TURN = 0.45;
const CROSSFADE_S = 0.45;
const cache = new Map<string, Promise<GLTF>>();

export function loadGltf(url: string): Promise<GLTF> {
  const hit = cache.get(url);
  if (hit) return hit;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const promise = loader.loadAsync(url);
  cache.set(url, promise);
  promise.catch(() => cache.delete(url));
  return promise;
}

/** Scales and centres the model so its feet sit at the bottom of a MODEL_HEIGHT box. */
function fit(scene: THREE.Object3D): void {
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  const size = box.getSize(new THREE.Vector3());
  const scale = MODEL_HEIGHT / (size.y || 1);
  scene.scale.multiplyScalar(scale);
  scene.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(scene);
  const center = fitted.getCenter(new THREE.Vector3());
  scene.position.x -= center.x;
  scene.position.z -= center.z;
  scene.position.y -= fitted.min.y + MODEL_HEIGHT / 2;
}

function Model({ gltf, clip, turn = 0 }: { gltf: GLTF; clip?: string; turn?: number }) {
  const group = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });

  // Fit and mixer are built once per model; switching clips only crossfades between actions.
  const mixer = useMemo(() => {
    const m = new THREE.AnimationMixer(gltf.scene);
    gltf.scene.traverse((o) => {
      // Skinned meshes move outside their bind-pose bounds; culling would clip limbs.
      if ((o as THREE.Mesh).isMesh) o.frustumCulled = false;
    });
    const first = gltf.animations.find((a) => a.name === clip) ?? gltf.animations[0];
    if (first) m.clipAction(first).play();
    m.update(0);
    fit(gltf.scene);
    return m;
    // The first clip only seeds the pose used for fitting; later changes crossfade below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gltf]);

  useEffect(() => {
    const next = gltf.animations.find((a) => a.name === clip) ?? gltf.animations[0];
    if (!next) return;
    const to = mixer.clipAction(next);
    const playing = gltf.animations.map((a) => mixer.existingAction(a)).filter((a) => a && a !== to && a.isRunning());
    to.reset().setEffectiveWeight(1).play();
    if (playing.length) {
      to.fadeIn(CROSSFADE_S);
      playing.forEach((a) => a?.fadeOut(CROSSFADE_S));
    }
  }, [gltf, mixer, clip]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      mixer.stopAllAction();
    };
  }, [mixer]);

  useFrame((_, dt) => {
    mixer.update(Math.min(dt, 0.05));
    const g = group.current;
    if (!g) return;
    g.rotation.y += (turn + pointer.current.x * MAX_TURN - g.rotation.y) * FOLLOW;
    g.rotation.x += (pointer.current.y * 0.06 - g.rotation.x) * FOLLOW;
  });

  return (
    <group ref={group} rotation={[0, turn, 0]}>
      <primitive object={gltf.scene} />
    </group>
  );
}

/**
 * A lazily loaded, animated character. Rendering pauses while it is off screen, and the
 * stage fades in only once the model is ready, so a slow load never shows a broken frame.
 */
export default function ModelStage({ url, clip, rim, turn, className, label }: ModelStageProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadGltf(url)
      .then((g) => alive && setGltf(g))
      .catch((err: unknown) => {
        console.error("Model failed to load", url, err);
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [url]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (failed) return null;

  return (
    <div ref={wrap} role="img" aria-label={label} className={`pointer-events-none ${className ?? "absolute inset-0"}`}>
      {/* Soft contact shadow under the feet. */}
      <div aria-hidden className="absolute bottom-[4%] left-1/2 h-6 w-2/5 -translate-x-1/2 rounded-[50%] bg-black/50 blur-xl" />
      <div className={`absolute inset-0 transition-opacity duration-1000 ${gltf ? "opacity-100" : "opacity-0"}`}>
        {gltf && (
          <Canvas
            frameloop={visible ? "always" : "never"}
            dpr={[1, 1.5]}
            camera={{ fov: 26, position: [0, 0.1, 6.4] }}
            gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
          >
            <hemisphereLight args={["#f2efe9", "#1a1a1f", 1.1]} />
            <directionalLight position={[2.5, 3, 4]} intensity={1.6} />
            <directionalLight position={[-3, 2, -3]} intensity={2.4} color={rim} />
            <Model gltf={gltf} clip={clip} turn={turn} />
          </Canvas>
        )}
      </div>
    </div>
  );
}
