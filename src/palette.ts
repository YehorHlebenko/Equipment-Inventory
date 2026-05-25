import type { FurnitureType } from "./types";

export type PaletteKind = "room" | FurnitureType;

export const FURNITURE_STYLE: Record<
  FurnitureType,
  { fill: string; stroke: string; label: string }
> = {
  desk: { fill: "#6b4f2a", stroke: "#a47640", label: "Стол" },
  pc: { fill: "#2d4f8a", stroke: "#5a7fc6", label: "ПК" },
  cabinet: { fill: "#4a4f5c", stroke: "#7a808e", label: "Шкаф" },
};

export const ROOM_PREVIEW_COLOR = "#1f3a5f";

export interface PaletteItem {
  kind: PaletteKind;
  label: string;
  cellsW: number;
  cellsH: number;
  description: string;
}

export const GRID_SIZE = 20;
export const CELL_CM = 25;

export const PALETTE: PaletteItem[] = [
  {
    kind: "room",
    label: "Комната",
    cellsW: 12,
    cellsH: 8,
    description: "Помещение 3×2 м",
  },
  {
    kind: "desk",
    label: "Стол",
    cellsW: 6,
    cellsH: 3,
    description: "1.5×0.75 м",
  },
  {
    kind: "pc",
    label: "ПК",
    cellsW: 2,
    cellsH: 2,
    description: "0.5×0.5 м",
  },
  {
    kind: "cabinet",
    label: "Шкаф",
    cellsW: 4,
    cellsH: 2,
    description: "1×0.5 м",
  },
];

export const DRAG_MIME = "application/x-tt-item";
export const DRAG_MIME_DEVICE = "application/x-tt-device";

export const snap = (v: number) => Math.round(v / GRID_SIZE) * GRID_SIZE;

export const cellsToPx = (cells: number) => cells * GRID_SIZE;

export const formatMeters = (cells: number) =>
  ((cells * CELL_CM) / 100).toLocaleString("ru-RU", {
    maximumFractionDigits: 2,
  });
