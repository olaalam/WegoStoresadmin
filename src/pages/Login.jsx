import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Store,
  Loader2,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Languages,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import api, { extractApiError } from "@/lib/axios";
import { getSubdomainFromHost } from "@/lib/tenantApiUrl";
import useAuthStore from "@/store/useAuthStore";
import { useI18n } from "@/i18n/I18nProvider";

export default function Login() {
  const navigate = useNavigate();
  const { language, setLanguage, isRTL, t } = useI18n();
  const setAuth = useAuthStore((s) => s.setAuth);
  const savedSubdomain = useAuthStore((s) => s.subdomain);

  // Priority: subdomain from the URL, then the saved one from the store
  const [subdomain] = useState(
    getSubdomainFromHost() ||
      import.meta.env.VITE_STORE_SUBDOMAIN ||
      savedSubdomain ||
      ""
  );
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanSubdomain = subdomain.trim();
    const cleanIdentifier = identifier.trim();

    if (!cleanSubdomain) {
      toast.error(
        t("Store subdomain not found in the URL. Open your store admin link.")
      );
      return;
    }

    if (!cleanIdentifier || !password) {
      toast.error(t("Please enter email/phone and password"));
      return;
    }

    setIsLoading(true);
    try {
      const { data } = await api.post(
        "/sub_admin/admins/login",
        {
          identifier: cleanIdentifier,
          password,
        },
        {
          headers: {
            "x-subdomain": cleanSubdomain,
          },
        }
      );
      const token = data?.data?.token;
      const admin = data?.data?.admin;

      if (!token) {
        toast.error(t("Invalid login response from server"));
        return;
      }

      const upgrade = Boolean(data?.data?.upgrade);
      const blockedToUpgrade = Boolean(data?.data?.blocked_to_upgrade);

      setAuth(
        admin,
        token,
        cleanSubdomain,
        upgrade,
        blockedToUpgrade,
        data?.data?.permissions || admin?.permissions || []
      );
      toast.success(data?.data?.message || t("Admin login successful"));
      navigate(blockedToUpgrade ? "/upgrade" : "/home", { replace: true });
    } catch (error) {
      toast.error(
        t(extractApiError(error, "Invalid credentials or subdomain"))
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className="min-h-screen w-full grid lg:grid-cols-2 bg-background"
    >
      {/* Left Brand Showcase */}
      <div className="login-hero relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-zinc-950 via-zinc-800 to-zinc-700 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-zinc-300/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-zinc-600/70 to-zinc-900/80 shadow-lg shadow-black/30 backdrop-blur-sm">
            <Store className="h-6 w-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight">WegoStores</span>
            <span className="block text-xs text-slate-400">
              {t("Store Admin Panel")}
            </span>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-zinc-100">
            <Sparkles className="h-3.5 w-3.5" />
            SubAdmin Portal
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
            {t("Manage your online store with speed and precision.")}
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            {t(
              "Control products, variants, categories, brands, customers, discounts, taxes, and payment gateways from one unified dashboard."
            )}
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 shrink-0 text-zinc-200" />
          <span>
            {t("Protected by Multi-Tenant JWT Admin Authentication")}
          </span>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex items-center justify-center bg-gradient-to-br from-zinc-100 via-white to-zinc-50 p-6 dark:from-zinc-950 dark:via-zinc-950 dark:to-zinc-900 sm:p-12">
        <div className="relative w-full max-w-md space-y-8 rounded-3xl border border-zinc-200 bg-card p-8 shadow-xl shadow-black/10 sm:p-10 dark:border-zinc-800 dark:shadow-none">
          <button
            type="button"
            onClick={() => setLanguage(language === "en" ? "ar" : "en")}
            className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label={t("Switch language")}
          >
            <Languages className="h-3.5 w-3.5" />
            {language === "en" ? "العربية" : "English"}
          </button>
          <div className="space-y-2 text-center lg:text-start">
            <div className="lg:hidden mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <Store className="h-6 w-6" />
            </div>
            <h2 className="text-gradient text-2xl font-bold tracking-tight sm:text-3xl">
              {t("Welcome back")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("Sign in with your store subdomain and admin credentials.")}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="identifier" className="text-sm font-medium">
                {t("Email or Phone")}
              </Label>
              <div className="relative">
                <Mail
                  className={`absolute ${isRTL ? "right-3.5" : "left-3.5"} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`}
                />
                <Input
                  id="identifier"
                  type="text"
                  placeholder="admin@store.com or +2010..."
                  className={`h-11 ${isRTL ? "pr-10" : "pl-10"} rounded-xl bg-background`}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">
                {t("Password")}
              </Label>
              <div className="relative">
                <Lock
                  className={`absolute ${isRTL ? "right-3.5" : "left-3.5"} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`}
                />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  className={`h-11 ${isRTL ? "pr-10 pl-11" : "pl-10 pr-11"} rounded-xl bg-background`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className={`absolute ${isRTL ? "left-3.5" : "right-3.5"} top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer`}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 rounded-xl font-semibold shadow-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("Signing in...")}
                </>
              ) : (
                <>
                  {t("Sign In")}
                  {isRTL ? (
                    <ArrowLeft className="mr-2 h-4 w-4" />
                  ) : (
                    <ArrowRight className="ml-2 h-4 w-4" />
                  )}
                </>
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}