import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useStore } from "../store";
import { DEVICE_TYPE_LABEL } from "../devices";
import type { Device } from "../types";
import { DeviceCard } from "./DeviceCard";
import { WarrantyBadge } from "./WarrantyBadge";

const UserScene3D = lazy(() => import("./UserScene3D"));

interface Props {
  userId: string;
  onClose: () => void;
}

export function UserCard({ userId, onClose }: Props) {
  const user = useStore((s) => s.users.find((u) => u.id === userId));
  const ownedDevices = useStore(
    useShallow((s) =>
      s.devices.filter((d) => d.currentUserId === userId),
    ),
  );
  const furniture = useStore((s) => s.furniture);
  const rooms = useStore((s) => s.rooms);
  const floors = useStore((s) => s.floors);
  const updateUser = useStore((s) => s.updateUser);
  const removeUser = useStore((s) => s.removeUser);

  const focusOn = useStore((s) => s.focusOn);
  const setOpenedUserId = useStore((s) => s.setOpenedUserId);

  const [draftName, setDraftName] = useState(user?.name ?? "");
  const [query, setQuery] = useState("");
  const [openDevice, setOpenDevice] = useState<string | null>(null);
  const [highlightDevice, setHighlightDevice] = useState<string | null>(null);

  const handleShowOnPlan = (deviceId: string, furnitureId: string) => {
    focusOn({ kind: "furniture", id: furnitureId });
    useStore.getState().select("device", deviceId);
    setOpenedUserId(null);
  };

  useEffect(() => {
    if (user) setDraftName(user.name);
  }, [user]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (openDevice) setOpenDevice(null);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, openDevice]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ownedDevices;
    return ownedDevices.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.serial.toLowerCase().includes(q) ||
        DEVICE_TYPE_LABEL[d.type].toLowerCase().includes(q),
    );
  }, [ownedDevices, query]);

  if (!user) return null;

  const totalValue = ownedDevices.reduce(
    (sum, d) => sum + (d.price ?? 0),
    0,
  );

  const commitName = () => {
    const trimmed = draftName.trim();
    if (!trimmed) {
      setDraftName(user.name);
      return;
    }
    if (trimmed !== user.name) updateUser(user.id, { name: trimmed });
  };

  const handleDelete = () => {
    if (
      ownedDevices.length > 0 &&
      !window.confirm(
        `Удалить «${user.name}»? У этого пользователя ${ownedDevices.length} устройств — они станут без владельца.`,
      )
    )
      return;
    removeUser(user.id);
    onClose();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="w-full max-w-4xl bg-[#13151b] border border-[#23262e] rounded-lg shadow-2xl flex flex-col max-h-[90vh]">
          <div className="p-4 border-b border-[#23262e] flex items-center gap-3">
            <div className="flex-1 min-w-0 space-y-1">
              <div className="text-[10px] uppercase tracking-wider text-[#5a606b]">
                Пользователь
              </div>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={commitName}
                onKeyDown={(e) => {
                  if (e.key === "Enter")
                    (e.target as HTMLInputElement).blur();
                  if (e.key === "Escape") {
                    e.stopPropagation();
                    setDraftName(user.name);
                    (e.target as HTMLInputElement).blur();
                  }
                }}
                className="w-full bg-transparent border border-transparent hover:border-[#23262e] focus:border-[#3a5a8a] focus:bg-[#0f1115] outline-none rounded px-2 py-1 -mx-2 text-base font-medium text-[#e7e9ee] transition-colors"
              />
            </div>
            <button
              onClick={onClose}
              className="text-[#9aa0aa] hover:text-[#e7e9ee] text-xl leading-none px-1"
              title="Закрыть"
            >
              ×
            </button>
          </div>

          <div className="flex-1 flex min-h-0 max-md:flex-col">
            <div className="w-1/2 max-md:w-full max-md:h-72 border-r max-md:border-r-0 max-md:border-b border-[#23262e] relative">
              <Suspense
                fallback={
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-[#5a606b]">
                    Загрузка 3D…
                  </div>
                }
              >
                <UserScene3D
                  devices={ownedDevices}
                  selectedId={highlightDevice}
                  onSelect={(id) => setOpenDevice(id)}
                />
              </Suspense>
              <div className="absolute top-2 left-2 right-2 flex justify-between text-[10px] text-[#5a606b] pointer-events-none">
                <span>Кликни по устройству — открыть карточку</span>
              </div>
            </div>

            <div className="w-1/2 max-md:w-full flex flex-col min-h-0">
              <div className="p-4 border-b border-[#23262e] grid grid-cols-2 gap-3">
                <Stat
                  label="Устройств"
                  value={ownedDevices.length.toString()}
                />
                <Stat label="Сумма" value={formatPrice(totalValue)} />
              </div>

              <div className="p-3 border-b border-[#23262e]">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Поиск по устройствам…"
                  className="w-full bg-[#0f1115] border border-[#23262e] hover:border-[#3a4255] focus:border-[#3a5a8a] outline-none rounded px-2 py-1.5 text-sm text-[#e7e9ee] placeholder-[#5a606b]"
                />
              </div>

              <div className="flex-1 overflow-y-auto">
                {filtered.length === 0 && (
                  <div className="p-4 text-xs text-[#5a606b]">
                    {ownedDevices.length === 0
                      ? "У пользователя нет техники."
                      : "Ничего не найдено."}
                  </div>
                )}
                <ul className="divide-y divide-[#23262e]">
                  {filtered.map((d) => (
                    <DeviceListRow
                      key={d.id}
                      device={d}
                      furniture={furniture}
                      rooms={rooms}
                      floors={floors}
                      highlighted={highlightDevice === d.id}
                      onHover={(on) =>
                        setHighlightDevice(on ? d.id : null)
                      }
                      onOpen={() => setOpenDevice(d.id)}
                      onShowOnPlan={() =>
                        handleShowOnPlan(d.id, d.furnitureId)
                      }
                    />
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-[#23262e] flex items-center justify-between gap-2">
            <button
              onClick={handleDelete}
              className="text-xs text-[#e07070] hover:text-[#ff8080] border border-[#3a2326] hover:border-[#6b3a3f] bg-[#1c1417] rounded px-3 py-1.5"
            >
              Удалить пользователя
            </button>
            <button
              onClick={onClose}
              className="text-sm text-[#9aa0aa] hover:text-[#e7e9ee] border border-[#23262e] hover:border-[#3a4255] rounded px-3 py-1.5"
            >
              Закрыть
            </button>
          </div>
        </div>
      </div>

      {openDevice && (
        <DeviceCard
          deviceId={openDevice}
          onClose={() => setOpenDevice(null)}
          onEdit={() => setOpenDevice(null)}
        />
      )}
    </>
  );
}

function DeviceListRow({
  device,
  furniture,
  rooms,
  floors,
  highlighted,
  onHover,
  onOpen,
  onShowOnPlan,
}: {
  device: Device;
  furniture: ReturnType<typeof useStore.getState>["furniture"];
  rooms: ReturnType<typeof useStore.getState>["rooms"];
  floors: ReturnType<typeof useStore.getState>["floors"];
  highlighted: boolean;
  onHover: (on: boolean) => void;
  onOpen: () => void;
  onShowOnPlan: () => void;
}) {
  const f = furniture.find((x) => x.id === device.furnitureId);
  const r = f ? rooms.find((x) => x.id === f.roomId) : undefined;
  const fl = r ? floors.find((x) => x.id === r.floorId) : undefined;
  return (
    <li
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={
        "relative group transition-colors " +
        (highlighted ? "bg-[#1f3a5f]/30" : "hover:bg-[#161922]")
      }
    >
      <button
        onClick={onOpen}
        className="w-full text-left px-4 py-3 pr-12"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="font-medium text-sm truncate">{device.name}</div>
          <div className="text-[10px] text-[#5a606b] uppercase shrink-0">
            {DEVICE_TYPE_LABEL[device.type]}
          </div>
        </div>
        <div className="text-xs text-[#9aa0aa] mt-0.5 truncate">
          {device.serial || "—"}
        </div>
        <div className="text-xs text-[#5a606b] mt-0.5 flex items-center gap-2 flex-wrap">
          <span className="truncate">
            {fl?.name ?? "—"} · {r?.name ?? "—"} · {f?.name ?? "—"}
          </span>
          <WarrantyBadge until={device.warrantyUntil} size="xs" />
        </div>
      </button>
      <button
        onClick={onShowOnPlan}
        className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5a606b] hover:text-[#7da6ff] border border-[#23262e] hover:border-[#3a5a8a] rounded px-1.5 py-1 opacity-0 group-hover:opacity-100 transition-opacity"
        title="Показать на плане"
      >
        <RowPinIcon />
      </button>
    </li>
  );
}

function RowPinIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 10c0 7-8 12-8 12s-8-5-8-12a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-[#5a606b]">
        {label}
      </div>
      <div className="text-sm tabular-nums">{value}</div>
    </div>
  );
}

function formatPrice(p: number): string {
  return p.toLocaleString("ru-RU", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
}
