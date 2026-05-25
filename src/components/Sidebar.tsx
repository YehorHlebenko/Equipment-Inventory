import { useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  selectDevicesOnFurniture,
  selectRoomsOnActiveFloor,
  useStore,
} from "../store";
import { getWarrantyStatus } from "../devices";
import { FloorSwitcher } from "./FloorSwitcher";
import {
  cellsToPx,
  DRAG_MIME,
  formatMeters,
  FURNITURE_STYLE,
  GRID_SIZE,
  PALETTE,
  ROOM_PREVIEW_COLOR,
  type PaletteItem,
} from "../palette";

export function Sidebar() {
  const rooms = useStore(useShallow(selectRoomsOnActiveFloor));
  const furniture = useStore((s) => s.furniture);
  const devices = useStore((s) => s.devices);
  const resetToSeed = useStore((s) => s.resetToSeed);
  const exportState = useStore((s) => s.exportState);
  const importState = useStore((s) => s.importState);

  const handleExport = () => {
    const payload = exportState();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const stamp = new Date().toISOString().slice(0, 19).replace(/:/g, "-");
    a.download = `tech-tracker-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (
          !window.confirm("Заменить текущие данные на содержимое файла?")
        )
          return;
        const result = importState(parsed);
        if (!result.ok) window.alert("Ошибка импорта: " + result.error);
      } catch {
        window.alert("Не удалось распарсить JSON.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <aside className="w-80 border-r border-[#23262e] flex flex-col">
      <div className="p-4 border-b border-[#23262e]">
        <h2 className="text-sm uppercase tracking-wider text-[#9aa0aa]">
          Tech Tracker
        </h2>
      </div>
      <div className="flex-1 overflow-y-auto">
        <FloorSwitcher />

        <div className="p-4 border-b border-[#23262e] text-sm bg-[#101218]">
          <div className="text-[10px] uppercase tracking-wider text-[#9aa0aa] mb-2">
            Выделено
          </div>
          <SelectionDetails />
        </div>

        <div className="p-3 space-y-3 border-b border-[#23262e]">
          <div className="text-[10px] uppercase tracking-wider text-[#9aa0aa] px-1">
            Палитра
          </div>
          <p className="text-xs text-[#5a606b] px-1">
            Перетащи на холст. Мебель — внутрь комнаты. Размер — 1:1 с холстом.
          </p>
          <ul className="space-y-3">
            {PALETTE.map((item) => (
              <li key={item.kind}>
                <PaletteCard item={item} />
              </li>
            ))}
          </ul>
        </div>

        <StatsBlock
          rooms={rooms.length}
          furniture={furniture.length}
          devices={devices}
        />

        <UsersBlock />
      </div>

      <div className="p-3 border-t border-[#23262e] space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleExport}
            className="text-xs text-[#9aa0aa] hover:text-[#e7e9ee] border border-[#23262e] hover:border-[#3a4255] rounded px-2 py-1.5"
          >
            Экспорт JSON
          </button>
          <label className="text-xs text-[#9aa0aa] hover:text-[#e7e9ee] border border-[#23262e] hover:border-[#3a4255] rounded px-2 py-1.5 text-center cursor-pointer">
            Импорт JSON
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImport(file);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <button
          onClick={resetToSeed}
          className="w-full text-xs text-[#5a606b] hover:text-[#9aa0aa] border border-[#23262e] hover:border-[#3a4255] rounded px-2 py-1.5"
        >
          Сбросить к seed-данным
        </button>
      </div>
    </aside>
  );
}

function StatsBlock({
  rooms,
  furniture,
  devices,
}: {
  rooms: number;
  furniture: number;
  devices: { warrantyUntil: string | null }[];
}) {
  const stats = useMemo(() => {
    let expiring = 0;
    let expired = 0;
    for (const d of devices) {
      const { status } = getWarrantyStatus(d.warrantyUntil);
      if (status === "expiring") expiring++;
      else if (status === "expired") expired++;
    }
    return { expiring, expired };
  }, [devices]);

  return (
    <div className="p-4 border-b border-[#23262e] text-sm space-y-1">
      <div className="text-[#9aa0aa]">Текущее состояние:</div>
      <div>Комнат: {rooms}</div>
      <div>Мебели: {furniture}</div>
      <div>Техники: {devices.length}</div>
      {(stats.expiring > 0 || stats.expired > 0) && (
        <div className="pt-1 flex flex-wrap gap-2 text-[11px]">
          {stats.expiring > 0 && (
            <span className="inline-flex text-[#e7c87d] bg-[#2a2317] border border-[#5a4a23] rounded px-1.5 py-0.5">
              Истекает: {stats.expiring}
            </span>
          )}
          {stats.expired > 0 && (
            <span className="inline-flex text-[#e07070] bg-[#1c1417] border border-[#3a2326] rounded px-1.5 py-0.5">
              Истекло: {stats.expired}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function UsersBlock() {
  const users = useStore((s) => s.users);
  const devices = useStore((s) => s.devices);
  const addUser = useStore((s) => s.addUser);
  const setOpenedUserId = useStore((s) => s.setOpenedUserId);

  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => u.name.toLowerCase().includes(q));
  }, [users, query]);

  const handleAdd = () => {
    const name = window.prompt("Имя пользователя:");
    if (!name?.trim()) return;
    const id = addUser(name.trim());
    setOpenedUserId(id);
  };

  return (
    <div className="p-4 border-b border-[#23262e] text-sm space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-[#9aa0aa]">Пользователи ({users.length})</div>
        <button
          onClick={handleAdd}
          className="text-xs text-[#9aa0aa] hover:text-[#e7e9ee] border border-[#23262e] hover:border-[#3a4255] rounded px-2 py-0.5"
          title="Добавить пользователя"
        >
          + Добавить
        </button>
      </div>

      {users.length > 0 && (
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск…"
          className="w-full bg-[#0f1115] border border-[#23262e] hover:border-[#3a4255] focus:border-[#3a5a8a] outline-none rounded px-2 py-1 text-xs text-[#e7e9ee] placeholder-[#5a606b]"
        />
      )}

      {users.length === 0 && (
        <div className="text-xs text-[#5a606b]">Пусто</div>
      )}
      {users.length > 0 && filtered.length === 0 && (
        <div className="text-xs text-[#5a606b]">Ничего не найдено</div>
      )}

      <ul className="space-y-0.5">
        {filtered.map((u) => {
          const count = devices.filter(
            (d) => d.currentUserId === u.id,
          ).length;
          return (
            <li key={u.id}>
              <button
                onClick={() => setOpenedUserId(u.id)}
                className="w-full text-left flex items-center justify-between gap-2 px-2 py-1 -mx-2 rounded hover:bg-[#161922] transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate">{u.name}</div>
                  <div className="text-[10px] text-[#5a606b]">
                    Устройств: {count}
                  </div>
                </div>
                <span className="text-[#5a606b] text-xs">→</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PaletteCard({ item }: { item: PaletteItem }) {
  const setDragKind = useStore((s) => s.setDragKind);
  const w = cellsToPx(item.cellsW);
  const h = cellsToPx(item.cellsH);
  const style =
    item.kind === "room" ? null : FURNITURE_STYLE[item.kind];
  const isRoom = item.kind === "room";
  const previewBg = style ? style.fill : ROOM_PREVIEW_COLOR;
  const previewBorder = style ? style.stroke : "#3a4255";

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "copy";
        e.dataTransfer.setData(DRAG_MIME, item.kind);
        setDragKind(item.kind);
      }}
      onDragEnd={() => setDragKind(null)}
      className="select-none cursor-grab active:cursor-grabbing rounded border border-[#23262e] hover:border-[#3a4255] bg-[#13151b] p-2 text-sm transition-colors"
      title={`${item.label} · ${item.cellsW}×${item.cellsH} кл`}
    >
      <div className="flex items-baseline justify-between mb-2">
        <div className="font-medium leading-tight">{item.label}</div>
        <div className="text-[11px] text-[#9aa0aa] tabular-nums">
          {item.cellsW}×{item.cellsH} кл · {formatMeters(item.cellsW)}×
          {formatMeters(item.cellsH)} м
        </div>
      </div>
      <div
        className="rounded-sm"
        style={{
          width: w,
          height: h,
          background: previewBg,
          opacity: isRoom ? 0.4 : 1,
          border: `1px solid ${previewBorder}`,
          backgroundImage: `linear-gradient(to right, #ffffff10 1px, transparent 1px), linear-gradient(to bottom, #ffffff10 1px, transparent 1px)`,
          backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
        }}
      />
    </div>
  );
}

function SelectionDetails() {
  const selection = useStore((s) => s.selection);
  const rooms = useStore((s) => s.rooms);
  const furniture = useStore((s) => s.furniture);
  const removeRoom = useStore((s) => s.removeRoom);
  const removeFurniture = useStore((s) => s.removeFurniture);
  const clearSelection = useStore((s) => s.clearSelection);
  const devicesOnSelectedFurn = useStore(
    useShallow((s) =>
      selection.kind === "furniture" && selection.id
        ? selectDevicesOnFurniture(selection.id)(s)
        : [],
    ),
  );

  if (!selection.kind || !selection.id) {
    return (
      <div className="text-[#5a606b] text-xs">
        Кликни по комнате или мебели на холсте.
      </div>
    );
  }

  if (selection.kind === "room") {
    const room = rooms.find((r) => r.id === selection.id);
    if (!room) return null;
    const furnCount = furniture.filter((f) => f.roomId === room.id).length;
    const handleDelete = () => {
      if (
        furnCount > 0 &&
        !confirm(
          `Удалить «${room.name}» вместе с мебелью (${furnCount}) и техникой внутри?`,
        )
      )
        return;
      removeRoom(room.id);
      clearSelection();
    };
    return (
      <div className="space-y-3">
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-[#5a606b]">
            Название комнаты
          </label>
          <RoomNameEdit roomId={room.id} value={room.name} />
          <div className="text-xs text-[#5a606b]">
            Мебели внутри: {furnCount}
          </div>
        </div>
        <DeleteButton onClick={handleDelete} label="Удалить комнату" />
      </div>
    );
  }

  if (selection.kind === "furniture") {
    const f = furniture.find((x) => x.id === selection.id);
    if (!f) return null;
    const devCount = devicesOnSelectedFurn.length;
    const typeLabel = FURNITURE_STYLE[f.type]?.label ?? f.type;
    const handleDelete = () => {
      if (
        devCount > 0 &&
        !confirm(`Удалить «${f.name}» вместе с техникой (${devCount})?`)
      )
        return;
      removeFurniture(f.id);
      clearSelection();
    };
    return (
      <div className="space-y-3">
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-[#5a606b]">
            Название мебели
          </label>
          <FurnitureNameEdit furnitureId={f.id} value={f.name} />
          <div className="text-xs text-[#5a606b]">{typeLabel}</div>
        </div>
        <div>
          <div className="text-xs text-[#9aa0aa] mb-1">
            Техника ({devCount}):
          </div>
          <ul className="text-xs space-y-0.5">
            {devicesOnSelectedFurn.map((d) => (
              <li key={d.id}>· {d.name}</li>
            ))}
            {devCount === 0 && <li className="text-[#5a606b]">пусто</li>}
          </ul>
        </div>
        <DeleteButton onClick={handleDelete} label="Удалить мебель" />
      </div>
    );
  }

  return null;
}

function NameEdit({
  resetKey,
  value,
  onCommit,
}: {
  resetKey: string;
  value: string;
  onCommit: (name: string) => void;
}) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [resetKey, value]);

  const commit = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setDraft(value);
      return;
    }
    if (trimmed !== value) onCommit(trimmed);
  };

  return (
    <input
      type="text"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") {
          setDraft(value);
          (e.target as HTMLInputElement).blur();
        }
      }}
      className="w-full bg-[#0f1115] border border-[#23262e] hover:border-[#3a4255] focus:border-[#3a5a8a] outline-none rounded px-2 py-1.5 text-sm text-[#e7e9ee] transition-colors"
    />
  );
}

function RoomNameEdit({ roomId, value }: { roomId: string; value: string }) {
  const updateRoom = useStore((s) => s.updateRoom);
  return (
    <NameEdit
      resetKey={roomId}
      value={value}
      onCommit={(name) => updateRoom(roomId, { name })}
    />
  );
}

function FurnitureNameEdit({
  furnitureId,
  value,
}: {
  furnitureId: string;
  value: string;
}) {
  const updateFurniture = useStore((s) => s.updateFurniture);
  return (
    <NameEdit
      resetKey={furnitureId}
      value={value}
      onCommit={(name) => updateFurniture(furnitureId, { name })}
    />
  );
}

function DeleteButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full text-xs text-[#e07070] hover:text-[#ff8080] border border-[#3a2326] hover:border-[#6b3a3f] bg-[#1c1417] rounded px-2 py-1.5 transition-colors"
    >
      {label}
    </button>
  );
}
