import { useState } from "react";
import { Copy, ExternalLink, Loader2, Save, Settings, Upload, X } from "lucide-react";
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
import { useI18n } from "@/i18n/I18nProvider";
import { toast } from "sonner";

function getSettingsForm(settings) {
  return {
    whatsapp: settings?.whatsapp ?? "",
    instagram: settings?.instagram ?? "",
    tiktok: settings?.tiktok ?? "",
    facebook: settings?.facebook ?? "",
    brandNameAr: settings?.brand_name?.ar ?? "",
    brandNameEn: settings?.brand_name?.en ?? "",
    logoUrl: settings?.logo ?? "",
    lat: settings?.lat ?? "",
    lng: settings?.lng ?? "",
    address: settings?.address ?? "",
    reviewActive: settings?.review_active ?? false,
    currency: settings?.currency ?? "EGP",
  };
}

export default function StoreSettings() {
  const { language, t } = useI18n();
  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useGet({
    key: ["store-settings", language],
    url: "/sub_admin/settings",
    params: { lang: language },
  });

  const settings = data?.data?.settings ?? null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t("Loading store settings...")}
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="mx-auto max-w-3xl">
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-destructive">{t("Could not load store settings.")}</p>
          <Button type="button" variant="outline" onClick={() => refetch()}>
            {t("Try again")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return <StoreSettingsForm key={settings?.id || "new"} settings={settings} />;
}

function StoreSettingsForm({ settings }) {
  const { t } = useI18n();
  const [form, setForm] = useState(() => getSettingsForm(settings));
  const [logoFile, setLogoFile] = useState(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const {
    data: qrResponse,
    isLoading: isQrLoading,
    isError: isQrError,
    refetch: refetchQr,
  } = useGet({
    key: ["admin-qr"],
    url: "/sub_admin/admins/qr",
  });
  const qrData = qrResponse?.data;

  const saveMutation = useMutation({
    url: "/sub_admin/settings",
    method: settings ? "put" : "post",
    invalidateKeys: [["store-settings"]],
    successMessage: settings
      ? "Settings updated successfully"
      : "Settings created successfully",
    errorMessage: "Could not save store settings",
  });

  const setField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const formData = new FormData();
    formData.append("whatsapp", form.whatsapp);
    formData.append("instagram", form.instagram);
    formData.append("tiktok", form.tiktok);
    formData.append("facebook", form.facebook);
    formData.append(
      "brand_name",
      JSON.stringify({ ar: form.brandNameAr, en: form.brandNameEn })
    );
    formData.append("lat", form.lat);
    formData.append("lng", form.lng);
    formData.append("address", form.address);
    formData.append("review_active", String(form.reviewActive));
    formData.append("currency", form.currency?.trim() || "EGP");
    if (logoFile) {
      formData.append("logo", logoFile);
    } else if (removeLogo) {
      formData.append("logo", "");
    } else if (!settings && form.logoUrl) {
      formData.append("logo", form.logoUrl);
    } else if (settings?.logo !== form.logoUrl) {
      formData.append("logo", form.logoUrl);
    }
    saveMutation.mutate(formData);
  };

  const mapUrl =
    form.lat && form.lng
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${form.lat},${form.lng}`
        )}`
      : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-muted p-3 text-foreground">
          <Settings className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-gradient text-2xl font-bold tracking-tight">{t("Store Settings")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("Manage your store contact details, brand name, logo, and location.")}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("Contact and brand")}</CardTitle>
            <CardDescription>
              {t("All settings are optional. Leave a field empty to clear its value.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="settings-whatsapp">{t("WhatsApp")}</Label>
              <Input id="settings-whatsapp" value={form.whatsapp} onChange={setField("whatsapp")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-instagram">{t("Instagram")}</Label>
              <Input id="settings-instagram" value={form.instagram} onChange={setField("instagram")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-tiktok">{t("TikTok")}</Label>
              <Input id="settings-tiktok" value={form.tiktok} onChange={setField("tiktok")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-facebook">{t("Facebook")}</Label>
              <Input id="settings-facebook" value={form.facebook} onChange={setField("facebook")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-brand-ar">{t("Brand name (Arabic)")}</Label>
              <Input id="settings-brand-ar" dir="rtl" value={form.brandNameAr} onChange={setField("brandNameAr")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-brand-en">{t("Brand name (English)")}</Label>
              <Input id="settings-brand-en" dir="ltr" value={form.brandNameEn} onChange={setField("brandNameEn")} />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="settings-logo-url">{t("Logo URL")}</Label>
              <div className="flex gap-2">
                <Input
                  id="settings-logo-url"
                  type="url"
                  value={form.logoUrl}
                  onChange={(event) => {
                    setField("logoUrl")(event);
                    setLogoFile(null);
                    setRemoveLogo(false);
                  }}
                  placeholder="https://example.com/logo.png"
                  disabled={Boolean(logoFile)}
                />
                {form.logoUrl && (
                  <a
                    href={form.logoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border hover:bg-muted"
                    aria-label={t("Open logo")}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                  <Upload className="h-4 w-4" />
                  {logoFile?.name || t("Upload logo image")}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => {
                      setLogoFile(event.target.files?.[0] || null);
                      setRemoveLogo(false);
                    }}
                  />
                </label>
                {(form.logoUrl || logoFile) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setForm((current) => ({ ...current, logoUrl: "" }));
                      setLogoFile(null);
                      setRemoveLogo(true);
                    }}
                  >
                    <X className="mr-1 h-4 w-4" />
                    {t("Remove logo")}
                  </Button>
                )}
              </div>
              {form.logoUrl && !logoFile && (
                <img
                  src={form.logoUrl}
                  alt={t("Store logo preview")}
                  className="mt-2 h-16 w-16 rounded-lg border object-contain p-1"
                />
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("Store integrations")}</CardTitle>
            <CardDescription>
              {t("Configure store currency, reviews, and Meta integration access.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="settings-currency">{t("Currency")}</Label>
              <Input
                id="settings-currency"
                value={form.currency}
                onChange={setField("currency")}
                placeholder="EGP"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-1">
              <div className="space-y-1">
                <Label htmlFor="settings-review-active">{t("Customer reviews")}</Label>
                <p className="text-xs text-muted-foreground">
                  {t("Allow customers to submit product reviews.")}
                </p>
              </div>
              <Switch
                id="settings-review-active"
                checked={form.reviewActive}
                onCheckedChange={(checked) =>
                  setForm((current) => ({ ...current, reviewActive: checked }))
                }
              />
            </div>
            {settings?.api_key && (
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="settings-api-key">{t("Meta API key")}</Label>
                <div className="flex gap-2">
                  <Input
                    id="settings-api-key"
                    value={settings.api_key}
                    readOnly
                    className="font-mono"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={t("Copy API key")}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(settings.api_key);
                        toast.success(t("API key copied"));
                      } catch {
                        toast.error(t("Could not copy API key"));
                      }
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("Store QR code")}</CardTitle>
            <CardDescription>
              {t("Scan this QR code to access your store URL.")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isQrLoading ? (
              <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("Loading QR code...")}
              </div>
            ) : isQrError ? (
              <div className="flex flex-col items-start gap-3">
                <p className="text-sm text-destructive">
                  {t("Could not load the store QR code.")}
                </p>
                <Button type="button" variant="outline" onClick={() => refetchQr()}>
                  {t("Try again")}
                </Button>
              </div>
            ) : qrData?.qr_code ? (
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <img
                  src={qrData.qr_code}
                  alt={t("Store QR code")}
                  className="h-40 w-40 rounded-lg border bg-white p-2"
                />
                <div className="min-w-0 space-y-2">
                  <Label>{t("Store base URL")}</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="break-all text-sm text-muted-foreground">
                      {qrData.base_url || "—"}
                    </span>
                    {qrData.base_url && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={t("Copy store base URL")}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(qrData.base_url);
                            toast.success(t("Store base URL copied"));
                          } catch {
                            toast.error(t("Could not copy store base URL"));
                          }
                        }}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("Store QR code is unavailable.")}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("Store location")}</CardTitle>
            <CardDescription>
              {t("A map link is generated automatically when both coordinates are provided.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="settings-lat">{t("Latitude")}</Label>
              <Input id="settings-lat" type="number" step="any" value={form.lat} onChange={setField("lat")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-lng">{t("Longitude")}</Label>
              <Input id="settings-lng" type="number" step="any" value={form.lng} onChange={setField("lng")} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="settings-address">{t("Address")}</Label>
              <Input id="settings-address" value={form.address} onChange={setField("address")} />
            </div>
            {mapUrl && (
              <a
                href={mapUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm text-primary hover:underline sm:col-span-2"
              >
                {t("Open location in Google Maps")}
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {t("Save settings")}
          </Button>
        </div>
      </form>
    </div>
  );
}
