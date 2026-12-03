import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useAnimations,
  useGLTF,
} from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";

import type { HandItem, ModelKey } from "@/lib/character-model";

const MODELS: Record<ModelKey, string> = {
  knight: "/models/knight.glb",
  raider: "/models/raider.glb",
  soldier: "/models/soldier.glb",
  undead: "/models/undead.glb",
  caster: "/models/caster.glb",
  dwarf: "/models/dwarf.glb",
  orc: "/models/orc.glb",
  human: "/models/human.glb",
};
const PROPS = {
  sword: "/models/sword.glb",
  shield: "/models/shield.glb",
  bow: "/models/bow.glb",
};

// Tuning: figure size and where props sit in each hand (arm-local units, pre-scale).
const FIGURE_HEIGHT = 2.1;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(callback: () => void) {
  const media = window.matchMedia(REDUCED_MOTION);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function prefersReducedMotion() {
  return window.matchMedia(REDUCED_MOTION).matches;
}

const HAND_OFFSET = new THREE.Vector3(0, -0.13, 0.02);
const PROP_POSE: Record<
  "sword" | "shield" | "bow",
  { rot: [number, number, number]; scale: number; offset?: [number, number, number] }
> = {
  sword: { rot: [Math.PI / 2, 0, 0], scale: 0.9 },
  shield: { rot: [0, Math.PI / 2, 0], scale: 0.8, offset: [0.05, 0, 0] },
  bow: { rot: [Math.PI / 2, 0, Math.PI / 2], scale: 0.9 },
};

function useCloned(url: string) {
  const { scene, animations } = useGLTF(url);
  const cloned = useMemo(() => {
    const c = SkeletonUtils.clone(scene);
    c.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return c;
  }, [scene]);
  return { cloned, animations };
}

function Prop({
  kind,
  parent,
}: {
  kind: "sword" | "shield" | "bow";
  parent: THREE.Object3D | null;
}) {
  const { cloned } = useCloned(PROPS[kind]);
  useLayoutEffect(() => {
    if (!parent) return;
    const pose = PROP_POSE[kind];
    cloned.position.copy(HAND_OFFSET);
    if (pose.offset) cloned.position.add(new THREE.Vector3(...pose.offset));
    cloned.rotation.set(...pose.rot);
    cloned.scale.setScalar(pose.scale);
    parent.add(cloned);
    return () => {
      parent.remove(cloned);
    };
  }, [cloned, parent, kind]);
  return null;
}

function Figure({
  model,
  right,
  left,
  reducedMotion,
  onReady,
}: {
  model: ModelKey;
  right: HandItem;
  left: HandItem;
  reducedMotion: boolean;
  onReady: () => void;
}) {
  const { cloned, animations } = useCloned(MODELS[model]);
  const group = useRef<THREE.Group>(null);
  const { actions, names } = useAnimations(animations, group);
  const [arms, setArms] = useState<{ r: THREE.Object3D | null; l: THREE.Object3D | null }>({
    r: null,
    l: null,
  });

  const fit = useMemo(() => {
    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = FIGURE_HEIGHT / Math.max(size.y, 0.001);
    return { s, pos: [-center.x * s, -box.min.y * s, -center.z * s] as [number, number, number] };
  }, [cloned]);

  useLayoutEffect(() => {
    setArms({
      r: cloned.getObjectByName("arm-right") ?? null,
      l: cloned.getObjectByName("arm-left") ?? null,
    });
  }, [cloned]);

  useEffect(() => {
    const clip =
      right && left ? "holding-both" : right ? "holding-right" : left ? "holding-left" : "idle";
    const name = names.includes(clip) ? clip : names.includes("idle") ? "idle" : names[0];
    const action = name ? actions[name] : undefined;
    action?.reset().play();
    if (action) {
      action.paused = reducedMotion;
      if (!reducedMotion) action.fadeIn(0.3);
    }
    onReady();
    return () => {
      action?.stop();
    };
  }, [actions, names, right, left, onReady, reducedMotion]);

  return (
    <group ref={group} scale={fit.s} position={fit.pos}>
      <primitive object={cloned} />
      {right && <Prop kind={right} parent={arms.r} />}
      {left && <Prop kind={left} parent={arms.l} />}
    </group>
  );
}

export default function CharacterViewer({
  model,
  right,
  left,
  faction = "NEUTRAL",
}: {
  model: ModelKey;
  right: HandItem;
  left: HandItem;
  faction?: "ALLIANCE" | "HORDE" | "NEUTRAL";
}) {
  const [ready, setReady] = useState(false);
  const onReady = useMemo(() => () => setReady(true), []);
  const isHorde = faction === "HORDE";
  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion, () => false);

  useEffect(() => setReady(false), [model]);

  return (
    <div className="absolute inset-0 z-10" data-scene-ready={ready ? "true" : undefined}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        frameloop={reducedMotion ? "demand" : "always"}
        camera={{ position: [0, 1.55, 5.0], fov: 32 }}
        gl={{ alpha: true, antialias: true }}
        style={{ background: "transparent" }}
      >
        <hemisphereLight
          args={isHorde ? ["#ffd4a8", "#2a1208", 0.5] : ["#e8fff8", "#0e1a1c", 0.52]}
        />
        <directionalLight
          castShadow
          position={isHorde ? [3.2, 5.5, 3.5] : [2.8, 6, 4]}
          intensity={isHorde ? 2.0 : 2.15}
          color={isHorde ? "#ffb070" : "#ffe2b0"}
          shadow-mapSize={[1024, 1024]}
          shadow-radius={8}
          shadow-bias={-0.0005}
          shadow-camera-left={-3}
          shadow-camera-right={3}
          shadow-camera-top={4}
          shadow-camera-bottom={-1}
        />
        <directionalLight
          position={isHorde ? [-3.5, 2.5, -2.5] : [-4, 3, -3]}
          intensity={isHorde ? 0.95 : 1.15}
          color={isHorde ? "#ff6a30" : "#7fd0dc"}
        />
        <Environment resolution={128}>
          <Lightformer
            intensity={1.4}
            position={[0, 5, 0]}
            scale={[10, 10, 1]}
            rotation-x={Math.PI / 2}
          />
          <Lightformer
            intensity={0.85}
            color={isHorde ? "#ff8a40" : "#f2c66d"}
            position={[-5, 1, -1]}
            rotation-y={Math.PI / 2}
            scale={[20, 1, 1]}
          />
          <Lightformer
            intensity={0.55}
            color={isHorde ? "#c45a20" : "#88c8d0"}
            position={[5, 1, 1]}
            rotation-y={-Math.PI / 2}
            scale={[20, 1, 1]}
          />
        </Environment>

        {/* Soft foot contact only — wallpaper is the ground */}
        <ContactShadows
          resolution={256}
          position={[0, 0.005, 0]}
          opacity={0.62}
          scale={4.2}
          blur={2.8}
          far={2.5}
          color="#000000"
        />

        <Suspense fallback={null}>
          <Figure
            key={model}
            model={model}
            right={right}
            left={left}
            onReady={onReady}
            reducedMotion={reducedMotion}
          />
        </Suspense>

        <OrbitControls
          target={[0, 1.0, 0]}
          enablePan={false}
          minDistance={3.2}
          maxDistance={7}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 2.05}
          autoRotate={!reducedMotion}
          autoRotateSpeed={0.8}
          enableDamping={!reducedMotion}
        />
      </Canvas>
      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="size-10 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
        </div>
      )}
    </div>
  );
}
