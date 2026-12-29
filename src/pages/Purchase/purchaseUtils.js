export const API_URL = "/sub_admin/purchases";
export const PAYMENT_TYPES = { full: "Full", partial: "Partial", later: "Later" };
export const STATUS_STYLES = {
  full: "bg-emerald-500/10 text-emerald-600",
  partial: "bg-red-500/10 text-red-600",
  later: "bg-amber-500/10 text-amber-600",
};

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const money = (n) =>
  Number(n ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const paidOf = (p) =>
  round2((p.payments ?? []).reduce((sum, x) => sum + Number(x.amount), 0));
export const dateOnly = (value) => (value ? String(value).slice(0, 10) : "");
export const today = () => new Date().toLocaleDateString("en-CA");

export const lineQty = (l) =>
  l.hasSerial ? l.serials.length : Number(l.quantity);
export const netCost = (l) =>
  Number(l.cost) - Number(l.discount) + Number(l.tax);

export function getTotals(lines, taxRate, discount, shipping) {
  const itemsTotal = lines.reduce((s, l) => s + netCost(l) * lineQty(l), 0);
  const taxAmount =
    taxRate === "" ? 0 : ((itemsTotal - Number(discount)) * Number(taxRate)) / 100;
  return {
    itemsTotal: round2(itemsTotal),
    taxAmount: round2(taxAmount),
    grandTotal: round2(
      itemsTotal - Number(discount) + taxAmount + Number(shipping)
    ),
  };
}

export function lineError(l) {
  if (l.hasSerial && !l.serials.length) return "Add at least one serial";
  if (!(lineQty(l) > 0)) return "Quantity must be greater than 0";
  if (l.cost === "" || Number(l.cost) < 0) return "Enter a unit cost";
  if (Number(l.discount) < 0 || Number(l.discount) > Number(l.cost))
    return "Discount must be between 0 and the cost";
  if (Number(l.tax) < 0) return "Tax must be 0 or more";
  return "";
}