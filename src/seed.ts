import type { Device, Floor, Furniture, Room, User } from "./types";

const floor1: Floor = {
  id: "floor-1",
  name: "1 этаж",
  width: 1600,
  height: 1000,
};

const floor2: Floor = {
  id: "floor-2",
  name: "2 этаж",
  width: 1600,
  height: 1000,
};

const users: User[] = [
  { id: "user-1", name: "Алексей" },
  { id: "user-2", name: "Мария" },
];

const rooms: Room[] = [
  {
    id: "room-1",
    floorId: "floor-1",
    name: "Open-space",
    x: 60,
    y: 60,
    width: 540,
    height: 380,
    color: "#1f3a5f",
  },
  {
    id: "room-2",
    floorId: "floor-1",
    name: "Переговорка",
    x: 640,
    y: 60,
    width: 360,
    height: 240,
    color: "#3f2b5b",
  },
  {
    id: "room-3",
    floorId: "floor-2",
    name: "Кабинет",
    x: 60,
    y: 60,
    width: 320,
    height: 220,
    color: "#264a3a",
  },
];

const furniture: Furniture[] = [
  {
    id: "furn-1",
    roomId: "room-1",
    type: "desk",
    name: "Стол 1",
    x: 100,
    y: 120,
    width: 120,
    height: 60,
  },
  {
    id: "furn-2",
    roomId: "room-1",
    type: "desk",
    name: "Стол 2",
    x: 260,
    y: 120,
    width: 120,
    height: 60,
  },
  {
    id: "furn-3",
    roomId: "room-2",
    type: "cabinet",
    name: "Шкаф",
    x: 680,
    y: 100,
    width: 80,
    height: 40,
  },
  {
    id: "furn-4",
    roomId: "room-3",
    type: "desk",
    name: "Стол директора",
    x: 100,
    y: 120,
    width: 120,
    height: 60,
  },
];

const devices: Device[] = [
  {
    id: "dev-1",
    furnitureId: "furn-1",
    name: "MacBook Pro 14",
    type: "laptop",
    serial: "C02XK1ABCDE1",
    currentUserId: "user-1",
    purchaseDate: "2024-09-01",
    price: 2200,
    warrantyUntil: "2026-09-01",
    movements: [],
  },
  {
    id: "dev-2",
    furnitureId: "furn-1",
    name: "Dell U2723QE",
    type: "monitor",
    serial: "CN-0ABC",
    currentUserId: "user-1",
    purchaseDate: "2024-09-10",
    price: 650,
    warrantyUntil: "2027-09-10",
    movements: [],
  },
  {
    id: "dev-3",
    furnitureId: "furn-3",
    name: "HP LaserJet",
    type: "printer",
    serial: "HP-XYZ-001",
    currentUserId: null,
    purchaseDate: "2022-03-15",
    price: 350,
    warrantyUntil: null,
    movements: [],
  },
];

export const SEED = {
  floors: [floor1, floor2],
  users,
  rooms,
  furniture,
  devices,
};
