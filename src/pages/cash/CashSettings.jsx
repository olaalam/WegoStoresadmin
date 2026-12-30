import { useEffect, useState } from "react";
import { Banknote, Image as ImageIcon, Loader2, Save, X } from "lucide-react";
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
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { extractApiError } from "@/lib/axios";
import { useI18n } from "@/i18n/I18nProvider";

const ENDPOINT = "/sub_admin/cash";

export default function CashSettings() {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useGet({
    key: ["cash-settings"],
    url: ENDPOINT,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-14 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t("Loading cash settings...")}
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="mx-auto max-w-4xl">
        <CardContent className="space-y-4 pt-6">
          <p role="alert" className="text-sm text-destructive">
            {t("Could not load cash settings: {error}", {
              error: extractApiError(error),
            })}
          </p>
          <Button type="button" variant="outline" onClick={() => refetch()}>
            {t("Retry")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const existing = data?.data?.cash ?? null;
  const formKey = existing?.id
    ? `${existing.id}-${existing.updatedAt || ""}`
    : "new-cash";

  return <CashSettingsForm key={formKey} existing={existing} />;
}

function CashSettingsForm({ existing }) {
  const { t } = useI18n();
  const [form, setForm] = useState(() => ({
    nameAr: existing?.names?.ar || existing?.name?.ar || "",
    nameEn: existing?.names?.en || existing?.name?.en || "",
    status: existing?.status !== undefined ? Boolean(existing.status) : true,
    logo: existing?.logo || "",
  }));
  const [logoFile, setLogoFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(existing?.logo || "");
  const [removeLogo, setRemoveLogo] = useState(false);

  useEffect(() => {
    if (!(logoFile instanceof File)) return undefined;
    const objectUrl = URL.createObjectURL(logoFile);
    return () => URL.revokeObjectURL(objectUrl);
  }, [logoFile]);

  const mutation = useMutation({
    url: ENDPOINT,
    method: existing ? "put" : "post",
    invalidateKeys: [["cash-settings"]],
    successMessage: existing
      ? "Cash settings updated successfully"
      : "Cash settings created successfully",
    errorMessage: "Failed to save cash settings",
  });

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setRemoveLogo(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleLogoUrlChange = (e) => {
    const val = e.target.value;
    setLogoFile(null);
    setRemoveLogo(!val.trim());
    setForm((prev) => ({ ...prev, logo: val }));
    setPreviewUrl(val.trim());
  };

  const handleClearLogo = () => {
    setLogoFile(null);
    setRemoveLogo(true);
    setForm((prev) => ({ ...prev, logo: "" }));
    setPreviewUrl("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nameAr = form.nameAr.trim();
    const nameEn = form.nameEn.trim();
    if (!nameAr && !nameEn) {
      toast.error(t("At least one cash method name is required"));
      return;
    }

    const fd = new FormData();
    fd.append(
      "name",
      JSON.stringify({
        ...(nameAr ? { ar: nameAr } : {}),
        ...(nameEn ? { en: nameEn } : {}),
      })
    );
    fd.append("status", String(Boolean(form.status)));
    if (logoFile) {
      fd.append("logo", logoFile);
    } else if (form.logo.trim()) {
      fd.append("logo", form.logo.trim());
    } else if (existing?.logo && removeLogo) {
      fd.append("logo", "");
    }

    mutation.mutate(fd);
  };

  return (
    <Card className="mx-auto max-w-4xl rounded-2xl border-border/70 shadow-lg">
      <CardHeader className="border-b border-border/50">
        <div className="flex items-center gap-2.5">
          <Banknote className="h-5 w-5 text-primary" />
          <CardTitle className="text-gradient text-2xl font-bold">
            {t("Cash Settings")}
          </CardTitle>
        </div>
        <CardDescription>
          {t("Configure Cash on Delivery payment name, availability status, and logo for your store.")}
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cash-name-ar">
                {t("Method Name (Arabic)")}
              </Label>
              <Input
                id="cash-name-ar"
                value={form.nameAr}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, nameAr: e.target.value }))
                }
                placeholder="الدفع نقدياً عند الاستلام"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cash-name-en">{t("Method Name (English)")}</Label>
              <Input
                id="cash-name-en"
                value={form.nameEn}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, nameEn: e.target.value }))
                }
                placeholder={t("Cash on Delivery")}
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-4 py-3 flex-wrap gap-2">
              <div>
                <Label htmlFor="cash-status" className="text-sm font-medium">
                  {t("Active Status")}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t("Show Cash on Delivery in customer payment methods.")}
                </p>
              </div>
              <Switch
                id="cash-status"
                checked={Boolean(form.status)}
                onCheckedChange={(checked) =>
                  setForm((prev) => ({ ...prev, status: checked }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cash-logo-file">{t("Upload Logo")}</Label>
              <Input
                id="cash-logo-file"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="file:me-3 file:rounded-md file:border-0 file:bg-muted file:px-2.5 file:py-1 file:text-xs file:font-medium"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cash-logo-url">{t("Or Logo URL")}</Label>
              <Input
                id="cash-logo-url"
                type="url"
                value={form.logo}
                onChange={handleLogoUrlChange}
                placeholder="https://example.com/uploads/cash/logo.jpg"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>{t("Logo Preview")}</Label>
              <div className="flex items-center gap-4">
                <div className="flex h-20 w-24 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-muted/30">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={form.nameEn || form.nameAr || t("Cash logo")}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <ImageIcon className="h-6 w-6 text-muted-foreground/60" />
                  )}
                </div>
                {previewUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleClearLogo}
                    className="gap-1.5"
                  >
                    <X className="h-3.5 w-3.5" />
                    {t("Remove Logo")}
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t pt-4">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="me-2 h-4 w-4" />
              )}
              {existing ? t("Save Cash Settings") : t("Create Cash Settings")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
