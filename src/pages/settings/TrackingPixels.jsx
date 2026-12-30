import { useState } from "react";
import { BarChart3, Loader2, Save } from "lucide-react";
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

const PIXELS = [
  {
    key: "facebook_pixel",
    title: "Facebook Pixel",
    endpoint: "/sub_admin/facebook_pixels",
    fields: [{ name: "pixel_id", label: "Pixel ID", required: true }],
  },
  {
    key: "tiktok_pixel",
    title: "TikTok Pixel",
    endpoint: "/sub_admin/tiktok_pixels",
    fields: [
      { name: "pixel_id", label: "Pixel ID", required: true },
      { name: "access_token", label: "Events API access token" },
    ],
  },
  {
    key: "google_analytics",
    title: "Google Analytics",
    endpoint: "/sub_admin/google_analytics",
    fields: [
      { name: "tracking_id", label: "Tracking ID", required: true },
      {
        name: "analytics_property_id",
        label: "Analytics property ID",
        required: true,
      },
    ],
  },
];

function PixelFormFields({ config, record }) {
  const { t } = useI18n();
  const [form, setForm] = useState(() => ({
    ...Object.fromEntries(
      config.fields.map(({ name }) => [name, record?.[name] ?? ""])
    ),
    status: record ? Boolean(record.status) : config.key !== "google_analytics",
  }));

  const mutation = useMutation({
    url: config.endpoint,
    method: record ? "put" : "post",
    invalidateKeys: [[config.key]],
    successMessage: t("{name} settings saved successfully", { name: config.title }),
    errorMessage: t("Could not save {name} settings", { name: config.title }),
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const payload = {
      ...Object.fromEntries(
        config.fields.map(({ name }) => [
          name,
          form[name]?.trim() || (name === "access_token" ? null : ""),
        ])
      ),
      status: form.status,
    };
    mutation.mutate(payload);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{config.title}</CardTitle>
        <CardDescription>
          {t("Configure the tracking identifier and enable or disable this integration.")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          {config.fields.map(({ name, label, required }) => (
            <div key={name} className="space-y-2">
              <Label htmlFor={`${config.key}-${name}`}>
                {label}
                {required ? " *" : ""}
              </Label>
              <Input
                id={`${config.key}-${name}`}
                value={form[name]}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    [name]: event.target.value,
                  }))
                }
                required={required}
                placeholder={label}
              />
            </div>
          ))}
          <div className="flex items-center justify-between rounded-lg border p-3 flex-wrap gap-2">
            <div>
              <Label htmlFor={`${config.key}-status`}>{t("Enabled")}</Label>
              <p className="text-xs text-muted-foreground">
                {t("Allow this integration to collect data.")}
              </p>
            </div>
            <Switch
              id={`${config.key}-status`}
              checked={form.status}
              onCheckedChange={(checked) =>
                setForm((current) => ({ ...current, status: checked }))
              }
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="me-2 h-4 w-4" />
              )}
              {t("Save settings")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function PixelForm({ config }) {
  const { t } = useI18n();
  const { data, isLoading, isError, refetch } = useGet({
    key: [config.key],
    url: config.endpoint,
  });
  const record = data?.data?.[config.key] ?? null;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-sm text-destructive">
            {t("Could not load")}{" "}{config.title}{" "}{t("settings.")}
          </p>
          <Button variant="outline" onClick={() => refetch()}>
            {t("Try again")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <PixelFormFields
      key={record?.updatedAt ?? "new"}
      config={config}
      record={record}
    />
  );
}

export default function TrackingPixels() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-muted p-3">
          <BarChart3 className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {t("Tracking & Analytics")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("Manage Facebook, TikTok, and Google Analytics integrations.")}
          </p>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {PIXELS.map((config) => (
          <PixelForm key={config.key} config={config} />
        ))}
      </div>
    </div>
  );
}
