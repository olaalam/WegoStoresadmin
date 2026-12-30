import { useEffect, useState } from "react";
import { Save, Loader2, Landmark, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";

const GATEWAYS = [
  { key: "gedia", label: "Geidea", endpoint: "/sub_admin/gedia" },
  { key: "paymob", label: "Paymob Cards", endpoint: "/sub_admin/paymob" },
  {
    key: "paymob",
    tabKey: "vodafone_cash",
    label: "Vodafone Cash",
    endpoint: "/sub_admin/paymob",
    section: "wallet",
  },
  { key: "kashier", label: "Kashier", endpoint: "/sub_admin/kashier" },
  { key: "fawry", label: "Fawry", endpoint: "/sub_admin/fawry" },
];

function GatewayConfigPanel({ gateway }) {
  const { t } = useI18n();
  const { data, isLoading } = useGet({
    key: ["gateway", gateway.key],
    url: gateway.endpoint,
  });

  const existing = data?.data?.[gateway.key];
  const callbackUrl = existing?.full_callback_url || existing?.callback_url || data?.data?.full_callback_url || "";

  const [form, setForm] = useState({
    name_ar: "",
    name_en: "",
    logo: "",
    status: true,
    // Geidea
    public_key: "",
    api_password: "",
    environment: "egypt",
    // Paymob
    api_key: "",
    iframe_id: "",
    integration_id: "",
    wallet_integration_id: "",
    wallet_name_ar: "",
    wallet_name_en: "",
    wallet_logo: "",
    wallet_status: true,
    hmac: "",
    type: "test",
    // Kashier
    secret_key: "",
    merchant_id: "",
    // Fawry
    merchant_code: "",
    merchant_secret_key: "",
    fawry_base_url: "Staging",
  });

  const [logoFile, setLogoFile] = useState(null);
  const [walletLogoFile, setWalletLogoFile] = useState(null);

  useEffect(() => {
    if (existing) {
      const walletNames =
        existing.wallet_names ||
        (existing.wallet_name && typeof existing.wallet_name === "object"
          ? existing.wallet_name
          : {});
      setForm({
        name_ar: existing.names?.ar || existing.name || "",
        name_en: existing.names?.en || "",
        logo: existing.logo || "",
        status: existing.status !== undefined ? Boolean(existing.status) : true,
        public_key: existing.public_key || "",
        api_password: existing.api_password || "",
        environment: existing.environment || "egypt",
        api_key: existing.api_key || "",
        iframe_id: existing.iframe_id || existing.iframid || "",
        integration_id: existing.integration_id || "",
        wallet_integration_id: existing.wallet_integration_id || "",
        wallet_name_ar:
          walletNames.ar ||
          (typeof existing.wallet_name === "string" ? existing.wallet_name : ""),
        wallet_name_en: walletNames.en || "",
        wallet_logo: existing.wallet_logo || "",
        wallet_status:
          existing.wallet_status !== undefined
            ? Boolean(existing.wallet_status)
            : true,
        hmac: existing.hmac || "",
        type: existing.type || "test",
        secret_key: existing.secret_key || "",
        merchant_id: existing.merchant_id || existing.merchent_id || "",
        merchant_code: existing.merchant_code || "",
        merchant_secret_key: existing.merchant_secret_key || "",
        fawry_base_url: existing.fawry_base_url || "Staging",
      });
      setLogoFile(null);
      setWalletLogoFile(null);
    }
  }, [existing]);

  const mutation = useMutation({
    url: gateway.endpoint,
    method: "POST",
    invalidateKeys: [["gateway", gateway.key]],
    successMessage: t("{gateway} settings saved", { gateway: gateway.label }),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name_ar.trim()) {
      toast.error(t("Arabic name is required"));
      return;
    }
    if (!existing && !logoFile && !form.logo.trim()) {
      toast.error(t("Logo file is required for initial setup"));
      return;
    }

    if (gateway.key === "paymob") {
      if (!form.api_key.trim()) {
        toast.error(t("API Key is required"));
        return;
      }
      if (!form.hmac.trim()) {
        toast.error(t("HMAC is required"));
        return;
      }
    }

    const iframeId = form.iframe_id.trim();
    const integrationId = form.integration_id.trim();
    const walletIntegrationId = form.wallet_integration_id.trim();
    if (gateway.key === "paymob") {
      if (Boolean(iframeId) !== Boolean(integrationId)) {
        toast.error(t("Enter both card Iframe ID and Integration ID"));
        return;
      }
      if (!iframeId && !walletIntegrationId) {
        toast.error(t("Configure card IDs in Paymob Cards or a wallet Integration ID in Vodafone Cash"));
        return;
      }
    }

    const nameObj = { ar: form.name_ar.trim() };
    if (form.name_en.trim()) nameObj.en = form.name_en.trim();

    let payload = {
      name: nameObj,
      status: Boolean(form.status),
      ...(form.logo.trim() ? { logo: form.logo.trim() } : {}),
    };

    if (gateway.key === "gedia") {
      payload = {
        ...payload,
        public_key: form.public_key,
        api_password: form.api_password,
        environment: form.environment,
      };
    } else if (gateway.key === "paymob") {
      payload = {
        ...payload,
        api_key: form.api_key,
        iframe_id: iframeId || null,
        integration_id: integrationId || null,
        wallet_integration_id: walletIntegrationId || null,
        wallet_name:
          form.wallet_name_ar.trim() || form.wallet_name_en.trim()
            ? {
                ...(form.wallet_name_ar.trim()
                  ? { ar: form.wallet_name_ar.trim() }
                  : {}),
                ...(form.wallet_name_en.trim()
                  ? { en: form.wallet_name_en.trim() }
                  : {}),
              }
            : null,
        wallet_logo: walletLogoFile
          ? undefined
          : form.wallet_logo.trim() || null,
        wallet_status: Boolean(form.wallet_status),
        hmac: form.hmac,
        type: form.type,
      };
    } else if (gateway.key === "kashier") {
      payload = {
        ...payload,
        api_key: form.api_key,
        secret_key: form.secret_key,
        merchant_id: form.merchant_id,
      };
    } else if (gateway.key === "fawry") {
      payload = {
        ...payload,
        merchant_code: form.merchant_code || null,
        merchant_secret_key: form.merchant_secret_key,
        fawry_base_url: form.fawry_base_url,
      };
    }

    if (logoFile || walletLogoFile) {
      const fd = new FormData();
      Object.entries(payload).forEach(([k, v]) => {
        if (v === undefined) return;
        if (v === null) {
          if (k === "wallet_logo") fd.append(k, "");
          return;
        }
        if (typeof v === "object") {
          fd.append(k, JSON.stringify(v));
        } else {
          fd.append(k, String(v));
        }
      });
      if (logoFile) fd.append("logo", logoFile);
      if (walletLogoFile) fd.append("wallet_logo", walletLogoFile);
      mutation.mutate(fd);
      return;
    }

    mutation.mutate(payload);
  };

  if (isLoading) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        {t("Loading {gateway} settings...", { gateway: gateway.label })}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {gateway.section !== "wallet" && (
          <>
            <div className="space-y-2">
              <Label>
                {t("Display Name (Arabic)")} <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.name_ar}
                onChange={(e) => setForm({ ...form, name_ar: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Display Name (English)")}</Label>
              <Input
                value={form.name_en}
                onChange={(e) => setForm({ ...form, name_en: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>
                {t("Logo")} {!existing && <span className="text-destructive">*</span>}
              </Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setLogoFile(f);
                    setForm((prev) => ({ ...prev, logo: URL.createObjectURL(f) }));
                  }
                }}
              />
              {form.logo && (
                <img
                  src={form.logo}
                  alt={gateway.label}
                  className="mt-2 h-12 w-auto rounded border bg-white object-contain p-1"
                />
              )}
            </div>

            <div className="flex items-center gap-3 pt-7">
              <Switch
                checked={form.status}
                onCheckedChange={(v) => setForm({ ...form, status: v })}
              />
              <Label>{t("Active")}</Label>
            </div>
          </>
        )}

        {gateway.key === "gedia" && (
          <>
            <div className="space-y-2">
              <Label>{t("Public Key")} *</Label>
              <Input
                value={form.public_key}
                onChange={(e) => setForm({ ...form, public_key: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>{t("API Password")} *</Label>
              <Input
                value={form.api_password}
                onChange={(e) => setForm({ ...form, api_password: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Environment")}</Label>
              <Select
                value={form.environment}
                onValueChange={(v) => setForm({ ...form, environment: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="egypt">{t("Egypt")}</SelectItem>
                  <SelectItem value="saudi_arabia">{t("Saudi Arabia")}</SelectItem>
                  <SelectItem value="uae">{t("UAE")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {gateway.key === "paymob" && gateway.section !== "wallet" && (
          <>
            <div className="space-y-2">
              <Label>{t("API Key")} *</Label>
              <Input
                value={form.api_key}
                onChange={(e) => setForm({ ...form, api_key: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Iframe ID")} ({t("Card payment")})</Label>
              <Input
                value={form.iframe_id}
                onChange={(e) => setForm({ ...form, iframe_id: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Integration ID")} ({t("Card payment")})</Label>
              <Input
                value={form.integration_id}
                onChange={(e) =>
                  setForm({ ...form, integration_id: e.target.value })
                }
              />
            </div>
            <p className="text-sm text-muted-foreground md:col-span-2">
              {t("Enter both card IDs to enable card payments. Configure Vodafone Cash in its separate tab.")}
            </p>
            <div className="space-y-2">
              <Label>{t("HMAC")} *</Label>
              <Input
                value={form.hmac}
                onChange={(e) => setForm({ ...form, hmac: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Mode")}</Label>
              <Select
                value={form.type}
                onValueChange={(v) => setForm({ ...form, type: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="test">{t("Test")}</SelectItem>
                  <SelectItem value="live">{t("Live")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {gateway.key === "paymob" && gateway.section === "wallet" && (
          <>
            <div className="space-y-1 md:col-span-2">
              <h3 className="text-lg font-semibold">
                {t("Vodafone Cash (Paymob Mobile Wallet)")}
              </h3>
              <p className="text-sm text-muted-foreground">
                {t("These settings control Vodafone Cash separately from Paymob card payments. Shared Paymob credentials are managed in the Paymob Cards tab.")}
              </p>
            </div>
            <div className="space-y-2">
              <Label>{t("Wallet Integration ID")}</Label>
              <Input
                value={form.wallet_integration_id}
                onChange={(e) =>
                  setForm({ ...form, wallet_integration_id: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Wallet Name (Arabic)")}</Label>
              <Input
                value={form.wallet_name_ar}
                onChange={(e) =>
                  setForm({ ...form, wallet_name_ar: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Wallet Name (English)")}</Label>
              <Input
                value={form.wallet_name_en}
                onChange={(e) =>
                  setForm({ ...form, wallet_name_en: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Wallet Logo")}</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setWalletLogoFile(file);
                    setForm((prev) => ({
                      ...prev,
                      wallet_logo: URL.createObjectURL(file),
                    }));
                  }
                }}
              />
              {form.wallet_logo && (
                <div className="flex items-center gap-2">
                  <img
                    src={form.wallet_logo}
                    alt={t("Wallet Logo")}
                    className="h-12 w-auto rounded border bg-white object-contain p-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={t("Remove wallet logo")}
                    onClick={() => {
                      setWalletLogoFile(null);
                      setForm((prev) => ({ ...prev, wallet_logo: "" }));
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 pt-7">
              <Switch
                checked={form.wallet_status}
                onCheckedChange={(value) =>
                  setForm({ ...form, wallet_status: value })
                }
              />
              <Label>{t("Vodafone Cash Active")}</Label>
            </div>
          </>
        )}

        {gateway.key === "kashier" && (
          <>
            <div className="space-y-2">
              <Label>{t("API Key *")}</Label>
              <Input
                value={form.api_key}
                onChange={(e) => setForm({ ...form, api_key: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Secret Key")} *</Label>
              <Input
                value={form.secret_key}
                onChange={(e) => setForm({ ...form, secret_key: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Merchant ID")} *</Label>
              <Input
                value={form.merchant_id}
                onChange={(e) =>
                  setForm({ ...form, merchant_id: e.target.value })
                }
                required
              />
            </div>
          </>
        )}

        {gateway.key === "fawry" && (
          <>
            <div className="space-y-2">
              <Label>{t("Merchant Code")}</Label>
              <Input
                value={form.merchant_code}
                onChange={(e) =>
                  setForm({ ...form, merchant_code: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Merchant Secret Key")} *</Label>
              <Input
                value={form.merchant_secret_key}
                onChange={(e) =>
                  setForm({ ...form, merchant_secret_key: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Fawry Environment")}</Label>
              <Select
                value={form.fawry_base_url}
                onValueChange={(v) => setForm({ ...form, fawry_base_url: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Staging">{t("Staging")}</SelectItem>
                  <SelectItem value="Live">{t("Live")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {callbackUrl && (
          <div className="space-y-2 md:col-span-2">
            <Label>{t("Callback URL (Read-only)")}</Label>
            <Input value={callbackUrl} readOnly className="bg-muted" />
            {gateway.key === "paymob" && (
              <p className="text-sm text-muted-foreground">
                {t("Set this same full callback URL in the Paymob Mobile Wallet Integration settings.")}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-end pt-4 border-t">
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <Loader2 className="me-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="me-2 h-4 w-4" />
          )}
          {t("Save {gateway} Settings", { gateway: gateway.label })}
        </Button>
      </div>
    </form>
  );
}

export default function PaymentGateways() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState("gedia");
  const currentGateway =
    GATEWAYS.find((gateway) => (gateway.tabKey || gateway.key) === activeTab) ||
    GATEWAYS[0];

  return (
    <Card className="mx-auto max-w-5xl rounded-2xl border-border/70 shadow-lg">
      <CardHeader className="border-b border-border/50">
        <div className="flex items-center gap-2">
          <Landmark className="h-5 w-5 text-primary" />
          <CardTitle className="text-2xl font-bold">{t("Payment Gateways")}</CardTitle>
        </div>
        <CardDescription>
          {t("Configure your store's payment gateway credentials and callback settings.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6 space-y-6">
        <div className="flex flex-wrap gap-2 border-b pb-4">
          {GATEWAYS.map((g) => (
            <Button
              key={g.tabKey || g.key}
              type="button"
              variant={activeTab === (g.tabKey || g.key) ? "default" : "outline"}
              onClick={() => setActiveTab(g.tabKey || g.key)}
            >
              {t(g.label)}
            </Button>
          ))}
        </div>

        <GatewayConfigPanel key={currentGateway.key} gateway={currentGateway} />
      </CardContent>
    </Card>
  );
}
