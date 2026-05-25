import { create } from "zustand";
import { persist } from "zustand/middleware";
import { nanoid } from "nanoid";
import type {
  Device,
  Floor,
  Furniture,
  Movement,
  Room,
  User,
} from "./types";
import { SEED } from "./seed";
import type { PaletteKind } from "./palette";

export type SelectionKind = "room" | "furniture" | "device" | null;

export interface Selection {
  kind: SelectionKind;
  id: string | null;
}

interface PersistedState {
  floors: Floor[];
  activeFloorId: string;
  rooms: Room[];
  furniture: Furniture[];
  devices: Device[];
  users: User[];
}

export interface FocusTarget {
  kind: "room" | "furniture";
  id: string;
  nonce: number;
}

interface State extends PersistedState {
  selection: Selection;
  dragKind: PaletteKind | null;
  setDragKind: (kind: PaletteKind | null) => void;

  focusTarget: FocusTarget | null;
  focusOn: (target: { kind: "room" | "furniture"; id: string }) => void;

  draggingDeviceId: string | null;
  setDraggingDeviceId: (id: string | null) => void;

  openedUserId: string | null;
  setOpenedUserId: (id: string | null) => void;

  addFloor: (name?: string) => string;
  updateFloor: (id: string, patch: Partial<Omit<Floor, "id">>) => void;
  removeFloor: (id: string) => void;
  setActiveFloor: (id: string) => void;

  addRoom: (room: Omit<Room, "id">) => string;
  updateRoom: (id: string, patch: Partial<Omit<Room, "id">>) => void;
  removeRoom: (id: string) => void;

  addFurniture: (item: Omit<Furniture, "id">) => string;
  updateFurniture: (
    id: string,
    patch: Partial<Omit<Furniture, "id">>,
  ) => void;
  removeFurniture: (id: string) => void;

  addDevice: (
    device: Omit<Device, "id" | "movements"> & { movements?: Movement[] },
  ) => string;
  updateDevice: (id: string, patch: Partial<Omit<Device, "id">>) => void;
  removeDevice: (id: string) => void;
  moveDevice: (
    deviceId: string,
    toFurnitureId: string,
    userId?: string | null,
    note?: string,
  ) => void;

  addUser: (name: string) => string;
  updateUser: (id: string, patch: Partial<Omit<User, "id">>) => void;
  removeUser: (id: string) => void;

  select: (kind: SelectionKind, id: string | null) => void;
  clearSelection: () => void;

  resetToSeed: () => void;
  exportState: () => ExportPayload;
  importState: (payload: unknown) => { ok: true } | { ok: false; error: string };
}

export const EXPORT_VERSION = 1;

export interface ExportPayload {
  version: number;
  exportedAt: string;
  data: PersistedState;
}

const seedState = (): PersistedState => ({
  floors: SEED.floors,
  activeFloorId: SEED.floors[0].id,
  rooms: SEED.rooms,
  furniture: SEED.furniture,
  devices: SEED.devices,
  users: SEED.users,
});

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...seedState(),
      selection: { kind: null, id: null },
      dragKind: null,
      setDragKind: (kind) => set({ dragKind: kind }),

      focusTarget: null,
      focusOn: ({ kind, id }) =>
        set({ focusTarget: { kind, id, nonce: Date.now() } }),

      draggingDeviceId: null,
      setDraggingDeviceId: (id) => set({ draggingDeviceId: id }),

      openedUserId: null,
      setOpenedUserId: (id) => set({ openedUserId: id }),

      addFloor: (name) => {
        const id = `floor-${nanoid(6)}`;
        set((s) => {
          const finalName =
            name?.trim() || `Этаж ${s.floors.length + 1}`;
          const template = s.floors[0];
          return {
            floors: [
              ...s.floors,
              {
                id,
                name: finalName,
                width: template?.width ?? 1600,
                height: template?.height ?? 1000,
              },
            ],
            activeFloorId: id,
            selection: { kind: null, id: null },
          };
        });
        return id;
      },
      updateFloor: (id, patch) =>
        set((s) => ({
          floors: s.floors.map((f) =>
            f.id === id ? { ...f, ...patch } : f,
          ),
        })),
      removeFloor: (id) =>
        set((s) => {
          if (s.floors.length <= 1) return s;
          const roomsOnFloor = s.rooms.filter((r) => r.floorId === id);
          const roomIds = new Set(roomsOnFloor.map((r) => r.id));
          const furnOnFloor = s.furniture.filter((f) =>
            roomIds.has(f.roomId),
          );
          const furnIds = new Set(furnOnFloor.map((f) => f.id));
          const remainingFloors = s.floors.filter((f) => f.id !== id);
          const newActive =
            s.activeFloorId === id
              ? remainingFloors[0]!.id
              : s.activeFloorId;
          return {
            floors: remainingFloors,
            activeFloorId: newActive,
            rooms: s.rooms.filter((r) => !roomIds.has(r.id)),
            furniture: s.furniture.filter((f) => !furnIds.has(f.id)),
            devices: s.devices.filter((d) => !furnIds.has(d.furnitureId)),
            selection: { kind: null, id: null },
          };
        }),
      setActiveFloor: (id) =>
        set({
          activeFloorId: id,
          selection: { kind: null, id: null },
        }),

      addRoom: (room) => {
        const id = nanoid(8);
        set((s) => ({ rooms: [...s.rooms, { ...room, id }] }));
        return id;
      },
      updateRoom: (id, patch) =>
        set((s) => ({
          rooms: s.rooms.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        })),
      removeRoom: (id) =>
        set((s) => {
          const furnIds = s.furniture
            .filter((f) => f.roomId === id)
            .map((f) => f.id);
          return {
            rooms: s.rooms.filter((r) => r.id !== id),
            furniture: s.furniture.filter((f) => f.roomId !== id),
            devices: s.devices.filter((d) => !furnIds.includes(d.furnitureId)),
          };
        }),

      addFurniture: (item) => {
        const id = nanoid(8);
        set((s) => ({ furniture: [...s.furniture, { ...item, id }] }));
        return id;
      },
      updateFurniture: (id, patch) =>
        set((s) => ({
          furniture: s.furniture.map((f) =>
            f.id === id ? { ...f, ...patch } : f,
          ),
        })),
      removeFurniture: (id) =>
        set((s) => ({
          furniture: s.furniture.filter((f) => f.id !== id),
          devices: s.devices.filter((d) => d.furnitureId !== id),
        })),

      addDevice: (device) => {
        const id = nanoid(8);
        set((s) => ({
          devices: [
            ...s.devices,
            { movements: [], ...device, id } as Device,
          ],
        }));
        return id;
      },
      updateDevice: (id, patch) =>
        set((s) => ({
          devices: s.devices.map((d) => {
            if (d.id !== id) return d;
            const next = { ...d, ...patch };
            const furnChanged =
              patch.furnitureId !== undefined &&
              patch.furnitureId !== d.furnitureId;
            const userChanged =
              patch.currentUserId !== undefined &&
              patch.currentUserId !== d.currentUserId;
            if (furnChanged || userChanged) {
              const movement: Movement = {
                id: nanoid(8),
                at: new Date().toISOString(),
                fromFurnitureId: furnChanged ? d.furnitureId : null,
                toFurnitureId: furnChanged ? next.furnitureId : null,
                fromUserId: userChanged ? d.currentUserId : null,
                toUserId: userChanged ? next.currentUserId : null,
              };
              next.movements = [...d.movements, movement];
            }
            return next;
          }),
        })),
      removeDevice: (id) =>
        set((s) => ({ devices: s.devices.filter((d) => d.id !== id) })),
      moveDevice: (deviceId, toFurnitureId, userId, note) =>
        set((s) => ({
          devices: s.devices.map((d) => {
            if (d.id !== deviceId) return d;
            const newUser =
              userId === undefined ? d.currentUserId : userId;
            const movement: Movement = {
              id: nanoid(8),
              at: new Date().toISOString(),
              fromFurnitureId: d.furnitureId,
              toFurnitureId,
              fromUserId: userId === undefined ? null : d.currentUserId,
              toUserId: userId === undefined ? null : newUser,
              note,
            };
            return {
              ...d,
              furnitureId: toFurnitureId,
              currentUserId: newUser,
              movements: [...d.movements, movement],
            };
          }),
        })),

      addUser: (name) => {
        const id = nanoid(8);
        set((s) => ({ users: [...s.users, { id, name }] }));
        return id;
      },
      updateUser: (id, patch) =>
        set((s) => ({
          users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
        })),
      removeUser: (id) =>
        set((s) => ({
          users: s.users.filter((u) => u.id !== id),
          devices: s.devices.map((d) => {
            if (d.currentUserId !== id) return d;
            const movement: Movement = {
              id: nanoid(8),
              at: new Date().toISOString(),
              fromFurnitureId: null,
              toFurnitureId: null,
              fromUserId: id,
              toUserId: null,
              note: "Пользователь удалён",
            };
            return {
              ...d,
              currentUserId: null,
              movements: [...d.movements, movement],
            };
          }),
        })),

      select: (kind, id) => set({ selection: { kind, id } }),
      clearSelection: () => set({ selection: { kind: null, id: null } }),

      resetToSeed: () =>
        set({ ...seedState(), selection: { kind: null, id: null } }),

      exportState: () => {
        const s = get();
        return {
          version: EXPORT_VERSION,
          exportedAt: new Date().toISOString(),
          data: {
            floors: s.floors,
            activeFloorId: s.activeFloorId,
            rooms: s.rooms,
            furniture: s.furniture,
            devices: s.devices,
            users: s.users,
          },
        };
      },

      importState: (payload) => {
        if (!payload || typeof payload !== "object")
          return { ok: false, error: "Файл не похож на JSON-объект." };
        const p = payload as { data?: unknown; version?: unknown };
        const data = p.data;
        if (!data || typeof data !== "object")
          return { ok: false, error: "Отсутствует поле data." };
        const d = data as Partial<PersistedState>;
        if (
          !Array.isArray(d.floors) ||
          !Array.isArray(d.rooms) ||
          !Array.isArray(d.furniture) ||
          !Array.isArray(d.devices) ||
          !Array.isArray(d.users) ||
          typeof d.activeFloorId !== "string"
        )
          return { ok: false, error: "Неверная структура данных." };
        set({
          floors: d.floors,
          activeFloorId: d.activeFloorId,
          rooms: d.rooms,
          furniture: d.furniture,
          devices: d.devices,
          users: d.users,
          selection: { kind: null, id: null },
        });
        return { ok: true };
      },
    }),
    {
      name: "tech-tracker:v1",
      version: 1,
      partialize: (state): PersistedState => ({
        floors: state.floors,
        activeFloorId: state.activeFloorId,
        rooms: state.rooms,
        furniture: state.furniture,
        devices: state.devices,
        users: state.users,
      }),
    },
  ),
);

export const selectActiveFloor = (s: State): Floor | undefined =>
  s.floors.find((f) => f.id === s.activeFloorId);

export const selectRoomsOnActiveFloor = (s: State): Room[] =>
  s.rooms.filter((r) => r.floorId === s.activeFloorId);

export const selectFurnitureInRoom = (roomId: string) => (s: State) =>
  s.furniture.filter((f) => f.roomId === roomId);

export const selectDevicesOnFurniture =
  (furnitureId: string) =>
  (s: State): Device[] =>
    s.devices.filter((d) => d.furnitureId === furnitureId);
