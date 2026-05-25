import { getWarrantyStatus } from "../devices";

export function WarrantyBadge({
  until,
  size = "sm",
}: {
  until: string | null;
  size?: "sm" | "xs";
}) {
  const { status, daysLeft } = getWarrantyStatus(until);
  if (status === "none" || status === "active") return null;

  const cls =
    "inline-flex items-center uppercase tracking-wider rounded border " +
    (size === "xs"
      ? "text-[9px] px-1 py-px"
      : "text-[10px] px-1.5 py-0.5") +
    " " +
    (status === "expired"
      ? "text-[#e07070] bg-[#1c1417] border-[#3a2326]"
      : "text-[#e7c87d] bg-[#2a2317] border-[#5a4a23]");

  return (
    <span className={cls}>
      {status === "expired"
        ? "Гарантия истекла"
        : `Истекает: ${daysLeft} дн.`}
    </span>
  );
}
