import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Plus, Save, Search, Trash2 } from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";
import { TYPES, serialText, useLocations } from "../Transfer/transferUtils";
import PurchaseLine from "./PurchaseLine";
import { API_URL, PAYMENT_TYPES, dateOnly, getTotals, lineError, lineQty, money, round2, today } from "./purchaseUtils";

const SELECT = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";
const CARD = "space-y-4 rounded-2xl border bg-card p-5 shadow-sm";
const newKey = () => `${Date.now()}-${Math.random()}`;

function toState(record) {
  return {
    locationType: record?.branchId ? "branch" : "warehouse",
    locationId: record?.warehouseId ?? record?.branchId ?? "",
    supplierId: record?.supplierId ?? "",
    paymentType: record?.paymentType ?? "full",
    generalTaxRate: record?.generalTaxRate ?? "",
    generalDiscount: record?.generalDiscount ?? 0,
    shippingCost: record?.shippingCost ?? 0,
    note: record?.note ?? "",
    payments: (record?.payments ?? []).map((p) => ({
      key: newKey(),
      financialAccountId: p.financialAccountId,
      amount: p.amount,
      date: dateOnly(p.date),
    })),
    lines: (record?.lines ?? []).map((l) => ({
      key: newKey(),
      productId: l.productId,
      productValueId: l.productValueId ?? null,
      name: l.productName ?? l.name,
      attributes: l.attributes ?? [],
      hasSerial: l.hasSerial ?? l.serials?.length > 0,
      serials: (l.serials ?? []).map(serialText),
      quantity: l.quantity,
      cost: l.cost,
      discount: l.discount,
      tax: l.tax,
      expiryDate: dateOnly(l.expiryDate),
    })),
  };
}

function ProductSearch({ onAdd }) {
  const { t, isRTL } = useI18n();
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 400);
    return () => clearTimeout(timer);
  }, [input]);

  const { data, isFetching } = useGet({
    key: ["purchase-products", search],
    url: `${API_URL}/products`,
    params: { search },
    enabled: Boolean(search),
  });
  const products = Array.isArray(data?.data) ? data.data : (data?.data?.items ?? []);
  const label = (x) => (isRTL && x?.nameAr) || x?.name;

  const choices = products.flatMap((p) =>
    (p.productValues?.length ? p.productValues : [null]).map((v) => ({
      productId: p.productId,
      productValueId: v?.productValueId ?? null,
      name: p.name,
      code: v?.sku ?? p.code,
      hasSerial: Boolean(p.hasSerial),
      attributes: v?.attributes ?? [],
    }))
  );

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="ps-9" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("Search by name, code or scan code")} />
      </div>
      {search && (
        <div className="max-h-64 divide-y overflow-y-auto rounded-xl border">
          {choices.map((c) => (
            <button
              key={`${c.productId}-${c.productValueId}`}
              type="button"
              onClick={() => { onAdd(c); setInput(""); setSearch(""); }}
              className="flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm hover:bg-muted"
            >
              <span>
                <b>{c.name}</b>{" "}
                <span className="text-muted-foreground">
                  {c.attributes.map((a) => label(a.value)).join(" / ")} {c.code}
                </span>
              </span>
              <Plus className="h-4 w-4 shrink-0" />
            </button>
          ))}
          {!choices.length && (
            <p className="p-3 text-center text-sm text-muted-foreground">
              {t(isFetching ? "Loading..." : "No products found.")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function PurchaseForm({ id, record }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { lists, label } = useLocations();
  const [form, setForm] = useState(() => toState(record));
  const [receipt, setReceipt] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const set = (changes) => setForm((f) => ({ ...f, ...changes }));
  const setItem = (list, key, changes) =>
    setForm((f) => ({ ...f, [list]: f[list].map((x) => (x.key === key ? { ...x, ...changes } : x)) }));
  const removeItem = (list, key) =>
    setForm((f) => ({ ...f, [list]: f[list].filter((x) => x.key !== key) }));

  const options = { page: 1, limit: 100 };
  const { data: suppliersData } = useGet({ key: ["suppliers", "options"], url: "/sub_admin/suppliers", params: options });
  const { data: accountsData } = useGet({ key: ["financial-accounts", "options"], url: "/sub_admin/financial-accounts", params: options });
  const accounts = (accountsData?.data?.items ?? []).filter((a) => a.status === "active");

  const { itemsTotal, taxAmount, grandTotal } = getTotals(form.lines, form.generalTaxRate, form.generalDiscount, form.shippingCost);
  const payments = form.paymentType === "later" ? [] : form.payments;
  const paid = round2(payments.reduce((s, p) => s + Number(p.amount), 0));
  const remaining = round2(grandTotal - paid);

  const getError = () => {
    if (!form.locationId) return "Select a location";
    if (!form.supplierId) return "Select a supplier";
    if (!form.lines.length) return "Add at least one product";
    if (form.lines.some(lineError)) return "Check the product lines";
    const serials = form.lines.flatMap((l) => l.serials);
    if (new Set(serials).size !== serials.length) return "A serial is repeated";
    const rate = Number(form.generalTaxRate);
    if (rate < 0 || rate > 100) return "Tax rate must be between 0 and 100";
    if (Number(form.generalDiscount) < 0 || Number(form.generalDiscount) > itemsTotal)
      return "Discount cannot exceed the items total";
    if (Number(form.shippingCost) < 0) return "Shipping must be 0 or more";
    if (payments.some((p) => !p.financialAccountId || !(Number(p.amount) > 0) || !p.date))
      return "Complete every payment";
    if (new Set(payments.map((p) => p.financialAccountId)).size !== payments.length)
      return "Each account can be used once";
    if (form.paymentType === "full" && (!payments.length || remaining !== 0))
      return "Payments must equal the grand total";
    if (form.paymentType === "partial" && !(paid > 0 && paid < grandTotal))
      return "Payments must be more than 0 and less than the grand total";
    return "";
  };
  const error = submitted ? getError() : "";

  const save = useMutation({
    url: id ? `${API_URL}/${id}` : API_URL,
    method: id ? "put" : "post",
    successMessage: id ? "Updated successfully" : "Saved successfully",
    onSuccess: () => {
      ["purchases", "location-stock", "suppliers", "financial-accounts", "warehouses", "branches", "products"].forEach(
        (key) => queryClient.invalidateQueries({ queryKey: [key] })
      );
      navigate("/purchases");
    },
  });

  const submit = () => {
    setSubmitted(true);
    if (getError()) return;

    const isWarehouse = form.locationType === "warehouse";
    const payload = {
      warehouseId: isWarehouse ? form.locationId : null,
      branchId: isWarehouse ? null : form.locationId,
      supplierId: form.supplierId,
      paymentType: form.paymentType,
      generalTaxRate: form.generalTaxRate === "" ? null : Number(form.generalTaxRate),
      generalDiscount: Number(form.generalDiscount),
      shippingCost: Number(form.shippingCost),
      note: form.note.trim(),
      payments: payments.map(({ financialAccountId, amount, date }) => ({ financialAccountId, amount: Number(amount), date })),
      lines: form.lines.map((l) => ({
        productId: l.productId,
        productValueId: l.productValueId,
        expiryDate: l.expiryDate || null,
        quantity: lineQty(l),
        serials: l.hasSerial ? l.serials : [],
        cost: Number(l.cost),
        discount: Number(l.discount),
        tax: Number(l.tax),
      })),
    };
    if (!receipt) return save.mutate(payload);

    // Multipart: null keys are left out and arrays are sent as JSON
    const data = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value === null) return;
      data.append(key, typeof value === "object" ? JSON.stringify(value) : value);
    });
    data.append("receiptImage", receipt);
    save.mutate(data);
  };

  const input = (title, key, props = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={key}>{t(title)}</Label>
      <Input id={key} type="number" min="0" step="any" value={form[key]} onChange={(e) => set({ [key]: e.target.value })} {...props} />
    </div>
  );

  const select = (title, value, onChange, items, placeholder) => (
    <div className="space-y-1.5">
      <Label>{t(title)}</Label>
      <select aria-label={t(title)} className={SELECT} value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder && <option value="">{t(placeholder)}</option>}
        {items.map(([v, text]) => (
          <option key={v} value={v}>{text}</option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" aria-label={t("Back")} onClick={() => navigate("/purchases")}>
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">{t(id ? "Edit Purchase" : "Add Purchase")}</h1>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <section className={CARD}>
            <div className="grid gap-4 md:grid-cols-3">
              {select("Location Type", form.locationType, (v) => set({ locationType: v, locationId: "" }), TYPES.map((o) => [o.value, t(o.label)]))}
              {select(
                "Location",
                form.locationId,
                (v) => set({ locationId: v }),
                lists[form.locationType]
                  .filter((x) => x.status === "active" || x.id === form.locationId)
                  .map((x) => [x.id, label(x)]),
                "Select location"
              )}
              {select("Supplier", form.supplierId, (v) => set({ supplierId: v }), (suppliersData?.data?.items ?? []).map((s) => [s.id, s.name]), "Select supplier")}
            </div>
          </section>

          <section className={CARD}>
            <h2 className="font-semibold">{t("Products")}</h2>
            <ProductSearch
              onAdd={(p) =>
                setForm((f) => ({
                  ...f,
                  lines: [...f.lines, { ...p, key: newKey(), quantity: 1, serials: [], cost: "", discount: 0, tax: 0, expiryDate: "" }],
                }))
              }
            />
            {form.lines.map((line) => (
              <PurchaseLine
                key={line.key}
                line={line}
                error={submitted ? lineError(line) : ""}
                onChange={(changes) => setItem("lines", line.key, changes)}
                onRemove={() => removeItem("lines", line.key)}
              />
            ))}
          </section>

          <section className={CARD}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="note">{t("Note")}</Label>
                <textarea id="note" rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.note} onChange={(e) => set({ note: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="receipt">{t("Receipt Image")}</Label>
                <Input id="receipt" type="file" accept="image/*" onChange={(e) => setReceipt(e.target.files?.[0] ?? null)} />
                {record?.receiptImage && (
                  <a href={record.receiptImage} target="_blank" rel="noreferrer" className="text-xs underline">
                    {t("View current receipt")}
                  </a>
                )}
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-4">
          <section className={CARD}>
            <h2 className="font-semibold">{t("Summary")}</h2>
            <div className="grid grid-cols-3 gap-2">
              {input("Tax %", "generalTaxRate", { max: 100, placeholder: t("None") })}
              {input("Discount", "generalDiscount")}
              {input("Shipping", "shippingCost")}
            </div>
            <dl className="space-y-1 text-sm">
              {[["Items Total", itemsTotal], ["General Tax", taxAmount]].map(([title, value]) => (
                <div key={title} className="flex justify-between flex-wrap gap-2">
                  <dt className="text-muted-foreground">{t(title)}</dt>
                  <dd className="tabular-nums">{money(value)}</dd>
                </div>
              ))}
              <div className="flex justify-between border-t pt-2 text-lg font-extrabold flex-wrap gap-2">
                <dt>{t("Grand Total")}</dt>
                <dd className="tabular-nums">{money(grandTotal)}</dd>
              </div>
            </dl>
          </section>

          <section className={CARD}>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
              {Object.entries(PAYMENT_TYPES).map(([value, title]) => (
                <Button key={value} type="button" size="sm" variant={form.paymentType === value ? "default" : "ghost"} onClick={() => set({ paymentType: value })}>
                  {t(title)}
                </Button>
              ))}
            </div>
            {form.paymentType !== "later" && (
              <>
                {form.payments.map((p) => (
                  <div key={p.key} className="space-y-2 rounded-xl border p-3">
                    <div className="flex gap-2">
                      <select aria-label={t("Account")} className={SELECT} value={p.financialAccountId} onChange={(e) => setItem("payments", p.key, { financialAccountId: e.target.value })}>
                        <option value="">{t("Select account")}</option>
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>{a.name} ({money(a.balance)})</option>
                        ))}
                      </select>
                      <Button type="button" variant="ghost" size="icon" aria-label={t("Remove")} onClick={() => removeItem("payments", p.key)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Input type="number" min="0" step="any" aria-label={t("Amount")} placeholder={t("Amount")} value={p.amount} onChange={(e) => setItem("payments", p.key, { amount: e.target.value })} />
                      <Input type="date" aria-label={t("Date")} value={p.date} onChange={(e) => setItem("payments", p.key, { date: e.target.value })} />
                    </div>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => set({ payments: [...form.payments, { key: newKey(), financialAccountId: "", amount: remaining > 0 ? remaining : "", date: today() }] })}
                >
                  <Plus className="h-4 w-4" />
                  {t("Add Payment")}
                </Button>
              </>
            )}
            <div className="flex justify-between text-sm flex-wrap gap-2">
              <span className="text-muted-foreground">{t("Remaining")}</span>
              <b className="tabular-nums">{money(remaining)}</b>
            </div>
          </section>

          {error && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
          <Button
            onClick={submit}
            disabled={save.isPending}
            className="h-11 w-full rounded-xl bg-gradient-to-r from-slate-950 via-zinc-900 to-slate-800 text-white shadow-md"
          >
            {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {t("Confirm & Save")}
          </Button>
        </aside>
      </div>
    </div>
  );
}

export default function PurchaseAdd() {
  const { id } = useParams();
  const { t } = useI18n();
  const { data, isLoading } = useGet({ key: ["purchases", id], url: `${API_URL}/${id}`, enabled: Boolean(id) });
  const record = id ? (data?.data?.item ?? data?.data) : undefined;

  if (id && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner className="h-6 w-6 text-primary" />
      </div>
    );
  }
  if (id && (!record || record.source === "stocking")) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t(record ? "A stocking purchase cannot be edited." : "Could not load this record. Go back and try again.")}
      </p>
    );
  }
  return <PurchaseForm key={id ?? "new"} id={id} record={record} />;
}