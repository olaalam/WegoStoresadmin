import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Users,
  MapPin,
  Tag,
  CreditCard,
  ShieldCheck,
  Languages,
  Search,
  ArrowUpRight,
  Palette,
  Contact,
  Globe2,
} from "lucide-react";
import { Input } from "@/components/ui/input";

const modules = [
  {
    title: "Dashboard",
    description: "Overview, analytics, and store statistics.",
    icon: LayoutDashboard,
    url: "/",
  },
  {
    title: "Orders",
    description: "View and manage customer orders in real-time.",
    icon: ShoppingBag,
    url: "/orders",
    badge: "orders",
  },
  {
    title: "Product Management",
    description: "Products, Categories, Brands, Attributes, Warranties",
    icon: Package,
    url: "/products",
  },
  {
    title: "Customers & Addresses",
    description: "Customers, Addresses, Accounts",
    icon: Users,
    url: "/customers",
  },
  {
    title: "Contacts",
    description: "Review and manage customer contact messages.",
    icon: Contact,
    url: "/contacts",
  },
  {
    title: "Custom Domain",
    description: "Connect and verify your store's own domain.",
    icon: Globe2,
    url: "/custom-domains",
  },
  {
    title: "Location",
    description: "Cities, Delivery Zones",
    icon: MapPin,
    url: "/cities",
  },
  {
    title: "Marketing & Pricing",
    description: "Taxes, Discounts, Flash Discounts, Popups",
    icon: Tag,
    url: "/taxes",
  },
  {
    title: "Payments",
    description: "Payment Methods, Payment Gateways",
    icon: CreditCard,
    url: "/payment-methods",
  },
  {
    title: "Users & Permissions",
    description: "Admins, Roles & Permissions",
    icon: ShieldCheck,
    url: "/admins",
  },
  {
    title: "Settings & Languages",
    description: "Languages, Store Localization",
    icon: Languages,
    url: "/languages",
  },
  {
    title: "Themes",
    description: "Choose an active store theme.",
    icon: Palette,
    url: "/themes",
  },

];

export default function ModulesHome() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const filtered = modules.filter(
    (m) =>
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      m.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl space-y-8 text-zinc-900 dark:text-zinc-100">
        {/* Hero Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-800 text-white p-7 border border-zinc-800 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-zinc-200 border border-white/10">
              Store Control Center
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Home</h1>
            <p className="mt-1 text-sm text-zinc-400">Everything you can manage, in one place.</p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Search modules..."
              className="pl-10 h-10 rounded-xl bg-white/10 text-white placeholder:text-zinc-400 border-white/15 focus-visible:ring-white/30"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 py-20 text-zinc-500 gap-3 bg-white dark:bg-zinc-900/40">
            <Search className="h-9 w-9 opacity-40" />
            <p className="text-sm">No modules found for &ldquo;{search}&rdquo;</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filtered.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.url}
                  type="button"
                  onClick={() => navigate(mod.url)}
                  className="group relative flex flex-col items-center justify-center rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-8 text-center shadow-sm hover:border-zinc-900 dark:hover:border-zinc-400 hover:shadow-md transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                >
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-200/80 dark:border-zinc-700 group-hover:bg-zinc-950 group-hover:text-white transition-colors duration-200">
                    <Icon className="h-5 w-5" />
                  </div>

                  <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors absolute top-4 right-4" />

                  <h3 className="mt-4 text-sm font-bold text-zinc-900 dark:text-zinc-100">{mod.title}</h3>
                  <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                    {mod.description}
                  </p>
                </button>
              );
            })}
          </div>
        )}
    </div>
  );
}