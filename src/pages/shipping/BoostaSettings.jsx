import { useState } from "react";
import { Loader2, Save, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { extractApiError } from "@/lib/axios";
import { useI18n } from "@/i18n/I18nProvider";

const ENDPOINT = "/sub_admin/boosta";

export default function BoostaSettings() {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useGet({
    key: ["boosta-settings"],
    url: ENDPOINT,
  });

  if (isLoading) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        {t("Loading Boosta settings...")}
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="mx-auto max-w-4xl">
        <CardContent className="space-y-4 pt-6">
          <p role="alert" className="text-sm text-destructive">
            {t("Could not load Boosta settings: {error}", {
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

  return <BoostaSettingsForm existing={data?.data?.boosta} />;
}

function BoostaSettingsForm({ existing }) {
  const { t } = useI18n();
  const [form, setForm] = useState(() => ({
    api_key: existing?.api_key || "",
    business_location_id: existing?.business_location_id || "",
    webhook_secret: existing?.webhook_secret || "",
    environment: existing?.environment || "Live",
    status: existing?.status !== undefined ? Boolean(existing.status) : true,
  }));
  const mutation = useMutation({
    url: ENDPOINT,
    method: "POST",
    invalidateKeys: [["boosta-settings"]],
    successMessage: "Boosta settings saved",
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const apiKey = form.api_key.trim();
    if (!apiKey) {
      toast.error(t("Bosta API key is required"));
      return;
    }

    mutation.mutate({
      api_key: apiKey,
      business_location_id: form.business_location_id.trim() || null,
      webhook_secret: form.webhook_secret.trim() || null,
      environment: form.environment,
      status: Boolean(form.status),
    });
  };

  return (
    <Card className="mx-auto max-w-4xl rounded-2xl border-border/70 shadow-lg">
      <CardHeader className="border-b border-border/50">
        <div className="flex items-center gap-2">
          <Truck className="h-5 w-5 text-primary" />
          <CardTitle className="text-2xl font-bold">{t("Boosta Shipping")}</CardTitle>
        </div>
        <CardDescription>
          {t("Configure the Bosta credentials and environment used for your store's shipments.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="boosta-api-key">
                {t("API Key")}{" "}<span className="text-destructive">*</span>
              </Label>
              <Input
                id="boosta-api-key"
                type="password"
                autoComplete="new-password"
                value={form.api_key}
                onChange={(event) =>
                  setForm((current) => ({ ...current, api_key: event.target.value }))
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="boosta-location">{t("Business Location ID")}</Label>
              <Input
                id="boosta-location"
                value={form.business_location_id}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    business_location_id: event.target.value,
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="boosta-webhook-secret">{t("Webhook Secret")}</Label>
              <Input
                id="boosta-webhook-secret"
                type="password"
                autoComplete="new-password"
                value={form.webhook_secret}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    webhook_secret: event.target.value,
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="boosta-environment">{t("Environment")}</Label>
              <Select
                value={form.environment}
                onValueChange={(environment) =>
                  setForm((current) => ({ ...current, environment }))
                }
              >
                <SelectTrigger id="boosta-environment">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Staging">{t("Staging")}</SelectItem>
                  <SelectItem value="Live">{t("Live")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-3 md:col-span-2">
              <Switch
                id="boosta-status"
                checked={form.status}
                onCheckedChange={(status) =>
                  setForm((current) => ({ ...current, status }))
                }
              />
              <Label htmlFor="boosta-status">{t("Enable Boosta integration")}</Label>
            </div>
          </div>

          <div className="flex justify-end border-t pt-4">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="me-2 h-4 w-4" />
              )}
              {t("Save Boosta Settings")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
