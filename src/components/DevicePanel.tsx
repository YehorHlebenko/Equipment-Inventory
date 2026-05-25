import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { selectDevicesOnFurniture, useStore } from "../store";
import type { Device, Furniture } from "../types";
import { DEVICE_TYPE_LABEL } from "../devices";
import { DRAG_MIME_DEVICE } from "../palette";
import { DeviceCard } from "./DeviceCard";
import { DeviceForm } from "./DeviceForm";
import { WarrantyBadge } from "./WarrantyBadge";

type Modal =
  | { mode: "create" }
  | { mode: "view"; deviceId: string }
  | { mode: "edit"; deviceId: string }
  | null;

export function DevicePanel() {
  const selection = useStore((s) => s.selection);
  const furniture = useStore((s) => s.furniture);
  const devices = useStore((s) => s.devices);
  const clearSelection = useStore((s) => s.clearSelection);

  const focused = resolveFurniture(selection, furniture, devices);
  const devicesHere = useStore(
    useShallow((s) =>
      focused ? selectDevicesOnFurniture(focused.id)(s) : [],
    ),
  );

  const [modal, setModal] = useState<Modal>(null);

  if (!focused) return null;

  return (
    <>
      <aside className="w-80 border-l border-[#23262e] bg-[#0f1115] flex flex-col">
        <div className="p-4 border-b border-[#23262e] flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-[#5a606b]">
              Мебель
            </div>
            <div className="font-medium truncate">{focused.name}</div>
            <div className="text-xs text-[#9aa0aa]">
              Техника: {devicesHere.length}
            </div>
          </div>
          <button
            onClick={clearSelection}
            className="text-[#9aa0aa] hover:text-[#e7e9ee] text-lg leading-none px-1"
            title="Закрыть"
          >
            ×
          </button>
        </div>

        <div className="p-3 border-b border-[#23262e]">
          <button
            onClick={() => setModal({ mode: "create" })}
            className="w-full text-sm text-[#e7e9ee] bg-[#1f3a5f]/60 hover:bg-[#1f3a5f] border border-[#3a5a8a] rounded px-3 py-2 transition-colors"
          >
            + Добавить технику
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {devicesHere.length === 0 && (
            <div className="p-4 text-xs text-[#5a606b]">
              На этой мебели пока ничего нет.
            </div>
          )}
          <ul className="divide-y divide-[#23262e]">
            {devicesHere.map((d) => (
              <DeviceRow
                key={d.id}
                device={d}
                onClick={() => setModal({ mode: "view", deviceId: d.id })}
              />
            ))}
          </ul>
        </div>
      </aside>

      {modal?.mode === "create" && (
        <DeviceForm
          mode="create"
          furnitureId={focused.id}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.mode === "view" && (
        <DeviceCard
          deviceId={modal.deviceId}
          onClose={() => setModal(null)}
          onEdit={() =>
            setModal({ mode: "edit", deviceId: modal.deviceId })
          }
        />
      )}
      {modal?.mode === "edit" && (
        <DeviceForm
          mode="edit"
          furnitureId={focused.id}
          deviceId={modal.deviceId}
          onClose={() => {
            const stillExists = useStore
              .getState()
              .devices.some((d) => d.id === modal.deviceId);
            setModal(
              stillExists
                ? { mode: "view", deviceId: modal.deviceId }
                : null,
            );
          }}
        />
      )}
    </>
  );
}

function DeviceRow({
  device,
  onClick,
}: {
  device: Device;
  onClick: () => void;
}) {
  const users = useStore((s) => s.users);
  const setDraggingDeviceId = useStore((s) => s.setDraggingDeviceId);
  const owner = users.find((u) => u.id === device.currentUserId);
  return (
    <li>
      <button
        draggable
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData(DRAG_MIME_DEVICE, device.id);
          setDraggingDeviceId(device.id);
        }}
        onDragEnd={() => setDraggingDeviceId(null)}
        onClick={onClick}
        className="w-full text-left px-4 py-3 hover:bg-[#161922] transition-colors cursor-grab active:cursor-grabbing"
        title="Кликни — открыть; перетащи на мебель на плане — переместить"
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
          <span>{owner ? `Владелец: ${owner.name}` : "Без владельца"}</span>
          <WarrantyBadge until={device.warrantyUntil} size="xs" />
        </div>
      </button>
    </li>
  );
}

function resolveFurniture(
  selection: { kind: string | null; id: string | null },
  furniture: Furniture[],
  devices: Device[],
): Furniture | null {
  if (selection.kind === "furniture" && selection.id)
    return furniture.find((f) => f.id === selection.id) ?? null;
  if (selection.kind === "device" && selection.id) {
    const d = devices.find((x) => x.id === selection.id);
    if (!d) return null;
    return furniture.find((f) => f.id === d.furnitureId) ?? null;
  }
  return null;
}
