import { useMemo, useState } from "react";
import {
  BarChart3,
  Loader2,
  Megaphone,
  RefreshCw,
  Save,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";

const EMPTY_FORM = {
  ad_account_id: "",
  access_token: "",
  app_id: "",
  app_secret: "",
  pixel_id: "",
  api_version: "v21.0",
  status: true,
};

const DATE_PRESETS = [
  ["today", "Today"],
  ["yesterday", "Yesterday"],
  ["last_3d", "Last 3 days"],
  ["last_7d", "Last 7 days"],
  ["last_14d", "Last 14 days"],
  ["last_28d", "Last 28 days"],
  ["last_30d", "Last 30 days"],
  ["last_90d", "Last 90 days"],
  ["this_month", "This month"],
  ["last_month", "Last month"],
  ["this_quarter", "This quarter"],
  ["last_quarter", "Last quarter"],
  ["this_year", "This year"],
  ["last_year", "Last year"],
  ["maximum", "Maximum"],
];

const LEVELS = ["account", "campaign", "adset", "ad"];

function formatNumber(value, language, options = {}) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return new Intl.NumberFormat(language, options).format(number);
}

function formatMetric(value, language, suffix = "") {
  return `${formatNumber(value, language, {
    maximumFractionDigits: 2,
  })}${suffix}`;
}

function MetaAdsSettings({ metaAds }) {
  const { t } = useI18n();
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    ...(metaAds
      ? {
          ad_account_id: metaAds.ad_account_id || "",
          access_token: metaAds.access_token || "",
          app_id: metaAds.app_id || "",
          app_secret: metaAds.app_secret || "",
          pixel_id: metaAds.pixel_id || "",
          api_version: metaAds.api_version || "v21.0",
          status: Boolean(metaAds.status),
        }
      : {}),
  }));

  const mutation = useMutation({
    url: "/sub_admin/meta_ads",
    method: "put",
    invalidateKeys: [["meta-ads-settings"], ["meta-ads-insights"]],
    successMessage: metaAds
      ? "Meta Ads settings updated successfully"
      : "Meta Ads settings created successfully",
    errorMessage: "Could not save Meta Ads settings",
  });

  const setField = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    mutation.mutate({
      ...form,
      ad_account_id: form.ad_account_id.trim(),
      access_token: form.access_token.trim(),
      app_id: form.app_id.trim() || null,
      app_secret: form.app_secret.trim() || null,
      pixel_id: form.pixel_id.trim() || null,
      api_version: form.api_version.trim() || "v21.0",
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <CardTitle>{t("Meta Ads configuration")}</CardTitle>
            <CardDescription>
              {t("Connect your Meta ad account and manage integration status.")}
            </CardDescription>
          </div>
          <Badge variant={form.status ? "default" : "secondary"}>
            {form.status ? t("Enabled") : t("Disabled")}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="meta-ad-account">{t("Ad account ID *")}</Label>
              <Input
                id="meta-ad-account"
                value={form.ad_account_id}
                onChange={(event) =>
                  setField("ad_account_id", event.target.value)
                }
                placeholder={t("123456789012345 or act_123456789012345")}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="meta-api-version">{t("API version *")}</Label>
              <Input
                id="meta-api-version"
                value={form.api_version}
                onChange={(event) =>
                  setField("api_version", event.target.value)
                }
                placeholder="v21.0"
                required
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="meta-access-token">{t("Access token *")}</Label>
              <Input
                id="meta-access-token"
                type="password"
                value={form.access_token}
                onChange={(event) =>
                  setField("access_token", event.target.value)
                }
                placeholder={t("Meta System User access token")}
                required
                autoComplete="off"
              />
              <p className="text-xs text-muted-foreground">
                {t("The token must have ads_read permission.")}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="meta-app-id">{t("App ID")}</Label>
              <Input
                id="meta-app-id"
                value={form.app_id}
                onChange={(event) => setField("app_id", event.target.value)}
                placeholder={t("Meta app ID")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="meta-app-secret">{t("App secret")}</Label>
              <Input
                id="meta-app-secret"
                type="password"
                value={form.app_secret}
                onChange={(event) =>
                  setField("app_secret", event.target.value)
                }
                placeholder={t("Optional")}
                autoComplete="off"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="meta-pixel-id">{t("Pixel ID")}</Label>
              <Input
                id="meta-pixel-id"
                value={form.pixel_id}
                onChange={(event) => setField("pixel_id", event.target.value)}
                placeholder={t("Meta Pixel ID")}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-4 flex-wrap gap-2">
            <div>
              <Label htmlFor="meta-status">{t("Enable integration")}</Label>
              <p className="text-xs text-muted-foreground">
                {t("Allow the dashboard to request Meta Ads insights.")}
              </p>
            </div>
            <Switch
              id="meta-status"
              checked={form.status}
              onCheckedChange={(checked) => setField("status", checked)}
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="me-2 h-4 w-4" />
              )}
              {t("Save Meta Ads settings")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function MetricCard({ label, value, accent = false }) {
  return (
    <Card className={accent ? "border-primary/30 bg-primary/5" : undefined}>
      <CardContent className="pt-6">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
      </CardContent>
    </Card>
  );
}

function MetaAdsInsights({ enabled }) {
  const { t, language } = useI18n();
  const [filters, setFilters] = useState({
    date_preset: "last_30d",
    since: "",
    until: "",
    level: "account",
    conversion_action: "purchase",
  });
  const [appliedFilters, setAppliedFilters] = useState(filters);

  const params = useMemo(() => {
    const next = {
      level: appliedFilters.level,
      conversion_action: appliedFilters.conversion_action,
    };
    if (appliedFilters.since && appliedFilters.until) {
      next.since = appliedFilters.since;
      next.until = appliedFilters.until;
    } else {
      next.date_preset = appliedFilters.date_preset;
    }
    return next;
  }, [appliedFilters]);

  const { data, isLoading, isError, refetch } = useGet({
    key: ["meta-ads-insights"],
    url: "/sub_admin/meta_ads/insights",
    params,
    enabled,
  });

  const insights = data?.data;
  const summary = insights?.summary;
  const items = Array.isArray(insights?.items) ? insights.items : [];
  const customRangeIsInvalid =
    Boolean(filters.since) !== Boolean(filters.until) ||
    Boolean(filters.since && filters.until && filters.since > filters.until);

  const handleApply = (event) => {
    event.preventDefault();
    if (customRangeIsInvalid) return;
    setAppliedFilters(filters);
  };

  if (!enabled) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Megaphone className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="font-medium">{t("Meta Ads insights are unavailable")}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Save valid credentials and enable the integration to view insights.")}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("Insights filters")}</CardTitle>
          <CardDescription>
            {t("Choose a preset period or provide a custom date range.")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleApply}
            className="grid gap-4 md:grid-cols-2 xl:grid-cols-5"
          >
            <div className="space-y-2">
              <Label>{t("Date preset")}</Label>
              <Select
                value={filters.date_preset}
                onValueChange={(value) =>
                  setFilters((current) => ({
                    ...current,
                    date_preset: value,
                    since: "",
                    until: "",
                  }))
                }
                disabled={Boolean(filters.since || filters.until)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DATE_PRESETS.map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="meta-since">{t("From")}</Label>
              <Input
                id="meta-since"
                type="date"
                value={filters.since}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    since: event.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="meta-until">{t("To")}</Label>
              <Input
                id="meta-until"
                type="date"
                value={filters.until}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    until: event.target.value,
                  }))
                }
                aria-invalid={customRangeIsInvalid}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Level")}</Label>
              <Select
                value={filters.level}
                onValueChange={(value) =>
                  setFilters((current) => ({ ...current, level: value }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEVELS.map((level) => (
                    <SelectItem key={level} value={level}>
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="meta-conversion-action">{t("Conversion action")}</Label>
              <Input
                id="meta-conversion-action"
                value={filters.conversion_action}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    conversion_action: event.target.value,
                  }))
                }
                placeholder={t("purchase")}
              />
            </div>
            <div className="md:col-span-2 xl:col-span-5 flex items-center justify-between gap-3 flex-wrap">
              {customRangeIsInvalid ? (
                <p className="text-sm text-destructive">
                  {t("Enter both dates and ensure the start date is not after the end date.")}
                </p>
              ) : (
                <span />
              )}
              <Button type="submit" disabled={customRangeIsInvalid}>
                {t("Apply filters")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {isLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : isError ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <p className="text-sm text-destructive">
              {t("Could not load Meta Ads insights.")}
            </p>
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCw className="me-2 h-4 w-4" />
              {t("Try again")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {insights?.account && (
            <Card>
              <CardHeader>
                <CardTitle>{insights.account.name || t("Ad account")}</CardTitle>
                <CardDescription>
                  {insights.account.id} · {insights.account.currency} ·{" "}
                  {insights.account.timezone_name}
                </CardDescription>
              </CardHeader>
            </Card>
          )}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Conversion rate"
              value={formatMetric(summary?.conversion_rate, language, "%")}
              accent
            />
            <MetricCard
              label="Conversions"
              value={formatNumber(summary?.conversions, language)}
            />
            <MetricCard
              label="Conversion value"
              value={formatNumber(summary?.conversion_value, language, {
                maximumFractionDigits: 2,
              })}
            />
            <MetricCard
              label="ROAS"
              value={formatMetric(summary?.roas, language)}
            />
            <MetricCard
              label="Spend"
              value={formatNumber(summary?.spend, language, {
                maximumFractionDigits: 2,
              })}
            />
            <MetricCard
              label="Cost per conversion"
              value={formatNumber(summary?.cost_per_conversion, language, {
                maximumFractionDigits: 2,
              })}
            />
            <MetricCard
              label="Impressions"
              value={formatNumber(summary?.impressions, language)}
            />
            <MetricCard
              label="CTR"
              value={formatMetric(summary?.ctr, language, "%")}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{t("Performance details")}</CardTitle>
              <CardDescription>
                {summary?.date_start && summary?.date_stop
                  ? `${summary.date_start} – ${summary.date_stop}`
                  : t("Meta Ads performance for the selected period")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {items.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {t("No insights found for this period.")}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-start text-muted-foreground">
                        <th className="px-3 py-3 font-medium">{t("Item")}</th>
                        <th className="px-3 py-3 font-medium">{t("Spend")}</th>
                        <th className="px-3 py-3 font-medium">{t("Conversions")}</th>
                        <th className="px-3 py-3 font-medium">{t("Conv. rate")}</th>
                        <th className="px-3 py-3 font-medium">{t("ROAS")}</th>
                        <th className="px-3 py-3 font-medium">{t("Clicks")}</th>
                        <th className="px-3 py-3 font-medium">{t("Impressions")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, index) => (
                        <tr
                          key={
                            item.campaign_id ||
                            item.adset_id ||
                            item.ad_id ||
                            `${item.date_start}-${index}`
                          }
                          className="border-b last:border-0"
                        >
                          <td className="max-w-64 px-3 py-3 font-medium">
                            {item.campaign_name ||
                              item.adset_name ||
                              item.ad_name ||
                              item.account_name ||
                              item.id ||
                              "—"}
                          </td>
                          <td className="px-3 py-3">
                            {formatNumber(item.spend, language, {
                              maximumFractionDigits: 2,
                            })}
                          </td>
                          <td className="px-3 py-3">
                            {formatNumber(item.conversions, language)}
                          </td>
                          <td className="px-3 py-3">
                            {formatMetric(item.conversion_rate, language, "%")}
                          </td>
                          <td className="px-3 py-3">
                            {formatMetric(item.roas, language)}
                          </td>
                          <td className="px-3 py-3">
                            {formatNumber(item.clicks, language)}
                          </td>
                          <td className="px-3 py-3">
                            {formatNumber(item.impressions, language)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default function MetaAds() {
  const { t } = useI18n();
  const { data, isLoading, isError, refetch } = useGet({
    key: ["meta-ads-settings"],
    url: "/sub_admin/meta_ads",
  });
  const metaAds = data?.data?.meta_ads ?? null;

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-12">
          <p className="text-sm text-destructive">
            {t("Could not load Meta Ads settings.")}
          </p>
          <Button variant="outline" onClick={() => refetch()}>
            {t("Try again")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-muted p-3">
          <TrendingUp className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("Meta Ads")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("Configure Meta Ads and monitor campaign performance.")}
          </p>
        </div>
      </div>

      <MetaAdsSettings key={metaAds?.updatedAt || "new"} metaAds={metaAds} />
      <div className="flex items-center gap-2">
        <BarChart3 className="h-5 w-5" />
        <h2 className="text-xl font-semibold">{t("Meta Ads insights")}</h2>
      </div>
      <MetaAdsInsights enabled={Boolean(metaAds?.status)} />
    </div>
  );
}
