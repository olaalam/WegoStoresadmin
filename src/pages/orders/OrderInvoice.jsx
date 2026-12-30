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
@page { size: A4 portrait; margin: 12mm; }
@media print {
  body > *:not(.invoice-portal) { display: none !important; }
  .invoice-portal {
    display: block;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    background: #fff;
    color: #000;
  }
  .invoice-portal tr,
  .invoice-portal .keep-together { break-inside: avoid; }
  .invoice-portal thead { display: table-header-group; }
  .invoice-portal main { width: 100% !important; max-width: none !important; }
}
`;

function money(value) {
  const amount = Number(value);
  return `${(Number.isFinite(amount) ? amount : 0).toFixed(2)} EGP`;
}

function attributesText(attributes, isAr) {
  if (!Array.isArray(attributes)) return "";
  return attributes
    .map((attr) => {
      if (typeof attr === "string") return attr;
      const val = typeof attr.value === "object" ? attr.value?.name : attr.value;
      const value = (isAr && attr.value?.nameAr) || val;
      return [(isAr && attr.nameAr) || attr.name, value].filter(Boolean).join(": ");
    })
    .filter(Boolean)
    .join(", ");
}

function ReceiptRow({ label, children, emphasized = false }) {
  if (children === null || children === undefined || children === "" || children === false) {
    return null;
  }

  return (
    <div className="flex items-start justify-between gap-3 py-0.5 flex-wrap">
      <dt className="shrink-0 font-semibold text-neutral-700">{label}</dt>
      <dd
        className={`min-w-0 break-words text-start ${
          emphasized ? "font-bold text-black" : "font-semibold text-neutral-900"
        }`}
      >
        {children}
      </dd>
    </div>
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
  const orderNumber = order.order_number ?? order.id?.slice(0, 8) ?? "—";
  const storeName =
    store?.name ||
    order.store?.name ||
    order.store_name ||
    order.branchName ||
    order.branch?.name ||
    order.branch_name;
  const storeLogo = store?.logo || order.store?.logo;
  const statusLabels = {
    pending: t("Pending"),
    approve: t("Approved"),
    faild: t("Failed"),
    canceled: t("Cancelled"),
    returned: t("Returned"),
    out_for_deliver: t("Out for delivery"),
    delivered: t("Delivered"),
  };
  const statusLabel = statusLabels[order.status] || order.status || "—";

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

  const method = String(paymentMethod || "");
  const isCash = /cash|كاش/i.test(method) && !/vodafone|فودافون/i.test(method);
  const collectOnDelivery =
    order.type !== "pos" &&
    isCash &&
    order.paymentStatus !== "paid" &&
    !["delivered", "canceled", "returned", "faild"].includes(order.status);

  return createPortal(
    <div className="invoice-portal" aria-hidden="true" dir={language === "ar" ? "rtl" : "ltr"}>
      <style>{PRINT_CSS}</style>

      <main
        className="mx-auto w-full max-w-[186mm] bg-white px-2 py-4 font-sans text-[11.5pt] leading-relaxed text-black print:px-0 print:py-0"
        dir={language === "ar" ? "rtl" : "ltr"}
      >
        <header className="keep-together border-t-[3px] border-b border-black pb-4 pt-3 text-center">
          {storeLogo && (
            <img
              src={storeLogo}
              alt=""
              className="mx-auto mb-3 h-16 max-w-32 object-contain"
            />
          )}
          <p className="text-[24pt] font-bold leading-tight">
            {storeName || t("Store")}
          </p>
          {store?.address && <p className="mt-2 text-[10pt]">{store.address}</p>}
          {store?.phone && <p dir="ltr" className="text-[10pt]">{store.phone}</p>}
          {store?.email && <p dir="ltr" className="break-all text-[10pt]">{store.email}</p>}
        </header>

        <section className="border-b border-dashed border-black py-4 text-center">
          <h1 className="text-[20pt] font-bold">{t("Invoice")}</h1>
          <p dir="ltr" className="mt-1 font-mono text-[14pt] font-bold tabular-nums">
            #{orderNumber}
          </p>
        </section>

        <section className="border-b border-dashed border-black py-3 text-[11pt]">
          <dl className="grid grid-cols-2 gap-x-10 gap-y-1">
            <ReceiptRow label={t("Date")} emphasized>
              {dateText || "—"}{timeText ? ` · ${timeText}` : ""}
            </ReceiptRow>
            <ReceiptRow label={t("Status")}>{statusLabel}</ReceiptRow>
            <ReceiptRow label={t("Payment")}>{paymentMethod || "—"}</ReceiptRow>
            <ReceiptRow label={t("Shipping")}>{shippingMethod || "—"}</ReceiptRow>
          </dl>
        </section>

        <section className="keep-together grid grid-cols-2 gap-6 border-b border-dashed border-black py-4 text-[11pt]">
          <div>
            <h2 className="mb-2 text-[12pt] font-bold">{t("Billed to")}</h2>
            <p className="mb-1 font-bold">{customerName}</p>
            <dl>
              <ReceiptRow label={t("Phone")}>
                {customerPhone && <span dir="ltr" className="inline-block text-start">{customerPhone}</span>}
              </ReceiptRow>
              <ReceiptRow label={t("Email")}>
                {customerEmail && <span dir="ltr" className="inline-block text-start">{customerEmail}</span>}
              </ReceiptRow>
            </dl>
          </div>

          <div className="border-s border-dashed border-neutral-500 ps-5">
            <h2 className="mb-2 text-[12pt] font-bold">{t("Deliver to")}</h2>
            {cityZone && <p className="font-bold">{cityZone}</p>}
            {addressLines.length > 0 ? (
              <div className="leading-relaxed">
                {addressLines.map((line, index) => (
                  <p key={`${index}-${line}`}>{line}</p>
                ))}
              </div>
            ) : (
              !cityZone && <p>{t("Not Specified")}</p>
            )}
          </div>
        </section>

        <section className="py-4">
          <h2 className="mb-2 text-center text-[14pt] font-bold">{t("Order Items")}</h2>
          <table className="w-full border-collapse text-[11pt]">
            <colgroup>
              <col className="w-[42%]" />
              <col className="w-[12%]" />
              <col className="w-[23%]" />
              <col className="w-[23%]" />
            </colgroup>
            <thead>
              <tr className="border-y border-black">
                <th className="bg-neutral-100 px-2 py-2.5 text-start font-bold">{t("Item")}</th>
                <th className="bg-neutral-100 px-2 py-2.5 text-center font-bold">{t("Qty")}</th>
                <th className="bg-neutral-100 px-2 py-2.5 text-end font-bold">{t("Unit price")}</th>
                <th className="bg-neutral-100 px-2 py-2.5 text-end font-bold">{t("Total")}</th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-3 text-center">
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
                const attrs = attributesText(product.attributes, language === "ar");

                return (
                  <tr key={product.id || index} className="keep-together border-b border-dotted border-neutral-400 align-top">
                    <td className="px-2 py-2.5 pe-1">
                      <p className="font-semibold">
                        {product.name || product.product?.name || t("Product")}
                      </p>
                      {attrs && <p className="text-[9.5pt] text-black">{attrs}</p>}
                      {Number(product.discount) > 0 && (
                        <p className="text-[9.5pt] text-black">
                          {t("Discount")}: - {money(product.discount)}
                        </p>
                      )}
                      {Number(product.tax) > 0 && (
                        <p className="text-[9.5pt] text-black">
                          {t("Tax")}: {money(product.tax)}
                        </p>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{qty}</td>
                    <td dir="ltr" className="whitespace-nowrap px-2 py-2.5 text-end tabular-nums">
                      {money(product.price)}
                    </td>
                    <td dir="ltr" className="whitespace-nowrap px-2 py-2.5 text-end font-semibold tabular-nums">
                      {money(lineTotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="keep-together border-t border-dashed border-black pt-3 text-[11pt]">
          <dl className="ms-auto w-full max-w-[90mm]">
            <ReceiptRow label={t("Subtotal")}>
              <span dir="ltr" className="inline-block text-end">{money(order.price)}</span>
            </ReceiptRow>
            {discount > 0 && (
              <ReceiptRow label={t("Discount")}>
                <span dir="ltr" className="inline-block text-end">- {money(discount)}</span>
              </ReceiptRow>
            )}
            {tax > 0 && (
              <ReceiptRow label={t("Tax")}>
                <span dir="ltr" className="inline-block text-end">{money(tax)}</span>
              </ReceiptRow>
            )}
            <ReceiptRow label={t("Shipping")}>
              <span dir="ltr" className="inline-block text-end">{money(shipping)}</span>
            </ReceiptRow>
            <div className="mt-2 flex items-baseline justify-between gap-3 border-t-2 border-black pt-2 text-[13pt] font-bold flex-wrap">
              <dt>{t("Total")}</dt>
              <dd dir="ltr" className="text-end tabular-nums">{money(order.final_price)}</dd>
            </div>
            {order.paidAmount != null && (
              <ReceiptRow label={t("Paid Amount")}>{money(order.paidAmount)}</ReceiptRow>
            )}
            {order.dueAmount != null && (
              <ReceiptRow label={t("Due Amount")}>{money(order.dueAmount)}</ReceiptRow>
            )}
            {collectOnDelivery && (
              <div className="mt-2 border-t border-dashed border-black pt-2 text-center">
                <p className="font-bold">{t("Cash to collect on delivery")}: {money(order.dueAmount ?? order.final_price)}</p>
              </div>
            )}
          </dl>
        </section>

        {(order.notes || order.order_notes) && (
          <section className="keep-together mt-3 border-t border-dashed border-black pt-3 text-[11pt]">
            <h2 className="font-bold">{t("Order Notes")}</h2>
            <p className="mt-1">{order.notes || order.order_notes}</p>
          </section>
        )}

        <footer className="mt-5 border-t border-dashed border-black pt-3 text-center text-[11pt]">
          <p className="font-bold">{t("Thank you for your order.")}</p>
          {storeName && <p>{storeName}</p>}
        </footer>
      </main>
    </div>,
    document.body
  );
}