import { Component, useMemo, useRef, type ErrorInfo, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { ContactShadows, Float, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { MutableRefObject } from "react";

const CARTON_URL = new URL("../../sok-carton.glb", import.meta.url).href;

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

function GroveTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.14, 1.5, 7]} />
        <meshStandardMaterial color="#765335" roughness={1} />
      </mesh>
      <mesh position={[0, 1.65, 0]} castShadow>
        <icosahedronGeometry args={[0.85, 1]} />
        <meshStandardMaterial color="#355b32" roughness={0.92} />
      </mesh>
      <mesh position={[0.48, 1.45, 0.12]} castShadow>
        <icosahedronGeometry args={[0.5, 1]} />
        <meshStandardMaterial color="#456b39" roughness={0.9} />
      </mesh>
      {[[-0.42, 1.42, 0.42], [0.42, 1.72, -0.36], [0.1, 1.12, 0.6]].map((point, index) => (
        <mesh key={index} position={point as [number, number, number]} castShadow>
          <sphereGeometry args={[0.13, 12, 10]} />
          <meshStandardMaterial color="#f28a24" roughness={0.48} />
        </mesh>
      ))}
    </group>
  );
}

function Grove() {
  const trees = useMemo(() => {
    const values: Array<{ position: [number, number, number]; scale: number }> = [];
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 8; column++) {
        const x = (column - 3.5) * 2.4 + (row % 2) * 0.65;
        const z = -5 - row * 3.5;
        values.push({ position: [x, -1.35, z], scale: 0.8 + ((column + row) % 3) * 0.12 });
      }
    }
    return values;
  }, []);
  return <group>{trees.map((tree, index) => <GroveTree key={index} {...tree} />)}</group>;
}

function ProductModel({ progress }: Pick<ExperienceProps, "progress">) {
  const { scene } = useGLTF(CARTON_URL);
  const product = useMemo(() => scene.clone(true), [scene]);
  const bounds = useMemo(() => {
    const box = new THREE.Box3().setFromObject(product);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    return { center, scale: 2.55 / Math.max(size.y, 0.001) };
  }, [product]);
  const rotationRoot = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!rotationRoot.current) return;
    const p = progress.current;
    const reveal = THREE.MathUtils.smoothstep(p, 0.56, 0.78);
    const targetRotation = -0.18 + reveal * Math.PI * 1.35;
    rotationRoot.current.rotation.y = THREE.MathUtils.damp(rotationRoot.current.rotation.y, targetRotation, 4.2, delta);
    rotationRoot.current.rotation.x = THREE.MathUtils.damp(rotationRoot.current.rotation.x, 0.035, 3, delta);
    rotationRoot.current.position.y = THREE.MathUtils.damp(rotationRoot.current.position.y, -0.12 + Math.sin(p * Math.PI) * 0.12, 3, delta);
    const visibility = THREE.MathUtils.smoothstep(p, 0.48, 0.66);
    rotationRoot.current.scale.setScalar(bounds.scale * visibility);
  });

  return (
    <group position={[0.75, 0, 0]}>
      <group ref={rotationRoot} scale={0}>
        <group position={[-bounds.center.x, -bounds.center.y, -bounds.center.z]}>
          <primitive object={product} />
        </group>
      </group>
    </group>
  );
}

export function Experience(props: ExperienceProps) {
  const target = useRef(new THREE.Vector3(0, 0.15, 0));
  useFrame(({ camera }, delta) => {
    const p = props.progress.current;
    const reveal = THREE.MathUtils.smoothstep(p, 0.48, 0.78);
    const groveFade = THREE.MathUtils.smoothstep(p, 0.12, 0.48);
    const destination = new THREE.Vector3(
      THREE.MathUtils.lerp(0, 0.5, reveal),
      THREE.MathUtils.lerp(0.65, 0.45, groveFade),
      THREE.MathUtils.lerp(7.5, 6.1, reveal)
    );
    camera.position.lerp(destination, 1 - Math.exp(-delta * 2.8));
    camera.lookAt(target.current);
  });

  return (
    <>
      <color attach="background" args={["#d7c6a5"]} />
      <fog attach="fog" args={["#d7c6a5", 11, 34]} />
      <ambientLight intensity={0.72} color="#fff1d8" />
      <hemisphereLight args={["#fff3dc", "#40502c", 1.1]} />
      <directionalLight castShadow position={[-4, 8, 5]} intensity={3.1} color="#fff0d3" shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[5, 3, -4]} intensity={1.7} color="#ffad54" />
      <Grove />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.38, -7]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#9b855d" roughness={1} />
      </mesh>
      <Float speed={0.55} rotationIntensity={0.025} floatIntensity={0.04}>
        <ModelErrorBoundary onError={props.onModelError}>
          <ProductModel progress={props.progress} />
        </ModelErrorBoundary>
      </Float>
      <ContactShadows position={[0.75, -1.35, 0]} opacity={0.35} scale={5} blur={2.5} far={3.5} />
    </>
  );
}

useGLTF.preload(CARTON_URL);
