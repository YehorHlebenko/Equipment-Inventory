import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  Group,
  Layer,
  Line,
  Rect,
  Stage,
  Text,
  Transformer,
} from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type Konva from "konva";
import { useShallow } from "zustand/react/shallow";
import {
  selectActiveFloor,
  selectRoomsOnActiveFloor,
  useStore,
  type SelectionKind,
} from "../store";
import type { Furniture, Room } from "../types";
import {
  cellsToPx,
  DRAG_MIME,
  DRAG_MIME_DEVICE,
  FURNITURE_STYLE,
  GRID_SIZE,
  PALETTE,
  snap,
  type PaletteKind,
} from "../palette";
const Floor3D = lazy(() => import("./Floor3D"));

const ROOM_COLORS = [
  "#1f3a5f",
  "#3f2b5b",
  "#264a3a",
  "#5b3a2b",
  "#3a3a5b",
  "#5b2b4a",
];

const MIN_SCALE = 0.3;
const MAX_SCALE = 3;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

export function FloorEditor() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [dragOver, setDragOver] = useState(false);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const [zoomLocked, setZoomLocked] = useState(false);
  const [panning, setPanning] = useState(false);
  const [dropFurnId, setDropFurnId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d");
  const panStateRef = useRef<{
    startClientX: number;
    startClientY: number;
    startStageX: number;
    startStageY: number;
  } | null>(null);

  const activeFloor = useStore(selectActiveFloor);
  const rooms = useStore(useShallow(selectRoomsOnActiveFloor));
  const furniture = useStore(
    useShallow((s) => {
      const ids = new Set(
        s.rooms
          .filter((r) => r.floorId === s.activeFloorId)
          .map((r) => r.id),
      );
      return s.furniture.filter((f) => ids.has(f.roomId));
    }),
  );
  const devicesOnFloor = useStore(
    useShallow((s) => {
      const roomIds = new Set(
        s.rooms
          .filter((r) => r.floorId === s.activeFloorId)
          .map((r) => r.id),
      );
      const furnIds = new Set(
        s.furniture.filter((f) => roomIds.has(f.roomId)).map((f) => f.id),
      );
      return s.devices.filter((d) => furnIds.has(d.furnitureId));
    }),
  );
  const selection = useStore((s) => s.selection);
  const select = useStore((s) => s.select);
  const clearSelection = useStore((s) => s.clearSelection);
  const activeFloorId = useStore((s) => s.activeFloorId);
  const addRoom = useStore((s) => s.addRoom);
  const addFurniture = useStore((s) => s.addFurniture);
  const dragKind = useStore((s) => s.dragKind);
  const draggingDeviceId = useStore((s) => s.draggingDeviceId);
  const draggingDeviceSourceFurnId = useStore((s) =>
    s.draggingDeviceId
      ? (s.devices.find((d) => d.id === s.draggingDeviceId)?.furnitureId ??
        null)
      : null,
  );
  const focusTarget = useStore((s) => s.focusTarget);
  const setActiveFloor = useStore((s) => s.setActiveFloor);
  const updateDevice = useStore((s) => s.updateDevice);
  const updateFurniture = useStore((s) => s.updateFurniture);
  const updateRoom = useStore((s) => s.updateRoom);
  const removeFurniture = useStore((s) => s.removeFurniture);
  const removeRoom = useStore((s) => s.removeRoom);

  const transformerRef = useRef<Konva.Transformer>(null);
  const roomNodesRef = useRef<Map<string, Konva.Rect>>(new Map());
  const registerRoomNode = useCallback(
    (id: string, node: Konva.Rect | null) => {
      if (node) roomNodesRef.current.set(id, node);
      else roomNodesRef.current.delete(id);
    },
    [],
  );
  const dragItem = dragKind
    ? (PALETTE.find((p) => p.kind === dragKind) ?? null)
    : null;
  const ghostW = dragItem ? cellsToPx(dragItem.cellsW) : 0;
  const ghostH = dragItem ? cellsToPx(dragItem.cellsH) : 0;
  const ghostParent =
    ghost && dragItem && dragItem.kind !== "room"
      ? findRoomAt(rooms, ghost.x + ghostW / 2, ghost.y + ghostH / 2)
      : null;
  const ghostValid = dragItem
    ? dragItem.kind === "room" || !!ghostParent
    : false;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSize({ width: el.clientWidth, height: el.clientHeight });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    if (selection.kind === "room" && selection.id) {
      const node = roomNodesRef.current.get(selection.id);
      tr.nodes(node ? [node] : []);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [selection.kind, selection.id, rooms]);

  const handleRoomTransformEnd = (
    room: Room,
    e: KonvaEventObject<Event>,
  ) => {
    const rect = e.target as Konva.Rect;
    const group = rect.getParent() as Konva.Group | null;
    if (!group) return;
    const minPx = GRID_SIZE * 2;
    const newWidth = Math.max(minPx, snap(rect.width() * rect.scaleX()));
    const newHeight = Math.max(minPx, snap(rect.height() * rect.scaleY()));
    const worldX = snap(group.x() + rect.x());
    const worldY = snap(group.y() + rect.y());
    rect.scaleX(1);
    rect.scaleY(1);
    rect.width(newWidth);
    rect.height(newHeight);
    rect.position({ x: 0, y: 0 });
    group.position({ x: worldX, y: worldY });
    updateRoom(room.id, {
      x: worldX,
      y: worldY,
      width: newWidth,
      height: newHeight,
    });
  };

  const handleRoomDragMove = (e: KonvaEventObject<DragEvent>) => {
    const node = e.target;
    node.position({ x: snap(node.x()), y: snap(node.y()) });
  };

  const handleRoomDragEnd = (
    room: Room,
    e: KonvaEventObject<DragEvent>,
  ) => {
    const node = e.target;
    const newX = snap(node.x());
    const newY = snap(node.y());
    node.position({ x: newX, y: newY });
    const dx = newX - room.x;
    const dy = newY - room.y;
    if (dx === 0 && dy === 0) return;
    updateRoom(room.id, { x: newX, y: newY });
    const inRoom = useStore
      .getState()
      .furniture.filter((f) => f.roomId === room.id);
    inRoom.forEach((f) =>
      updateFurniture(f.id, { x: f.x + dx, y: f.y + dy }),
    );
  };

  useEffect(() => {
    if (!focusTarget || size.width === 0) return;
    const st = useStore.getState();
    let cx = 0;
    let cy = 0;
    let targetFloorId: string | null = null;

    if (focusTarget.kind === "room") {
      const r = st.rooms.find((x) => x.id === focusTarget.id);
      if (!r) return;
      cx = r.x + r.width / 2;
      cy = r.y + r.height / 2;
      targetFloorId = r.floorId;
    } else {
      const f = st.furniture.find((x) => x.id === focusTarget.id);
      if (!f) return;
      const r = st.rooms.find((x) => x.id === f.roomId);
      if (!r) return;
      cx = f.x + f.width / 2;
      cy = f.y + f.height / 2;
      targetFloorId = r.floorId;
    }

    if (targetFloorId && st.activeFloorId !== targetFloorId) {
      setActiveFloor(targetFloorId);
    }
    const targetScale = Math.max(0.7, Math.min(1.4, view.scale));
    setView({
      scale: targetScale,
      x: size.width / 2 - targetScale * cx,
      y: size.height / 2 - targetScale * cy,
    });
    st.select(focusTarget.kind, focusTarget.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusTarget, size.width, size.height]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      )
        return;
      const { selection } = useStore.getState();
      if (!selection.id) return;
      if (selection.kind === "furniture") {
        const f = useStore
          .getState()
          .furniture.find((x) => x.id === selection.id);
        const devCount = useStore
          .getState()
          .devices.filter((d) => d.furnitureId === selection.id).length;
        if (!f) return;
        if (
          devCount > 0 &&
          !confirm(`Удалить «${f.name}» вместе с техникой (${devCount})?`)
        )
          return;
        removeFurniture(f.id);
        clearSelection();
      } else if (selection.kind === "room") {
        const r = useStore
          .getState()
          .rooms.find((x) => x.id === selection.id);
        const furnCount = useStore
          .getState()
          .furniture.filter((f) => f.roomId === selection.id).length;
        if (!r) return;
        if (
          furnCount > 0 &&
          !confirm(
            `Удалить «${r.name}» вместе с мебелью (${furnCount}) и техникой внутри?`,
          )
        )
          return;
        removeRoom(r.id);
        clearSelection();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [removeFurniture, removeRoom, clearSelection]);

  const handleStageClick = (e: KonvaEventObject<MouseEvent>) => {
    if (e.target === e.target.getStage()) clearSelection();
  };

  const clientToStage = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - view.x) / view.scale,
      y: (clientY - rect.top - view.y) / view.scale,
    };
  };

  const handleWheel = (e: KonvaEventObject<WheelEvent>) => {
    if (zoomLocked) {
      e.evt.preventDefault();
      return;
    }
    e.evt.preventDefault();
    const stage = e.target.getStage();
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const oldScale = view.scale;
    const factor = Math.exp(-e.evt.deltaY * 0.001);
    const newScale = clamp(oldScale * factor, MIN_SCALE, MAX_SCALE);
    if (newScale === oldScale) return;
    const mouseTo = {
      x: (pointer.x - view.x) / oldScale,
      y: (pointer.y - view.y) / oldScale,
    };
    setView({
      scale: newScale,
      x: pointer.x - mouseTo.x * newScale,
      y: pointer.y - mouseTo.y * newScale,
    });
  };

  const handleContainerMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 1) return;
    e.preventDefault();
    panStateRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      startStageX: view.x,
      startStageY: view.y,
    };
    setPanning(true);
  };

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const s = panStateRef.current;
      if (!s) return;
      setView((v) => ({
        ...v,
        x: s.startStageX + (e.clientX - s.startClientX),
        y: s.startStageY + (e.clientY - s.startClientY),
      }));
    };
    const onUp = (e: MouseEvent) => {
      if (e.button !== 1) return;
      panStateRef.current = null;
      setPanning(false);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  const handleFurnitureMoveEnd = (
    item: Furniture,
    node: Konva.Node,
  ) => {
    const x = snap(node.x());
    const y = snap(node.y());
    const cx = x + item.width / 2;
    const cy = y + item.height / 2;
    const parent = findRoomAt(rooms, cx, cy);
    if (!parent) {
      node.position({ x: item.x, y: item.y });
      return;
    }
    node.position({ x, y });
    updateFurniture(item.id, { x, y, roomId: parent.id });
  };

  const isSelected = (kind: SelectionKind, id: string) =>
    selection.kind === kind && selection.id === id;

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (viewMode === "3d") return;
    const isPalette = e.dataTransfer.types.includes(DRAG_MIME);
    const isDevice = e.dataTransfer.types.includes(DRAG_MIME_DEVICE);
    if (!isPalette && !isDevice) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = isDevice ? "move" : "copy";
    if (!dragOver) setDragOver(true);

    if (isPalette && dragItem) {
      const p = clientToStage(e.clientX, e.clientY);
      const w = cellsToPx(dragItem.cellsW);
      const h = cellsToPx(dragItem.cellsH);
      const x = snap(p.x - w / 2);
      const y = snap(p.y - h / 2);
      if (!ghost || ghost.x !== x || ghost.y !== y) setGhost({ x, y });
    } else if (isDevice) {
      const p = clientToStage(e.clientX, e.clientY);
      const hit = furniture.find(
        (f) =>
          p.x >= f.x &&
          p.x <= f.x + f.width &&
          p.y >= f.y &&
          p.y <= f.y + f.height,
      );
      const newId = hit?.id ?? null;
      if (dropFurnId !== newId) setDropFurnId(newId);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setDragOver(false);
    setGhost(null);
    setDropFurnId(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (viewMode === "3d") return;
    e.preventDefault();
    setDragOver(false);
    setGhost(null);
    setDropFurnId(null);

    const deviceId = e.dataTransfer.getData(DRAG_MIME_DEVICE);
    if (deviceId) {
      const p = clientToStage(e.clientX, e.clientY);
      const hit = furniture.find(
        (f) =>
          p.x >= f.x &&
          p.x <= f.x + f.width &&
          p.y >= f.y &&
          p.y <= f.y + f.height,
      );
      if (!hit) return;
      const dev = useStore
        .getState()
        .devices.find((d) => d.id === deviceId);
      if (!dev || dev.furnitureId === hit.id) return;
      updateDevice(deviceId, { furnitureId: hit.id });
      return;
    }

    const kind = e.dataTransfer.getData(DRAG_MIME) as PaletteKind | "";
    if (!kind) return;
    const item = PALETTE.find((p) => p.kind === kind);
    if (!item) return;

    const p = clientToStage(e.clientX, e.clientY);
    const width = cellsToPx(item.cellsW);
    const height = cellsToPx(item.cellsH);
    const x = snap(p.x - width / 2);
    const y = snap(p.y - height / 2);

    if (kind === "room") {
      const count = rooms.length;
      const id = addRoom({
        floorId: activeFloorId,
        name: `Комната ${count + 1}`,
        x,
        y,
        width,
        height,
        color: ROOM_COLORS[count % ROOM_COLORS.length],
      });
      select("room", id);
      return;
    }

    const parent = findRoomAt(rooms, x + width / 2, y + height / 2);
    if (!parent) return;
    const sameTypeCount = furniture.filter((f) => f.type === kind).length;
    const id = addFurniture({
      roomId: parent.id,
      type: kind,
      name: `${item.label} ${sameTypeCount + 1}`,
      x,
      y,
      width,
      height,
    });
    select("furniture", id);
  };

  const gridLines: React.ReactElement[] = [];
  if (size.width > 0) {
    const left = -view.x / view.scale;
    const top = -view.y / view.scale;
    const right = (size.width - view.x) / view.scale;
    const bottom = (size.height - view.y) / view.scale;
    const startX = Math.floor(left / GRID_SIZE) * GRID_SIZE;
    const endX = Math.ceil(right / GRID_SIZE) * GRID_SIZE;
    const startY = Math.floor(top / GRID_SIZE) * GRID_SIZE;
    const endY = Math.ceil(bottom / GRID_SIZE) * GRID_SIZE;
    for (let x = startX; x <= endX; x += GRID_SIZE) {
      gridLines.push(
        <Line
          key={`v-${x}`}
          points={[x, startY, x, endY]}
          stroke="#1c1f26"
          strokeWidth={1 / view.scale}
        />,
      );
    }
    for (let y = startY; y <= endY; y += GRID_SIZE) {
      gridLines.push(
        <Line
          key={`h-${y}`}
          points={[startX, y, endX, y]}
          stroke="#1c1f26"
          strokeWidth={1 / view.scale}
        />,
      );
    }
  }

  return (
    <div
      ref={containerRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onMouseDown={handleContainerMouseDown}
      onContextMenu={(e) => e.preventDefault()}
      className={
        "relative w-full h-full bg-[#13151b] " +
        (panning ? "cursor-grabbing " : "") +
        (dragOver
          ? "outline outline-2 -outline-offset-2 outline-[#5a7fc6]/60"
          : "")
      }
    >
      {size.width > 0 && viewMode === "3d" && activeFloor && (
        <Suspense
          fallback={
            <div className="absolute inset-0 flex items-center justify-center text-xs text-[#5a606b]">
              Загрузка 3D…
            </div>
          }
        >
          <Floor3D
            floor={activeFloor}
            rooms={rooms}
            furniture={furniture}
            devices={devicesOnFloor}
          />
        </Suspense>
      )}

      {size.width > 0 && viewMode === "2d" && (
        <Stage
          width={size.width}
          height={size.height}
          scaleX={view.scale}
          scaleY={view.scale}
          x={view.x}
          y={view.y}
          onMouseDown={handleStageClick}
          onWheel={handleWheel}
        >
          <Layer listening={false}>
            {gridLines}
          </Layer>

          <Layer>
            {rooms.map((room) => (
              <RoomNode
                key={room.id}
                room={room}
                selected={isSelected("room", room.id)}
                onSelect={() => select("room", room.id)}
                registerNode={registerRoomNode}
                onTransformEnd={(e) => handleRoomTransformEnd(room, e)}
                onDragMove={handleRoomDragMove}
                onDragEnd={(e) => handleRoomDragEnd(room, e)}
              />
            ))}
            {furniture.map((f) => {
              const dropMode: "target" | "source" | null = draggingDeviceId
                ? f.id === dropFurnId &&
                  f.id !== draggingDeviceSourceFurnId
                  ? "target"
                  : f.id === draggingDeviceSourceFurnId
                    ? "source"
                    : null
                : null;
              return (
                <FurnitureNode
                  key={f.id}
                  item={f}
                  selected={isSelected("furniture", f.id)}
                  onSelect={() => select("furniture", f.id)}
                  onMoveEnd={(node) => handleFurnitureMoveEnd(f, node)}
                  dropMode={dropMode}
                />
              );
            })}
            <Transformer
              ref={transformerRef}
              rotateEnabled={false}
              flipEnabled={false}
              ignoreStroke
              anchorSize={8}
              anchorStroke="#e7e9ee"
              anchorFill="#13151b"
              borderStroke="#e7e9ee"
              borderDash={[4, 3]}
              boundBoxFunc={(oldBox, newBox) => {
                const minPx = GRID_SIZE * 2;
                if (newBox.width < minPx || newBox.height < minPx)
                  return oldBox;
                return {
                  ...newBox,
                  x: snap(newBox.x),
                  y: snap(newBox.y),
                  width: snap(newBox.width),
                  height: snap(newBox.height),
                };
              }}
            />
          </Layer>

          {ghost && dragItem && (
            <Layer listening={false}>
              <GhostNode
                x={ghost.x}
                y={ghost.y}
                width={ghostW}
                height={ghostH}
                kind={dragItem.kind}
                valid={ghostValid}
              />
            </Layer>
          )}
        </Stage>
      )}

      {rooms.length === 0 && size.width > 0 && viewMode === "2d" && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center text-[#5a606b] text-sm">
            <div className="text-base text-[#9aa0aa] mb-1">
              Этаж пустой
            </div>
            <div>Перетащи «Комнату» из палитры слева.</div>
          </div>
        </div>
      )}

      <div className="absolute top-3 right-3 bg-[#161922]/85 border border-[#23262e] rounded backdrop-blur-sm flex text-xs overflow-hidden">
        <button
          onClick={() => setViewMode("2d")}
          className={
            "px-3 py-1 transition-colors " +
            (viewMode === "2d"
              ? "bg-[#1f3a5f] text-[#e7e9ee]"
              : "text-[#9aa0aa] hover:text-[#e7e9ee] hover:bg-[#1c2230]")
          }
        >
          2D
        </button>
        <button
          onClick={() => setViewMode("3d")}
          className={
            "px-3 py-1 transition-colors border-l border-[#23262e] " +
            (viewMode === "3d"
              ? "bg-[#1f3a5f] text-[#e7e9ee]"
              : "text-[#9aa0aa] hover:text-[#e7e9ee] hover:bg-[#1c2230]")
          }
        >
          3D
        </button>
      </div>

      {viewMode === "2d" && (
      <div className="absolute bottom-3 right-3 flex items-center gap-1 text-xs text-[#9aa0aa] bg-[#161922]/85 border border-[#23262e] rounded px-2 py-1 backdrop-blur-sm">
        <button
          onClick={() => setZoomLocked((v) => !v)}
          className={
            "border rounded px-1.5 py-0.5 leading-none transition-colors " +
            (zoomLocked
              ? "text-[#e7c87d] border-[#5a4a23] bg-[#2a2317]"
              : "text-[#9aa0aa] hover:text-[#e7e9ee] border-[#23262e] hover:border-[#3a4255]")
          }
          title={zoomLocked ? "Зум заблокирован" : "Заблокировать зум"}
        >
          {zoomLocked ? <LockIcon closed /> : <LockIcon />}
        </button>
        <span className="tabular-nums ml-1">
          {Math.round(view.scale * 100)}%
        </span>
        <button
          onClick={() => setView({ scale: 1, x: 0, y: 0 })}
          className="ml-2 text-[#9aa0aa] hover:text-[#e7e9ee] border border-[#23262e] hover:border-[#3a4255] rounded px-1.5 py-0.5"
          title="Сбросить вид"
        >
          1:1
        </button>
      </div>
      )}
      <div className="absolute bottom-3 left-3 text-[10px] text-[#5a606b] pointer-events-none">
        {viewMode === "2d"
          ? "Колесо — зум · Средняя кнопка — pan"
          : "Колесо — зум · Лев. кнопка — вращение · Прав. — pan"}
      </div>
    </div>
  );
}

function findRoomAt(rooms: Room[], x: number, y: number): Room | undefined {
  return rooms.find(
    (r) => x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height,
  );
}

function LockIcon({ closed = false }: { closed?: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="inline-block align-middle"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      {closed ? (
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      ) : (
        <path d="M8 11V7a4 4 0 0 1 8 0" />
      )}
    </svg>
  );
}

function GhostNode({
  x,
  y,
  width,
  height,
  kind,
  valid,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  kind: PaletteKind;
  valid: boolean;
}) {
  const isRoom = kind === "room";
  const fill = isRoom ? "#1f3a5f" : FURNITURE_STYLE[kind].fill;
  const stroke = valid ? "#7dd3a0" : "#e07070";
  return (
    <Group x={x} y={y}>
      <Rect
        width={width}
        height={height}
        fill={fill}
        opacity={isRoom ? 0.25 : 0.55}
        stroke={stroke}
        strokeWidth={2}
        dash={[6, 4]}
        cornerRadius={3}
      />
      {!valid && (
        <Text
          text="внутрь комнаты"
          x={4}
          y={height + 4}
          fontSize={11}
          fill="#e07070"
        />
      )}
    </Group>
  );
}

function RoomNode({
  room,
  selected,
  onSelect,
  registerNode,
  onTransformEnd,
  onDragMove,
  onDragEnd,
}: {
  room: Room;
  selected: boolean;
  onSelect: () => void;
  registerNode: (id: string, node: Konva.Rect | null) => void;
  onTransformEnd: (e: KonvaEventObject<Event>) => void;
  onDragMove: (e: KonvaEventObject<DragEvent>) => void;
  onDragEnd: (e: KonvaEventObject<DragEvent>) => void;
}) {
  return (
    <Group
      x={room.x}
      y={room.y}
      draggable
      onMouseDown={onSelect}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
    >
      <Rect
        ref={(node) => registerNode(room.id, node)}
        width={room.width}
        height={room.height}
        fill={room.color}
        opacity={0.35}
        stroke={selected ? "#e7e9ee" : "#3a4255"}
        strokeWidth={selected ? 2 : 1}
        cornerRadius={4}
        onTransformEnd={onTransformEnd}
      />
      <Text
        text={room.name}
        x={10}
        y={8}
        fontSize={13}
        fontStyle="bold"
        fill="#e7e9ee"
        listening={false}
      />
    </Group>
  );
}

function FurnitureNode({
  item,
  selected,
  onSelect,
  onMoveEnd,
  dropMode,
}: {
  item: Furniture;
  selected: boolean;
  onSelect: () => void;
  onMoveEnd: (node: Konva.Node) => void;
  dropMode: "target" | "source" | null;
}) {
  const style = FURNITURE_STYLE[item.type];
  const strokeColor =
    dropMode === "target"
      ? "#7dd3a0"
      : dropMode === "source"
        ? "#9aa0aa"
        : selected
          ? "#e7e9ee"
          : style.stroke;
  const strokeWidth = dropMode === "target" ? 3 : selected ? 2 : 1;
  return (
    <Group
      x={item.x}
      y={item.y}
      draggable
      onMouseDown={(e) => {
        e.cancelBubble = true;
        onSelect();
      }}
      onDragMove={(e) => {
        const node = e.target;
        node.position({ x: snap(node.x()), y: snap(node.y()) });
      }}
      onDragEnd={(e) => onMoveEnd(e.target)}
    >
      <Rect
        width={item.width}
        height={item.height}
        fill={style.fill}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        dash={dropMode === "target" ? [6, 4] : undefined}
        cornerRadius={3}
      />
      <Text
        text={item.name}
        x={6}
        y={6}
        width={item.width - 12}
        fontSize={11}
        fill="#f0f1f5"
        listening={false}
      />
      <Text
        text={style.label}
        x={6}
        y={item.height - 16}
        fontSize={10}
        fill="#d6d9e0"
        opacity={0.75}
        listening={false}
      />
    </Group>
  );
}
