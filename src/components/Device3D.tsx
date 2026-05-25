import { Canvas } from "@react-three/fiber";
import { Center, OrbitControls } from "@react-three/drei";
import type { DeviceType } from "../types";

interface Props {
  type: DeviceType;
}

export default function Device3D({ type }: Props) {
  return (
    <Canvas
      camera={{ position: [3, 2.2, 3.2], fov: 42 }}
      dpr={[1, 2]}
      gl={{ antialias: true }}
    >
      <color attach="background" args={["#0f1115"]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[5, 6, 4]} intensity={1.1} />
      <directionalLight position={[-4, -2, -3]} intensity={0.35} />
      <Center>
        <DeviceMesh type={type} />
      </Center>
      <OrbitControls
        autoRotate
        autoRotateSpeed={1.2}
        enablePan={false}
        minDistance={2}
        maxDistance={8}
      />
    </Canvas>
  );
}

export function DeviceMesh({ type }: { type: DeviceType }) {
  switch (type) {
    case "laptop":
      return (
        <group>
          <mesh position={[0, -0.05, 0]}>
            <boxGeometry args={[2.4, 0.08, 1.6]} />
            <meshStandardMaterial color="#5a7fc6" metalness={0.4} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.05, -0.78]} rotation={[Math.PI / 16, 0, 0]}>
            <boxGeometry args={[2.4, 1.5, 0.06]} />
            <meshStandardMaterial color="#1a1a1a" metalness={0.3} roughness={0.6} />
          </mesh>
        </group>
      );
    case "monitor":
      return (
        <group>
          <mesh position={[0, -0.95, 0]}>
            <boxGeometry args={[1.0, 0.06, 0.5]} />
            <meshStandardMaterial color="#3a3a3a" metalness={0.3} roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.5, 0]}>
            <boxGeometry args={[0.08, 0.85, 0.08]} />
            <meshStandardMaterial color="#3a3a3a" metalness={0.3} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <boxGeometry args={[2.2, 1.3, 0.08]} />
            <meshStandardMaterial color="#0e0e0e" metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.3, 0.045]}>
            <boxGeometry args={[2.05, 1.15, 0.01]} />
            <meshStandardMaterial
              color="#264a7a"
              emissive="#1b3457"
              emissiveIntensity={0.4}
            />
          </mesh>
        </group>
      );
    case "phone":
      return (
        <mesh>
          <boxGeometry args={[0.7, 0.08, 1.5]} />
          <meshStandardMaterial color="#1c1c1e" metalness={0.5} roughness={0.4} />
        </mesh>
      );
    case "tablet":
      return (
        <mesh>
          <boxGeometry args={[1.4, 0.06, 2.0]} />
          <meshStandardMaterial color="#2a2a2c" metalness={0.4} roughness={0.5} />
        </mesh>
      );
    case "printer":
      return (
        <group>
          <mesh>
            <boxGeometry args={[1.8, 1.0, 1.4]} />
            <meshStandardMaterial color="#d6d9e0" metalness={0.2} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[1.6, 0.1, 1.2]} />
            <meshStandardMaterial color="#9aa0aa" metalness={0.3} roughness={0.6} />
          </mesh>
        </group>
      );
    case "other":
    default:
      return (
        <mesh>
          <boxGeometry args={[1.2, 1.2, 1.2]} />
          <meshStandardMaterial color="#6b4f2a" metalness={0.2} roughness={0.7} />
        </mesh>
      );
  }
}
