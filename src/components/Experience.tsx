import { Component, useEffect, useLayoutEffect, useMemo, useRef, type ErrorInfo, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { ContactShadows, Float, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { MutableRefObject } from "react";

const CARTON_URL = new URL("../../sok-carton.glb", import.meta.url).href;
const MOBILE_QUERY = "(max-width: 700px)";

type ExperienceProps = {
  progress: MutableRefObject<number>;
  onModelError: () => void;
};

class ModelErrorBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(_error: Error, _info: ErrorInfo) { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function useMobileQuality() {
  const mobile = useRef(typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches);
  return mobile.current;
}

function createCitrusTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const gradient = context.createLinearGradient(0, 0, 1024, 512);
  gradient.addColorStop(0, "#f9a52d");
  gradient.addColorStop(0.48, "#ee7a16");
  gradient.addColorStop(1, "#c94e0c");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1024, 512);

  let seed = 28;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 18000; i += 1) {
    const x = random() * 1024;
    const y = random() * 512;
    const radius = 0.35 + random() * 1.7;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = random() > 0.5 ? "rgba(255,222,132,0.22)" : "rgba(112,42,5,0.12)";
    context.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function GroveScene() {
  const mobile = useMobileQuality();
  const leaves = useRef<THREE.InstancedMesh>(null);
  const trunks = useRef<THREE.InstancedMesh>(null);
  const fruit = useRef<THREE.InstancedMesh>(null);
  const trunkGeometry = useMemo(() => new THREE.CylinderGeometry(0.09, 0.17, 1, 7), []);
  const leafGeometry = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
  const fruitGeometry = useMemo(() => new THREE.SphereGeometry(1, 10, 8), []);
  const trunkMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#765238", roughness: 1 }), []);
  const leafMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#315a35", roughness: 0.94 }), []);
  const fruitMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f28a24", roughness: 0.52 }), []);
  const wind = useRef<THREE.Group>(null);

  const grove = useMemo(() => {
    const leafMatrices: THREE.Matrix4[] = [];
    const trunkMatrices: THREE.Matrix4[] = [];
    const fruitMatrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    const rows = mobile ? 3 : 5;
    const columns = mobile ? 5 : 8;

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const x = (column - (columns - 1) / 2) * 3.15 + (row % 2) * 1.35;
        const z = -row * 3.25 - 1.8;
        const scale = 0.78 + ((row * 7 + column * 3) % 5) * 0.075;

        dummy.position.set(x, 0.15, z);
        dummy.scale.set(0.18 * scale, 1.65 * scale, 0.18 * scale);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        trunkMatrices.push(dummy.matrix.clone());

        dummy.position.set(x, 2.25 * scale, z);
        dummy.scale.set(1.45 * scale, 1.2 * scale, 1.25 * scale);
        dummy.rotation.set(0.12 * (column % 2), column * 0.23, 0.08 * (row % 2));
        dummy.updateMatrix();
        leafMatrices.push(dummy.matrix.clone());

        for (let n = 0; n < 3; n += 1) {
          dummy.position.set(
            x + Math.sin(n * 2.1 + column) * 0.88 * scale,
            1.65 * scale + (n % 2) * 0.55,
            z + Math.cos(n * 1.7 + row) * 0.8 * scale
          );
          dummy.scale.setScalar(0.12 * scale);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          fruitMatrices.push(dummy.matrix.clone());
        }
      }
    }
    return { leafMatrices, trunkMatrices, fruitMatrices };
  }, [mobile]);

  useLayoutEffect(() => {
    const apply = (mesh: THREE.InstancedMesh | null, matrices: THREE.Matrix4[]) => {
      if (!mesh) return;
      matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.instanceMatrix.needsUpdate = true;
    };
    apply(leaves.current, grove.leafMatrices);
    apply(trunks.current, grove.trunkMatrices);
    apply(fruit.current, grove.fruitMatrices);
  }, [grove]);

  useEffect(() => () => {
    trunkGeometry.dispose();
    leafGeometry.dispose();
    fruitGeometry.dispose();
    trunkMaterial.dispose();
    leafMaterial.dispose();
    fruitMaterial.dispose();
  }, [trunkGeometry, leafGeometry, fruitGeometry, trunkMaterial, leafMaterial, fruitMaterial]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    if (wind.current) {
      wind.current.rotation.z = Math.sin(time * 0.32) * 0.012;
      wind.current.rotation.x = Math.cos(time * 0.22) * 0.006;
    }
  });

  return (
    <group position={[0, -1.15, 0]}>
      <group ref={wind}>
        <instancedMesh ref={trunks} args={[trunkGeometry, trunkMaterial, grove.trunkMatrices.length]} castShadow receiveShadow />
        <instancedMesh ref={leaves} args={[leafGeometry, leafMaterial, grove.leafMatrices.length]} castShadow />
        <instancedMesh ref={fruit} args={[fruitGeometry, fruitMaterial, grove.fruitMatrices.length]} castShadow />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -8]} receiveShadow>
        <planeGeometry args={[50, 42]} />
        <meshStandardMaterial color="#9b855d" roughness={1} />
      </mesh>
      <mesh position={[-5.5, 4.4, -8]} rotation={[0.1, 0, -0.55]}>
        <planeGeometry args={[5.2, 8]} />
        <meshBasicMaterial color="#ffd995" transparent opacity={0.11} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[4.5, 4.2, -10]} rotation={[0.1, 0, 0.48]}>
        <planeGeometry args={[4.4, 7]} />
        <meshBasicMaterial color="#ffe4ae" transparent opacity={0.08} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <pointLight position={[-4, 5, -5]} intensity={mobile ? 18 : 28} distance={17} color="#ffd18a" />
      <pointLight position={[5, 3, -10]} intensity={mobile ? 8 : 13} distance={12} color="#f5a64d" />
    </group>
  );
}

function CitrusFruit({ position, scale, texture, spin = 0 }: {
  position: [number, number, number];
  scale: number;
  texture: THREE.Texture;
  spin?: number;
}) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    group.current.rotation.z = Math.sin(t * 0.34 + spin) * 0.08;
    group.current.position.y = position[1] + Math.sin(t * 0.48 + spin) * 0.12;
  });

  return (
    <group ref={group} position={position} scale={scale}>
      <mesh castShadow>
        <sphereGeometry args={[1, 64, 48]} />
        <meshStandardMaterial map={texture} roughness={0.72} bumpMap={texture} bumpScale={0.035} />
      </mesh>
      <mesh position={[0, 0.985, 0]} scale={[0.11, 0.035, 0.11]}>
        <sphereGeometry args={[1, 16, 10]} />
        <meshStandardMaterial color="#58713a" roughness={0.9} />
      </mesh>
    </group>
  );
}

function OrangeScene() {
  const texture = useMemo(() => createCitrusTexture(), []);
  const mobile = useMobileQuality();
  useEffect(() => () => texture?.dispose(), [texture]);
  const orbit = useRef<THREE.Group>(null);
  if (!texture) return null;

  useFrame(({ clock }) => {
    if (orbit.current) orbit.current.rotation.y = Math.sin(clock.elapsedTime * 0.12) * 0.08;
  });

  return (
    <group position={[0, 0, -20]}>
      <color attach="background" args={["#d7c6a5"]} />
      <group ref={orbit}>
        <CitrusFruit position={[-0.2, 0.05, 0]} scale={mobile ? 2.7 : 3.15} texture={texture} spin={0.2} />
        <CitrusFruit position={[-3.4, 2.2, -2.6]} scale={0.92} texture={texture} spin={1.4} />
        <CitrusFruit position={[3.5, -1.5, -3.2]} scale={1.08} texture={texture} spin={2.2} />
        {!mobile && <CitrusFruit position={[2.8, 2.9, 1.4]} scale={0.62} texture={texture} spin={3.1} />}
      </group>
      <mesh position={[0, -3.1, -0.2]} rotation={[0.18, 0, 0]}>
        <circleGeometry args={[2.25, 72]} />
        <meshStandardMaterial color="#f4a13b" roughness={0.48} />
      </mesh>
      <mesh position={[0, -3.07, -0.18]} rotation={[0.18, 0, 0]}>
        <circleGeometry args={[1.82, 72]} />
        <meshStandardMaterial color="#fff0bd" roughness={0.68} />
      </mesh>
      <mesh position={[0, -3.045, -0.16]} rotation={[0.18, 0, 0]}>
        <circleGeometry args={[1.55, 72]} />
        <meshStandardMaterial color="#f28a24" roughness={0.55} />
      </mesh>
      <pointLight position={[-4, 4, 4]} intensity={mobile ? 28 : 42} distance={18} color="#ffd58d" />
      <pointLight position={[4, -1, 2]} intensity={mobile ? 12 : 18} distance={12} color="#f28a24" />
    </group>
  );
}

function JuiceScene() {
  const liquid = useRef<THREE.Group>(null);
  const droplets = useRef<THREE.Group>(null);
  const mobile = useMobileQuality();
  const dropPositions = useMemo(() => {
    const count = mobile ? 8 : 16;
    return Array.from({ length: count }, (_, index) => ({
      x: Math.sin(index * 2.4) * (1.4 + (index % 3) * 0.55),
      y: Math.cos(index * 1.8) * (1.3 + (index % 4) * 0.35),
      z: Math.sin(index * 0.8) * 1.4
    }));
  }, [mobile]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (liquid.current) {
      liquid.current.rotation.y = t * 0.08;
      liquid.current.rotation.z = Math.sin(t * 0.22) * 0.06;
      liquid.current.scale.y = 0.94 + Math.sin(t * 0.7) * 0.035;
    }
    if (droplets.current) {
      droplets.current.children.forEach((child, index) => {
        child.position.y = dropPositions[index].y + Math.sin(t * 0.6 + index) * 0.22;
        child.position.x = dropPositions[index].x + Math.cos(t * 0.35 + index) * 0.12;
      });
    }
  });

  return (
    <group position={[0, 0, -38]}>
      <group ref={liquid}>
        <mesh scale={[2.9, 2.35, 1.55]} castShadow>
          <sphereGeometry args={[1, 64, 48]} />
          <meshPhysicalMaterial color="#f58b1f" roughness={0.16} metalness={0} clearcoat={0.85} clearcoatRoughness={0.12} transmission={0.12} thickness={1.2} ior={1.36} />
        </mesh>
        <mesh rotation={[0.8, 0.2, -0.4]} scale={[3.5, 0.13, 1.9]}>
          <torusGeometry args={[1, 0.16, 16, 100]} />
          <meshPhysicalMaterial color="#ffb344" roughness={0.2} clearcoat={0.8} />
        </mesh>
        <mesh rotation={[1.15, 0.2, 0.6]} scale={[2.45, 0.12, 1.35]}>
          <torusGeometry args={[1, 0.13, 14, 80]} />
          <meshPhysicalMaterial color="#ffd078" roughness={0.18} clearcoat={0.9} />
        </mesh>
      </group>
      <group ref={droplets}>
        {dropPositions.map((point, index) => (
          <mesh key={index} position={[point.x, point.y, point.z]} scale={0.08 + (index % 3) * 0.035}>
            <sphereGeometry args={[1, 18, 14]} />
            <meshPhysicalMaterial color="#ffb13c" roughness={0.12} clearcoat={1} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, -3.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[5.2, 72]} />
        <meshBasicMaterial color="#d66b13" transparent opacity={0.13} />
      </mesh>
      <pointLight position={[-3.8, 3.5, 4]} intensity={mobile ? 32 : 46} distance={18} color="#ffd38d" />
      <pointLight position={[4, -1, -1]} intensity={mobile ? 18 : 25} distance={14} color="#ff8d22" />
    </group>
  );
}

function ProductRevealScene({ progress }: ExperienceProps) {
  const { scene } = useGLTF(CARTON_URL);
  const product = useMemo(() => scene.clone(true), [scene]);
  const bounds = useMemo(() => {
    const box = new THREE.Box3().setFromObject(product);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    return { center, scale: 2.8 / Math.max(size.y, 0.001) };
  }, [product]);
  const root = useRef<THREE.Group>(null);
  useFrame(({ clock }, delta) => {
    if (!root.current) return;
    const p = progress.current;
    const reveal = THREE.MathUtils.smoothstep(p, 0.68, 0.83);
    const settle = THREE.MathUtils.smoothstep(p, 0.83, 0.94);
    const targetRotation = -0.32 + settle * 0.56 + Math.sin(clock.elapsedTime * 0.16) * 0.025;
    root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, targetRotation, 3.5, delta);
    root.current.rotation.x = THREE.MathUtils.damp(root.current.rotation.x, 0.025, 3, delta);
    root.current.position.y = THREE.MathUtils.damp(root.current.position.y, -0.12 + Math.sin(clock.elapsedTime * 0.45) * 0.035, 3, delta);
    root.current.scale.setScalar(bounds.scale * reveal);
  });

  return (
    <group position={[0.65, -0.05, -55]}>
      <group ref={root} scale={0}>
        <group position={[-bounds.center.x, -bounds.center.y, -bounds.center.z]}>
          <primitive object={product} />
        </group>
      </group>
      <mesh position={[0.65, -1.42, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.9, 64]} />
        <meshStandardMaterial color="#d8c8a9" roughness={0.8} />
      </mesh>
      <ContactShadows position={[0.65, -1.39, 0]} opacity={0.36} scale={5.5} blur={2.8} far={3.2} />
      <pointLight position={[-3, 4.5, 3]} intensity={26} distance={13} color="#fff0d3" />
      <pointLight position={[3.2, 2, -2]} intensity={13} distance={10} color="#ffb75c" />
    </group>
  );
}

const CAMERA_KEYS = [
  { at: 0, position: new THREE.Vector3(0, 1.1, 8), target: new THREE.Vector3(0, 0.45, -7) },
  { at: 0.28, position: new THREE.Vector3(0, 0.9, -12.8), target: new THREE.Vector3(0, 0, -20) },
  { at: 0.55, position: new THREE.Vector3(0, 0.3, -29.8), target: new THREE.Vector3(0, 0, -38) },
  { at: 0.78, position: new THREE.Vector3(0, 0.75, -47.5), target: new THREE.Vector3(0, 0.1, -55) },
  { at: 1, position: new THREE.Vector3(0, 0.65, -48.6), target: new THREE.Vector3(0, 0.05, -55) }
];

function sampleCamera(progress: number, output: THREE.Vector3, key: "position" | "target") {
  let index = 0;
  while (index < CAMERA_KEYS.length - 2 && progress > CAMERA_KEYS[index + 1].at) index += 1;
  const from = CAMERA_KEYS[index];
  const to = CAMERA_KEYS[index + 1];
  const raw = THREE.MathUtils.clamp((progress - from.at) / (to.at - from.at), 0, 1);
  const eased = raw * raw * (3 - 2 * raw);
  return output.copy(from[key]).lerp(to[key], eased);
}

export function Experience(props: ExperienceProps) {
  const mobile = useMobileQuality();
  const desiredPosition = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const currentTarget = useRef(new THREE.Vector3(0, 0.45, -7));

  useFrame(({ camera }, delta) => {
    const p = THREE.MathUtils.clamp(props.progress.current, 0, 1);
    sampleCamera(p, desiredPosition.current, "position");
    sampleCamera(p, desiredTarget.current, "target");
    camera.position.lerp(desiredPosition.current, 1 - Math.exp(-delta * 2.4));
    currentTarget.current.lerp(desiredTarget.current, 1 - Math.exp(-delta * 2.4));
    camera.lookAt(currentTarget.current);
  });

  return (
    <>
      <color attach="background" args={["#d7c6a5"]} />
      <fog attach="fog" args={["#d7c6a5", 12, 36]} />
      <ambientLight intensity={0.62} color="#fff1d8" />
      <hemisphereLight args={["#fff3dc", "#40502c", 1.05]} />
      <directionalLight castShadow position={[-4, 8, 5]} intensity={mobile ? 2.2 : 3.1} color="#fff0d3" shadow-mapSize={[mobile ? 512 : 1024, mobile ? 512 : 1024]} />
      <directionalLight position={[5, 3, -4]} intensity={1.5} color="#ffad54" />
      <GroveScene />
      <OrangeScene />
      <JuiceScene />
      <Float speed={0.55} rotationIntensity={0.018} floatIntensity={0.025}>
        <ModelErrorBoundary onError={props.onModelError}>
          <ProductRevealScene {...props} />
        </ModelErrorBoundary>
      </Float>
    </>
  );
}

useGLTF.preload(CARTON_URL);
