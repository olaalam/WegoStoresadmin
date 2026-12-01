const rawApiUrl =
  import.meta.env.VITE_API_URL ||
  "https://api-{subdomain}.wegostores.com/api";
const apiUrlTemplate = /^https?:\/\//i.test(rawApiUrl)
  ? rawApiUrl
  : `https://${rawApiUrl}`;

function normalizeSubdomain(subdomain) {
  const value = String(subdomain || "").trim().toLowerCase();
  return value.replace(/^api-/i, "");
}

export function getTenantApiUrl(subdomain) {
  if (!/\{subdomain\}/i.test(apiUrlTemplate)) return apiUrlTemplate;

  const tenantName = normalizeSubdomain(subdomain);
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(tenantName)) {
    throw new Error("A valid store subdomain is required to build the API URL.");
  }

  return apiUrlTemplate.replace(/\{subdomain\}/gi, tenantName);
}

export function getTenantSocketUrl(subdomain) {
  return getTenantApiUrl(subdomain).replace(/\/api\/?$/i, "");
}
