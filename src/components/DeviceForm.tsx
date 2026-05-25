import { useEffect, useState } from "react";
import { useStore } from "../store";
import type { DeviceType } from "../types";
import { DEVICE_TYPES, DEVICE_TYPE_LABEL } from "../devices";

interface Props {
  mode: "create" | "edit";
  furnitureId: string;
  deviceId?: string;
  onClose: () => void;
}

interface FormState {
  name: string;
  type: DeviceType;
  serial: string;
  currentUserId: string | "";
  purchaseDate: string;
  price: string;
  warrantyUntil: string;
}

const empty: FormState = {
  name: "",
  type: "laptop",
  serial: "",
  currentUserId: "",
  purchaseDate: "",
  price: "",
  warrantyUntil: "",
};

export function DeviceForm({ mode, furnitureId, deviceId, onClose }: Props) {
  const addDevice = useStore((s) => s.addDevice);
  const updateDevice = useStore((s) => s.updateDevice);
  const removeDevice = useStore((s) => s.removeDevice);
  const addUser = useStore((s) => s.addUser);
  const users = useStore((s) => s.users);
  const device = useStore((s) =>
    deviceId ? s.devices.find((d) => d.id === deviceId) : undefined,
  );

  const [form, setForm] = useState<FormState>(empty);

  useEffect(() => {
    if (mode === "edit" && device) {
      setForm({
        name: device.name,
        type: device.type,
        serial: device.serial,
        currentUserId: device.currentUserId ?? "",
        purchaseDate: device.purchaseDate ?? "",
        price: device.price?.toString() ?? "",
        warrantyUntil: device.warrantyUntil ?? "",
      });
    } else {
      setForm(empty);
    }
  }, [mode, device]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleAddUser = () => {
    const name = window.prompt("Имя пользователя:");
    if (!name) return;
    const id = addUser(name.trim());
    update("currentUserId", id);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) return;
    const payload = {
      name: trimmedName,
      type: form.type,
      serial: form.serial.trim(),
      currentUserId: form.currentUserId || null,
      purchaseDate: form.purchaseDate || null,
      price: form.price === "" ? null : Number(form.price),
      warrantyUntil: form.warrantyUntil || null,
    };
    if (mode === "create") {
      addDevice({ furnitureId, ...payload });
    } else if (device) {
      updateDevice(device.id, payload);
    }
    onClose();
  };

  const handleDelete = () => {
    if (!device) return;
    if (!window.confirm(`Удалить устройство «${device.name}»?`)) return;
    removeDevice(device.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#13151b] border border-[#23262e] rounded-lg shadow-2xl"
      >
        <div className="p-4 border-b border-[#23262e] flex items-center justify-between">
          <div className="font-medium">
            {mode === "create" ? "Новая техника" : "Редактирование"}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9aa0aa] hover:text-[#e7e9ee] text-lg leading-none px-1"
          >
            ×
          </button>
        </div>

        <div className="p-4 space-y-3">
          <Field label="Название">
            <input
              type="text"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              autoFocus
              required
              className={inputCls}
              placeholder="MacBook Pro 14"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Тип">
              <select
                value={form.type}
                onChange={(e) =>
                  update("type", e.target.value as DeviceType)
                }
                className={inputCls}
              >
                {DEVICE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {DEVICE_TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Серийник">
              <input
                type="text"
                value={form.serial}
                onChange={(e) => update("serial", e.target.value)}
                className={inputCls}
                placeholder="C02XK..."
              />
            </Field>
          </div>

          <Field label="Владелец">
            <div className="flex gap-2">
              <select
                value={form.currentUserId}
                onChange={(e) => update("currentUserId", e.target.value)}
                className={inputCls + " flex-1"}
              >
                <option value="">Не назначен</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddUser}
                className="text-sm text-[#9aa0aa] hover:text-[#e7e9ee] border border-[#23262e] hover:border-[#3a4255] rounded px-3"
                title="Добавить пользователя"
              >
                +
              </button>
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Дата покупки">
              <input
                type="date"
                value={form.purchaseDate}
                onChange={(e) => update("purchaseDate", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Гарантия до">
              <input
                type="date"
                value={form.warrantyUntil}
                onChange={(e) => update("warrantyUntil", e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>

          <Field label="Стоимость">
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.price}
              onChange={(e) => update("price", e.target.value)}
              className={inputCls}
              placeholder="0"
            />
          </Field>
        </div>

        <div className="p-4 border-t border-[#23262e] flex items-center justify-between gap-2">
          {mode === "edit" ? (
            <button
              type="button"
              onClick={handleDelete}
              className="text-xs text-[#e07070] hover:text-[#ff8080] border border-[#3a2326] hover:border-[#6b3a3f] bg-[#1c1417] rounded px-3 py-1.5"
            >
              Удалить
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-[#9aa0aa] hover:text-[#e7e9ee] border border-[#23262e] hover:border-[#3a4255] rounded px-3 py-1.5"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="text-sm text-[#e7e9ee] bg-[#1f3a5f] hover:bg-[#264a7a] border border-[#3a5a8a] rounded px-4 py-1.5"
            >
              Сохранить
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

const inputCls =
  "w-full bg-[#0f1115] border border-[#23262e] focus:border-[#3a5a8a] outline-none rounded px-2 py-1.5 text-sm text-[#e7e9ee] placeholder-[#5a606b]";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="text-[11px] uppercase tracking-wider text-[#9aa0aa] mb-1">
        {label}
      </div>
      {children}
    </label>
  );
}
