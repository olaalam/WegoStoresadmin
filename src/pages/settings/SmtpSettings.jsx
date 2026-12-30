import { useState } from "react";
import { Loader2, Mail, Save, Send } from "lucide-react";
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
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";

const EMPTY_FORM = {
  mail_host: "",
  mail_port: "",
  mail_username: "",
  mail_password: "",
  mail_encryption: "ssl",
  mail_from_address: "",
  mail_from_name: "",
};

function SmtpForm({ smtp }) {
  const { t } = useI18n();
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    ...(smtp
      ? {
          mail_host: smtp.mail_host || "",
          mail_port: smtp.mail_port ?? "",
          mail_username: smtp.mail_username || "",
          mail_password: smtp.mail_password || "",
          mail_encryption: smtp.mail_encryption || "ssl",
          mail_from_address: smtp.mail_from_address || "",
          mail_from_name: smtp.mail_from_name || "",
        }
      : {}),
  }));
  const [testEmail, setTestEmail] = useState("");

  const saveMutation = useMutation({
    url: "/sub_admin/smtp",
    method: smtp ? "put" : "post",
    invalidateKeys: [["smtp-settings"]],
    successMessage: smtp
      ? "SMTP settings updated successfully"
      : "SMTP settings created successfully",
    errorMessage: "Could not save SMTP settings",
  });
  const testMutation = useMutation({
    url: "/sub_admin/smtp/test",
    method: "post",
    successMessage: "Test email sent successfully",
    errorMessage: "Could not test SMTP settings",
  });

  const setField = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    saveMutation.mutate({
      ...form,
      mail_port: Number(form.mail_port),
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("SMTP settings")}</CardTitle>
          <CardDescription>
            {t("Configure the mail server used for store notifications and password resets.")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="smtp-host">{t("Mail host *")}</Label>
                <Input
                  id="smtp-host"
                  value={form.mail_host}
                  onChange={(event) => setField("mail_host", event.target.value)}
                  placeholder={t("smtp.gmail.com")}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="smtp-port">{t("Mail port *")}</Label>
                <Input
                  id="smtp-port"
                  type="number"
                  min={1}
                  max={65535}
                  value={form.mail_port}
                  onChange={(event) => setField("mail_port", event.target.value)}
                  placeholder="465"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="smtp-username">{t("Username *")}</Label>
                <Input
                  id="smtp-username"
                  value={form.mail_username}
                  onChange={(event) =>
                    setField("mail_username", event.target.value)
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="smtp-password">{t("Password *")}</Label>
                <Input
                  id="smtp-password"
                  type="password"
                  value={form.mail_password}
                  onChange={(event) =>
                    setField("mail_password", event.target.value)
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>{t("Encryption *")}</Label>
                <Select
                  value={form.mail_encryption}
                  onValueChange={(value) =>
                    setField("mail_encryption", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ssl">{t("SSL")}</SelectItem>
                    <SelectItem value="tls">{t("TLS")}</SelectItem>
                    <SelectItem value="none">{t("None")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="smtp-from-address">{t("From address *")}</Label>
                <Input
                  id="smtp-from-address"
                  type="email"
                  value={form.mail_from_address}
                  onChange={(event) =>
                    setField("mail_from_address", event.target.value)
                  }
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="smtp-from-name">{t("From name *")}</Label>
                <Input
                  id="smtp-from-name"
                  value={form.mail_from_name}
                  onChange={(event) =>
                    setField("mail_from_name", event.target.value)
                  }
                  required
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? (
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="me-2 h-4 w-4" />
                )}
                {t("Save SMTP settings")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("Test SMTP connection")}</CardTitle>
          <CardDescription>
            {t("Send a test email using the saved SMTP settings.")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              testMutation.mutate({ email: testEmail.trim() });
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <div className="flex-1 space-y-2">
              <Label htmlFor="smtp-test-email">{t("Recipient email *")}</Label>
              <Input
                id="smtp-test-email"
                type="email"
                value={testEmail}
                onChange={(event) => setTestEmail(event.target.value)}
                required
                disabled={!smtp}
              />
            </div>
            <Button
              type="submit"
              className="sm:mt-7"
              disabled={!smtp || testMutation.isPending}
            >
              {testMutation.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="me-2 h-4 w-4" />
              )}
              {t("Send test email")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SmtpSettings() {
  const { t } = useI18n();
  const { data, isLoading, isError, refetch } = useGet({
    key: ["smtp-settings"],
    url: "/sub_admin/smtp",
  });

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
            {t("Could not load SMTP settings.")}
          </p>
          <Button variant="outline" onClick={() => refetch()}>
            {t("Try again")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-muted p-3">
          <Mail className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("SMTP Settings")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("Manage mail server credentials and test email delivery.")}
          </p>
        </div>
      </div>
      <SmtpForm key={data?.data?.smtp?.updatedAt || "new"} smtp={data?.data?.smtp} />
    </div>
  );
}
