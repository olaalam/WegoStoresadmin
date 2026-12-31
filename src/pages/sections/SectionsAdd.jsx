import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AddPage from "@/components/AddPage";
import { useGet } from "@/hooks/useGet";
import { Button } from "@/components/ui/button";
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
import {
  Plus,
  Trash2,
  Image as ImageIcon,
  Layers,
  Settings2,
  Link2,
  ArrowUp,
  ArrowDown,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n/I18nProvider";
import BannerImageEditor from "./BannerImageEditor";

// Images are uploaded as real files inside a multipart/form-data body.
const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024;

const DEFAULT_NAV_LINKS = [
  { label: "Home", url: "/", is_active: true },
  { label: "Products", url: "/products", is_active: true },
  { label: "Offers", url: "/offers", is_active: true },
  { label: "About Us", url: "/about", is_active: true },
  { label: "Contact", url: "/contact", is_active: true },
];

/**
 * Schemas for standard e-commerce sections.
 * `mode`: "single" renders one object form; "repeater" renders a list of items.
 */
const SECTION_SCHEMAS = {
  header: {
    label: "Header (Navbar)",
    defaultName: "header",
    defaultOrder: 1,
    mode: "single",
    description:
      "Store logo, announcement bar, navigation links, and header CTA button.",
    fields: [
      {
        key: "logo_text",
        label: "Store / Logo Text",
        type: "text",
        placeholder: "WegoStores",
      },
      { key: "image", label: "Logo Image", type: "file" },
      {
        key: "announcement_text",
        label: "Top Announcement Bar",
        type: "text",
        placeholder: "Free shipping on orders over 500 EGP",
      },
      {
        key: "cta_text",
        label: "Action Button Text",
        type: "text",
        placeholder: "Shop Now",
      },
      {
        key: "cta_link",
        label: "Action Button Link",
        type: "text",
        placeholder: "/products",
      },
      {
        key: "show_search",
        label: "Show Search Bar",
        type: "switch",
        defaultValue: true,
      },
      {
        key: "show_cart",
        label: "Show Cart Icon",
        type: "switch",
        defaultValue: true,
      },
      {
        key: "show_account",
        label: "Show Account / Login Icon",
        type: "switch",
        defaultValue: true,
      },
      {
        key: "show_wishlist",
        label: "Show Wishlist Icon",
        type: "switch",
        defaultValue: false,
      },
      {
        key: "nav_links",
        label: "Navigation Links (Navbar Menu)",
        type: "links",
        defaultLinks: DEFAULT_NAV_LINKS,
      },
    ],
  },
  hero_banner: {
    label: "Hero Banner / Slider",
    defaultName: "hero_banner",
    defaultOrder: 2,
    mode: "repeater",
    description:
      "Main hero slides with title, subtitle, CTA button, and banner image.",
    fields: [
      {
        key: "title",
        label: "Headline Title",
        type: "text",
        placeholder: "Summer Collection 2026",
      },
      {
        key: "subtitle",
        label: "Subtitle",
        type: "text",
        placeholder: "Up to 50% off selected items",
      },
      {
        key: "cta_text",
        label: "Button Text",
        type: "text",
        placeholder: "Explore Deals",
      },
      {
        key: "cta_link",
        label: "Button Link",
        type: "text",
        placeholder: "/offers",
      },
      { key: "image", label: "Banner Image", type: "file" },
    ],
  },
  banner: {
    label: "Banner",
    defaultName: "hero",
    defaultOrder: 1,
    mode: "repeater",
    description:
      "Banner slides with title, subtitle, button text/link, and image.",
    fields: [
      {
        key: "title",
        label: "Title",
        type: "text",
        placeholder: "Welcome to Our Store",
      },
      {
        key: "subtitle",
        label: "Subtitle",
        type: "text",
        placeholder: "Special Offers",
      },
      {
        key: "button",
        label: "Button Text",
        type: "text",
        placeholder: "Shop Now",
      },
      {
        key: "button_link",
        label: "Button Link",
        type: "text",
        placeholder: "/products",
      },
      { key: "image", label: "Banner Image", type: "file" },
    ],
  },
  about_us: {
    label: "About Us",
    defaultName: "about_us",
    defaultOrder: 7,
    mode: "single",
    description: "Brand story, mission description, and featured image.",
    fields: [
      {
        key: "title",
        label: "Section Title",
        type: "text",
        placeholder: "About Our Store",
      },
      {
        key: "subtitle",
        label: "Tagline",
        type: "text",
        placeholder: "Quality products delivered to your door",
      },
      {
        key: "description",
        label: "Story / Description",
        type: "textarea",
        placeholder: "Write about your brand...",
      },
      {
        key: "cta_text",
        label: "Button Text",
        type: "text",
        placeholder: "Learn More",
      },
      {
        key: "cta_link",
        label: "Button Link",
        type: "text",
        placeholder: "/about",
      },
      { key: "image", label: "About Image", type: "file" },
    ],
  },
  features: {
    label: "Store Features / Highlights",
    defaultName: "features",
    defaultOrder: 6,
    mode: "repeater",
    description: "Trust badges like Fast Delivery, 24/7 Support, Secure Payment.",
    fields: [
      {
        key: "title",
        label: "Feature Title",
        type: "text",
        placeholder: "Fast Delivery",
      },
      {
        key: "subtitle",
        label: "Short Description",
        type: "text",
        placeholder: "Delivered within 24–48 hours",
      },
      { key: "image", label: "Icon / Image", type: "file" },
    ],
  },
  cta_banner: {
    label: "Promotional CTA Banner",
    defaultName: "cta_banner",
    defaultOrder: 8,
    mode: "single",
    description: "Full-width promotional call-to-action banner.",
    fields: [
      {
        key: "title",
        label: "Banner Title",
        type: "text",
        placeholder: "Flash Sale This Weekend!",
      },
      {
        key: "subtitle",
        label: "Offer Details",
        type: "text",
        placeholder: "Use code SAVE20 at checkout",
      },
      {
        key: "cta_text",
        label: "Button Text",
        type: "text",
        placeholder: "Grab Offer",
      },
      {
        key: "cta_link",
        label: "Button Link",
        type: "text",
        placeholder: "/sale",
      },
      { key: "image", label: "Background Image", type: "file" },
    ],
  },
  categories: {
    label: "Categories Grid / Shop by Category",
    defaultName: "categories",
    defaultOrder: 3,
    mode: "repeater",
    description:
      "Category cards with an image, name, and link (e.g. Men, Women, Electronics).",
    fields: [
      {
        key: "title",
        label: "Category Name",
        type: "text",
        placeholder: "Men's Fashion",
      },
      {
        key: "subtitle",
        label: "Short Description (optional)",
        type: "text",
        placeholder: "120+ products",
      },
      {
        key: "cta_link",
        label: "Category Link",
        type: "text",
        placeholder: "/products?category=men",
      },
      { key: "image", label: "Category Image", type: "file" },
    ],
  },
  products: {
    label: "Products (Featured / New / Best Sellers)",
    defaultName: "products",
    defaultOrder: 4,
    mode: "single",
    description:
      "Product showcase. Choose where products come from and how they are displayed. Add one section per list (e.g. New Arrivals, Best Sellers).",
    fields: [
      {
        key: "title",
        label: "Section Title",
        type: "text",
        placeholder: "New Arrivals",
      },
      {
        key: "subtitle",
        label: "Subtitle",
        type: "text",
        placeholder: "Fresh picks, just for you",
      },
      {
        key: "source",
        label: "Products Source",
        type: "select",
        defaultValue: "latest",
        options: [
          { value: "latest", label: "Latest Products" },
          { value: "best_sellers", label: "Best Sellers" },
          { value: "featured", label: "Featured Products" },
          { value: "on_sale", label: "On Sale / Discounted" },
          { value: "category", label: "From a Specific Category" },
        ],
      },
      {
        key: "category_slug",
        label: "Category",
        type: "category",
        showWhen: (item) => item?.source === "category",
      },
      {
        key: "limit",
        label: "Number of Products",
        type: "number",
        min: 1,
        max: 24,
        defaultValue: 8,
        placeholder: "8",
      },
      {
        key: "layout",
        label: "Display Layout",
        type: "select",
        defaultValue: "grid",
        options: [
          { value: "grid", label: "Grid" },
          { value: "slider", label: "Slider / Carousel" },
        ],
      },
      {
        key: "cta_text",
        label: "View All Button Text",
        type: "text",
        placeholder: "View All",
      },
      {
        key: "cta_link",
        label: "View All Button Link",
        type: "text",
        placeholder: "/products",
      },
    ],
  },
  offers: {
    label: "Offers / Flash Sale (Countdown)",
    defaultName: "offers",
    defaultOrder: 5,
    mode: "single",
    description:
      "Limited-time deal block with an optional countdown timer and discounted products.",
    fields: [
      {
        key: "title",
        label: "Offer Title",
        type: "text",
        placeholder: "Flash Sale",
      },
      {
        key: "subtitle",
        label: "Offer Details",
        type: "text",
        placeholder: "Hurry up, limited stock!",
      },
      {
        key: "discount_text",
        label: "Discount Badge Text",
        type: "text",
        placeholder: "Up to 50% OFF",
      },
      {
        key: "end_date",
        label: "Offer Ends At (countdown)",
        type: "datetime",
      },
      {
        key: "limit",
        label: "Number of Products",
        type: "number",
        min: 1,
        max: 24,
        defaultValue: 4,
        placeholder: "4",
      },
      {
        key: "cta_text",
        label: "Button Text",
        type: "text",
        placeholder: "Shop the Sale",
      },
      {
        key: "cta_link",
        label: "Button Link",
        type: "text",
        placeholder: "/offers",
      },
      { key: "image", label: "Banner Image (optional)", type: "file" },
    ],
  },
  testimonials: {
    label: "Testimonials / Customer Reviews",
    defaultName: "testimonials",
    defaultOrder: 9,
    mode: "repeater",
    description: "Customer reviews with name, rating, comment, and photo.",
    fields: [
      {
        key: "title",
        label: "Customer Name",
        type: "text",
        placeholder: "Sara Ahmed",
      },
      {
        key: "subtitle",
        label: "City / Role (optional)",
        type: "text",
        placeholder: "Alexandria",
      },
      {
        key: "description",
        label: "Review",
        type: "textarea",
        placeholder: "Great quality and very fast delivery!",
      },
      {
        key: "rating",
        label: "Rating (1-5)",
        type: "number",
        min: 1,
        max: 5,
        defaultValue: 5,
        placeholder: "5",
      },
      { key: "image", label: "Customer Photo", type: "file" },
    ],
  },
  brands: {
    label: "Brands / Partners Logos",
    defaultName: "brands",
    defaultOrder: 10,
    mode: "repeater",
    description: "A strip of brand or partner logos with optional links.",
    fields: [
      {
        key: "title",
        label: "Brand Name",
        type: "text",
        placeholder: "Nike",
      },
      {
        key: "cta_link",
        label: "Brand Link (optional)",
        type: "text",
        placeholder: "/products?brand=nike",
      },
      { key: "image", label: "Brand Logo", type: "file" },
    ],
  },
  faq: {
    label: "FAQ",
    defaultName: "faq",
    defaultOrder: 11,
    mode: "repeater",
    description: "Frequently asked questions (shipping, returns, payment...).",
    fields: [
      {
        key: "title",
        label: "Question",
        type: "text",
        placeholder: "How long does delivery take?",
      },
      {
        key: "description",
        label: "Answer",
        type: "textarea",
        placeholder: "Delivery takes 2-4 business days...",
      },
    ],
  },
  newsletter: {
    label: "Newsletter / Subscribe",
    defaultName: "newsletter",
    defaultOrder: 12,
    mode: "single",
    description: "Email signup block to collect subscribers.",
    fields: [
      {
        key: "title",
        label: "Title",
        type: "text",
        placeholder: "Join our newsletter",
      },
      {
        key: "subtitle",
        label: "Subtitle",
        type: "text",
        placeholder: "Get exclusive offers straight to your inbox",
      },
      {
        key: "input_placeholder",
        label: "Input Placeholder",
        type: "text",
        placeholder: "Enter your email",
      },
      {
        key: "cta_text",
        label: "Button Text",
        type: "text",
        placeholder: "Subscribe",
      },
      { key: "image", label: "Background Image (optional)", type: "file" },
    ],
  },
  contact: {
    label: "Contact Us",
    defaultName: "contact",
    defaultOrder: 13,
    mode: "single",
    description:
      "Contact details, working hours, map, and a message form for the /contact page.",
    fields: [
      {
        key: "title",
        label: "Section Title",
        type: "text",
        placeholder: "Get in Touch",
      },
      {
        key: "subtitle",
        label: "Subtitle",
        type: "text",
        placeholder: "We usually reply within 24 hours",
      },
      {
        key: "phone",
        label: "Phone",
        type: "text",
        placeholder: "+20 100 000 0000",
      },
      {
        key: "whatsapp",
        label: "WhatsApp Number / Link",
        type: "text",
        placeholder: "https://wa.me/2010...",
      },
      {
        key: "email",
        label: "Email",
        type: "text",
        placeholder: "support@store.com",
      },
      {
        key: "address",
        label: "Address",
        type: "text",
        placeholder: "Alexandria, Egypt",
      },
      {
        key: "working_hours",
        label: "Working Hours",
        type: "text",
        placeholder: "Sat - Thu: 10 AM - 10 PM",
      },
      {
        key: "map_url",
        label: "Google Maps Embed URL",
        type: "text",
        placeholder: "https://www.google.com/maps/embed?...",
      },
      {
        key: "show_form",
        label: "Show Contact Form",
        type: "switch",
        defaultValue: true,
      },
    ],
  },
  rich_text: {
    label: "Page Content / Rich Text",
    defaultName: "page_content",
    defaultOrder: 14,
    mode: "single",
    description:
      "Free text content for pages like Privacy Policy, Terms & Conditions, or Return Policy.",
    fields: [
      {
        key: "page_slug",
        label: "Page Slug / Route",
        type: "text",
        placeholder: "privacy",
      },
      {
        key: "title",
        label: "Page Title",
        type: "text",
        placeholder: "Privacy Policy",
      },
      {
        key: "description",
        label: "Content",
        type: "textarea",
        rows: 10,
        placeholder: "Write the page content here...",
      },
    ],
  },
  footer: {
    label: "Footer",
    defaultName: "footer",
    defaultOrder: 99,
    mode: "single",
    description:
      "Footer bio, quick links, contact details, social links, and copyright text.",
    fields: [
      { key: "image", label: "Footer Logo", type: "file" },
      {
        key: "description",
        label: "Short Brand Bio",
        type: "textarea",
        placeholder: "Your trusted online shopping destination.",
      },
      {
        key: "quick_links",
        label: "Footer Quick Links",
        type: "links",
        defaultLinks: [
          { label: "Privacy Policy", url: "/privacy", is_active: true },
          { label: "Terms & Conditions", url: "/terms", is_active: true },
          { label: "Return Policy", url: "/returns", is_active: true },
        ],
      },
      {
        key: "phone",
        label: "Contact Phone",
        type: "text",
        placeholder: "+20 100 000 0000",
      },
      {
        key: "email",
        label: "Support Email",
        type: "text",
        placeholder: "support@store.com",
      },
      {
        key: "address",
        label: "Address",
        type: "text",
        placeholder: "Cairo, Egypt",
      },
      {
        key: "facebook",
        label: "Facebook URL",
        type: "text",
        placeholder: "https://facebook.com/...",
      },
      {
        key: "instagram",
        label: "Instagram URL",
        type: "text",
        placeholder: "https://instagram.com/...",
      },
      {
        key: "tiktok",
        label: "TikTok URL",
        type: "text",
        placeholder: "https://tiktok.com/@...",
      },
      {
        key: "youtube",
        label: "YouTube URL",
        type: "text",
        placeholder: "https://youtube.com/@...",
      },
      {
        key: "whatsapp",
        label: "WhatsApp Number / Link",
        type: "text",
        placeholder: "https://wa.me/2010...",
      },
      {
        key: "payment_methods",
        label: "Payment Methods (comma separated)",
        type: "text",
        placeholder: "visa, mastercard, vodafone_cash, cod",
      },
      {
        key: "copyright",
        label: "Copyright Text",
        type: "text",
        placeholder: "© 2026 WegoStores. All rights reserved.",
      },
    ],
  },
  custom: {
    label: "Custom Section",
    defaultName: "",
    defaultOrder: 50,
    mode: "repeater",
    description: "Flexible custom section with title, subtitle, link, and image.",
    fields: [
      { key: "title", label: "Title", type: "text", placeholder: "Item title" },
      {
        key: "subtitle",
        label: "Subtitle / Description",
        type: "text",
        placeholder: "Item details",
      },
      {
        key: "cta_text",
        label: "Button Text",
        type: "text",
        placeholder: "View",
      },
      { key: "cta_link", label: "Link URL", type: "text", placeholder: "/..." },
      { key: "image", label: "Image", type: "file" },
    ],
  },
};

// Single-content sections are saved as one object, list sections as an array.
function toItemList(rawData) {
  let value = rawData;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (Array.isArray(value)) return value;
  return value && typeof value === "object" && Object.keys(value).length
    ? [value]
    : [];
}

// Sections whose image can be resized before upload.
const RESIZABLE_SECTIONS = ["banner", "hero_banner", "cta_banner"];

function detectSectionType(sectionRecord, fallbackIdentifier = "") {
  const rawName = String(sectionRecord?.name || fallbackIdentifier || "")
    .trim()
    .toLowerCase();

  const firstItem = toItemList(sectionRecord?.data)[0];
  const savedType = sectionRecord?.type || firstItem?._section_type || "";

  if (savedType && SECTION_SCHEMAS[savedType]) return savedType;
  if (SECTION_SCHEMAS[rawName]) return rawName;
  if (rawName.includes("header")) return "header";
  if (rawName.includes("footer")) return "footer";
  if (rawName.includes("hero")) return "hero_banner";
  if (rawName.includes("about")) return "about_us";
  if (rawName.includes("feature")) return "features";
  if (rawName.includes("cta")) return "cta_banner";
  if (rawName.includes("categor")) return "categories";
  if (rawName.includes("product")) return "products";
  if (rawName.includes("offer") || rawName.includes("sale")) return "offers";
  if (rawName.includes("testimon") || rawName.includes("review"))
    return "testimonials";
  if (rawName.includes("brand") || rawName.includes("partner")) return "brands";
  if (rawName.includes("faq")) return "faq";
  if (rawName.includes("newsletter") || rawName.includes("subscribe"))
    return "newsletter";
  if (rawName.includes("contact")) return "contact";
  if (rawName.includes("page") || rawName.includes("rich")) return "rich_text";
  return "custom";
}

function createEmptyItem(schemaKey) {
  const schema = SECTION_SCHEMAS[schemaKey] || SECTION_SCHEMAS.custom;
  const blank = { imageUrl: "", imageFile: null };
  schema.fields.forEach((f) => {
    if (f.type === "file") return;
    if (f.type === "switch") {
      blank[f.key] = f.defaultValue ?? false;
      return;
    }
    if (f.type === "select") {
      blank[f.key] = f.defaultValue ?? f.options?.[0]?.value ?? "";
      return;
    }
    if (f.type === "number") {
      blank[f.key] = f.defaultValue ?? "";
      return;
    }
    if (f.type === "links") {
      blank[f.key] = (f.defaultLinks || []).map((l) => ({ ...l }));
      return;
    }
    blank[f.key] = "";
  });
  return blank;
}

function normalizeSectionData(rawData, schemaKey) {
  const list = toItemList(rawData);

  if (list.length === 0) {
    return {
      items: [createEmptyItem(schemaKey)],
      order: SECTION_SCHEMAS[schemaKey]?.defaultOrder ?? 10,
      settings: {
        full_width: false,
        theme_variant: "default",
      },
    };
  }

  const first = list[0] || {};
  const extractedOrder =
    typeof first._order === "number"
      ? first._order
      : SECTION_SCHEMAS[schemaKey]?.defaultOrder ?? 10;

  const extractedSettings = {
    full_width: Boolean(first._settings?.full_width),
    theme_variant: first._settings?.theme_variant || "default",
  };

  const items = list.map((entry) => {
    const base = createEmptyItem(schemaKey);
    Object.entries(entry || {}).forEach(([k, v]) => {
      if (k.startsWith("_")) return;
      if (k === "image") {
        base.imageUrl = typeof v === "string" ? v : "";
      } else if (Array.isArray(v)) {
        base[k] = v.map((link) => ({
          label: link?.label ?? "",
          url: link?.url ?? "",
          is_active: link?.is_active !== undefined ? Boolean(link.is_active) : true,
        }));
      } else {
        base[k] = v ?? "";
      }
    });
    return base;
  });

  return {
    items,
    order: extractedOrder,
    settings: extractedSettings,
  };
}

function ItemImagePreview({ file, url, title }) {
  const { t } = useI18n();
  const [objectUrl, setObjectUrl] = useState(null);

  useEffect(() => {
    if (!(file instanceof File)) {
      setObjectUrl(null);
      return;
    }
    const nextUrl = URL.createObjectURL(file);
    setObjectUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [file]);

  const previewSrc = objectUrl || (url ? url.trim() : "");

  return (
    <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-background">
      {previewSrc ? (
        <img
          src={previewSrc}
          alt={title || t("Preview")}
          className="h-full w-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <ImageIcon className="h-5 w-5 text-muted-foreground/60" />
      )}
    </div>
  );
}

function LinksListEditor({ label, links = [], onChange }) {
  const { t } = useI18n();
  const safeLinks = Array.isArray(links) ? links : [];

  const handleAddLink = () => {
    onChange([...safeLinks, { label: "", url: "", is_active: true }]);
  };

  const handleUpdateLink = (idx, patch) => {
    const next = safeLinks.map((lnk, i) =>
      i === idx ? { ...lnk, ...patch } : lnk
    );
    onChange(next);
  };

  const handleRemoveLink = (idx) => {
    onChange(safeLinks.filter((_, i) => i !== idx));
  };

  const handleMoveLink = (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= safeLinks.length) return;
    const next = [...safeLinks];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    onChange(next);
  };

  return (
    <div className="space-y-3 rounded-xl border border-border/70 bg-background/70 p-4 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-muted-foreground" />
          <div>
            <Label className="text-xs font-semibold">{label}</Label>
            <p className="text-[11px] text-muted-foreground">
              {t("Add, reorder, or hide menu links displayed in the storefront.")}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleAddLink}
          className="h-8 gap-1.5 rounded-lg text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          {t("Add Link")}
        </Button>
      </div>

      {safeLinks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border/70 py-5 text-center text-xs text-muted-foreground">
          {t("No links added yet. Click “Add Link” to add navigation items.")}
        </div>
      ) : (
        <div className="space-y-2">
          {safeLinks.map((linkItem, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-2 rounded-lg border border-border/60 bg-muted/20 p-2.5 sm:grid-cols-12 sm:items-center"
            >
              <div className="sm:col-span-4">
                <Input
                  type="text"
                  value={linkItem.label ?? ""}
                  placeholder={t("Link Label (e.g. Home)")}
                  onChange={(e) =>
                    handleUpdateLink(idx, { label: e.target.value })
                  }
                  className="h-9 bg-background text-xs"
                />
              </div>

              <div className="sm:col-span-5">
                <Input
                  type="text"
                  value={linkItem.url ?? ""}
                  placeholder={t("URL / Route (e.g. /products)")}
                  onChange={(e) =>
                    handleUpdateLink(idx, { url: e.target.value })
                  }
                  className="h-9 bg-background font-mono text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-1 sm:col-span-3">
                <Switch
                  checked={linkItem.is_active !== false}
                  title={t("Show / Hide link")}
                  onCheckedChange={(checked) =>
                    handleUpdateLink(idx, { is_active: checked })
                  }
                />

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  title={t("Move up")}
                  disabled={idx === 0}
                  onClick={() => handleMoveLink(idx, -1)}
                  className="h-8 w-8 rounded-md text-muted-foreground"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  title={t("Move down")}
                  disabled={idx === safeLinks.length - 1}
                  onClick={() => handleMoveLink(idx, 1)}
                  className="h-8 w-8 rounded-md text-muted-foreground"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  title={t("Delete link")}
                  onClick={() => handleRemoveLink(idx)}
                  className="h-8 w-8 rounded-md text-muted-foreground hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const AUTO_THEME = "__auto__";

function DynamicSectionBuilder({
  watch,
  setValue,
  sectionName,
  isEditMode,
  themes = [],
}) {
  const { t } = useI18n();
  const sectionType = watch("sectionType") || "custom";
  const schema = SECTION_SCHEMAS[sectionType] || SECTION_SCHEMAS.custom;
  const items = watch("items") || [];
  const fullWidth = Boolean(watch("settings.full_width"));
  const themeVariant = watch("settings.theme_variant") || "default";
  const currentThemeName = watch("theme_name") || "";

  const { data: categoriesRes } = useGet({
    key: ["categories-select"],
    url: "/sub_admin/categories/select",
    enabled: sectionType === "products",
  });
  const categories = categoriesRes?.data?.categories || [];

  const themeOptions = useMemo(() => {
    const names = new Set(
      (themes || []).map((th) => th?.name).filter(Boolean)
    );
    if (currentThemeName) names.add(currentThemeName);
    return Array.from(names);
  }, [themes, currentThemeName]);

  const handleTypeChange = (nextType) => {
    setValue("sectionType", nextType, { shouldDirty: true });
    const nextSchema = SECTION_SCHEMAS[nextType];
    if (nextSchema && !isEditMode) {
      if (!watch("name") && nextSchema.defaultName) {
        setValue("name", nextSchema.defaultName, { shouldDirty: true });
      }
      setValue("order", nextSchema.defaultOrder ?? 1, { shouldDirty: true });
      setValue("items", [createEmptyItem(nextType)], { shouldDirty: true });
    }
  };

  const handleAddItem = () => {
    setValue("items", [...items, createEmptyItem(sectionType)], {
      shouldDirty: true,
    });
  };

  const handleRemoveItem = (index) => {
    setValue(
      "items",
      items.filter((_, i) => i !== index),
      { shouldDirty: true }
    );
  };

  const handleFieldChange = (index, key, val) => {
    setValue(`items.${index}.${key}`, val, { shouldDirty: true });
  };

  const handleFileChange = (index, e) => {
    const file = e.target.files?.[0] || null;

    if (!file) {
      setValue(`items.${index}.imageFile`, null, { shouldDirty: true });
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      toast.error(
        t("Image is too large. Max size is {size} MB.", {
          size: MAX_IMAGE_SIZE_BYTES / 1024 / 1024,
        })
      );
      e.target.value = "";
      return;
    }

    // The File object is kept in the form state: it is used for the local
    // preview and uploaded as `image_<index>` inside the FormData body.
    setValue(`items.${index}.imageFile`, file, { shouldDirty: true });
    // A new picture starts with its own size.
    setValue(`items.${index}.image_settings`, undefined);
  };

  return (
    <div className="space-y-6">
      {/* Section Template, Theme & Display Order */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-4 rounded-xl border border-border/70 bg-muted/20 p-4">
        {isEditMode ? (
          <div className="col-span-full space-y-1.5">
            <Label className="flex items-center gap-1 text-xs font-semibold">
              <Lock className="h-3.5 w-3.5" />
              {t("Section")}
            </Label>
            <div className="flex h-10 items-center gap-2 rounded-md border border-border/70 bg-muted/40 px-3">
              <span className="truncate font-mono text-sm font-semibold text-foreground">
                {sectionName || "—"}
              </span>
              <span className="ms-auto shrink-0 rounded-md border px-2 py-0.5 text-[10px] text-muted-foreground">
                {t(schema.label)}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {t(schema.description)}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="section-name" className="text-xs font-semibold">
                {t("Section Name")} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="section-name"
                type="text"
                value={watch("name") ?? ""}
                placeholder={t("e.g. hero")}
                onChange={(e) =>
                  setValue("name", e.target.value, { shouldDirty: true })
                }
                className="h-10 bg-background font-mono text-sm"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {t("Section Type")}
              </Label>
              <Select value={sectionType} onValueChange={handleTypeChange}>
                <SelectTrigger className="h-10 bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SECTION_SCHEMAS).map(([key, def]) => (
                    <SelectItem key={key} value={key}>
                      {t(def.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">{t("Theme")}</Label>
          <Select
            value={currentThemeName || AUTO_THEME}
            onValueChange={(val) =>
              setValue("theme_name", val === AUTO_THEME ? "" : val, {
                shouldDirty: true,
              })
            }
          >
            <SelectTrigger className="h-10 bg-background">
              <SelectValue placeholder={t("Auto (Default Theme)")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={AUTO_THEME}>
                {t("Auto (Default Theme)")}
              </SelectItem>
              {themeOptions.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="section-order" className="text-xs font-semibold">
            {t("Display Order")}
          </Label>
          <Input
            id="section-order"
            type="number"
            min={1}
            value={watch("order") ?? 1}
            onChange={(e) =>
              setValue("order", Number(e.target.value) || 1, {
                shouldDirty: true,
              })
            }
            className="h-10 bg-background"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">{t("Theme Variant")}</Label>
          <Select
            value={themeVariant}
            onValueChange={(val) =>
              setValue("settings.theme_variant", val, { shouldDirty: true })
            }
          >
            <SelectTrigger className="h-10 bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">{t("Default")}</SelectItem>
              <SelectItem value="tinted">{t("Tinted / Soft")}</SelectItem>
              <SelectItem value="dark">{t("Dark")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="col-span-full flex items-center gap-3">
          <Label className="flex items-center gap-1 text-xs font-semibold">
            <Settings2 className="h-3.5 w-3.5" />
            {t("Full Width")}
          </Label>
          <div>
            <Switch
              checked={fullWidth}
              onCheckedChange={(checked) =>
                setValue("settings.full_width", checked, { shouldDirty: true })
              }
            />
          </div>
        </div>
      </div>

      {/* Dynamic Content Fields */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Label className="text-sm font-semibold">
              {schema.mode === "single"
                ? t("{section} Content", { section: t(schema.label) })
                : t("Section Items")}
            </Label>
            <p className="text-xs text-muted-foreground">
              {schema.mode === "single"
                ? t("Configure the content displayed in this section.")
                : t("Add and manage slides or items for this section.")}
            </p>
          </div>

          {schema.mode === "repeater" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddItem}
              className="h-9 gap-1.5 rounded-xl"
            >
              <Plus className="h-4 w-4" />
              {t("Add Item")}
            </Button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/20 p-8 text-center">
            <Layers className="h-7 w-7 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              {t("No items yet")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t('Click "Add Item" to add content to this section.')}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item, index) => (
              <div
                key={index}
                className="rounded-xl border border-border/70 bg-muted/15 p-4 transition-colors hover:bg-muted/25"
              >
                {schema.mode === "repeater" && (
                  <div className="mb-3 flex items-center justify-between border-b border-border/50 pb-2 flex-wrap gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {t("Item #{index}", { index: index + 1 })}
                    </span>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      title={t("Remove item")}
                      onClick={() => handleRemoveItem(index)}
                      className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {schema.fields.map((fieldDef) => {
                    if (fieldDef.showWhen && !fieldDef.showWhen(item)) {
                      return null;
                    }

                    if (fieldDef.type === "category") {
                      const value = String(item?.[fieldDef.key] || "");
                      return (
                        <div key={fieldDef.key} className="space-y-1.5">
                          <Label className="text-xs">{t(fieldDef.label)}</Label>
                          <Select
                            value={value}
                            onValueChange={(val) =>
                              val &&
                              handleFieldChange(index, fieldDef.key, val)
                            }
                          >
                            <SelectTrigger className="h-10 bg-background">
                              <SelectValue placeholder={t("Select category")} />
                            </SelectTrigger>
                            <SelectContent>
                              {/* Keep a previously typed value selectable */}
                              {value &&
                                !categories.some((c) => c.id === value) && (
                                  <SelectItem value={value}>{value}</SelectItem>
                                )}
                              {categories.map((category) => (
                                <SelectItem key={category.id} value={category.id}>
                                  {category.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      );
                    }

                    if (fieldDef.type === "links") {
                      return (
                        <LinksListEditor
                          key={fieldDef.key}
                          label={fieldDef.label}
                          links={item?.[fieldDef.key]}
                          onChange={(updatedLinks) =>
                            handleFieldChange(index, fieldDef.key, updatedLinks)
                          }
                        />
                      );
                    }

                    if (fieldDef.type === "file") {
                      return (
                        <div
                          key={fieldDef.key}
                          className="space-y-1.5 md:col-span-2"
                        >
                          <Label className="text-xs">{t(fieldDef.label)}</Label>
                          <div
                            className={
                              RESIZABLE_SECTIONS.includes(sectionType)
                                ? "flex flex-col gap-3"
                                : "flex flex-col gap-3 sm:flex-row sm:items-center"
                            }
                          >
                            <div className="flex-1 space-y-1">
                              <Input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleFileChange(index, e)}
                                className="h-10 bg-background file:me-3 file:rounded-md file:border-0 file:bg-muted file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-foreground hover:file:bg-muted/80"
                              />
                              {item?.imageFile instanceof File ? (
                                <p className="truncate text-[11px] text-muted-foreground">
                                  {t("Selected: {name}", {
                                    name: item.imageFile.name,
                                  })}
                                </p>
                              ) : (
                                item?.imageUrl && (
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {t("Current: {url}", {
                                      url: item.imageUrl,
                                    })}
                                  </p>
                                )
                              )}
                            </div>

                            {RESIZABLE_SECTIONS.includes(sectionType) ? (
                              <BannerImageEditor
                                file={item?.imageFile}
                                url={item?.imageUrl}
                                title={item?.title}
                                value={item?.image_settings}
                                onChange={(next) =>
                                  setValue(`items.${index}.image_settings`, next, {
                                    shouldDirty: true,
                                  })
                                }
                              />
                            ) : (
                              <ItemImagePreview
                                file={item?.imageFile}
                                url={item?.imageUrl}
                                title={item?.title || item?.logo_text}
                              />
                            )}
                          </div>
                        </div>
                      );
                    }

                    if (fieldDef.type === "switch") {
                      return (
                        <div
                          key={fieldDef.key}
                          className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background px-3 py-2.5 flex-wrap"
                        >
                          <Label className="text-xs">{t(fieldDef.label)}</Label>
                          <Switch
                            checked={Boolean(item?.[fieldDef.key])}
                            onCheckedChange={(checked) =>
                              handleFieldChange(index, fieldDef.key, checked)
                            }
                          />
                        </div>
                      );
                    }

                    if (fieldDef.type === "select") {
                      return (
                        <div key={fieldDef.key} className="space-y-1.5">
                          <Label className="text-xs">{t(fieldDef.label)}</Label>
                          <Select
                            value={String(
                              item?.[fieldDef.key] ??
                                fieldDef.defaultValue ??
                                fieldDef.options?.[0]?.value ??
                                ""
                            )}
                            onValueChange={(val) =>
                              handleFieldChange(index, fieldDef.key, val)
                            }
                          >
                            <SelectTrigger className="h-10 bg-background">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {(fieldDef.options || []).map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      );
                    }

                    if (fieldDef.type === "number") {
                      return (
                        <div key={fieldDef.key} className="space-y-1.5">
                          <Label className="text-xs">{t(fieldDef.label)}</Label>
                          <Input
                            type="number"
                            min={fieldDef.min}
                            max={fieldDef.max}
                            value={item?.[fieldDef.key] ?? ""}
                            placeholder={t(fieldDef.placeholder || "")}
                            onChange={(e) =>
                              handleFieldChange(
                                index,
                                fieldDef.key,
                                e.target.value === ""
                                  ? ""
                                  : Number(e.target.value)
                              )
                            }
                            className="h-10 bg-background"
                          />
                        </div>
                      );
                    }

                    if (fieldDef.type === "datetime") {
                      return (
                        <div key={fieldDef.key} className="space-y-1.5">
                          <Label className="text-xs">{t(fieldDef.label)}</Label>
                          <Input
                            type="datetime-local"
                            value={item?.[fieldDef.key] ?? ""}
                            onChange={(e) =>
                              handleFieldChange(
                                index,
                                fieldDef.key,
                                e.target.value
                              )
                            }
                            className="h-10 bg-background"
                          />
                        </div>
                      );
                    }

                    if (fieldDef.type === "textarea") {
                      return (
                        <div
                          key={fieldDef.key}
                          className="space-y-1.5 md:col-span-2"
                        >
                          <Label className="text-xs">{t(fieldDef.label)}</Label>
                          <textarea
                            rows={fieldDef.rows || 3}
                            value={item?.[fieldDef.key] ?? ""}
                            placeholder={t(fieldDef.placeholder || "")}
                            onChange={(e) =>
                              handleFieldChange(
                                index,
                                fieldDef.key,
                                e.target.value
                              )
                            }
                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          />
                        </div>
                      );
                    }

                    return (
                      <div key={fieldDef.key} className="space-y-1.5">
                        <Label className="text-xs">{t(fieldDef.label)}</Label>
                        <Input
                          type="text"
                          value={item?.[fieldDef.key] ?? ""}
                          placeholder={fieldDef.placeholder}
                          onChange={(e) =>
                            handleFieldChange(
                              index,
                              fieldDef.key,
                              e.target.value
                            )
                          }
                          className="h-10 bg-background"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SectionsAdd() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { identifier } = useParams();

  const isEditMode = Boolean(identifier);

  // Edit always loads the latest section from the API, not the list row.
  const {
    data: fetchedResponse,
    isError: sectionError,
    isFetchedAfterMount,
    refetch: refetchSection,
  } = useGet({
    key: ["section", identifier],
    url: `/sub_admin/sections/${encodeURIComponent(identifier || "")}`,
    enabled: isEditMode,
    refetchOnMount: "always",
  });

  const { data: centralThemesRes } = useGet({
    key: ["central-themes"],
    url: "/sub_admin/themes/central",
  });
  const availableThemes = useMemo(
    () => centralThemesRes?.data?.themes || [],
    [centralThemesRes]
  );

  const sectionRecord = useMemo(
    () => fetchedResponse?.data?.section || fetchedResponse?.data || null,
    [fetchedResponse]
  );

  const initialData = useMemo(() => {
    if (!isEditMode) {
      return {
        name: "",
        sectionType: "banner",
        theme_name: "",
        order: SECTION_SCHEMAS.banner.defaultOrder,
        settings: {
          full_width: false,
          theme_variant: "default",
        },
        items: [createEmptyItem("banner")],
        status: true,
      };
    }

    const detectedType = detectSectionType(sectionRecord, identifier);
    const normalized = normalizeSectionData(sectionRecord?.data, detectedType);

    return {
      id: sectionRecord?.id,
      name: sectionRecord?.name || decodeURIComponent(identifier || ""),
      theme_name: sectionRecord?.theme_name || "",
      sectionType: detectedType,
      order: sectionRecord?.order ?? normalized.order,
      settings: sectionRecord?.settings ?? normalized.settings,
      items: normalized.items,
      status:
        sectionRecord?.status !== undefined
          ? Boolean(sectionRecord.status)
          : true,
    };
  }, [isEditMode, sectionRecord, identifier]);

  const transformPayload = (values) => {
    const cleanName = String(
      isEditMode
        ? sectionRecord?.name || values.name || ""
        : values.name || ""
    ).trim();
    if (!cleanName) {
      toast.error(t("Section name is required"));
      throw new Error("Section name is required");
    }

    const cleanThemeName = String(values.theme_name || "").trim();
    const sectionType = values.sectionType || "custom";
    const order = Number(values.order) || 1;
    const settings = {
      full_width: Boolean(values.settings?.full_width),
      theme_variant: values.settings?.theme_variant || "default",
    };

    const itemsList = values.items || [];

    // Step 1: clean every item and remember its new File (if any).
    const cleanedItems = itemsList
      .map((item) => {
        const newFile = item?.imageFile instanceof File ? item.imageFile : null;
        const existingUrl = String(item?.imageUrl || "").trim();

        const cleanedEntry = {};
        Object.entries(item || {}).forEach(([k, v]) => {
          if (k === "imageFile" || k === "imageUrl") return;

          if (Array.isArray(v)) {
            const validLinks = v
              .map((lnk) => ({
                label: String(lnk?.label || "").trim(),
                url: String(lnk?.url || "").trim(),
                is_active: lnk?.is_active !== false,
              }))
              .filter((lnk) => lnk.label || lnk.url);

            if (validLinks.length > 0) {
              cleanedEntry[k] = validLinks;
            }
            return;
          }

          // Empty strings / null / undefined are dropped.
          // Booleans and numbers keep their real type.
          const strVal = typeof v === "string" ? v.trim() : v;
          if (strVal !== "" && strVal !== undefined && strVal !== null) {
            cleanedEntry[k] = strVal;
          }
        });

        // category_slug only makes sense when source = category.
        if (cleanedEntry.source && cleanedEntry.source !== "category") {
          delete cleanedEntry.category_slug;
        }

        // Old image => plain URL. New image => placeholder is set in step 2.
        if (!newFile && existingUrl) {
          cleanedEntry.image = existingUrl;
        }

        return { entry: cleanedEntry, file: newFile };
      })
      .filter(({ entry, file }) => file || Object.keys(entry).length > 0);

    // Step 2: indexes are final now, so placeholders match the file names.
    const files = [];
    const data = cleanedItems.map(({ entry, file }, index) => {
      if (file) {
        entry.image = `__file_${index}__`;
        files.push({ key: `image_${index}`, file });
      }
      return entry;
    });

    const payloadData =
      SECTION_SCHEMAS[sectionType]?.mode === "single" ? data[0] || {} : data;

    // When files are uploaded, send multipart/form-data with image_<index>;
    // otherwise send a clean JSON body matching POST /api/sub_admin/sections.
    if (files.length > 0) {
      const formData = new FormData();
      formData.append("name", cleanName);
      if (cleanThemeName) {
        formData.append("theme_name", cleanThemeName);
      }
      formData.append("type", sectionType);
      formData.append("order", String(order));
      formData.append("settings", JSON.stringify(settings));
      formData.append("status", values.status ? "true" : "false");
      formData.append("data", JSON.stringify(payloadData));
      files.forEach(({ key, file }) => formData.append(key, file));
      return formData;
    }

    const jsonPayload = {
      name: cleanName,
      type: sectionType,
      order,
      status: Boolean(values.status),
      settings,
      data: payloadData,
    };
    if (cleanThemeName) {
      jsonPayload.theme_name = cleanThemeName;
    }
    return jsonPayload;
  };

  const fields = useMemo(
    () => [
      {
        name: "status",
        label: "Active Status",
        type: "switch",
      },
    ],
    []
  );

  const handleSuccess = (res) => {
    const savedSection = res?.data?.section || res?.data;
    navigate("/sections", {
      replace: true,
      state: {
        highlightedId: savedSection?.id || sectionRecord?.id,
      },
    });
  };

  if (isEditMode && sectionError && !sectionRecord) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-border/70 bg-card p-8 text-center text-sm">
        <p className="text-destructive">{t("Could not load. Please try again.")}</p>
        <Button type="button" variant="outline" onClick={() => refetchSection()}>
          {t("Try again")}
        </Button>
      </div>
    );
  }

  // Wait for the fresh response so the form never starts from old cached data.
  if (isEditMode && !isFetchedAfterMount) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card p-8 text-center text-sm text-muted-foreground">
        {t("Loading section details...")}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <AddPage
        key={isEditMode ? `edit-${sectionRecord?.id || identifier}` : "add-section"}
        title="Section"
        apiUrl="/sub_admin/sections"
        queryKey={["sections"]}
        method="POST"
        bypassIdInEdit
        fields={fields}
        initialData={initialData}
        transformPayload={transformPayload}
        onSuccessAction={handleSuccess}
      >
        {({ watch, setValue }) => (
          <DynamicSectionBuilder
            watch={watch}
            setValue={setValue}
            sectionName={sectionRecord?.name || initialData?.name}
            isEditMode={isEditMode}
            themes={availableThemes}
          />
        )}
      </AddPage>
    </div>
  );
}