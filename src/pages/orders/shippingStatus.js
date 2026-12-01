export const BOOSTA_SHIPPING_STATUSES = [
  { value: "pickup_requested", label: "Pickup requested" },
  { value: "picked_up", label: "Picked up" },
  { value: "in_transit", label: "In transit" },
  { value: "out_for_delivery", label: "Out for delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "awaiting_action", label: "Awaiting action" },
  { value: "unsuccessful", label: "Unsuccessful" },
  { value: "returned", label: "Returned" },
  { value: "cancelled", label: "Cancelled" },
  { value: "exception", label: "Exception" },
];

export function isBoostaShippingOrder(order) {
  const shippingMethod = String(order?.shipping || order?.shiping || "")
    .trim()
    .toLowerCase();
  return (
    shippingMethod === "bosta" ||
    shippingMethod === "boosta" ||
    Boolean(order?.shiping_status)
  );
}
