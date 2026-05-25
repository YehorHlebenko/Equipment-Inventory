import { lazy, Suspense, useEffect } from "react";
import { useStore } from "../store";
import { DEVICE_TYPE_LABEL } from "../devices";
import type { Furniture, Movement, User } from "../types";
import { WarrantyBadge } from "./WarrantyBadge";

const Device3D = lazy(() => import("./Device3D"));

interface Props {
  deviceId: string;
  onEdit: () => void;
  onClose: () => void;
}

export function DeviceCard({ deviceId, onEdit, onClose }: Props) {
  const device = useStore((s) => s.devices.find((d) => d.id === deviceId));
  const users = useStore((s) => s.users);
  const furniture = useStore((s) => s.furniture);
  const removeDevice = useStore((s) => s.removeDevice);
  const focusOn = useStore((s) => s.focusOn);
  const setOpenedUserId = useStore((s) => s.setOpenedUserId);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!device) return null;

  const owner = users.find((u) => u.id === device.currentUserId);

  const handleDelete = () => {
    if (!window.confirm(`Удалить устройство «${device.name}»?`)) return;
    removeDevice(device.id);
    onClose();
  };

  const handleShowOnPlan = () => {
    focusOn({ kind: "furniture", id: device.furnitureId });
    setOpenedUserId(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl bg-[#13151b] border border-[#23262e] rounded-lg shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-[#23262e] flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <div className="font-medium text-base truncate">{device.name}</div>
            <div className="text-xs text-[#9aa0aa] uppercase tracking-wider">
              {DEVICE_TYPE_LABEL[device.type]}
            </div>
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
          <div className="w-1/2 max-md:w-full max-md:h-64 border-r max-md:border-r-0 max-md:border-b border-[#23262e] relative">
            <Suspense
              fallback={
                <div className="absolute inset-0 flex items-center justify-center text-xs text-[#5a606b]">
                  Загрузка 3D…
                </div>
              }
            >
              <Device3D type={device.type} />
            </Suspense>
          </div>
          <div className="w-1/2 max-md:w-full overflow-y-auto p-5 space-y-4">
            <InfoRow label="Серийный номер" value={device.serial || "—"} />
            <InfoRow
              label="Владелец"
              value={owner ? owner.name : "Не назначен"}
            />
            <InfoRow
              label="Дата покупки"
              value={formatDate(device.purchaseDate)}
            />
            <InfoRow label="Стоимость" value={formatPrice(device.price)} />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#5a606b] mb-0.5">
                Гарантия до
              </div>
              <div className="text-sm flex items-center gap-2 flex-wrap">
                <span>{formatDate(device.warrantyUntil)}</span>
                <WarrantyBadge until={device.warrantyUntil} />
              </div>
            </div>
            <InfoRow
              label="Перемещений"
              value={device.movements.length.toString()}
            />

            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#5a606b] mb-2">
                История
              </div>
              {device.movements.length === 0 && (
                <div className="text-xs text-[#5a606b]">
                  Изменений ещё не было.
                </div>
              )}
              <ul className="space-y-2">
                {[...device.movements].reverse().map((m) => (
                  <MovementRow
                    key={m.id}
                    movement={m}
                    furniture={furniture}
                    users={users}
                  />
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-[#23262e] flex items-center justify-between gap-2 flex-wrap">
          <button
            onClick={handleDelete}
            className="text-xs text-[#e07070] hover:text-[#ff8080] border border-[#3a2326] hover:border-[#6b3a3f] bg-[#1c1417] rounded px-3 py-1.5"
          >
            Удалить
          </button>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={handleShowOnPlan}
              className="text-sm text-[#9aa0aa] hover:text-[#e7e9ee] border border-[#23262e] hover:border-[#3a4255] rounded px-3 py-1.5 inline-flex items-center gap-1.5"
              title="Перейти к местоположению на плане"
            >
              <PinIcon />
              На плане
            </button>
            <button
              onClick={onClose}
              className="text-sm text-[#9aa0aa] hover:text-[#e7e9ee] border border-[#23262e] hover:border-[#3a4255] rounded px-3 py-1.5"
            >
              Закрыть
            </button>
            <button
              onClick={onEdit}
              className="text-sm text-[#e7e9ee] bg-[#1f3a5f] hover:bg-[#264a7a] border border-[#3a5a8a] rounded px-4 py-1.5"
            >
              Изменить
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MovementRow({
  movement,
  furniture,
  users,
}: {
  movement: Movement;
  furniture: Furniture[];
  users: User[];
}) {
  const lines: string[] = [];
  if (movement.fromFurnitureId !== null || movement.toFurnitureId !== null) {
    const from =
      furniture.find((f) => f.id === movement.fromFurnitureId)?.name ?? "—";
    const to =
      furniture.find((f) => f.id === movement.toFurnitureId)?.name ?? "—";
    lines.push(`Мебель: ${from} → ${to}`);
  }
  if (movement.fromUserId !== null || movement.toUserId !== null) {
    const from =
      users.find((u) => u.id === movement.fromUserId)?.name ?? "—";
    const to = users.find((u) => u.id === movement.toUserId)?.name ?? "—";
    lines.push(`Владелец: ${from} → ${to}`);
  }
  return (
    <li className="rounded border border-[#23262e] bg-[#161922] p-2">
      <div className="text-[10px] tabular-nums text-[#5a606b] mb-1">
        {formatDateTime(movement.at)}
      </div>
      {lines.map((line, i) => (
        <div key={i} className="text-xs">
          {line}
        </div>
      ))}
      {movement.note && (
        <div className="text-[10px] text-[#9aa0aa] mt-1 italic">
          {movement.note}
        </div>
      )}
    </li>
  );
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-[#5a606b] mb-0.5">
        {label}
      </div>
      <div className="text-sm">{value}</div>
    </div>
  );
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("ru-RU");
}

function formatPrice(p: number | null): string {
  if (p === null) return "—";
  return p.toLocaleString("ru-RU", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
}

function PinIcon() {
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
      className="inline-block"
    >
      <path d="M20 10c0 7-8 12-8 12s-8-5-8-12a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}
