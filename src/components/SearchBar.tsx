import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "../store";
import { DEVICE_TYPE_LABEL } from "../devices";
import { FURNITURE_STYLE } from "../palette";

interface BaseResult {
  key: string;
  primary: string;
  secondary: string;
  badge: string;
}

type Result =
  | (BaseResult & { kind: "device"; deviceId: string; furnitureId: string })
  | (BaseResult & { kind: "user"; userId: string })
  | (BaseResult & { kind: "furniture"; furnitureId: string })
  | (BaseResult & { kind: "room"; roomId: string });

const MAX_PER_KIND = 5;

export function SearchBar() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const devices = useStore((s) => s.devices);
  const users = useStore((s) => s.users);
  const furniture = useStore((s) => s.furniture);
  const rooms = useStore((s) => s.rooms);
  const floors = useStore((s) => s.floors);
  const focusOn = useStore((s) => s.focusOn);
  const setOpenedUserId = useStore((s) => s.setOpenedUserId);
  const select = useStore((s) => s.select);

  const results = useMemo<Result[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const roomById = new Map(rooms.map((r) => [r.id, r]));
    const floorById = new Map(floors.map((f) => [f.id, f]));
    const furnitureById = new Map(furniture.map((f) => [f.id, f]));
    const userById = new Map(users.map((u) => [u.id, u]));

    const locationOfFurniture = (furnId: string) => {
      const f = furnitureById.get(furnId);
      if (!f) return "—";
      const r = roomById.get(f.roomId);
      const fl = r ? floorById.get(r.floorId) : undefined;
      return `${fl?.name ?? "—"} · ${r?.name ?? "—"}`;
    };

    const matches = (...fields: string[]) =>
      fields.some((s) => s.toLowerCase().includes(q));

    const out: Result[] = [];

    // Devices
    let dCount = 0;
    for (const d of devices) {
      if (dCount >= MAX_PER_KIND) break;
      if (
        matches(d.name, d.serial, DEVICE_TYPE_LABEL[d.type])
      ) {
        const owner = d.currentUserId
          ? userById.get(d.currentUserId)?.name ?? "—"
          : "—";
        out.push({
          kind: "device",
          key: `device-${d.id}`,
          deviceId: d.id,
          furnitureId: d.furnitureId,
          primary: d.name,
          secondary: `${DEVICE_TYPE_LABEL[d.type]} · ${
            d.serial || "без серийника"
          } · ${locationOfFurniture(d.furnitureId)} · ${owner}`,
          badge: "Устройство",
        });
        dCount++;
      }
    }

    // Users
    let uCount = 0;
    for (const u of users) {
      if (uCount >= MAX_PER_KIND) break;
      if (matches(u.name)) {
        const ownedCount = devices.filter(
          (x) => x.currentUserId === u.id,
        ).length;
        out.push({
          kind: "user",
          key: `user-${u.id}`,
          userId: u.id,
          primary: u.name,
          secondary: `Устройств: ${ownedCount}`,
          badge: "Пользователь",
        });
        uCount++;
      }
    }

    // Furniture
    let fCount = 0;
    for (const f of furniture) {
      if (fCount >= MAX_PER_KIND) break;
      const label =
        FURNITURE_STYLE[f.type]?.label ?? f.type;
      if (matches(f.name, label)) {
        out.push({
          kind: "furniture",
          key: `furn-${f.id}`,
          furnitureId: f.id,
          primary: f.name,
          secondary: `${label} · ${locationOfFurniture(f.id)}`,
          badge: "Мебель",
        });
        fCount++;
      }
    }

    // Rooms
    let rCount = 0;
    for (const r of rooms) {
      if (rCount >= MAX_PER_KIND) break;
      if (matches(r.name)) {
        const fl = floorById.get(r.floorId);
        out.push({
          kind: "room",
          key: `room-${r.id}`,
          roomId: r.id,
          primary: r.name,
          secondary: fl?.name ?? "—",
          badge: "Комната",
        });
        rCount++;
      }
    }

    return out;
  }, [query, devices, users, furniture, rooms, floors]);

  useEffect(() => {
    setCursor(0);
  }, [results]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, []);

  const choose = (r: Result) => {
    switch (r.kind) {
      case "device":
        focusOn({ kind: "furniture", id: r.furnitureId });
        select("device", r.deviceId);
        break;
      case "furniture":
        focusOn({ kind: "furniture", id: r.furnitureId });
        break;
      case "room":
        focusOn({ kind: "room", id: r.roomId });
        break;
      case "user":
        setOpenedUserId(r.userId);
        break;
    }
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  };

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => Math.min(results.length - 1, c + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(0, c - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const r = results[cursor];
      if (r) choose(r);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => query && setOpen(true)}
        onKeyDown={handleKey}
        placeholder="Поиск: устройство, комната, пользователь…"
        className="w-full bg-[#0f1115] border border-[#23262e] hover:border-[#3a4255] focus:border-[#3a5a8a] outline-none rounded px-3 py-1.5 text-sm text-[#e7e9ee] placeholder-[#5a606b]"
      />

      {open && query.trim() && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-[#13151b] border border-[#23262e] rounded-md shadow-xl z-40 max-h-96 overflow-y-auto">
          {results.length === 0 ? (
            <div className="px-3 py-3 text-xs text-[#5a606b]">
              Ничего не найдено
            </div>
          ) : (
            <ul>
              {results.map((r, i) => (
                <li key={r.key}>
                  <button
                    onMouseDown={(e) => {
                      e.preventDefault();
                      choose(r);
                    }}
                    onMouseEnter={() => setCursor(i)}
                    className={
                      "w-full text-left px-3 py-2 flex items-start gap-3 border-b border-[#23262e] last:border-b-0 transition-colors " +
                      (i === cursor ? "bg-[#1c2230]" : "hover:bg-[#161922]")
                    }
                  >
                    <span className="text-[10px] uppercase tracking-wider text-[#9aa0aa] bg-[#1c2230] border border-[#23262e] rounded px-1.5 py-0.5 shrink-0 mt-0.5">
                      {r.badge}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-[#e7e9ee] truncate">
                        {r.primary}
                      </span>
                      <span className="block text-[11px] text-[#5a606b] truncate">
                        {r.secondary}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
