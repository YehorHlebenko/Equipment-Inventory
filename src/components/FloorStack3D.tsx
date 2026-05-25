import { useRef, useState } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { Edges, OrbitControls } from "@react-three/drei";
import type { Group } from "three";
import type { Floor, Room } from "../types";

interface Props {
  floors: Floor[];
  activeId: string;
  rooms: Room[];
  onSelect: (id: string) => void;
}

const PLATE_W = 2.4;
const PLATE_D = 1.6;
const PLATE_H = 0.06;
const GAP = 0.5;

export default function FloorStack3D({
  floors,
  activeId,
  rooms,
  onSelect,
}: Props) {
  const activeIndex = Math.max(
    0,
    floors.findIndex((f) => f.id === activeId),
  );
  // Stack is laid out with floor i at y = i*GAP. To bring active floor to y=0,
  // offset the group by -activeIndex*GAP. The bottom plate base is at the
  // overall center so initial framing stays similar.
  const targetY = -activeIndex * GAP + ((floors.length - 1) * GAP) / 2;

  return (
    <Canvas
      camera={{ position: [2.8, 2.4, 3.2], fov: 38 }}
      dpr={[1, 2]}
      gl={{ antialias: true }}
    >
      <color attach="background" args={["#0c0e13"]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 3]} intensity={1.1} />
      <directionalLight position={[-3, -2, -2]} intensity={0.25} />
      <AnimatedStack targetY={targetY}>
        {floors.map((f, i) => (
          <FloorPlate
            key={f.id}
            y={i * GAP}
            active={f.id === activeId}
            rooms={rooms.filter((r) => r.floorId === f.id)}
            floor={f}
            onClick={() => onSelect(f.id)}
          />
        ))}
      </AnimatedStack>
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        autoRotate
        autoRotateSpeed={0.8}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 2.4}
      />
    </Canvas>
  );
}

function AnimatedStack({
  targetY,
  children,
}: {
  targetY: number;
  children: React.ReactNode;
}) {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const speed = 1 - Math.exp(-delta * 6);
    g.position.y += (targetY - g.position.y) * speed;
  });
  return (
    <group ref={ref} position={[0, targetY, 0]}>
      {children}
    </group>
  );
}

function FloorPlate({
  y,
  active,
  rooms,
  floor,
  onClick,
}: {
  y: number;
  active: boolean;
  rooms: Room[];
  floor: Floor;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  const baseColor = active ? "#3a5a8a" : hovered ? "#2a3340" : "#1c2230";
  const emissive = active ? "#1f3a5f" : hovered ? "#101620" : "#000000";
  const opacity = active ? 0.95 : hovered ? 0.7 : 0.5;
  const edge = active ? "#7da6ff" : hovered ? "#5a7fc6" : "#3a4255";

  const sx = PLATE_W / floor.width;
  const sz = PLATE_D / floor.height;

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = "pointer";
  };
  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(false);
    document.body.style.cursor = "auto";
  };
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onClick();
  };

  return (
    <group position={[0, y, 0]}>
      <mesh
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <boxGeometry args={[PLATE_W, PLATE_H, PLATE_D]} />
        <meshStandardMaterial
          color={baseColor}
          emissive={emissive}
          emissiveIntensity={active ? 0.5 : hovered ? 0.25 : 0}
          transparent
          opacity={opacity}
          metalness={0.2}
          roughness={0.55}
        />
        <Edges color={edge} />
      </mesh>
      {rooms.map((r) => {
        const localX = (r.x + r.width / 2) * sx - PLATE_W / 2;
        const localZ = (r.y + r.height / 2) * sz - PLATE_D / 2;
        const localW = r.width * sx;
        const localD = r.height * sz;
        return (
          <mesh
            key={r.id}
            position={[localX, PLATE_H / 2 + 0.025, localZ]}
            raycast={() => null}
          >
            <boxGeometry args={[localW, 0.05, localD]} />
            <meshStandardMaterial
              color={r.color}
              opacity={active ? 0.95 : 0.55}
              transparent
              emissive={r.color}
              emissiveIntensity={active ? 0.35 : 0.1}
            />
          </mesh>
        );
      })}
    </group>
  );
}
