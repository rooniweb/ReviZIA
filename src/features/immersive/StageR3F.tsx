import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF, Html, Bounds, useBounds, Environment } from "@react-three/drei";
import * as THREE from "three";
import type { LabHotspot3D } from "./useLabModule";

function Model({ url, onCentered }: { url: string; onCentered?: (box: THREE.Box3) => void }) {
  // drei's useGLTF auto-configures a Draco loader (CDN) when second arg is true
  const gltf = useGLTF(url, true);
  const ref = useRef<THREE.Group>(null);

  useEffect(() => {
    if (!ref.current) return;
    const box = new THREE.Box3().setFromObject(ref.current);
    onCentered?.(box);
  }, [gltf, onCentered]);

  return <primitive ref={ref} object={gltf.scene} />;
}

function HotspotMarker({
  hotspot,
  active,
  onSelect,
  box,
}: {
  hotspot: LabHotspot3D;
  active: boolean;
  onSelect: (id: string) => void;
  box: THREE.Box3 | null;
}) {
  // Derive 3D position: use pos3d if provided, otherwise project from (x%, y%) onto bounding box
  const position = useMemo<[number, number, number]>(() => {
    if (hotspot.pos3d) return hotspot.pos3d;
    if (!box) return [0, 0, 0];
    const size = new THREE.Vector3();
    box.getSize(size);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const nx = ((hotspot.x ?? 50) - 50) / 50;
    const ny = -((hotspot.y ?? 50) - 50) / 50;
    return [
      center.x + nx * size.x * 0.55,
      center.y + ny * size.y * 0.55,
      center.z + size.z * 0.55,
    ];
  }, [hotspot, box]);

  return (
    <group position={position}>
      <mesh onClick={(e) => { e.stopPropagation(); onSelect(hotspot.id); }}>
        <sphereGeometry args={[0.02, 16, 16]} />
        <meshStandardMaterial
          color={active ? "#E5B82E" : hotspot.dot ?? "#C25E5B"}
          emissive={active ? "#E5B82E" : "#000"}
          emissiveIntensity={active ? 0.6 : 0}
        />
      </mesh>
      <Html distanceFactor={8} zIndexRange={[10, 0]}>
        <button
          onClick={(e) => { e.stopPropagation(); onSelect(hotspot.id); }}
          className={`whitespace-nowrap px-2 py-0.5 rounded-md text-[10px] font-semibold border shadow-sm transition-all ${
            active
              ? "bg-accent text-accent-foreground border-accent shadow-gold scale-105"
              : "bg-card/95 text-foreground border-border hover:border-accent"
          }`}
        >
          {hotspot.label}
        </button>
      </Html>
    </group>
  );
}

function FitToView({ trigger }: { trigger: unknown }) {
  const bounds = useBounds();
  useEffect(() => {
    bounds.refresh().clip().fit();
  }, [trigger]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function AutoRotate({ enabled, speed = 0.3 }: { enabled: boolean; speed?: number }) {
  const { scene } = useThree();
  useFrame((_, delta) => {
    if (!enabled) return;
    scene.rotation.y += delta * speed;
  });
  return null;
}

export interface StageR3FProps {
  glbUrl: string;
  hotspots: LabHotspot3D[];
  activeId: string | null;
  onSelect: (id: string) => void;
  autoRotate?: boolean;
  showGrid?: boolean;
  className?: string;
}

const StageR3F = ({
  glbUrl, hotspots, activeId, onSelect,
  autoRotate = false, showGrid = false, className,
}: StageR3FProps) => {
  const boxRef = useRef<THREE.Box3 | null>(null);

  return (
    <div className={className ?? "w-full h-full"}>
      <Canvas
        camera={{ position: [0, 0, 2.5], fov: 45 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 4, 5]} intensity={0.9} />
        <directionalLight position={[-3, -2, -4]} intensity={0.3} />
        <Suspense fallback={<Html center><div className="text-xs text-muted-foreground">Chargement du modèle…</div></Html>}>
          <Bounds fit clip observe margin={1.1}>
            <Model url={glbUrl} onCentered={(b) => { boxRef.current = b; }} />
            <FitToView trigger={glbUrl} />
          </Bounds>
          {hotspots.map((h) => (
            <HotspotMarker
              key={h.id}
              hotspot={h}
              active={h.id === activeId}
              onSelect={onSelect}
              box={boxRef.current}
            />
          ))}
          <Environment preset="studio" />
        </Suspense>
        {showGrid && <gridHelper args={[10, 20, "#88888844", "#88888822"]} />}
        <AutoRotate enabled={autoRotate} />
        <OrbitControls enablePan={false} minDistance={0.5} maxDistance={10} />
      </Canvas>
    </div>
  );
};

export default StageR3F;
