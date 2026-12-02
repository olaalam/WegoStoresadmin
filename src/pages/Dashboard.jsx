import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  FolderTree,
  Users,
  Award,
  ArrowUpRight,
  Sparkles,
  CreditCard,
  Landmark,
  Truck,
  Contact,
  CalendarDays,
  Globe2,
  TrendingUp,
  ShoppingBag,
  Wallet,
  Percent,
  BarChart3,
  PieChart,
  Trophy,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useGet } from "@/hooks/useGet";
import useAuthStore from "@/store/useAuthStore";
import { extractApiError } from "@/lib/axios";
import { useI18n } from "@/i18n/I18nProvider";

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const ORDER_STATUSES = [
  { value: "pending", label: "Pending", color: "#f59e0b" },
  { value: "approve", label: "Accepted", color: "#10b981" },
  { value: "reject", label: "Rejected", color: "#ef4444" },
  { value: "faild", label: "Failed", color: "#be123c" },
  { value: "canceled", label: "Cancelled", color: "#64748b" },
  { value: "returned", label: "Returned", color: "#8b5cf6" },
  { value: "out_for_deliver", label: "Out for delivery", color: "#0ea5e9" },
  { value: "delivered", label: "Delivered", color: "#14b8a6" },
];

const CURRENT_DATE = new Date();
const DEFAULT_TO = CURRENT_DATE.toISOString().slice(0, 10);
const DEFAULT_FROM = `${CURRENT_DATE.getFullYear()}-01-01`;

const HEX = "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)";
const TRIANGLE = "polygon(50% 0%, 100% 100%, 0% 100%)";
const DIAMOND = "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function formatMoney(value) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })} EGP`
    : "0 EGP";
}

function compactNumber(value) {
  const n = Number(value) || 0;
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(Math.round(n));
}

function monthLabel(ym, language) {
  const [year, month] = String(ym).split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return Number.isNaN(date.getTime())
    ? String(ym)
    : new Intl.DateTimeFormat(language, { month: "short", year: "2-digit" }).format(date);
}

function niceMax(value) {
  if (value <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(value)));
  const n = value / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

function initials(name) {
  return (
    String(name || "?")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}

/* ------------------------------------------------------------------ */
/* Small geometric building blocks                                     */
/* ------------------------------------------------------------------ */

function ShapeBadge({ shape, className = "", children }) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center ${className}`}
      style={shape ? { clipPath: shape } : undefined}
    >
      {children}
    </div>
  );
}

function PanelTitle({ icon: Icon, title, subtitle }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-3">
      <ShapeBadge
        shape={HEX}
        className="h-10 w-10 bg-gradient-to-br from-slate-900 to-slate-600 text-white"
      >
        <Icon className="h-4 w-4" />
      </ShapeBadge>
      <div>
        <h3 className="text-base font-bold leading-tight">{t(title)}</h3>
        {subtitle && (
          <p className="text-xs text-muted-foreground">{t(subtitle)}</p>
        )}
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, text }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-10 text-center">
      <ShapeBadge shape={HEX} className="h-12 w-12 bg-muted text-muted-foreground">
        <Icon className="h-5 w-5" />
      </ShapeBadge>
      <p className="text-sm text-muted-foreground">{t(text)}</p>
    </div>
  );
}

function HeroPattern() {
  return (
    <svg
      className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[55%] text-white sm:block"
      viewBox="0 0 400 220"
      preserveAspectRatio="xMaxYMid slice"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id="heroGrid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" stroke="currentColor" strokeOpacity="0.07" />
        </pattern>
        <linearGradient id="heroFade" x1="0" x2="1">
          <stop offset="0" stopColor="#0f172a" stopOpacity="1" />
          <stop offset="0.6" stopColor="#0f172a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#heroGrid)" />
      <circle cx="300" cy="110" r="78" stroke="currentColor" strokeOpacity="0.16" />
      <circle cx="300" cy="110" r="48" stroke="currentColor" strokeOpacity="0.12" strokeDasharray="4 6" />
      <rect x="250" y="60" width="100" height="100" stroke="currentColor" strokeOpacity="0.1" transform="rotate(20 300 110)" />
      <polygon points="350,30 385,90 315,90" stroke="#818cf8" strokeOpacity="0.55" />
      <polygon points="120,160 150,200 90,200" fill="#6366f1" fillOpacity="0.25" />
      <circle cx="372" cy="170" r="6" fill="#818cf8" fillOpacity="0.6" />
      <circle cx="215" cy="42" r="4" fill="currentColor" fillOpacity="0.4" />
      <rect x="205" y="150" width="14" height="14" fill="#38bdf8" fillOpacity="0.4" transform="rotate(45 212 157)" />
      <rect width="400" height="220" fill="url(#heroFade)" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Charts (pure SVG - no extra dependencies)                           */
/* ------------------------------------------------------------------ */

function DonutChart({ segments, total }) {
  const r = 72;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="relative mx-auto h-52 w-52">
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
        <circle
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="22"
          className="text-muted"
        />
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((s) => {
              const len = (s.value / total) * c;
              const gap = segments.filter((x) => x.value > 0).length > 1 ? 3 : 0;
              const dash = Math.max(0, len - gap);
              const el = (
                <circle
                  key={s.value + s.label}
                  cx="100"
                  cy="100"
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="22"
                  strokeDasharray={`${dash} ${c - dash}`}
                  strokeDashoffset={-offset}
                >
                  <title>{`${s.label}: ${s.value}`}</title>
                </circle>
              );
              offset += len;
              return el;
            })}
        <circle
          cx="100"
          cy="100"
          r="52"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.12"
          strokeDasharray="3 5"
          className="text-muted-foreground"
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-extrabold tracking-tight">{total}</span>
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Orders
        </span>
      </div>
    </div>
  );
}

function RevenueChart({ data }) {
  const { language, t } = useI18n();
  const [active, setActive] = useState(null);

  const W = 640;
  const H = 280;
  const P = { t: 18, r: 16, b: 36, l: 54 };
  const innerW = W - P.l - P.r;
  const innerH = H - P.t - P.b;

  const values = data.map((d) => Number(d.final_price) || 0);
  const max = niceMax(Math.max(...values, 0));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => max * t);

  const band = innerW / data.length;
  const barW = Math.min(46, band * 0.56);
  const xAt = (i) => P.l + band * i + band / 2;
  const yAt = (v) => P.t + innerH - (v / max) * innerH;

  const linePath = values
    .map((v, i) => `${i === 0 ? "M" : "L"} ${xAt(i)} ${yAt(v)}`)
    .join(" ");

  const activeItem = active !== null ? data[active] : null;

  return (
    <div className="space-y-3">
      <div className="flex min-h-[40px] items-center justify-between gap-3 rounded-xl bg-muted/50 px-3 py-2 text-xs">
        {activeItem ? (
          <>
            <span className="font-semibold">{monthLabel(activeItem.month, language)}</span>
            <span className="font-bold text-primary">
              {formatMoney(activeItem.final_price)}
            </span>
          </>
        ) : (
          <span className="text-muted-foreground">
            {t("Hover a bar to see the month's revenue")}
          </span>
        )}
      </div>

      <div className="text-primary">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
          <defs>
            <linearGradient id="revBar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.95" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0.25" />
            </linearGradient>
          </defs>

          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={P.l}
                x2={W - P.r}
                y1={yAt(t)}
                y2={yAt(t)}
                stroke="currentColor"
                strokeOpacity="0.1"
                strokeDasharray="4 5"
                className="text-foreground"
              />
              <text
                x={P.l - 8}
                y={yAt(t) + 3.5}
                textAnchor="end"
                fontSize="10"
                fill="currentColor"
                className="text-muted-foreground"
              >
                {compactNumber(t)}
              </text>
            </g>
          ))}

          {data.map((d, i) => {
            const v = values[i];
            const y = yAt(v);
            const isActive = active === i;
            return (
              <g key={d.month}>
                <rect
                  x={xAt(i) - band / 2}
                  y={P.t}
                  width={band}
                  height={innerH}
                  fill="currentColor"
                  fillOpacity={isActive ? 0.06 : 0}
                />
                <rect
                  x={xAt(i) - barW / 2}
                  y={y}
                  width={barW}
                  height={Math.max(2, P.t + innerH - y)}
                  rx="6"
                  fill="url(#revBar)"
                  opacity={active === null || isActive ? 1 : 0.5}
                />
                <text
                  x={xAt(i)}
                  y={H - 14}
                  textAnchor="middle"
                  fontSize="10"
                  fill="currentColor"
                  className="text-muted-foreground"
                >
                  {monthLabel(d.month, language)}
                </text>
                <rect
                  x={xAt(i) - band / 2}
                  y={0}
                  width={band}
                  height={H}
                  fill="transparent"
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onTouchStart={() => setActive(i)}
                />
              </g>
            );
          })}

          {data.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              className="text-foreground"
              strokeOpacity="0.55"
              pointerEvents="none"
            />
          )}

          {values.map((v, i) => (
            <g key={i} pointerEvents="none">
              <circle cx={xAt(i)} cy={yAt(v)} r={active === i ? 6 : 4} fill="white" stroke="currentColor" strokeWidth="2.5" />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Dashboard() {
  const { language, t } = useI18n();
  const subdomain = useAuthStore((s) => s.subdomain);
  const [from, setFrom] = useState(DEFAULT_FROM);
  const [to, setTo] = useState(DEFAULT_TO);
  const isDateRangeValid = from <= to;

  const {
    data: dashboardRes,
    isLoading: dashboardLoading,
    isError: dashboardError,
    error: dashboardErrorDetails,
    refetch: refetchDashboard,
  } = useGet({
    key: ["dashboard", from, to, language],
    url: "/sub_admin/dashboard",
    params: { from, to, lang: language },
    enabled: isDateRangeValid,
  });
  const dashboard = dashboardRes?.data || {};
  const ordersByStatus =
    dashboard.orders_by_status || dashboard.ordersByStatus || {};
  const monthlyRevenue = dashboard.monthly_revenue || [];
  const topProducts = dashboard.top_products || [];
  const topCustomers = dashboard.top_customers || [];

  const maxSold = Math.max(1, ...topProducts.map((p) => Number(p.total_sold) || 0));
  const maxSpent = Math.max(1, ...topCustomers.map((c) => Number(c.total_spent) || 0));

  /* KPIs computed from the API data */
  const totalOrders = ORDER_STATUSES.reduce(
    (sum, s) => sum + (Number(ordersByStatus[s.value]) || 0),
    0
  );
  const totalRevenue = monthlyRevenue.reduce(
    (sum, m) => sum + (Number(m.final_price) || 0),
    0
  );
  const lostOrders =
    (Number(ordersByStatus.canceled) || 0) +
    (Number(ordersByStatus.faild) || 0) +
    (Number(ordersByStatus.returned) || 0);
  const validOrders = Math.max(0, totalOrders - lostOrders);
  const avgOrderValue = validOrders > 0 ? totalRevenue / validOrders : 0;
  const successOrders =
    (Number(ordersByStatus.approve) || 0) +
    (Number(ordersByStatus.delivered) || 0);
  const successRate = totalOrders > 0 ? (successOrders / totalOrders) * 100 : 0;

  const donutSegments = ORDER_STATUSES.map((s) => ({
    ...s,
    label: t(s.label),
    value: Number(ordersByStatus[s.value]) || 0,
  }));

  const kpis = [
    {
      title: "Total Revenue",
      value: formatMoney(totalRevenue),
      icon: TrendingUp,
      shape: HEX,
      tone: "from-zinc-800 to-zinc-600",
    },
    {
      title: "Total Orders",
      value: totalOrders.toLocaleString(),
      icon: ShoppingBag,
      shape: undefined,
      round: "rounded-xl",
      tone: "from-zinc-800 to-zinc-500",
    },
    {
      title: "Avg. Order Value",
      value: formatMoney(avgOrderValue),
      icon: Wallet,
      shape: DIAMOND,
      tone: "from-zinc-700 to-zinc-500",
    },
    {
      title: "Success Rate",
      value: `${successRate.toFixed(1)}%`,
      icon: Percent,
      shape: TRIANGLE,
      tone: "from-zinc-700 to-zinc-400",
    },
  ];

  const { data: productsRes } = useGet({
    key: ["dashboard-products"],
    url: "/sub_admin/products",
    params: { page: 1, limit: 1 },
  });
  const { data: categoriesRes } = useGet({
    key: ["dashboard-categories"],
    url: "/sub_admin/categories",
    params: { page: 1, limit: 1 },
  });
  const { data: customersRes } = useGet({
    key: ["dashboard-customers"],
    url: "/sub_admin/customers",
    params: { page: 1, limit: 1 },
  });
  const { data: brandsRes } = useGet({
    key: ["dashboard-brands"],
    url: "/sub_admin/brands",
    params: { page: 1, limit: 1 },
  });

  const stats = [
    {
      title: "Total Products",
      value: productsRes?.data?.pagination?.total ?? 0,
      icon: Package,
      to: "/products",
      subtitle: "Catalog items & variants",
    },
    {
      title: "Categories",
      value: categoriesRes?.data?.pagination?.total ?? 0,
      icon: FolderTree,
      to: "/categories",
      subtitle: "Store product categories",
    },
    {
      title: "Customers",
      value: customersRes?.data?.pagination?.total ?? 0,
      icon: Users,
      to: "/customers",
      subtitle: "Registered store buyers",
    },
    {
      title: "Brands",
      value: brandsRes?.data?.pagination?.total ?? 0,
      icon: Award,
      to: "/brands",
      subtitle: "Active product brands",
    },
  ];

  const quickLinks = [
    {
      title: "Manage Products",
      desc: "Add products, stock levels, pricing, and variants",
      to: "/products",
      icon: Package,
    },
    {
      title: "Customers & Addresses",
      desc: "View store customers, orders, and delivery addresses",
      to: "/customers",
      icon: Users,
    },
    {
      title: "Payment Methods",
      desc: "Configure store checkout payment options",
      to: "/payment-methods",
      icon: CreditCard,
    },
    {
      title: "Payment Gateways",
      desc: "Setup Geidea, Paymob, Kashier, and Fawry",
      to: "/payment-gateways",
      icon: Landmark,
    },
    {
      title: "Contact Messages",
      desc: "Review and manage messages sent by store customers",
      to: "/contacts",
      icon: Contact,
    },
    {
      title: "Boosta Shipping",
      desc: "Configure Bosta credentials and shipping environment",
      to: "/boosta",
      icon: Truck,
    },
    {
      title: "Custom Domain",
      desc: "Connect your domain and manage DNS and SSL",
      to: "/custom-domains",
      icon: Globe2,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Dark Gradient Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-950 via-zinc-800 to-zinc-600 p-6 text-white shadow-xl shadow-black/15 sm:p-8">
        <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-zinc-300/10 blur-3xl" />
        <HeroPattern />

        <div className="relative z-10 flex max-w-2xl flex-col gap-3">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-slate-200 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" />
            {subdomain
              ? t("Store: {subdomain}", { subdomain })
              : t("WegoStores Store Admin")}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t("Store Control Center")}
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            {t(
              "Manage your products, inventory stock, categories, customers, promotions, and payment gateways from one place."
            )}
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.title} to={stat.to} className="group block">
              <Card className="relative h-full overflow-hidden rounded-2xl border-border/70 bg-gradient-to-br from-card via-card to-zinc-100/80 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-xl hover:shadow-black/5 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800/70">
                <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-zinc-500/[0.06] dark:bg-white/[0.04]" />
                <div className="pointer-events-none absolute -right-2 -top-2 h-12 w-12 rounded-full border border-zinc-500/15 dark:border-white/10" />
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {t(stat.title)}
                  </CardTitle>
                  <ShapeBadge
                    shape={HEX}
                    className="h-11 w-11 bg-gradient-to-br from-zinc-900 to-zinc-600 text-white shadow-md shadow-black/15 transition-transform duration-300 group-hover:scale-110"
                  >
                    <Icon className="h-4 w-4" />
                  </ShapeBadge>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-extrabold tracking-tight">
                    {stat.value}
                  </div>
                  <p className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{t(stat.subtitle)}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <section className="space-y-5">
        {/* Analytics header + date filter */}
        <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-3">
            <ShapeBadge
              shape={DIAMOND}
              className="h-11 w-11 bg-gradient-to-br from-zinc-800 to-zinc-600 text-white"
            >
              <CalendarDays className="h-4 w-4" />
            </ShapeBadge>
            <div>
              <h2 className="text-gradient text-lg font-bold">{t("Store Analytics")}</h2>
              <p className="text-sm text-muted-foreground">
                {t("Dashboard statistics for the selected period.")}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              {t("From")}
              <Input
                type="date"
                value={from}
                max={to}
                onChange={(event) => setFrom(event.target.value)}
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              {t("To")}
              <Input
                type="date"
                value={to}
                min={from}
                onChange={(event) => setTo(event.target.value)}
              />
            </label>
          </div>
        </div>

        {!isDateRangeValid ? (
          <p role="alert" className="text-sm text-destructive">
            {t("The start date must not be later than the end date.")}
          </p>
        ) : dashboardError ? (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
              <p role="alert" className="text-sm text-destructive">
                {t("Could not load dashboard analytics: {error}", {
                  error: extractApiError(dashboardErrorDetails),
                })}
              </p>
              <button
                type="button"
                onClick={() => refetchDashboard()}
                className="text-sm font-semibold text-foreground underline"
              >
                {t("Try again")}
              </button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* KPI tiles */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {kpis.map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <Card
                    key={kpi.title}
                    className="relative overflow-hidden rounded-2xl border-border/70 shadow-sm"
                  >
                    <div
                      className={`pointer-events-none absolute -bottom-6 -right-6 h-28 w-28 bg-gradient-to-br opacity-[0.12] ${kpi.tone} ${kpi.round ?? ""}`}
                      style={kpi.shape ? { clipPath: kpi.shape } : { transform: "rotate(18deg)" }}
                    />
                    <CardContent className="flex items-center gap-4 p-5">
                      <ShapeBadge
                        shape={kpi.shape}
                        className={`h-12 w-12 bg-gradient-to-br text-white ${kpi.tone} ${kpi.round ?? ""}`}
                      >
                        <Icon className="h-5 w-5" />
                      </ShapeBadge>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-muted-foreground">
                          {t(kpi.title)}
                        </p>
                        <p className="truncate text-xl font-extrabold tracking-tight">
                          {dashboardLoading ? "—" : kpi.value}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Revenue chart + Orders donut */}
            <div className="grid gap-5 lg:grid-cols-3">
              <Card className="rounded-2xl border-border/70 lg:col-span-2">
                <CardHeader>
                  <PanelTitle
                    icon={BarChart3}
                    title={t("Monthly Revenue")}
                    subtitle={t("Excludes cancelled, failed & returned orders")}
                  />
                </CardHeader>
                <CardContent>
                  {dashboardLoading ? (
                    <div className="h-64 animate-pulse rounded-xl bg-muted/60" />
                  ) : monthlyRevenue.length === 0 ? (
                    <EmptyState icon={BarChart3} text="No revenue data for this period." />
                  ) : (
                    <RevenueChart data={monthlyRevenue} />
                  )}
                </CardContent>
              </Card>

              <Card className="rounded-2xl border-border/70">
                <CardHeader>
                  <PanelTitle
                    icon={PieChart}
                    title={t("Orders by Status")}
                    subtitle={t("Share of all orders")}
                  />
                </CardHeader>
                <CardContent className="space-y-5">
                  {dashboardLoading ? (
                    <div className="mx-auto h-52 w-52 animate-pulse rounded-full bg-muted/60" />
                  ) : (
                    <DonutChart segments={donutSegments} total={totalOrders} />
                  )}
                  <div className="space-y-1.5">
                    {donutSegments
                      .filter((s) => s.value > 0)
                      .map((s) => (
                        <div
                          key={s.value + s.label}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="flex items-center gap-2 text-muted-foreground">
                            <span
                              className="h-2.5 w-2.5 rounded-sm"
                              style={{ background: s.color }}
                            />
                            {s.label}
                          </span>
                          <span className="font-semibold">
                            {s.value}
                            <span className="ml-1 font-normal text-muted-foreground">
                              ({totalOrders ? Math.round((s.value / totalOrders) * 100) : 0}%)
                            </span>
                          </span>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Status tiles (links to orders) */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ORDER_STATUSES.map(({ value, label, color }) => (
                <Link
                  key={value}
                  to={`/orders?status=${value}`}
                  className="group relative overflow-hidden rounded-xl border border-border/70 bg-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span
                    className="absolute inset-y-0 left-0 w-1.5"
                    style={{ background: color }}
                  />
                  <div
                    className="pointer-events-none absolute -right-4 -top-4 h-14 w-14 rotate-12 rounded-lg opacity-[0.12]"
                    style={{ background: color }}
                  />
                  <p className="pl-2 text-xs text-muted-foreground">
                    {t("{status} Orders", { status: t(label) })}
                  </p>
                  <p className="mt-1 pl-2 text-2xl font-bold">
                    {dashboardLoading ? "—" : ordersByStatus[value] ?? 0}
                  </p>
                </Link>
              ))}
            </div>

            {/* Top products + Top customers */}
            <div className="grid gap-5 xl:grid-cols-2">
              <Card className="rounded-2xl border-border/70">
                <CardHeader>
                  <PanelTitle
                    icon={Package}
                    title={t("Top Products")}
                    subtitle={t("Best sellers by quantity sold")}
                  />
                </CardHeader>
                <CardContent className="space-y-4">
                  {dashboardLoading ? (
                    <div className="h-48 animate-pulse rounded-xl bg-muted/60" />
                  ) : topProducts.length === 0 ? (
                    <EmptyState icon={Package} text="No product sales for this period." />
                  ) : (
                    topProducts.map((product, idx) => {
                      const sold = Number(product.total_sold) || 0;
                      return (
                        <div key={product.id} className="space-y-2">
                          <div className="flex items-center gap-3">
                            <ShapeBadge
                              shape={HEX}
                              className={`h-8 w-8 text-xs font-bold text-white ${
                                idx === 0
                                  ? "bg-gradient-to-br from-amber-400 to-orange-500"
                                  : "bg-gradient-to-br from-slate-700 to-slate-500"
                              }`}
                            >
                              {idx + 1}
                            </ShapeBadge>
                            {product.image ? (
                              <img
                                src={product.image}
                                alt=""
                                className="h-11 w-11 rounded-lg border object-cover"
                              />
                            ) : (
                              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-muted">
                                <Package className="h-5 w-5 text-muted-foreground" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">
                                {product.name || t("Unnamed product")}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {t("{count} sold · {price} each", {
                                  count: sold,
                                  price: formatMoney(product.price),
                                })}
                              </p>
                            </div>
                            <span className="text-right text-xs font-bold">
                              {formatMoney(product.total_revenue)}
                            </span>
                          </div>
                          <div className="ml-11 h-1.5 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-zinc-800 to-zinc-500 transition-all"
                              style={{ width: `${Math.max(4, (sold / maxSold) * 100)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>

              <Card className="rounded-2xl border-border/70">
                <CardHeader>
                  <PanelTitle
                    icon={Trophy}
                    title={t("Top Customers")}
                    subtitle={t("Highest spenders in this period")}
                  />
                </CardHeader>
                <CardContent className="space-y-3">
                  {dashboardLoading ? (
                    <div className="h-48 animate-pulse rounded-xl bg-muted/60" />
                  ) : topCustomers.length === 0 ? (
                    <EmptyState icon={Users} text="No customer purchases for this period." />
                  ) : (
                    topCustomers.map((customer, idx) => {
                      const spent = Number(customer.total_spent) || 0;
                      return (
                        <div
                          key={customer.id}
                          className="relative overflow-hidden rounded-xl border border-border/70 p-3"
                        >
                          <div
                            className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-zinc-500/10 to-transparent"
                            style={{ width: `${Math.max(6, (spent / maxSpent) * 100)}%` }}
                          />
                          <div className="relative flex items-center gap-3">
                            <ShapeBadge
                              shape={HEX}
                              className={`h-8 w-8 text-xs font-bold text-white ${
                                idx === 0
                                  ? "bg-gradient-to-br from-amber-400 to-orange-500"
                                  : "bg-gradient-to-br from-slate-700 to-slate-500"
                              }`}
                            >
                              {idx + 1}
                            </ShapeBadge>
                            {customer.image ? (
                              <img
                                src={customer.image}
                                alt=""
                                className="h-10 w-10 rounded-full border object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-zinc-800 to-zinc-600 text-xs font-bold text-white">
                                {initials(customer.name)}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">
                                {customer.name || t("Unnamed customer")}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {customer.phone || customer.email || "—"}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold">{formatMoney(spent)}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {t("{count} orders", {
                                  count: customer.total_orders,
                                })}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </section>

      {/* Quick Actions */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">{t("Quick Access")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.title} to={item.to} className="group block">
                <Card className="rounded-2xl border-border/70 bg-card/90 shadow-sm transition-all duration-200 hover:border-slate-400/50 hover:shadow-md">
                  <CardContent className="flex items-center gap-4 p-5">
                    <ShapeBadge
                      shape={HEX}
                      className="h-12 w-12 bg-slate-100 text-foreground transition-colors group-hover:bg-slate-900 group-hover:text-white dark:bg-slate-800"
                    >
                      <Icon className="h-5 w-5" />
                    </ShapeBadge>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 font-semibold">
                        {t(item.title)}
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {t(item.desc)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}