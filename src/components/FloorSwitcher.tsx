import { lazy, Suspense, useEffect, useState } from "react";
import { useStore } from "../store";

const FloorStack3D = lazy(() => import("./FloorStack3D"));

export function FloorSwitcher() {
  const floors = useStore((s) => s.floors);
  const activeFloorId = useStore((s) => s.activeFloorId);
  const rooms = useStore((s) => s.rooms);
  const setActiveFloor = useStore((s) => s.setActiveFloor);
  const updateFloor = useStore((s) => s.updateFloor);
  const addFloor = useStore((s) => s.addFloor);
  const removeFloor = useStore((s) => s.removeFloor);

  const active = floors.find((f) => f.id === activeFloorId);

  const handleRemove = (id: string, name: string) => {
    if (floors.length <= 1) {
      window.alert("Нельзя удалить последний этаж.");
      return;
    }
    const roomsHere = rooms.filter((r) => r.floorId === id).length;
    if (
      roomsHere > 0 &&
      !window.confirm(
        `Удалить «${name}» вместе с ${roomsHere} комнат(ами) и всем содержимым?`,
      )
    )
      return;
    removeFloor(id);
  };

  if (!active) return null;

  return (
    <div className="border-b border-[#23262e]">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div className="text-[10px] uppercase tracking-wider text-[#9aa0aa]">
          Здание
        </div>
        <button
          onClick={() => addFloor()}
          className="text-xs text-[#9aa0aa] hover:text-[#e7e9ee] border border-[#23262e] hover:border-[#3a4255] rounded px-2 py-0.5"
          title="Добавить этаж"
        >
          + Этаж
        </button>
      </div>

      <div className="h-40 mx-3 mb-2 rounded bg-[#0c0e13] border border-[#23262e] overflow-hidden">
        <Suspense
          fallback={
            <div className="h-full flex items-center justify-center text-[10px] text-[#5a606b]">
              Загрузка 3D…
            </div>
          }
        >
          <FloorStack3D
            floors={floors}
            activeId={activeFloorId}
            rooms={rooms}
            onSelect={setActiveFloor}
          />
        </Suspense>
      </div>

      <div className="px-3 pb-2">
        <FloorNameEdit
          key={active.id}
          floorId={active.id}
          value={active.name}
          onChange={(name) => updateFloor(active.id, { name })}
        />
      </div>

      <ul className="border-t border-[#23262e]">
        {[...floors].reverse().map((f) => {
          const isActive = f.id === activeFloorId;
          const count = rooms.filter((r) => r.floorId === f.id).length;
          return (
            <li
              key={f.id}
              className={
                "flex items-center gap-2 px-4 py-1.5 text-xs border-b border-[#23262e] last:border-b-0 group " +
                (isActive
                  ? "bg-[#1f3a5f]/40"
                  : "hover:bg-[#161922] cursor-pointer")
              }
              onClick={() => !isActive && setActiveFloor(f.id)}
            >
              <span
                className={
                  "inline-block w-1.5 h-1.5 rounded-full " +
                  (isActive ? "bg-[#7da6ff]" : "bg-[#3a4255]")
                }
              />
              <span className="flex-1 truncate">{f.name}</span>
              <span className="text-[10px] text-[#5a606b] tabular-nums">
                {count}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemove(f.id, f.name);
                }}
                className="text-[#5a606b] hover:text-[#e07070] text-sm leading-none px-1 opacity-0 group-hover:opacity-100 transition-opacity"
                title="Удалить этаж"
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FloorNameEdit({
  floorId,
  value,
  onChange,
}: {
  floorId: string;
  value: string;
  onChange: (name: string) => void;
}) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [floorId, value]);

  const commit = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setDraft(value);
      return;
    }
    if (trimmed !== value) onChange(trimmed);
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
      className="w-full bg-[#0f1115] border border-[#23262e] hover:border-[#3a4255] focus:border-[#3a5a8a] outline-none rounded px-2 py-1 text-xs text-[#e7e9ee] transition-colors"
      placeholder="Имя этажа"
    />
  );
}
