import { createPortal } from "react-dom";
import { useI18n } from "@/i18n/I18nProvider";

/**
 * Printable invoice for a single order.
 *
 * - Invisible on screen. It only appears when the user hits Print.
 * - Rendered through a portal into <body>, so print CSS can hide the whole
 *   dashboard (sidebar, header, cards) and print only the invoice.
 *
 * Props
 *   order : data.data.order from GET /sub_admin/orders/:id
 *   store : optional { name, phone, email, address, logo }
 *           (the order response has no store info, pass it from your store profile)
 */

const PRINT_CSS = `
.invoice-portal { display: none; }
@page { size: A4; margin: 14mm; }
@media print {
  body > *:not(.invoice-portal) { display: none !important; }
  .invoice-portal {
    display: block;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    background: #fff;
    color: #111;
  }
  .invoice-portal tr, .invoice-portal .keep-together { break-inside: avoid; }
}
`;

function money(value) {
  const amount = Number(value);
  return `${(Number.isFinite(amount) ? amount : 0).toFixed(2)} EGP`;
}

function attributesText(attributes) {
  if (!Array.isArray(attributes)) return "";
  return attributes
    .map((attr) => {
      if (typeof attr === "string") return attr;
      const val = typeof attr.value === "object" ? attr.value?.name : attr.value;
      return [attr.name, val].filter(Boolean).join(": ");
    })
    .filter(Boolean)
    .join(", ");
}

function InfoLine({ label, children }) {
  if (!children) return null;
  return (
    <p className="leading-relaxed">
      <span className="text-zinc-500">{label}: </span>
      <span className="font-medium text-zinc-900">{children}</span>
    </p>
  );
}

export default function OrderInvoice({ order, store }) {
  const { t, language } = useI18n();

  if (!order || typeof document === "undefined") return null;

  const products = Array.isArray(order.products) ? order.products : [];
  const address = order.address;

  const rawDate = order.createdAt || order.created_at;
  const date = rawDate ? new Date(rawDate) : null;
  const validDate = date && !Number.isNaN(date.getTime());
  const dateText = validDate
    ? date.toLocaleDateString(language, {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;
  const timeText = validDate
    ? date.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" })
    : null;

  const paymentMethod =
    order.payment_method_details?.name || order.payment_method;
  const shippingMethod = order.shipping || order.shiping;
  const customerName = order.customer_name || order.customer?.name || t("Guest");
  const customerPhone = order.customer_phone || order.customer?.phone;
  const customerEmail = order.customer_email || order.customer?.email;

  const cityZone = [address?.city?.name, address?.zone?.name]
    .filter(Boolean)
    .join(" / ");
  const addressLines = [
    address?.address,
    address?.street ? `${t("Street")}: ${address.street}` : null,
    address?.building_num ? `${t("Building")} ${address.building_num}` : null,
    address?.floor ? `${t("Floor")} ${address.floor}` : null,
    address?.additional_data,
  ].filter(Boolean);

  const discount = Number(order.discount || 0);
  const tax = Number(order.tax || 0);
  const shipping = Number(order.shiping_price ?? order.shipping_price ?? 0);

  // Only show the Discount / Tax columns when at least one line uses them.
  const showLineDiscount = products.some((p) => Number(p.discount) > 0);
  const showLineTax = products.some((p) => Number(p.tax) > 0);

  const isCash = String(order.payment_method).toLowerCase() === "cash";
  const collectOnDelivery = isCash && order.status !== "delivered";

  return createPortal(
    <div className="invoice-portal" aria-hidden="true">
      <style>{PRINT_CSS}</style>

      <div className="mx-auto w-full max-w-[780px] text-[12px] text-zinc-900">
        {/* Header: who issues it, and what this document is */}
        <header className="flex items-start justify-between gap-8 border-b-2 border-zinc-900 pb-6">
          <div className="min-w-0">
            {store?.logo && (
              <img
                src={store.logo}
                alt=""
                className="mb-3 h-12 w-auto object-contain"
              />
            )}
            {store?.name && (
              <p className="text-lg font-bold leading-tight">{store.name}</p>
            )}
            <div className="mt-1 space-y-0.5 text-zinc-600">
              {store?.address && <p>{store.address}</p>}
              {store?.phone && <p>{store.phone}</p>}
              {store?.email && <p>{store.email}</p>}
            </div>
          </div>

          <div className="shrink-0 text-end">
            <h1 className="text-3xl font-extrabold tracking-tight">
              {t("Invoice")}
            </h1>
            <p className="mt-1 font-mono text-sm font-semibold tabular-nums">
              #{order.order_number ?? order.id?.slice(0, 8)}
            </p>
          </div>
        </header>

        {/* Order facts */}
        <section className="grid grid-cols-4 gap-4 border-b border-zinc-300 py-4">
          <div>
            <p className="text-zinc-500">{t("Date")}</p>
            <p className="font-semibold">{dateText || "—"}</p>
            {timeText && <p className="text-zinc-600">{timeText}</p>}
          </div>
          <div>
            <p className="text-zinc-500">{t("Payment")}</p>
            <p className="font-semibold capitalize">{paymentMethod || "—"}</p>
          </div>
          <div>
            <p className="text-zinc-500">{t("Shipping")}</p>
            <p className="font-semibold capitalize">{shippingMethod || "—"}</p>
          </div>
          <div>
            <p className="text-zinc-500">{t("Status")}</p>
            <p className="font-semibold capitalize">{order.status || "—"}</p>
          </div>
        </section>

        {/* Customer and delivery address */}
        <section className="keep-together grid grid-cols-2 gap-8 py-5">
          <div className="space-y-0.5">
            <h2 className="mb-1.5 text-sm font-bold">{t("Billed to")}</h2>
            <p className="text-sm font-semibold">{customerName}</p>
            {customerPhone && (
              <p dir="ltr" className="text-start text-zinc-700">
                {customerPhone}
              </p>
            )}
            {customerEmail && <p className="text-zinc-700">{customerEmail}</p>}
          </div>

          <div className="space-y-0.5">
            <h2 className="mb-1.5 text-sm font-bold">{t("Deliver to")}</h2>
            {cityZone && <p className="text-sm font-semibold">{cityZone}</p>}
            {addressLines.map((line, i) => (
              <p key={i} className="text-zinc-700">
                {line}
              </p>
            ))}
            {!cityZone && addressLines.length === 0 && (
              <p className="text-zinc-500">{t("Not Specified")}</p>
            )}
          </div>
        </section>

        {/* Items */}
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-y border-zinc-900 bg-zinc-100 text-zinc-700">
              <th className="w-8 px-2 py-2 text-start font-semibold">#</th>
              <th className="px-2 py-2 text-start font-semibold">
                {t("Item")}
              </th>
              <th className="px-2 py-2 text-end font-semibold">{t("Qty")}</th>
              <th className="px-2 py-2 text-end font-semibold">
                {t("Unit price")}
              </th>
              {showLineDiscount && (
                <th className="px-2 py-2 text-end font-semibold">
                  {t("Discount")}
                </th>
              )}
              {showLineTax && (
                <th className="px-2 py-2 text-end font-semibold">{t("Tax")}</th>
              )}
              <th className="px-2 py-2 text-end font-semibold">{t("Total")}</th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 && (
              <tr>
                <td colSpan={7} className="px-2 py-6 text-center text-zinc-500">
                  {t("No items in this order.")}
                </td>
              </tr>
            )}
            {products.map((product, index) => {
              const qty = product.quantity ?? product.qty ?? 0;
              const lineTotal =
                product.final_price ??
                product.total ??
                Number(product.price || 0) * Number(qty);
              const attrs = attributesText(product.attributes);

              return (
                <tr
                  key={product.id || index}
                  className="border-b border-zinc-200 align-top"
                >
                  <td className="px-2 py-2.5 text-zinc-500 tabular-nums">
                    {index + 1}
                  </td>
                  <td className="px-2 py-2.5">
                    <p className="font-semibold">
                      {product.name || product.product?.name || t("Product")}
                    </p>
                    {attrs && <p className="mt-0.5 text-zinc-500">{attrs}</p>}
                  </td>
                  <td className="px-2 py-2.5 text-end tabular-nums">{qty}</td>
                  <td className="px-2 py-2.5 text-end tabular-nums">
                    {money(product.price)}
                  </td>
                  {showLineDiscount && (
                    <td className="px-2 py-2.5 text-end tabular-nums">
                      {Number(product.discount) > 0
                        ? `- ${money(product.discount)}`
                        : "—"}
                    </td>
                  )}
                  {showLineTax && (
                    <td className="px-2 py-2.5 text-end tabular-nums">
                      {money(product.tax)}
                    </td>
                  )}
                  <td className="px-2 py-2.5 text-end font-semibold tabular-nums">
                    {money(lineTotal)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Totals */}
        <section className="keep-together mt-5 flex justify-end">
          <dl className="w-72 space-y-1.5">
            <div className="flex justify-between">
              <dt className="text-zinc-600">{t("Subtotal")}</dt>
              <dd className="tabular-nums">{money(order.price)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-zinc-600">{t("Discount")}</dt>
                <dd className="tabular-nums">- {money(discount)}</dd>
              </div>
            )}
            {tax > 0 && (
              <div className="flex justify-between">
                <dt className="text-zinc-600">{t("Tax")}</dt>
                <dd className="tabular-nums">{money(tax)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-zinc-600">{t("Shipping")}</dt>
              <dd className="tabular-nums">{money(shipping)}</dd>
            </div>

            <div className="!mt-3 flex items-baseline justify-between border-t-2 border-zinc-900 pt-3">
              <dt className="text-sm font-bold">{t("Total")}</dt>
              <dd className="text-2xl font-extrabold tabular-nums">
                {money(order.final_price)}
              </dd>
            </div>

            {collectOnDelivery && (
              <p className="pt-1 text-end font-semibold">
                {t("Cash to collect on delivery")}
              </p>
            )}
          </dl>
        </section>

        {/* Optional notes + footer */}
        {(order.notes || order.order_notes) && (
          <section className="keep-together mt-6 border-t border-zinc-300 pt-4">
            <h2 className="mb-1 text-sm font-bold">{t("Order Notes")}</h2>
            <p className="text-zinc-700">{order.notes || order.order_notes}</p>
          </section>
        )}

        <footer className="mt-10 border-t border-zinc-300 pt-4 text-center text-zinc-500">
          {t("Thank you for your order.")}
        </footer>
      </div>
    </div>,
    document.body
  );
}