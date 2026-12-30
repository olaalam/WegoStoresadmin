import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";

export default function PosDiscountForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { language, t, isRTL } = useI18n();
  const initialFromState = location.state?.item;

  const { data: detailData } = useGet({
    key: ["pos-discount", id],
    url: `/sub_admin/pos-discounts/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const { data: listsRes } = useGet({
    key: ["pos-discounts-lists", language],
    url: "/sub_admin/pos-discounts/lists",
    params: { lang: language },
  });

  const raw =
    initialFromState ||
    detailData?.data?.pos_discount ||
    detailData?.data?.discount ||
    detailData?.data;
  const products = listsRes?.data?.products || [];
  const branches = listsRes?.data?.branches || [];

  const [form, setForm] = useState({
    name_ar: "",
    name_en: "",
    type: "percentage",
    amount: "",
    branch_ids: [],
    product_ids: [],
    start_date: "",
    end_date: "",
    status: true,
  });

  useEffect(() => {
    if (!raw) return;
    setForm({
      name_ar: raw.name?.ar || (typeof raw.name === "string" ? raw.name : ""),
      name_en: raw.name?.en || "",
      type: raw.type || "percentage",
      amount: raw.amount !== undefined ? String(raw.amount) : "",
      branch_ids: Array.isArray(raw.branch_ids) ? raw.branch_ids : [],
      product_ids: Array.isArray(raw.product_ids) ? raw.product_ids : [],
      start_date: raw.start_date ? String(raw.start_date).slice(0, 10) : "",
      end_date: raw.end_date ? String(raw.end_date).slice(0, 10) : "",
      status: raw.status !== undefined ? Boolean(raw.status) : true,
    });
  }, [raw]);

  const mutation = useMutation({
    url: id ? `/sub_admin/pos-discounts/${id}` : "/sub_admin/pos-discounts",
    method: id ? "put" : "post",
    invalidateKeys: [["pos-discounts"]],
    successMessage: id
      ? "POS discount updated successfully"
      : "POS discount created successfully",
    onSuccess: () => navigate("/pos-discounts"),
  });

  const toggleId = (key, targetId) => {
    setForm((prev) => {
      const exists = prev[key].includes(targetId);
      return {
        ...prev,
        [key]: exists
          ? prev[key].filter((x) => x !== targetId)
          : [...prev[key], targetId],
      };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name_ar.trim() && !form.name_en.trim()) {
      toast.error(t("Name is required"));
      return;
    }
    if (form.product_ids.length === 0) {
      toast.error(t("Select at least one product"));
      return;
    }
    const numAmount = Number(form.amount);
    if (!Number.isFinite(numAmount) || numAmount < 0) {
      toast.error(t("Valid amount is required"));
      return;
    }

    const nameObj = {};
    if (form.name_ar.trim()) nameObj.ar = form.name_ar.trim();
    if (form.name_en.trim()) nameObj.en = form.name_en.trim();

    mutation.mutate({
      name: nameObj,
      type: form.type,
      amount: numAmount,
      branch_ids: form.branch_ids,
      product_ids: form.product_ids,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      status: Boolean(form.status),
    });
  };

  return (
    <Card className="mx-auto max-w-4xl rounded-2xl border-border/70 shadow-lg">
      <CardHeader className="border-b border-border/50">
        <CardTitle className="text-2xl font-bold">
          {id ? t("Edit POS Discount") : t("Add POS Discount")}
        </CardTitle>
        <CardDescription>
          {t("Configure branch-specific POS product discounts.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("Name (Arabic)")}</Label>
              <Input
                value={form.name_ar}
                onChange={(e) =>
                  setForm((p) => ({ ...p, name_ar: e.target.value }))
                }
                placeholder="خصم نقطة البيع"
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Name (English)")}</Label>
              <Input
                value={form.name_en}
                onChange={(e) =>
                  setForm((p) => ({ ...p, name_en: e.target.value }))
                }
                placeholder={t("POS Discount")}
              />
            </div>

            <div className="space-y-2">
              <Label>{t("Type")}</Label>
              <Select
                value={form.type}
                onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">{t("Percentage")}</SelectItem>
                  <SelectItem value="value">{t("Fixed Value")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>
                {t("Amount")} <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                value={form.amount}
                onChange={(e) =>
                  setForm((p) => ({ ...p, amount: e.target.value }))
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label>{t("Start Date (Optional)")}</Label>
              <Input
                type="date"
                value={form.start_date}
                onChange={(e) =>
                  setForm((p) => ({ ...p, start_date: e.target.value }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label>{t("End Date (Optional)")}</Label>
              <Input
                type="date"
                value={form.end_date}
                onChange={(e) =>
                  setForm((p) => ({ ...p, end_date: e.target.value }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label>{t("Branches (Empty = All Branches)")}</Label>
              <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-lg border p-3">
                {branches.map((b) => (
                  <label key={b.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.branch_ids.includes(b.id)}
                      onChange={() => toggleId("branch_ids", b.id)}
                    />
                    <span>{(isRTL && b.nameAr) || b.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>
                {t("Products")} <span className="text-destructive">*</span>
              </Label>
              <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-lg border p-3">
                {products.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.product_ids.includes(p.id)}
                      onChange={() => toggleId("product_ids", p.id)}
                    />
                    <span>{p.name?.en || p.name?.ar || p.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 md:col-span-2">
              <Switch
                checked={Boolean(form.status)}
                onCheckedChange={(v) => setForm((p) => ({ ...p, status: v }))}
              />
              <Label>{t("Active")}</Label>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/pos-discounts")}
            >
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="me-2 h-4 w-4" />
              )}
              {t("Save")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
