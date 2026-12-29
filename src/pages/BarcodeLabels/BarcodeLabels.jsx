import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import JsBarcode from "jsbarcode";
import { Printer, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

// A4 sheets in mm. Common label stock: do a test print on your own paper.
const SHEETS = {
  a4_40: { w: 52.5, h: 29.7, cols: 4, rows: 10, top: 0, left: 0, gap: 0 },
  a4_65: { w: 38.1, h: 21.2, cols: 5, rows: 13, top: 10.7, left: 4.75, gap: 2.5 },
};

function layoutOf(id) {
  if (SHEETS[id]) return SHEETS[id];
  const [w, h] = String(id).split("x").map(Number);
  return { w, h };
}

function Barcode({ value }) {
  const ref = useRef(null);
  useEffect(() => {
    JsBarcode(ref.current, value, { format: "CODE128", displayValue: false, margin: 0, valid: () => {} });
    ref.current.setAttribute("preserveAspectRatio", "none");
  }, [value]);
  return <svg ref={ref} role="img" aria-label={value} style={{ width: "100%", flex: 1, minHeight: 0 }} />;
}

function Label({ item, size, showPrice }) {
  const text = { fontSize: `${Math.min(3.2, size.h * 0.12)}mm`, lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", maxWidth: "100%" };
  return (
    <div dir="auto" style={{ width: `${size.w}mm`, height: `${size.h}mm`, padding: "1mm 2mm", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", overflow: "hidden", background: "#fff", color: "#000" }}>
      <div style={{ ...text, fontWeight: 700 }}>{item.name}</div>
      <Barcode value={item.code} />
      <div dir="ltr" style={text}>{item.code}{showPrice && ` | ${Number(item.price).toFixed(2)} EGP`}</div>
    </div>
  );
}

function PrintSheet({ labels, size, showPrice }) {
  const sheet = Boolean(size.cols);
  const perPage = sheet ? size.cols * size.rows : 1;
  const pages = [];
  for (let i = 0; i < labels.length; i += perPage) pages.push(labels.slice(i, i + perPage));
  const css = `
    .barcode-portal { display: none; }
    @media print {
      @page { size: ${sheet ? "A4" : `${size.w}mm ${size.h}mm`}; margin: 0; }
      body { margin: 0; }
      body > *:not(.barcode-portal) { display: none !important; }
      .barcode-portal { display: block; }
      .barcode-page + .barcode-page { break-before: page; }
    }`;

  return createPortal(
    <div className="barcode-portal" dir="ltr">
      <style>{css}</style>
      {pages.map((page, p) => (
        <div
          key={p}
          className="barcode-page"
          style={sheet ? { display: "grid", gridTemplateColumns: `repeat(${size.cols}, ${size.w}mm)`, gridAutoRows: `${size.h}mm`, columnGap: `${size.gap}mm`, padding: `${size.top}mm 0 0 ${size.left}mm` } : undefined}
        >
          {page.map((item, i) => <Label key={i} item={item} size={size} showPrice={showPrice} />)}
        </div>
      ))}
    </div>,
    document.body
  );
}

function Step({ number, title, children }) {
  return (
    <section className="space-y-3 rounded-xl border bg-card p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-base font-bold">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">{number}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function BarcodeLabels() {
  const { language, t } = useI18n();
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [sizeId, setSizeId] = useState("50x30");
  const [showPrice, setShowPrice] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  const productsQuery = useGet({
    key: ["barcode-products", search, language],
    url: "/sub_admin/barcodes/products",
    params: { lang: language, ...(search && { search }) },
  });
  const sizesQuery = useGet({ key: ["barcode-sizes"], url: "/sub_admin/barcodes/label-sizes" });

  const body = productsQuery.data?.data ?? productsQuery.data;
  const products = Array.isArray(body) ? body : [];
  const sizes = sizesQuery.data?.data?.labelSizes || sizesQuery.data?.labelSizes || [];
  const size = layoutOf(sizeId);

  const options = products.flatMap((p) =>
    p.productValues?.length
      ? p.productValues.map((v) => ({ key: `${p.id}:${v.id}`, name: `${p.name} - ${v.name}`, code: v.code, price: v.price }))
      : [{ key: p.id, name: p.name, code: p.code, price: p.price }]
  );
  const printable = (code) => /^[\x20-\x7e]+$/.test(code || "");

  const add = (option) =>
    setItems((list) => (list.some((i) => i.key === option.key) ? list : [...list, { ...option, qty: 1 }]));
  const setQty = (key, qty) =>
    setItems((list) => list.map((i) => (i.key === key ? { ...i, qty } : i)));

  const labels = items.flatMap((i) => Array(Math.min(500, Math.max(0, Math.floor(Number(i.qty)) || 0))).fill(i));

  const status = (query, empty) =>
    query.isLoading ? t("Loading...") : query.isError ? t("Could not load. Please try again.") : empty;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold">{t("Barcode labels")}</h1>
        <p className="text-sm text-muted-foreground">{t("Choose products, pick a label size, then print.")}</p>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Step number={1} title={t("Add products")}>
          <label className="relative block">
            <span className="sr-only">{t("Search by name or code")}</span>
            <Search className="pointer-events-none absolute start-3 top-3.5 h-4 w-4 text-muted-foreground" />
            <Input className="h-11 ps-9" placeholder={t("Search by name or code")} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <ul className="max-h-96 divide-y overflow-y-auto" aria-live="polite">
            {options.map((o) => {
              const added = items.some((i) => i.key === o.key);
              return (
                <li key={o.key} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{o.name}</p>
                    <p className="text-xs text-muted-foreground">{printable(o.code) ? o.code : t("No valid barcode code")}</p>
                  </div>
                  <Button variant="outline" disabled={added || !printable(o.code)} onClick={() => add(o)} aria-label={`${t("Add")} ${o.name}`}>
                    {t(added ? "Added" : "Add")}
                  </Button>
                </li>
              );
            })}
          </ul>
          {!options.length && <p role="status" className="py-4 text-center text-sm text-muted-foreground">{status(productsQuery, t("No products found."))}</p>}
          {productsQuery.isError && <Button variant="outline" onClick={() => productsQuery.refetch()}>{t("Try again")}</Button>}
        </Step>

        <div className="space-y-5">
          <Step number={2} title={t("Label size and quantity")}>
            <label className="grid gap-1 text-sm font-medium">
              {t("Label size")}
              <select className="h-11 rounded-md border border-input bg-background px-3" value={sizeId} onChange={(e) => setSizeId(e.target.value)}>
                {!sizes.some((s) => s.id === sizeId) && <option value={sizeId}>{sizeId}</option>}
                {sizes.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}{s.recommended ? ` ★ ${t("Recommended")}` : ""}</option>
                ))}
              </select>
            </label>
            {sizesQuery.isError && <Button variant="outline" onClick={() => sizesQuery.refetch()}>{t("Reload sizes")}</Button>}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4" checked={showPrice} onChange={(e) => setShowPrice(e.target.checked)} />
              {t("Show price on label")}
            </label>
            {!items.length && <p className="text-sm text-muted-foreground">{t("Added products appear here.")}</p>}
            {items.map((item) => (
              <div key={item.key} className="flex items-center gap-2">
                <span className="min-w-0 flex-1 text-sm">{item.name}</span>
                <Input type="number" min="1" max="500" className="h-11 w-20" aria-label={`${t("Quantity")}: ${item.name}`} value={item.qty} onChange={(e) => setQty(item.key, e.target.value)} />
                <Button variant="ghost" size="icon" aria-label={`${t("Remove")} ${item.name}`} onClick={() => setItems((list) => list.filter((i) => i.key !== item.key))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </Step>

          <Step number={3} title={t("Preview and print")}>
            {items[0] && (
              <div className="overflow-auto rounded-lg bg-muted p-4" dir="ltr">
                <div className="mx-auto w-fit shadow">
                  <Label item={items[0]} size={size} showPrice={showPrice} />
                </div>
              </div>
            )}
            <Button className="h-12 w-full gap-2 text-base" disabled={!labels.length} onClick={() => window.print()}>
              <Printer className="h-5 w-5" />
              {t("Print {count} labels", { count: labels.length })}
            </Button>
          </Step>
        </div>
      </div>

      {labels.length > 0 && <PrintSheet labels={labels} size={size} showPrice={showPrice} />}
    </div>
  );
}