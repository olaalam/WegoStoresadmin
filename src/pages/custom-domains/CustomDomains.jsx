import { useState } from "react";
import { CheckCircle2, CircleAlert, Globe2, Loader2, ShieldCheck, Trash2 } from "lucide-react";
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
import DeleteDialog from "@/components/DeleteDialog";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { extractApiError } from "@/lib/axios";
import { useI18n } from "@/i18n/I18nProvider";

const ENDPOINT = "/sub_admin/custom_domains";

function formatDate(value, language) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(language === "ar" ? "ar" : "en");
}

function StatusBadge({ status }) {
  const { t } = useI18n();
  const styles = {
    pending_dns: "border-amber-300 bg-amber-50 text-amber-800",
    active: "border-zinc-300 bg-zinc-100 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100",
    failed: "border-destructive/30 bg-destructive/10 text-destructive",
    disabled: "border-border bg-muted text-muted-foreground",
  };
  const labels = {
    pending_dns: "DNS pending",
    active: "Active",
    failed: "Failed",
    disabled: "Disabled",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
        styles[status] || styles.disabled
      }`}
    >
      {t(labels[status] || status || "Unknown")}
    </span>
  );
}

export default function CustomDomains() {
  const { language, t } = useI18n();
  const [customDomain, setCustomDomain] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionResult, setActionResult] = useState(null);

  const {
    data: domainResponse,
    isLoading: domainsLoading,
    isError: domainsError,
    error: domainsErrorDetails,
    refetch: refetchDomains,
  } = useGet({
    key: ["custom-domains"],
    url: ENDPOINT,
  });
  const {
    data: serverInfoResponse,
    isLoading: serverInfoLoading,
    isError: serverInfoError,
    error: serverInfoErrorDetails,
    refetch: refetchServerInfo,
  } = useGet({
    key: ["custom-domain-server-info"],
    url: `${ENDPOINT}/server-info`,
  });

  const domain = domainResponse?.data?.domains?.[0];
  const serverInfo = serverInfoResponse?.data;
  const hasAssignedDomain =
    Boolean(domain?.custom_domain) && domain.custom_domain_status !== "disabled";
  const dnsRecords = serverInfo?.dnsRecords || actionResult?.dns_instructions || [];

  const assignMutation = useMutation({
    url: ENDPOINT,
    method: "POST",
    invalidateKeys: [["custom-domains"], ["custom-domain-server-info"]],
    successMessage: "Custom domain assigned",
    onSuccess: (response) => {
      setCustomDomain("");
      setActionResult(response?.data || null);
    },
  });

  const verifyMutation = useMutation({
    url: ({ id }) => `${ENDPOINT}/${id}/verify-dns`,
    method: "POST",
    invalidateKeys: [["custom-domains"], ["custom-domain-server-info"]],
    successMessage: "DNS verification completed",
    onSuccess: (response) => setActionResult(response?.data || null),
  });

  const sslMutation = useMutation({
    url: ({ id }) => `${ENDPOINT}/${id}/ssl`,
    method: "POST",
    invalidateKeys: [["custom-domains"]],
    successMessage: "SSL certificate installed",
    onSuccess: (response) => setActionResult(response?.data || null),
  });

  const handleAssign = (event) => {
    event.preventDefault();
    const value = customDomain.trim();
    if (!value) {
      toast.error(t("Enter a custom domain"));
      return;
    }
    assignMutation.mutate({ custom_domain: value });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Card className="rounded-2xl border-border/70 shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Globe2 className="h-5 w-5 text-primary" />
            <CardTitle className="text-2xl">{t("Custom Domain")}</CardTitle>
          </div>
          <CardDescription>
            {t("Connect your own domain to your store and configure DNS and SSL.")}
          </CardDescription>
        </CardHeader>
      </Card>

      <Card className="rounded-2xl border-border/70">
        <CardHeader>
          <CardTitle className="text-lg">{t("Server DNS Information")}</CardTitle>
          <CardDescription>
            {t("Add the following records at your domain provider before verifying DNS.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {serverInfoLoading ? (
            <p className="text-sm text-muted-foreground">{t("Loading DNS information...")}</p>
          ) : serverInfoError ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p role="alert" className="text-sm text-destructive">
                {t("Could not load DNS information: {error}", {
                  error: extractApiError(serverInfoErrorDetails),
                })}
              </p>
              <Button variant="outline" size="sm" onClick={() => refetchServerInfo()}>
                {t("Try again")}
              </Button>
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">{t("Server IP")}</p>
                  <p className="mt-1 break-all text-sm font-semibold">
                    {serverInfo?.serverIp || "—"}
                  </p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">{t("CNAME target")}</p>
                  <p className="mt-1 break-all text-sm font-semibold">
                    {serverInfo?.cnameTarget || "—"}
                  </p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">{t("Web root")}</p>
                  <p className="mt-1 break-all text-sm font-semibold">
                    {serverInfo?.wwwRoot || "—"}
                  </p>
                </div>
              </div>

              {dnsRecords.length > 0 && (
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/40 text-start text-xs text-muted-foreground">
                        <th className="px-3 py-2">{t("Type")}</th>
                        <th className="px-3 py-2">{t("Host")}</th>
                        <th className="px-3 py-2">{t("Value")}</th>
                        <th className="px-3 py-2">{t("Description")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {dnsRecords.map((record, index) => (
                        <tr key={`${record.type}-${record.host}-${index}`}>
                          <td className="px-3 py-2 font-semibold">{record.type}</td>
                          <td className="px-3 py-2 font-mono text-xs">{record.host}</td>
                          <td className="px-3 py-2 font-mono text-xs">{record.value}</td>
                          <td className="px-3 py-2 text-xs text-muted-foreground">
                            {t(record.description)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {serverInfo?.instructions && (
                <p className="rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">
                  {serverInfo.instructions[language] ||
                    serverInfo.instructions.en ||
                    serverInfo.instructions.ar}
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {domainsLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : domainsError ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
            <p role="alert" className="text-sm text-destructive">
              {t("Could not load custom domain settings: {error}", {
                error: extractApiError(domainsErrorDetails),
              })}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetchDomains()}>
              {t("Try again")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {domain?.custom_domain && (
            <Card className="rounded-2xl border-border/70">
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-lg">{t("Your Domain")}</CardTitle>
                    <CardDescription className="mt-1 break-all text-base font-semibold text-foreground">
                      {domain.custom_domain}
                    </CardDescription>
                  </div>
                  <StatusBadge status={domain.custom_domain_status} />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <p>
                    <span className="text-muted-foreground">{t("SSL: ")}</span>
                    {t(domain.custom_domain_ssl ? "Installed" : "Not installed")}
                  </p>
                  <p>
                    <span className="text-muted-foreground">{t("Created")}: </span>
                    {formatDate(domain.custom_domain_created_at, language)}
                  </p>
                  <p>
                    <span className="text-muted-foreground">{t("DNS verified: ")}</span>
                    {formatDate(domain.custom_domain_verified_at, language)}
                  </p>
                  <p>
                    <span className="text-muted-foreground">{t("Store subdomain: ")}</span>
                    {domain.subdomain || "—"}
                  </p>
                </div>

                {actionResult?.dns_status && (
                  <div className="flex items-start gap-2 rounded-lg border p-3 text-sm">
                    {actionResult.dns_status.pointed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600 dark:text-zinc-300" />
                    ) : (
                      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    )}
                    <div>
                      <p className="font-semibold">
                        {actionResult.dns_status.pointed
                          ? t("DNS points to this server.")
                          : t("DNS is not pointing to this server yet.")}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t("Expected IP: {ip}", {
                          ip: actionResult.dns_status.expectedIp || "—",
                        })}
                        {actionResult.dns_status.currentIps?.length
                          ? ` · ${t("Current IPs: {ips}", {
                              ips: actionResult.dns_status.currentIps.join(", "),
                            })}`
                          : ""}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 border-t pt-4">
                  <Button
                    variant="outline"
                    disabled={verifyMutation.isPending || domain.custom_domain_status === "disabled"}
                    onClick={() =>
                      verifyMutation.mutate({ id: domain.id, data: undefined })
                    }
                  >
                    {verifyMutation.isPending ? (
                      <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="me-2 h-4 w-4" />
                    )}
                    {t("Verify DNS")}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={
                      sslMutation.isPending ||
                      domain.custom_domain_status !== "active" ||
                      Boolean(domain.custom_domain_ssl)
                    }
                    onClick={() =>
                      sslMutation.mutate({ id: domain.id, data: undefined })
                    }
                  >
                    {sslMutation.isPending ? (
                      <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="me-2 h-4 w-4" />
                    )}
                    {t("Install SSL")}
                  </Button>
                  {domain.custom_domain_status !== "disabled" && (
                    <Button
                      variant="destructive"
                      onClick={() => setDeleteOpen(true)}
                    >
                      <Trash2 className="me-2 h-4 w-4" />
                      {t("Remove domain")}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {!hasAssignedDomain && (
            <Card className="rounded-2xl border-border/70">
              <CardHeader>
                <CardTitle className="text-lg">{t("Connect a Custom Domain")}</CardTitle>
                <CardDescription>
                  {t("Enter the domain you own. Domains under wegostores.com are not supported.")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAssign} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="flex-1 space-y-2">
                    <Label htmlFor="custom-domain">{t("Domain name")}</Label>
                    <Input
                      id="custom-domain"
                      placeholder="myshop.com"
                      autoComplete="url"
                      value={customDomain}
                      onChange={(event) => setCustomDomain(event.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={assignMutation.isPending}>
                    {assignMutation.isPending && (
                      <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    )}
                    {t("Connect domain")}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {domain?.id && (
        <DeleteDialog
          isOpen={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          apiUrl={ENDPOINT}
          onSuccessKey={["custom-domains"]}
          id={domain.id}
          title="Remove custom domain?"
          description="This removes the custom domain and its Plesk website configuration. Your store's default subdomain will remain available."
        />
      )}
    </div>
  );
}
