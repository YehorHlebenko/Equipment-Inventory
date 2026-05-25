export type FurnitureType = "desk" | "pc" | "cabinet";

export type DeviceType =
  | "laptop"
  | "monitor"
  | "phone"
  | "tablet"
  | "printer"
  | "other";

export interface Floor {
  id: string;
  name: string;
  width: number;
  height: number;
}

export interface Room {
  id: string;
  floorId: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

export interface Furniture {
  id: string;
  roomId: string;
  type: FurnitureType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Movement {
  id: string;
  at: string;
  fromFurnitureId: string | null;
  toFurnitureId: string | null;
  fromUserId: string | null;
  toUserId: string | null;
  note?: string;
}

export interface Device {
  id: string;
  furnitureId: string;
  name: string;
  type: DeviceType;
  serial: string;
  currentUserId: string | null;
  purchaseDate: string | null;
  price: number | null;
  warrantyUntil: string | null;
  movements: Movement[];
}

export interface User {
  id: string;
  name: string;
}
