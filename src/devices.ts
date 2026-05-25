import type { DeviceType } from "./types";

export const DEVICE_TYPES: DeviceType[] = [
  "laptop",
  "monitor",
  "phone",
  "tablet",
  "printer",
  "other",
];

export const DEVICE_TYPE_LABEL: Record<DeviceType, string> = {
  laptop: "Ноутбук",
  monitor: "Монитор",
  phone: "Телефон",
  tablet: "Планшет",
  printer: "Принтер",
  other: "Другое",
};

export const WARRANTY_WARN_DAYS = 30;

export type WarrantyStatus = "none" | "active" | "expiring" | "expired";

export interface WarrantyInfo {
  status: WarrantyStatus;
  daysLeft: number | null;
}

export function getWarrantyStatus(
  warrantyUntil: string | null,
  now: Date = new Date(),
): WarrantyInfo {
  if (!warrantyUntil) return { status: "none", daysLeft: null };
  const expiry = new Date(warrantyUntil);
  if (Number.isNaN(expiry.getTime()))
    return { status: "none", daysLeft: null };
  const msPerDay = 1000 * 60 * 60 * 24;
  const days = Math.ceil(
    (expiry.getTime() - now.getTime()) / msPerDay,
  );
  if (days < 0) return { status: "expired", daysLeft: days };
  if (days <= WARRANTY_WARN_DAYS)
    return { status: "expiring", daysLeft: days };
  return { status: "active", daysLeft: days };
}
