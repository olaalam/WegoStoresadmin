import { useMemo, useState } from "react";
import {
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  Palette,
  QrCode,
  Save,
  Settings,
  SlidersHorizontal,
  Store,
  Upload,
  X,
} from "lucide-react";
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
import MapComponent from "@/components/Maps/MapComponent";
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
    primaryColor: settings?.primaryColor || "#1E40AF",
    secondaryColor: settings?.secondaryColor || "",
    posSettings: {
      enabled:
        settings?.posSettings?.enabled ??
        settings?.pos_settings?.enabled ??
        false,
      stockPurchase:
        settings?.posSettings?.stockPurchase ??
        settings?.pos_settings?.stockPurchase ??
        false,
      onlineWithPos:
        settings?.posSettings?.onlineWithPos ??
        settings?.pos_settings?.onlineWithPos ??
        false,
      installmentInterestRate:
        settings?.posSettings?.installmentInterestRate ??
        settings?.pos_settings?.installmentInterestRate ??
        0,
      installmentMinDownPaymentPercent:
        settings?.posSettings?.installmentMinDownPaymentPercent ??
        settings?.pos_settings?.installmentMinDownPaymentPercent ??
        0,
      installmentMaxMonths:
        settings?.posSettings?.installmentMaxMonths ??
        settings?.pos_settings?.installmentMaxMonths ??
        12,
    },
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

  const mapForm = {
    watch: (field) => form[field],
    setValue: (field, value) => {
      setForm((current) => ({ ...current, [field]: String(value ?? "") }));
    },
  };
  const lat = Number(form.lat);
  const lng = Number(form.lng);
  const selectedLocation = useMemo(
    () =>
      form.lat !== "" &&
      form.lng !== "" &&
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
        ? { lat, lng }
        : null,
    [form.lat, form.lng, lat, lng]
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    const installmentInterestRate = Number(
      form.posSettings.installmentInterestRate
    );
    const installmentMinDownPaymentPercent = Number(
      form.posSettings.installmentMinDownPaymentPercent
    );
    const installmentMaxMonths = Number(
      form.posSettings.installmentMaxMonths
    );

    if (
      form.posSettings.installmentInterestRate === "" ||
      !Number.isFinite(installmentInterestRate) ||
      installmentInterestRate < 0 ||
      installmentInterestRate > 100
    ) {
      toast.error(t("Installment interest rate must be a number from 0 to 100"));
      return;
    }
    if (
      form.posSettings.installmentMinDownPaymentPercent === "" ||
      !Number.isFinite(installmentMinDownPaymentPercent) ||
      installmentMinDownPaymentPercent < 0 ||
      installmentMinDownPaymentPercent > 100
    ) {
      toast.error(
        t("Minimum down payment percent must be a number from 0 to 100")
      );
      return;
    }
    if (
      form.posSettings.installmentMaxMonths === "" ||
      !Number.isInteger(installmentMaxMonths) ||
      installmentMaxMonths <= 0
    ) {
      toast.error(t("Maximum installment months must be a whole number above 0"));
      return;
    }

    const payload = {
      whatsapp: form.whatsapp.trim() || null,
      instagram: form.instagram.trim() || null,
      tiktok: form.tiktok.trim() || null,
      facebook: form.facebook.trim() || null,
      brand_name: { ar: form.brandNameAr, en: form.brandNameEn },
      lat: form.lat === "" ? null : form.lat,
      lng: form.lng === "" ? null : form.lng,
      address: form.address.trim() || null,
      review_active: form.reviewActive,
      currency: form.currency?.trim() || "EGP",
      primaryColor: form.primaryColor.trim(),
      secondaryColor: form.secondaryColor.trim() || null,
    };
    payload.posSettings = {
      enabled: form.posSettings.enabled,
      stockPurchase: form.posSettings.stockPurchase,
      onlineWithPos: form.posSettings.onlineWithPos,
      installmentInterestRate,
      installmentMinDownPaymentPercent,
      installmentMaxMonths,
    };

    if (logoFile) {
      const formData = new FormData();
      Object.entries(payload).forEach(([field, value]) => {
        formData.append(
          field,
          value === null
            ? ""
            : typeof value === "object"
              ? JSON.stringify(value)
              : String(value)
        );
      });
      formData.append("logo", logoFile);
      saveMutation.mutate(formData);
      return;
    }

    if (removeLogo) {
      payload.logo = null;
    } else if ((!settings && form.logoUrl) || settings?.logo !== form.logoUrl) {
      payload.logo = form.logoUrl;
    }

    saveMutation.mutate(payload);
  };

  const mapUrl =
    form.lat && form.lng
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${form.lat},${form.lng}`
        )}`
      : null;

  return (
    <div className="mx-auto max-w-7xl space-y-7 pb-4">
      <header className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-card via-card to-muted/60 p-6 shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -end-10 -top-16 h-48 w-48 rounded-full bg-primary/5 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-primary p-3.5 text-primary-foreground shadow-md">
              <Store className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {t("Store profile")}
                </span>
                <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
                <span className="text-xs text-muted-foreground">{t("Settings")}</span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {t("Store Settings")}
              </h1>
              <p className="max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
                {t("Manage your store contact details, brand name, logo, and location.")}
              </p>
            </div>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)]">
          <div>
            <Card id="store-profile" className="overflow-hidden border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/60 bg-muted/20 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                <Store className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <CardTitle>{t("Contact and brand")}</CardTitle>
                <CardDescription>
                  {t("All settings are optional. Leave a field empty to clear its value.")}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-x-5 gap-y-6 p-6 sm:grid-cols-2">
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

            <div className="space-y-3 rounded-xl border bg-muted/20 p-4 sm:col-span-2">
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
                    <X className="me-1 h-4 w-4" />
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
          </div>

          <div className="space-y-6">
            <Card className="overflow-hidden border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/60 bg-muted/20 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-sky-500/10 p-2.5 text-sky-600 dark:text-sky-400">
                <SlidersHorizontal className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <CardTitle>{t("Store integrations")}</CardTitle>
                <CardDescription>
                  {t("Configure store currency, reviews, and Meta integration access.")}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-5 p-6 sm:grid-cols-2 xl:grid-cols-1">
            <div className="space-y-2">
              <Label htmlFor="settings-currency">{t("Currency")}</Label>
              <Input
                id="settings-currency"
                value={form.currency}
                onChange={setField("currency")}
                placeholder={t("EGP")}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-1 flex-wrap gap-2">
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
            <div className="space-y-3 rounded-lg border p-4 sm:col-span-2 xl:col-span-1">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <Label htmlFor="settings-pos-enabled">{t("POS settings")}</Label>
                  <p className="text-xs text-muted-foreground">
                    {t("POS settings switches require POS to be enabled.")}
                  </p>
                </div>
                <Switch
                  id="settings-pos-enabled"
                  checked={form.posSettings.enabled}
                  onCheckedChange={(checked) =>
                    setForm((current) => ({
                      ...current,
                      posSettings: {
                        ...current.posSettings,
                        enabled: checked,
                      },
                    }))
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <Label htmlFor="settings-stock-purchase">
                    {t("Direct stock purchase adjustments")}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {t("Allow direct stock edits without a purchase or waste record.")}
                  </p>
                </div>
                <Switch
                  id="settings-stock-purchase"
                  checked={form.posSettings.stockPurchase}
                  disabled={!form.posSettings.enabled}
                  onCheckedChange={(checked) =>
                    setForm((current) => ({
                      ...current,
                      posSettings: {
                        ...current.posSettings,
                        stockPurchase: checked,
                      },
                    }))
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <Label htmlFor="settings-online-with-pos">
                    {t("Fulfill online orders from branch stock")}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {t("Use the nearest active branch with enough stock for online orders.")}
                  </p>
                </div>
                <Switch
                  id="settings-online-with-pos"
                  checked={form.posSettings.onlineWithPos}
                  disabled={!form.posSettings.enabled}
                  onCheckedChange={(checked) =>
                    setForm((current) => ({
                      ...current,
                      posSettings: {
                        ...current.posSettings,
                        onlineWithPos: checked,
                      },
                    }))
                  }
                />
              </div>
              <div className="grid gap-4 border-t pt-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="settings-installment-interest-rate">
                    {t("Installment interest rate")}
                  </Label>
                  <Input
                    id="settings-installment-interest-rate"
                    type="number"
                    min={0}
                    max={100}
                    step={0.01}
                    value={form.posSettings.installmentInterestRate}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        posSettings: {
                          ...current.posSettings,
                          installmentInterestRate: event.target.value,
                        },
                      }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("Flat percentage added to installment order totals.")}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="settings-installment-down-payment">
                    {t("Minimum down payment")}
                  </Label>
                  <Input
                    id="settings-installment-down-payment"
                    type="number"
                    min={0}
                    max={100}
                    step={0.01}
                    value={form.posSettings.installmentMinDownPaymentPercent}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        posSettings: {
                          ...current.posSettings,
                          installmentMinDownPaymentPercent:
                            event.target.value,
                        },
                      }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("Minimum percentage required at POS checkout.")}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="settings-installment-max-months">
                    {t("Maximum installment months")}
                  </Label>
                  <Input
                    id="settings-installment-max-months"
                    type="number"
                    min={1}
                    step={1}
                    value={form.posSettings.installmentMaxMonths}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        posSettings: {
                          ...current.posSettings,
                          installmentMaxMonths: event.target.value,
                        },
                      }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("Maximum allowed installment duration in months.")}
                  </p>
                </div>
              </div>
            </div>
            {settings?.api_key && (
              <div className="space-y-2 sm:col-span-2 xl:col-span-1">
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

            <Card id="store-colors" className="overflow-hidden border-border/70 shadow-sm">
              <CardHeader className="border-b border-border/60 bg-muted/20 px-6 py-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-fuchsia-500/10 p-2.5 text-fuchsia-700 dark:text-fuchsia-300">
                    <Palette className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <CardTitle>{t("Store colors")}</CardTitle>
                    <CardDescription>
                      {t("Choose a primary color and an optional secondary color for your storefront.")}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 p-6">
                <div className="space-y-2">
                  <Label htmlFor="settings-primary-color">{t("Primary color")}</Label>
                  <div className="flex items-center gap-3 rounded-lg border p-3">
                    <Input
                      id="settings-primary-color"
                      type="color"
                      value={form.primaryColor}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          primaryColor: event.target.value,
                        }))
                      }
                      className="h-10 w-14 cursor-pointer p-1"
                      required
                    />
                    <span className="font-mono text-sm font-medium uppercase">
                      {form.primaryColor}
                    </span>
                    <span className="ms-auto text-xs text-muted-foreground">
                      {t("Required")}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="settings-secondary-color">{t("Secondary color")}</Label>
                  <div className="flex items-center gap-3 rounded-lg border p-3">
                    <Input
                      id="settings-secondary-color"
                      type="color"
                      value={form.secondaryColor || "#ffffff"}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          secondaryColor: event.target.value,
                        }))
                      }
                      aria-label={t("Secondary color")}
                      className="h-10 w-14 cursor-pointer p-1"
                    />
                    <span className="font-mono text-sm font-medium uppercase">
                      {form.secondaryColor || t("Not set")}
                    </span>
                    {form.secondaryColor && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="ms-auto"
                        onClick={() =>
                          setForm((current) => ({ ...current, secondaryColor: "" }))
                        }
                      >
                        {t("Clear color")}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/60 bg-muted/20 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-500/10 p-2.5 text-violet-600 dark:text-violet-400">
                <QrCode className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <CardTitle>{t("Store QR code")}</CardTitle>
                <CardDescription>
                  {t("Scan this QR code to access your store URL.")}
                </CardDescription>
              </div>
            </div>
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
                  className="h-32 w-32 rounded-xl border bg-white p-2 shadow-sm sm:h-36 sm:w-36"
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
          </div>
        </div>

        <Card id="store-location" className="overflow-hidden border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/60 bg-muted/20 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-600 dark:text-emerald-400">
                <MapPin className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <CardTitle>{t("Store location")}</CardTitle>
                <CardDescription>
                  {t("Select a point on the map or search for an address to set the store location.")}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-5 p-6 sm:grid-cols-2">
            <div className="overflow-hidden rounded-xl border bg-muted/10 sm:col-span-2">
              <MapComponent selectedLocation={selectedLocation} form={mapForm} />
            </div>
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

        <div className="sticky bottom-3 z-20 flex items-center justify-between gap-4 rounded-2xl border bg-background/90 p-3 shadow-lg backdrop-blur-md sm:px-5 flex-wrap">
          <div className="hidden items-center gap-2 text-sm text-muted-foreground sm:flex">
            <Settings className="h-4 w-4" />
            <span>{t("Your changes are saved when you select Save settings.")}</span>
          </div>
          <Button type="submit" disabled={saveMutation.isPending} className="ms-auto min-w-40">
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {t("Save settings")}
          </Button>
        </div>
      </form>
    </div>
  );
}
