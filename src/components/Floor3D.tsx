import { useMemo, useRef, useState, type ComponentRef } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { CameraControls, Edges } from "@react-three/drei";
import { Box3, Vector3 } from "three";
import type { Device, Floor, Furniture, Room } from "../types";
import { FURNITURE_STYLE } from "../palette";
import { useStore } from "../store";
import { DeviceMesh } from "./Device3D";

interface Props {
  floor: Floor;
  rooms: Room[];
  furniture: Furniture[];
  devices: Device[];
}

const SCALE = 0.015;
const ROOM_H = 0.35;
const FURN_H = 0.55;

export default function Floor3D({ floor, rooms, furniture, devices }: Props) {
  const cx = (floor.width / 2) * SCALE;
  const cz = (floor.height / 2) * SCALE;
  const fitDistance = Math.max(floor.width, floor.height) * SCALE * 1.6;

  const selection = useStore((s) => s.selection);
  const select = useStore((s) => s.select);
  const clearSelection = useStore((s) => s.clearSelection);

  const controlsRef = useRef<ComponentRef<typeof CameraControls>>(null);

  const isSelected = (kind: "room" | "furniture", id: string) =>
    selection.kind === kind && selection.id === id;

  const focusBox = (
    centerX: number,
    centerZ: number,
    halfW: number,
    halfD: number,
    height: number,
    padding: number,
  ) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const min = new Vector3(centerX - halfW, 0, centerZ - halfD);
    const max = new Vector3(centerX + halfW, height, centerZ + halfD);
    const box = new Box3(min, max);
    controls.fitToBox(box, true, {
      paddingLeft: padding,
      paddingRight: padding,
      paddingTop: padding,
      paddingBottom: padding,
    });
  };

  const handleSelectRoom = (r: Room) => {
    select("room", r.id);
    const centerX = (r.x + r.width / 2) * SCALE - cx;
    const centerZ = (r.y + r.height / 2) * SCALE - cz;
    focusBox(
      centerX,
      centerZ,
      (r.width / 2) * SCALE,
      (r.height / 2) * SCALE,
      ROOM_H + FURN_H,
      0.4,
    );
  };

  const handleSelectFurniture = (f: Furniture) => {
    select("furniture", f.id);
    const centerX = (f.x + f.width / 2) * SCALE - cx;
    const centerZ = (f.y + f.height / 2) * SCALE - cz;
    focusBox(
      centerX,
      centerZ,
      (f.width / 2) * SCALE,
      (f.height / 2) * SCALE,
      ROOM_H + FURN_H + 0.4,
      1.2,
    );
  };

  return (
    <Canvas
      camera={{
        position: [fitDistance * 0.9, fitDistance * 0.85, fitDistance],
        fov: 35,
      }}
      dpr={[1, 2]}
      gl={{ antialias: true }}
      onPointerMissed={() => clearSelection()}
    >
      <color attach="background" args={["#0c0e13"]} />
      <fog
        attach="fog"
        args={["#0c0e13", fitDistance * 1.2, fitDistance * 3]}
      />
      <ambientLight intensity={0.55} />
      <directionalLight position={[15, 20, 10]} intensity={1.1} />
      <directionalLight position={[-10, 8, -8]} intensity={0.35} />

      <group position={[-cx, 0, -cz]}>
        {/* Floor plate */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[cx, 0, cz]}
          receiveShadow
        >
          <planeGeometry
            args={[
              floor.width * SCALE + 2,
              floor.height * SCALE + 2,
            ]}
          />
          <meshStandardMaterial
            color="#12151c"
            metalness={0.1}
            roughness={0.9}
          />
        </mesh>

        {/* Grid */}
        <gridHelper
          args={[
            Math.max(floor.width, floor.height) * SCALE + 2,
            Math.floor(
              (Math.max(floor.width, floor.height) * SCALE + 2) / 0.4,
            ),
            "#1c2230",
            "#1c2230",
          ]}
          position={[cx, 0.01, cz]}
        />

        {rooms.map((r) => (
          <RoomMesh
            key={r.id}
            room={r}
            selected={isSelected("room", r.id)}
            onSelect={() => handleSelectRoom(r)}
          />
        ))}

        {furniture.map((f) => (
          <FurnitureMesh
            key={f.id}
            item={f}
            selected={isSelected("furniture", f.id)}
            onSelect={() => handleSelectFurniture(f)}
          />
        ))}

        {devices.map((d) => {
          const f = furniture.find((x) => x.id === d.furnitureId);
          if (!f) return null;
          return <DeviceMarker key={d.id} device={d} furniture={f} />;
        })}
      </group>

      <CameraControls
        ref={controlsRef}
        smoothTime={0.35}
        draggingSmoothTime={0.1}
        minPolarAngle={Math.PI / 8}
        maxPolarAngle={Math.PI / 2.05}
        minDistance={fitDistance * 0.3}
        maxDistance={fitDistance * 3}
      />
    </Canvas>
  );
}

function RoomMesh({
  room,
  selected,
  onSelect,
}: {
  room: Room;
  selected: boolean;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const w = room.width * SCALE;
  const d = room.height * SCALE;
  const x = (room.x + room.width / 2) * SCALE;
  const z = (room.y + room.height / 2) * SCALE;

  const events = useHoverClick(setHovered, onSelect);
  const edgeColor = selected ? "#e7e9ee" : hovered ? "#7da6ff" : "#3a4255";

  return (
    <mesh position={[x, ROOM_H / 2, z]} {...events}>
      <boxGeometry args={[w, ROOM_H, d]} />
      <meshStandardMaterial
        color={room.color}
        transparent
        opacity={selected ? 0.7 : hovered ? 0.5 : 0.4}
        emissive={selected ? room.color : "#000"}
        emissiveIntensity={selected ? 0.35 : 0}
      />
      <Edges color={edgeColor} />
    </mesh>
  );
}

function FurnitureMesh({
  item,
  selected,
  onSelect,
}: {
  item: Furniture;
  selected: boolean;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const style = FURNITURE_STYLE[item.type];
  const w = item.width * SCALE;
  const d = item.height * SCALE;
  const x = (item.x + item.width / 2) * SCALE;
  const z = (item.y + item.height / 2) * SCALE;

  const events = useHoverClick(setHovered, onSelect);
  const edgeColor = selected ? "#e7e9ee" : hovered ? "#7da6ff" : style.stroke;

  return (
    <mesh
      position={[x, ROOM_H + FURN_H / 2, z]}
      castShadow
      receiveShadow
      {...events}
    >
      <boxGeometry args={[w, FURN_H, d]} />
      <meshStandardMaterial
        color={style.fill}
        metalness={0.2}
        roughness={0.6}
        emissive={selected ? style.fill : "#000"}
        emissiveIntensity={selected ? 0.3 : 0}
      />
      <Edges color={edgeColor} />
    </mesh>
  );
}

function DeviceMarker({
  device,
  furniture,
}: {
  device: Device;
  furniture: Furniture;
}) {
  const x = (furniture.x + furniture.width / 2) * SCALE;
  const z = (furniture.y + furniture.height / 2) * SCALE;
  const y = ROOM_H + FURN_H + 0.25;
  // Each device gets a tiny mesh on top of its furniture, jittered slightly
  // by index for visual variety if multiple on same furniture
  const jitter = useMemo(() => {
    const hash = simpleHash(device.id);
    return {
      dx: ((hash % 7) - 3) * 0.04,
      dz: (((hash >> 3) % 7) - 3) * 0.04,
    };
  }, [device.id]);

  return (
    <group position={[x + jitter.dx, y, z + jitter.dz]} scale={0.13}>
      <DeviceMesh type={device.type} />
    </group>
  );
}

function useHoverClick(
  setHovered: (v: boolean) => void,
  onClick: () => void,
) {
  return {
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
}

function simpleHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
