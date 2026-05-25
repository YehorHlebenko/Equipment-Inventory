import { useState } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { Center, Html, OrbitControls } from "@react-three/drei";
import type { Device } from "../types";
import { DeviceMesh } from "./Device3D";

interface Props {
  devices: Device[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const SLOT_W = 3.2;
const SLOT_D = 2.6;
const COLS = 3;

export default function UserScene3D({
  devices,
  selectedId,
  onSelect,
}: Props) {
  const cols = Math.min(COLS, Math.max(1, devices.length));
  const rows = Math.ceil(devices.length / cols);
  const span = Math.max(8, cols * SLOT_W + 4);
  return (
    <Canvas
      camera={{ position: [0, 5.5, 7], fov: 36 }}
      dpr={[1, 2]}
      gl={{ antialias: true }}
    >
      <color attach="background" args={["#0c0e13"]} />
      <fog attach="fog" args={["#0c0e13", 12, 26]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 8, 4]} intensity={1.1} />
      <directionalLight position={[-4, 3, -3]} intensity={0.4} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[span, span]} />
        <meshStandardMaterial
          color="#14171f"
          metalness={0.1}
          roughness={0.85}
        />
      </mesh>
      <gridHelper
        args={[span, Math.floor(span), "#1c2230", "#1c2230"]}
        position={[0, 0, 0]}
      />

      {devices.length === 0 ? (
        <Html center>
          <div className="text-xs text-[#5a606b]">Без устройств</div>
        </Html>
      ) : (
        devices.map((d, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x = (col - (cols - 1) / 2) * SLOT_W;
          const z = (row - (rows - 1) / 2) * SLOT_D;
          return (
            <DeviceSlot
              key={d.id}
              x={x}
              z={z}
              device={d}
              selected={d.id === selectedId}
              onClick={() => onSelect(d.id)}
            />
          );
        })
      )}

      <OrbitControls
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.5}
        minDistance={4}
        maxDistance={18}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.05}
      />
    </Canvas>
  );
}

function DeviceSlot({
  x,
  z,
  device,
  selected,
  onClick,
}: {
  x: number;
  z: number;
  device: Device;
  selected: boolean;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const ringColor = selected ? "#7da6ff" : hovered ? "#5a7fc6" : "#2a3340";

  const overEvents = {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHovered(true);
      document.body.style.cursor = "pointer";
    },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHovered(false);
      document.body.style.cursor = "auto";
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      onClick();
    },
  };

  return (
    <group position={[x, 0, z]}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.005, 0]}
        {...overEvents}
      >
        <ringGeometry args={[1.05, 1.18, 48]} />
        <meshBasicMaterial
          color={ringColor}
          transparent
          opacity={selected ? 0.95 : hovered ? 0.7 : 0.4}
        />
      </mesh>
      <group position={[0, 0.7, 0]} {...overEvents}>
        <Center>
          <DeviceMesh type={device.type} />
        </Center>
      </group>
      <Html
        position={[0, -0.2, 1.05]}
        center
        distanceFactor={9}
        style={{ pointerEvents: "none" }}
      >
        <div
          className={
            "px-1.5 py-0.5 rounded text-[10px] whitespace-nowrap " +
            (selected
              ? "bg-[#1f3a5f] text-[#e7e9ee] border border-[#7da6ff]"
              : "bg-[#13151b]/80 text-[#9aa0aa] border border-[#23262e]")
          }
        >
          {device.name}
        </div>
      </Html>
    </group>
  );
}
