import { useState } from "react";
import {
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Save,
  Upload,
} from "lucide-react";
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

const PROVIDERS = [
  { key: "google", label: "Google OAuth", endpoint: "/sub_admin/oauth_settings/google" },
  { key: "apple", label: "Apple OAuth", endpoint: "/sub_admin/oauth_settings/apple" },
];

function extractOAuthRecord(response, providerKey) {
  const payload = response?.data;
  if (!payload || typeof payload !== "object") return null;
  const candidate =
    payload[providerKey] ??
    payload.oauth_setting ??
    payload.oauth_settings ??
    payload.settings ??
    payload.setting ??
    payload;
  if (candidate && typeof candidate === "object" && "client_id" in candidate) {
    return candidate;
  }
  return null;
}

function GoogleOAuthForm({ existing, endpoint }) {
  const { t } = useI18n();
  const [showSecret, setShowSecret] = useState(false);
  const [form, setForm] = useState(() => ({
    client_id: existing?.client_id || "",
    client_secret: existing?.client_secret || "",
    status: existing?.status !== undefined ? Boolean(existing.status) : true,
  }));

  const mutation = useMutation({
    url: endpoint,
    method: existing ? "put" : "post",
    invalidateKeys: [["oauth-settings", "google"]],
    successMessage: "Google OAuth settings saved",
    errorMessage: "Failed to save Google OAuth settings",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const client_id = form.client_id.trim();
    const client_secret = form.client_secret.trim();

    if (!client_id || !client_secret) {
      toast.error(t("Client ID and Client Secret are required"));
      return;
    }

    mutation.mutate({
      client_id,
      client_secret,
      status: Boolean(form.status),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="google-client-id">
            {t("Client ID")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="google-client-id"
            value={form.client_id}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, client_id: e.target.value }))
            }
            placeholder="your-google-client-id"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="google-client-secret">
            {t("Client Secret")} <span className="text-destructive">*</span>
          </Label>
          <div className="relative">
            <Input
              id="google-client-secret"
              type={showSecret ? "text" : "password"}
              autoComplete="new-password"
              value={form.client_secret}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, client_secret: e.target.value }))
              }
              placeholder="your-google-client-secret"
              className="pe-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowSecret((prev) => !prev)}
              className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label={showSecret ? t("Hide secret") : t("Show secret")}
            >
              {showSecret ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-4 py-3 md:col-span-2 flex-wrap gap-2">
          <div>
            <Label htmlFor="google-status" className="text-sm font-medium">
              {t("Active Status")}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t("Enable or disable Google sign-in for store customers.")}
            </p>
          </div>
          <Switch
            id="google-status"
            checked={Boolean(form.status)}
            onCheckedChange={(checked) =>
              setForm((prev) => ({ ...prev, status: checked }))
            }
          />
        </div>
      </div>

      <div className="flex justify-end border-t pt-4">
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <Loader2 className="me-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="me-2 h-4 w-4" />
          )}
          {t("Save Google Settings")}
        </Button>
      </div>
    </form>
  );
}

function AppleOAuthForm({ existing, endpoint }) {
  const { t } = useI18n();
  const [form, setForm] = useState(() => ({
    client_id: existing?.client_id || "",
    team_id: existing?.team_id || "",
    key_id: existing?.key_id || "",
    private_key: existing?.private_key || "",
    status: existing?.status !== undefined ? Boolean(existing.status) : true,
  }));

  const mutation = useMutation({
    url: endpoint,
    method: existing ? "put" : "post",
    invalidateKeys: [["oauth-settings", "apple"]],
    successMessage: "Apple OAuth settings saved",
    errorMessage: "Failed to save Apple OAuth settings",
  });

  const handleKeyFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setForm((prev) => ({ ...prev, private_key: text.trim() }));
      toast.success(t("Private key loaded from file"));
    } catch {
      toast.error(t("Could not read key file"));
    } finally {
      e.target.value = "";
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const client_id = form.client_id.trim();
    const team_id = form.team_id.trim();
    const key_id = form.key_id.trim();
    const private_key = form.private_key.trim();

    if (!client_id || !team_id || !key_id || !private_key) {
      toast.error(t("All Apple OAuth fields are required"));
      return;
    }

    mutation.mutate({
      client_id,
      team_id,
      key_id,
      private_key,
      status: Boolean(form.status),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="apple-client-id">
            {t("Client ID")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="apple-client-id"
            value={form.client_id}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, client_id: e.target.value }))
            }
            placeholder="your-apple-client-id"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="apple-team-id">
            {t("Team ID")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="apple-team-id"
            value={form.team_id}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, team_id: e.target.value }))
            }
            placeholder="your-apple-team-id"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="apple-key-id">
            {t("Key ID")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="apple-key-id"
            value={form.key_id}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, key_id: e.target.value }))
            }
            placeholder="your-apple-key-id"
            required
          />
        </div>

        <div className="space-y-2 md:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="apple-private-key">
              {t("Private Key")} <span className="text-destructive">*</span>
            </Label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border/70 bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent">
              <Upload className="h-3.5 w-3.5" />
              {t("Upload .p8 File")}
              <input
                type="file"
                accept=".p8,.pem,.key,.txt"
                onChange={handleKeyFileUpload}
                className="hidden"
              />
            </label>
          </div>
          <textarea
            id="apple-private-key"
            rows={5}
            value={form.private_key}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, private_key: e.target.value }))
            }
            placeholder={t("-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----")}
            className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            required
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-4 py-3 md:col-span-3 flex-wrap gap-2">
          <div>
            <Label htmlFor="apple-status" className="text-sm font-medium">
              {t("Active Status")}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t("Enable or disable Apple sign-in for store customers.")}
            </p>
          </div>
          <Switch
            id="apple-status"
            checked={Boolean(form.status)}
            onCheckedChange={(checked) =>
              setForm((prev) => ({ ...prev, status: checked }))
            }
          />
        </div>
      </div>

      <div className="flex justify-end border-t pt-4">
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <Loader2 className="me-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="me-2 h-4 w-4" />
          )}
          {t("Save Apple Settings")}
        </Button>
      </div>
    </form>
  );
}

function OAuthProviderPanel({ provider }) {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useGet({
    key: ["oauth-settings", provider.key],
    url: provider.endpoint,
    retry: false,
  });

  const isNotFound = error?.response?.status === 404;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        {t("Loading {provider} settings...", { provider: t(provider.label) })}
      </div>
    );
  }

  if (isError && !isNotFound) {
    return (
      <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-5">
        <p className="text-sm text-destructive">
          {extractApiError(error, t("Could not load OAuth settings"))}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
          {t("Try again")}
        </Button>
      </div>
    );
  }

  const existing = isNotFound ? null : extractOAuthRecord(data, provider.key);
  const formKey = `${provider.key}-${existing?.id || existing?.updatedAt || "new"}`;

  return provider.key === "google" ? (
    <GoogleOAuthForm
      key={formKey}
      existing={existing}
      endpoint={provider.endpoint}
    />
  ) : (
    <AppleOAuthForm
      key={formKey}
      existing={existing}
      endpoint={provider.endpoint}
    />
  );
}

export default function OAuthSettings() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState("google");
  const currentProvider =
    PROVIDERS.find((p) => p.key === activeTab) || PROVIDERS[0];

  return (
    <Card className="mx-auto max-w-5xl rounded-2xl border-border/70 shadow-lg">
      <CardHeader className="border-b border-border/50">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-primary" />
          <CardTitle className="text-gradient text-2xl font-bold">
            {t("OAuth Settings")}
          </CardTitle>
        </div>
        <CardDescription>
          {t("Configure Google and Apple social login credentials for your store.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 pt-6">
        <div className="flex flex-wrap gap-2 border-b pb-4">
          {PROVIDERS.map((provider) => (
            <Button
              key={provider.key}
              type="button"
              variant={activeTab === provider.key ? "default" : "outline"}
              onClick={() => setActiveTab(provider.key)}
            >
              {t(provider.label)}
            </Button>
          ))}
        </div>

        <OAuthProviderPanel
          key={currentProvider.key}
          provider={currentProvider}
        />
      </CardContent>
    </Card>
  );
}
