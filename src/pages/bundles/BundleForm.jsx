import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Loader2, Plus, Save, Trash2, Upload, X } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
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
import BundleBranchPrices from "./BundleBranchPrices";

const NONE = "__none__";

function getBundleItems(items = []) {
  return items.map((item) => ({
    product_id: item.product?.id || item.product_id || "",
    values_ids: (item.values || item.values_ids || []).map((value) =>
      typeof value === "string" ? value : value.id
    ),
  }));
}

export default function BundleForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { language, t } = useI18n();
  const [form, setForm] = useState({
    name_ar: "",
    name_en: "",
    description_ar: "",
    description_en: "",
    image_url: "",
    price: "0",
    status: true,
    tax_id: "",
  });
  const [imageFile, setImageFile] = useState(null);
  const [galleryUrls, setGalleryUrls] = useState([]);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [bundleItems, setBundleItems] = useState([]);
  const initialFromState = location.state?.item;

  const {
    data: bundleData,
    isLoading: bundleLoading,
    isError: bundleError,
  } = useGet({
    key: ["bundle", id, language],
    url: `/sub_admin/bundles/${id}`,
    params: { lang: language },
    enabled: Boolean(id),
  });
  const { data: listsData, isLoading: listsLoading, isError: listsError } = useGet({
    key: ["bundles-lists", language],
    url: "/sub_admin/bundles/lists",
    params: { lang: language },
  });

  const bundle = bundleData?.data?.bundle || initialFromState;
  const lists = listsData?.data || {};

  useEffect(() => {
    if (!bundle) return;
    setForm({
      name_ar: bundle.name?.ar || "",
      name_en: bundle.name?.en || "",
      description_ar: bundle.description?.ar || "",
      description_en: bundle.description?.en || "",
      image_url: bundle.image || "",
      price: bundle.price ?? "0",
      status: bundle.status !== undefined ? Boolean(bundle.status) : true,
      tax_id: bundle.tax_id || "",
    });
    setGalleryUrls(Array.isArray(bundle.gallery) ? bundle.gallery : []);
    setBundleItems(getBundleItems(bundle.bundle_items));
  }, [bundle]);

  const mutation = useMutation({
    url: id ? `/sub_admin/bundles/${id}` : "/sub_admin/bundles",
    method: id ? "put" : "post",
    invalidateKeys: [["bundles"]],
    successMessage: id ? "Bundle updated successfully" : "Bundle created successfully",
    onSuccess: () => navigate("/bundles"),
  });

  const setField = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const handleGalleryChange = (event) => {
    const files = Array.from(event.target.files || []);
    const slots = Math.max(0, 10 - galleryUrls.length - galleryFiles.length);
    if (files.length > slots) {
      toast.error(t("A bundle gallery can contain at most 10 images"));
    }
    setGalleryFiles((current) => [...current, ...files.slice(0, slots)]);
    event.target.value = "";
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.name_ar.trim()) {
      toast.error(t("Arabic bundle name is required"));
      return;
    }
    if (!imageFile && !form.image_url.trim()) {
      toast.error(t("Bundle image is required"));
      return;
    }
    if (galleryUrls.length + galleryFiles.length > 10) {
      toast.error(t("A bundle gallery can contain at most 10 images"));
      return;
    }

    const name = { ar: form.name_ar.trim() };
    if (form.name_en.trim()) name.en = form.name_en.trim();
    const description = {};
    if (form.description_ar.trim()) description.ar = form.description_ar.trim();
    if (form.description_en.trim()) description.en = form.description_en.trim();
    const items = bundleItems
      .filter((item) => item.product_id)
      .map((item) => ({
        product_id: item.product_id,
        values_ids: item.values_ids,
      }));

    const body = new FormData();
    body.append("name", JSON.stringify(name));
    body.append(
      "description",
      Object.keys(description).length ? JSON.stringify(description) : "null"
    );
    body.append("price", String(Number(form.price || 0)));
    body.append("status", String(form.status));
    body.append("tax_id", form.tax_id || "null");
    body.append("bundle_items", JSON.stringify(items));
    if (imageFile) body.append("image", imageFile);
    else if (form.image_url.trim()) body.append("image", form.image_url.trim());
    body.append("gallery", JSON.stringify(galleryUrls));
    galleryFiles.forEach((file) => body.append("gallery", file));
    mutation.mutate(body);
  };

  const addBundleItem = () =>
    setBundleItems((items) => [...items, { product_id: "", values_ids: [] }]);

  const updateBundleItem = (index, changes) =>
    setBundleItems((items) =>
      items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...changes } : item
      )
    );

  if (bundleLoading || listsLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t("Loading bundle...")}
      </div>
    );
  }

  if (bundleError) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-destructive">
          {t("Could not load bundle details.")}
        </CardContent>
      </Card>
    );
  }

  if (listsError) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-destructive">
          {t("Could not load bundle options.")}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t(id ? "Edit Bundle" : "Add Bundle")}</CardTitle>
          <CardDescription>{t("Manage bundle details, products, and images.")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="bundle-name-ar">{t("Name (Arabic)")}</Label>
                <Input
                  id="bundle-name-ar"
                  dir="rtl"
                  value={form.name_ar}
                  onChange={setField("name_ar")}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bundle-name-en">{t("Name (English)")}</Label>
                <Input
                  id="bundle-name-en"
                  value={form.name_en}
                  onChange={setField("name_en")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bundle-description-ar">{t("Description (Arabic)")}</Label>
                <textarea
                  id="bundle-description-ar"
                  rows={3}
                  dir="rtl"
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={form.description_ar}
                  onChange={setField("description_ar")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bundle-description-en">{t("Description (English)")}</Label>
                <textarea
                  id="bundle-description-en"
                  rows={3}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={form.description_en}
                  onChange={setField("description_en")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bundle-price">{t("Price")}</Label>
                <Input
                  id="bundle-price"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.price}
                  onChange={setField("price")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bundle-tax">{t("Tax")}</Label>
                <Select
                  value={form.tax_id || NONE}
                  onValueChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      tax_id: value === NONE ? "" : value,
                    }))
                  }
                >
                  <SelectTrigger id="bundle-tax" className="h-9 w-full">
                    <SelectValue placeholder={t("No tax")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>{t("No tax")}</SelectItem>
                    {(lists.taxes || []).map((tax) => (
                      <SelectItem key={tax.id} value={tax.id}>
                        {tax.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between rounded-md border p-3 flex-wrap gap-2">
                <Label htmlFor="bundle-status">{t("Active")}</Label>
                <Switch
                  id="bundle-status"
                  checked={form.status}
                  onCheckedChange={(status) =>
                    setForm((current) => ({ ...current, status }))
                  }
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="bundle-image">{t("Main Image")}</Label>
                <Input
                  id="bundle-image"
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    setImageFile(event.target.files?.[0] || null);
                    if (event.target.files?.[0]) {
                      setForm((current) => ({ ...current, image_url: "" }));
                    }
                  }}
                />
                <Input
                  aria-label={t("Image URL")}
                  type="url"
                  placeholder="https://example.com/image.jpg"
                  value={form.image_url}
                  onChange={(event) => {
                    setField("image_url")(event);
                    setImageFile(null);
                  }}
                />
                {(imageFile || form.image_url) && (
                  <p className="text-xs text-muted-foreground">
                    {imageFile?.name || form.image_url}
                  </p>
                )}
              </div>
            </div>

            <section className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-semibold">{t("Bundle products")}</h3>
                  <p className="text-xs text-muted-foreground">
                    {t("Choose product values when the product has variants.")}
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addBundleItem}>
                  <Plus className="me-1 h-4 w-4" />
                  {t("Add product")}
                </Button>
              </div>
              {bundleItems.map((item, index) => (
                <div key={`${item.product_id}-${index}`} className="space-y-3 rounded-lg border p-3">
                  <div className="flex gap-2">
                    <Select
                      value={item.product_id || NONE}
                      onValueChange={(value) =>
                        updateBundleItem(index, {
                          product_id: value === NONE ? "" : value,
                          values_ids: [],
                        })
                      }
                    >
                      <SelectTrigger
                        aria-label={t("Bundle product")}
                        className="h-9 min-w-0 flex-1"
                      >
                        <SelectValue placeholder={t("Select product")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>
                          {t("Select product")}
                        </SelectItem>
                        {(lists.products || []).map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t("Remove product")}
                      onClick={() =>
                        setBundleItems((items) => items.filter((_, i) => i !== index))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  {(lists.values || []).length > 0 && (
                    <div className="flex flex-wrap gap-3">
                      {(lists.values || []).map((value) => (
                        <label key={value.id} className="inline-flex items-center gap-1.5 text-xs">
                          <input
                            type="checkbox"
                            checked={item.values_ids.includes(value.id)}
                            onChange={(event) =>
                              updateBundleItem(index, {
                                values_ids: event.target.checked
                                  ? [...item.values_ids, value.id]
                                  : item.values_ids.filter((idValue) => idValue !== value.id),
                              })
                            }
                          />
                          {value.name}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </section>

            <section className="space-y-2">
              <Label htmlFor="bundle-gallery">{t("Gallery images (up to 10)")}</Label>
              <Input
                id="bundle-gallery"
                type="file"
                accept="image/*"
                multiple
                onChange={handleGalleryChange}
              />
              <div className="flex flex-wrap gap-2">
                {galleryUrls.map((url, index) => (
                  <div key={`${url}-${index}`} className="relative">
                    <img src={url} alt="" className="h-16 w-16 rounded border object-cover" />
                    <button
                      type="button"
                      className="absolute -end-1 -top-1 rounded-full bg-destructive p-0.5 text-white"
                      aria-label={t("Remove image")}
                      onClick={() => setGalleryUrls((urls) => urls.filter((_, i) => i !== index))}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {galleryFiles.map((file, index) => (
                  <div key={`${file.name}-${index}`} className="relative flex h-16 w-16 items-center justify-center rounded border p-1 text-center text-[10px]">
                    {file.name}
                    <button
                      type="button"
                      className="absolute -end-1 -top-1 rounded-full bg-destructive p-0.5 text-white"
                      aria-label={t("Remove image")}
                      onClick={() => setGalleryFiles((files) => files.filter((_, i) => i !== index))}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => navigate("/bundles")}>
                {t("Cancel")}
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? (
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                ) : imageFile ? (
                  <Upload className="me-2 h-4 w-4" />
                ) : (
                  <Save className="me-2 h-4 w-4" />
                )}
                {t("Save bundle")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {id && <BundleBranchPrices bundleId={id} mainPrice={form.price} />}
    </div>
  );
}
