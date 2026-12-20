import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ErrorInfo, type MutableRefObject, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Html, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";

const CARTON_URL = new URL("../../sok-carton.glb", import.meta.url).href;

type ProductExperienceProps = {
  progress: MutableRefObject<number>;
  onModelError: () => void;
};

type ProductSceneProps = Pick<ProductExperienceProps, "progress"> & {
  rotation: MutableRefObject<{ x: number; y: number }>;
  dragging: MutableRefObject<boolean>;
  mobile: boolean;
};

class ProductErrorBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    this.props.onError();
  }

  render() {
    return this.state.failed ? (
      <Html center>
        <div className="product-load-error">The SOK carton could not be loaded.</div>
      </Html>
    ) : this.props.children;
  }
}

function LoadingState() {
  return (
    <Html center>
      <div className="product-loading" role="status">Preparing the SOK carton…</div>
    </Html>
  );
}

function smoothRange(value: number, start: number, end: number) {
  return THREE.MathUtils.smoothstep(value, start, end);
}

function ProductModel({ progress, rotation, dragging, mobile }: ProductSceneProps) {
  const { scene } = useGLTF(CARTON_URL);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);
  const pivot = useRef<THREE.Group>(null);
  const cameraTarget = useRef(new THREE.Vector3(0, 0, 0));
  const cameraPosition = useRef(new THREE.Vector3(0, 0.05, 7.1));
  const desiredPosition = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const bounds = useMemo(() => {
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const height = Math.max(size.y, 0.001);
    return {
      center,
      scale: 2.35 / height,
      width: size.x,
      height: size.y,
      depth: size.z
    };
  }, [model]);

  useFrame(({ camera, clock }, delta) => {
    const p = THREE.MathUtils.clamp(progress.current, 0, 1);

    // Camera moves in a restrained product-photography arc: wide -> detail -> three-quarter -> wide.
    const detail = smoothRange(p, 0.12, 0.42) * (1 - smoothRange(p, 0.56, 0.86));
    const threeQuarter = smoothRange(p, 0.42, 0.64);
    const distance = THREE.MathUtils.lerp(7.1, 4.85, detail);
    desiredPosition.current.set(
      THREE.MathUtils.lerp(0, 1.05, threeQuarter),
      THREE.MathUtils.lerp(0.06, 0.18, detail) + THREE.MathUtils.lerp(0, 0.1, threeQuarter),
      THREE.MathUtils.lerp(distance, 7.1, smoothRange(p, 0.76, 1))
    );
    desiredTarget.current.set(0, THREE.MathUtils.lerp(0, 0.06, detail), 0);

    cameraPosition.current.lerp(desiredPosition.current, 1 - Math.exp(-delta * 3.2));
    cameraTarget.current.lerp(desiredTarget.current, 1 - Math.exp(-delta * 3.2));
    camera.position.copy(cameraPosition.current);
    camera.lookAt(cameraTarget.current);

    if (pivot.current) {
      if (!dragging.current) rotation.current.y += delta * 0.11;
      pivot.current.rotation.y = THREE.MathUtils.damp(pivot.current.rotation.y, rotation.current.y, 9, delta);
      pivot.current.rotation.x = THREE.MathUtils.damp(pivot.current.rotation.x, rotation.current.x, 9, delta);
      const reveal = smoothRange(p, 0.02, 0.18);
      const returnScale = 1 - smoothRange(p, 0.84, 1);
      const scale = bounds.scale * THREE.MathUtils.lerp(0.92, 1, reveal) * THREE.MathUtils.lerp(1, 0.985, returnScale);
      pivot.current.scale.setScalar(scale);
      pivot.current.position.y = Math.sin(clock.elapsedTime * 0.5) * 0.025;
    }
  });

  return (
    <>
      <Environment resolution={mobile ? 64 : 128} frames={1}>
        <Lightformer form="rect" intensity={3.2} position={[-3.5, 4, 3]} rotation={[-0.45, -0.5, 0]} scale={[4.5, 3.2, 1]} color="#fff1d9" />
        <Lightformer form="rect" intensity={2.1} position={[4, 1.8, 1]} rotation={[0, 0.65, 0]} scale={[2.2, 4.2, 1]} color="#ffd09a" />
        <Lightformer form="rect" intensity={1.6} position={[0, 2.5, -4]} rotation={[0, Math.PI, 0]} scale={[4, 2.5, 1]} color="#fff8eb" />
      </Environment>
      <ambientLight intensity={0.78} color="#fff4e2" />
      <hemisphereLight args={["#fff3df", "#6a583d", 0.75]} />
      <directionalLight
        castShadow
        position={[-3.5, 5.5, 4.5]}
        intensity={3.1}
        color="#fff0d6"
        shadow-mapSize={[isMobile ? 512 : 1024, isMobile ? 512 : 1024]}
        shadow-camera-near={0.1}
        shadow-camera-far={18}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />
      <directionalLight position={[4, 1.8, -3]} intensity={1.35} color="#ffc27a" />
      <spotLight position={[0, 5, 1]} intensity={32} angle={0.42} penumbra={0.85} distance={12} color="#fff7e9" />
      <group ref={pivot}>
        <group position={[-bounds.center.x, -bounds.center.y, -bounds.center.z]}>
          <primitive object={model} />
        </group>
      </group>
      <mesh position={[0, -bounds.height * bounds.scale * 0.51, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.8, 64]} />
        <meshStandardMaterial color="#b5a17f" roughness={0.82} transparent opacity={0.22} />
      </mesh>
      <ContactShadows
        position={[0, -bounds.height * bounds.scale * 0.51 + 0.012, 0]}
        opacity={0.34}
        scale={4.6}
        blur={2.6}
        far={3.5}
        resolution={isMobile ? 256 : 512}
        color="#3b2b1c"
      />
    </>
  );
}

export function ProductExperience({ progress, onModelError }: ProductExperienceProps) {
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const rotation = useRef({ x: 0.025, y: -0.28 });
  const dragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const pointerId = useRef<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMobile(window.matchMedia("(max-width: 700px)").matches);
    const element = stage.current;
    if (!element) return;
    if (!("IntersectionObserver" in window)) {
      setIsNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      setIsNearViewport(entry.isIntersecting);
    }, { rootMargin: "120px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragging.current = true;
    pointerId.current = event.pointerId;
    lastPointer.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }, []);

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current || pointerId.current !== event.pointerId) return;
    const dx = event.clientX - lastPointer.current.x;
    const dy = event.clientY - lastPointer.current.y;
    rotation.current.y += dx * 0.009;
    rotation.current.x = THREE.MathUtils.clamp(rotation.current.x + dy * 0.006, -0.42, 0.42);
    lastPointer.current = { x: event.clientX, y: event.clientY };
  }, []);

  const handlePointerUp = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== event.pointerId) return;
    dragging.current = false;
    pointerId.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  const rotateBy = useCallback((amount: number) => {
    rotation.current.y += amount;
  }, []);

  return (
    <div
      ref={stage}
      className="product-experience-stage"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onLostPointerCapture={() => { dragging.current = false; pointerId.current = null; }}
      aria-label="Interactive 3D view of the SOK carton. Drag horizontally to rotate and vertically to tilt."
    >
      {isNearViewport && <Canvas
        shadows
        dpr={isMobile ? 1 : [1, 1.35]}
        camera={{ position: [0, 0.05, 7.1], fov: 29, near: 0.1, far: 30 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <Suspense fallback={<LoadingState />}>
          <ProductErrorBoundary onError={onModelError}>
            <ProductModel progress={progress} rotation={rotation} dragging={dragging} mobile={isMobile} />
          </ProductErrorBoundary>
        </Suspense>
      </Canvas>}
      {!isNearViewport && <div className="product-stage-idle" aria-hidden="true" />}
      <div className="product-view-controls" aria-label="Product rotation controls">
        <button type="button" onClick={() => rotateBy(-0.45)} aria-label="Rotate carton left">←</button>
        <span>DRAG TO ROTATE</span>
        <button type="button" onClick={() => rotateBy(0.45)} aria-label="Rotate carton right">→</button>
      </div>
      <div className="product-view-caption">SOK · MEDITERRANEAN CITRUS</div>
    </div>
  );
}

