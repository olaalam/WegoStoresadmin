const rawApiUrl =
  import.meta.env.VITE_API_URL ||
  "https://api-{subdomain}.wegostores.com/api";
const apiUrlTemplate = /^https?:\/\//i.test(rawApiUrl)
  ? rawApiUrl
  : `https://${rawApiUrl}`;

const BASE_DOMAIN = "wegostores.com";
const RESERVED_SUBDOMAINS = ["www", "app", "admin"];

function normalizeSubdomain(subdomain) {
  const value = String(subdomain || "").trim().toLowerCase();
  return value.replace(/^api-/i, "");
}

// يقرأ اسم الـ subdomain من الـ URL الحالي في المتصفح
export function getSubdomainFromHost() {
  if (typeof window === "undefined") return "";

  const host = window.location.hostname.toLowerCase();

  // production: mystore.wegostores.com
  if (host.endsWith(`.${BASE_DOMAIN}`)) {
    const sub = host.slice(0, -(BASE_DOMAIN.length + 1));
    return RESERVED_SUBDOMAINS.includes(sub) ? "" : sub;
  }

  // local dev: mystore.localhost:5173
  if (host.endsWith(".localhost")) {
    return host.slice(0, -".localhost".length);
  }

  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]"
  ) {
    return (
      new URLSearchParams(window.location.search).get("subdomain") ||
      import.meta.env.VITE_STORE_SUBDOMAIN ||
      ""
    );
  }

  // للتجربة فقط: ?subdomain=mystore
  return new URLSearchParams(window.location.search).get("subdomain") || "";
}

export function getTenantApiUrl(subdomain) {
  if (!/\{subdomain\}/i.test(apiUrlTemplate)) return apiUrlTemplate;

  // لو الـ store فاضي (قبل تسجيل الدخول) ناخده من الـ URL
  const tenantName = normalizeSubdomain(subdomain || getSubdomainFromHost());
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(tenantName)) {
    throw new Error("A valid store subdomain is required to build the API URL.");
  }

  return apiUrlTemplate.replace(/\{subdomain\}/gi, tenantName);
}

export function getTenantSocketUrl(subdomain) {
  return getTenantApiUrl(subdomain).replace(/\/api\/?$/i, "");
}