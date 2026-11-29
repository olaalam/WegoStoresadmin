import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Plus, Trash2, Save, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import api, { extractApiError } from "@/lib/axios";

const NONE = "__none__";

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["product", id],
    url: `/sub_admin/products/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const { data: listsRes } = useGet({
    key: ["products-lists"],
    url: "/sub_admin/products/lists",
  });

  const { data: attrsRes } = useGet({
    key: ["attributes-lists"],
    url: "/sub_admin/attributes/lists",
  });

  const lists = listsRes?.data || {};
  const attributes = attrsRes?.data?.attributes || [];
  const rawProduct = initialFromState || data?.data?.product;

  const [form, setForm] = useState({
    name_ar: "",
    name_en: "",
    desc_ar: "",
    desc_en: "",
    category_id: "",
    sub_category_id: "",
    brand_id: "",
    discount_id: "",
    flash_discount_id: "",
    tax_id: "",
    warrantly_id: "",
    warrantly_note: "",
    stock: 0,
    shipping_days: 0,
    today_deal: false,
    free_shipping: false,
    published: true,
  });

  const [mainImageFile, setMainImageFile] = useState(null);
  const [mainImagePreview, setMainImagePreview] = useState("");
  const [existingGallery, setExistingGallery] = useState([]);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [variants, setVariants] = useState([]);

  useEffect(() => {
    if (rawProduct) {
      setForm({
        name_ar: rawProduct.names?.ar || rawProduct.name || "",
        name_en: rawProduct.names?.en || "",
        desc_ar: rawProduct.descriptions?.ar || rawProduct.description || "",
        desc_en: rawProduct.descriptions?.en || "",
        category_id: rawProduct.category?.id || rawProduct.category_id || "",
        sub_category_id:
          rawProduct.sub_category?.id || rawProduct.sub_category_id || "",
        brand_id: rawProduct.brand?.id || rawProduct.brand_id || "",
        discount_id: rawProduct.discount?.id || rawProduct.discount_id || "",
        flash_discount_id:
          rawProduct.flash_discount?.id || rawProduct.flash_discount_id || "",
        tax_id: rawProduct.tax?.id || rawProduct.tax_id || "",
        warrantly_id:
          rawProduct.warranty?.id || rawProduct.warrantly_id || "",
        warrantly_note: rawProduct.warrantly_note || "",
        stock: rawProduct.stock ?? 0,
        shipping_days: rawProduct.shipping_days ?? 0,
        today_deal: Boolean(rawProduct.today_deal),
        free_shipping: Boolean(rawProduct.free_shipping),
        published:
          rawProduct.published !== undefined ? Boolean(rawProduct.published) : true,
      });
      setMainImagePreview(rawProduct.image || "");
      setExistingGallery(
        Array.isArray(rawProduct.gallery) ? rawProduct.gallery : []
      );
      setVariants(
        Array.isArray(rawProduct.variants)
          ? rawProduct.variants.map((v) => ({
              value_ids: Array.isArray(v.value_ids) ? v.value_ids : [],
              sku: v.sku || "",
              quantity: v.quantity ?? 1,
              price: v.price ?? 0,
              image: v.image || "",
            }))
          : []
      );
    }
  }, [rawProduct]);

  const mutation = useMutation({
    url: id ? `/sub_admin/products/${id}` : "/sub_admin/products",
    method: id ? "PUT" : "POST",
    invalidateKeys: ["products", ["product", id]],
    successMessage: id
      ? "Product updated successfully"
      : "Product created successfully",
    onSuccess: () => navigate("/products"),
  });

  const handleVariantImageUpload = async (idx, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append("image", file);
    try {
      const { data: res } = await api.post("/sub_admin/upload", fd);
      const url = res?.data?.url;
      if (url) {
        setVariants((prev) =>
          prev.map((v, i) => (i === idx ? { ...v, image: url } : v))
        );
        toast.success("Variant image uploaded");
      }
    } catch (err) {
      toast.error(extractApiError(err, "Failed to upload variant image"));
    }
  };

  const toggleVariantValue = (idx, valueId) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== idx) return v;
        const exists = v.value_ids.includes(valueId);
        return {
          ...v,
          value_ids: exists
            ? v.value_ids.filter((idItem) => idItem !== valueId)
            : [...v.value_ids, valueId],
        };
      })
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name_ar.trim()) {
      toast.error("Product Arabic name is required");
      return;
    }
    if (!form.category_id) {
      toast.error("Category is required");
      return;
    }
    if (!id && !mainImageFile && !mainImagePreview) {
      toast.error("Main product image is required");
      return;
    }

    const nameObj = { ar: form.name_ar.trim() };
    if (form.name_en.trim()) nameObj.en = form.name_en.trim();

    const descObj = {};
    if (form.desc_ar.trim()) descObj.ar = form.desc_ar.trim();
    if (form.desc_en.trim()) descObj.en = form.desc_en.trim();

    const fd = new FormData();
    fd.append("name", JSON.stringify(nameObj));
    if (Object.keys(descObj).length > 0) {
      fd.append("description", JSON.stringify(descObj));
    }
    fd.append("category_id", form.category_id);
    if (form.sub_category_id) fd.append("sub_category_id", form.sub_category_id);
    if (form.brand_id) fd.append("brand_id", form.brand_id);
    if (form.discount_id) fd.append("discount_id", form.discount_id);
    if (form.flash_discount_id) {
      fd.append("flash_discount_id", form.flash_discount_id);
    }
    if (form.tax_id) fd.append("tax_id", form.tax_id);
    if (form.warrantly_id) fd.append("warrantly_id", form.warrantly_id);
    if (form.warrantly_note.trim()) {
      fd.append("warrantly_note", form.warrantly_note.trim());
    }

    fd.append("stock", String(Number(form.stock || 0)));
    fd.append("shipping_days", String(Number(form.shipping_days || 0)));
    fd.append("today_deal", String(form.today_deal));
    fd.append("free_shipping", String(form.free_shipping));
    fd.append("published", String(form.published));

    if (mainImageFile) {
      fd.append("image", mainImageFile);
    } else if (mainImagePreview) {
      fd.append("image", mainImagePreview);
    }

    galleryFiles.forEach((file) => {
      fd.append("gallery", file);
    });
    if (id && galleryFiles.length === 0 && existingGallery.length > 0) {
      fd.append("gallery", JSON.stringify(existingGallery));
    }

    const formattedVariants = variants
      .filter((v) => v.value_ids.length > 0)
      .map((v) => ({
        value_ids: v.value_ids,
        sku: v.sku || null,
        quantity: Number(v.quantity || 1),
        price: Number(v.price || 0),
        image: v.image || null,
      }));

    if (formattedVariants.length > 0 || id) {
      fd.append("product_values", JSON.stringify(formattedVariants));
    }

    mutation.mutate(fd);
  };

  const renderSelect = (label, fieldKey, options = [], required = false) => (
    <div className="space-y-2">
      <Label>
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      <Select
        value={form[fieldKey] || NONE}
        onValueChange={(val) =>
          setForm((prev) => ({ ...prev, [fieldKey]: val === NONE ? "" : val }))
        }
      >
        <SelectTrigger>
          <SelectValue placeholder={`Select ${label}`} />
        </SelectTrigger>
        <SelectContent>
          {!required && <SelectItem value={NONE}>None</SelectItem>}
          {options.map((opt) => (
            <SelectItem key={opt.id} value={opt.id}>
              {opt.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <Card className="mx-auto max-w-5xl rounded-2xl border-border/70 shadow-lg">
      <CardHeader className="border-b border-border/50">
        <CardTitle className="text-2xl font-bold">
          {id ? "Edit Product" : "Add Product"}
        </CardTitle>
        <CardDescription>
          Manage product details, stock, pricing relations, media, and variants.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                Name (Arabic) <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.name_ar}
                onChange={(e) => setForm({ ...form, name_ar: e.target.value })}
                placeholder="آيفون 15"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Name (English)</Label>
              <Input
                value={form.name_en}
                onChange={(e) => setForm({ ...form, name_en: e.target.value })}
                placeholder="iPhone 15"
              />
            </div>
            <div className="space-y-2">
              <Label>Description (Arabic)</Label>
              <textarea
                rows={3}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.desc_ar}
                onChange={(e) => setForm({ ...form, desc_ar: e.target.value })}
                placeholder="وصف المنتج..."
              />
            </div>
            <div className="space-y-2">
              <Label>Description (English)</Label>
              <textarea
                rows={3}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.desc_en}
                onChange={(e) => setForm({ ...form, desc_en: e.target.value })}
                placeholder="Product description..."
              />
            </div>
          </div>

          {/* Relations & Stock */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {renderSelect("Category", "category_id", lists.categories, true)}
            {renderSelect("Sub Category", "sub_category_id", lists.categories)}
            {renderSelect("Brand", "brand_id", lists.brands)}
            {renderSelect("Discount", "discount_id", lists.discounts)}
            {renderSelect("Flash Discount", "flash_discount_id", lists.flash_discounts)}
            {renderSelect("Tax", "tax_id", lists.taxes)}
            {renderSelect("Warranty", "warrantly_id", lists.warranties)}

            <div className="space-y-2">
              <Label>Stock</Label>
              <Input
                type="number"
                min={0}
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label>Shipping Days</Label>
              <Input
                type="number"
                min={0}
                value={form.shipping_days}
                onChange={(e) =>
                  setForm({ ...form, shipping_days: e.target.value })
                }
              />
            </div>

            <div className="space-y-2 sm:col-span-2 md:col-span-3">
              <Label>Warranty Note</Label>
              <Input
                value={form.warrantly_note}
                onChange={(e) =>
                  setForm({ ...form, warrantly_note: e.target.value })
                }
                placeholder="Includes manufacturing defects"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-6 p-4 rounded-xl border bg-muted/20">
            <div className="flex items-center gap-2">
              <Switch
                checked={form.published}
                onCheckedChange={(v) => setForm({ ...form, published: v })}
              />
              <Label>Published</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={form.today_deal}
                onCheckedChange={(v) => setForm({ ...form, today_deal: v })}
              />
              <Label>Today Deal</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={form.free_shipping}
                onCheckedChange={(v) => setForm({ ...form, free_shipping: v })}
              />
              <Label>Free Shipping</Label>
            </div>
          </div>

          {/* Images */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>
                Main Image {!id && <span className="text-destructive">*</span>}
              </Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setMainImageFile(f);
                    setMainImagePreview(URL.createObjectURL(f));
                  }
                }}
              />
              {mainImagePreview && (
                <img
                  src={mainImagePreview}
                  alt="Preview"
                  className="h-24 w-24 rounded-lg object-cover border mt-2"
                />
              )}
            </div>

            <div className="space-y-2">
              <Label>Gallery Images (up to 10)</Label>
              <Input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) =>
                  setGalleryFiles(Array.from(e.target.files || []).slice(0, 10))
                }
              />
              {existingGallery.length > 0 && galleryFiles.length === 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {existingGallery.map((url, idx) => (
                    <img
                      key={idx}
                      src={url}
                      alt={`Gallery ${idx}`}
                      className="h-14 w-14 rounded-md object-cover border"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Variants */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">
                Product Variants
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    { value_ids: [], sku: "", quantity: 1, price: 0, image: "" },
                  ])
                }
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Add Variant
              </Button>
            </div>

            {variants.map((variant, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border bg-muted/15 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">
                    Variant #{idx + 1}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    onClick={() =>
                      setVariants((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                {/* Attribute Values Selection */}
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">
                    Select Attribute Values
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {attributes.map((attr) =>
                      (attr.values || []).map((val) => {
                        const selected = variant.value_ids.includes(val.id);
                        return (
                          <Badge
                            key={val.id}
                            variant={selected ? "default" : "outline"}
                            className="cursor-pointer select-none"
                            onClick={() => toggleVariantValue(idx, val.id)}
                          >
                            {attr.name}: {val.name}
                          </Badge>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">SKU</Label>
                    <Input
                      value={variant.sku}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx ? { ...v, sku: e.target.value } : v
                          )
                        )
                      }
                      placeholder="IP15-BLK"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Quantity</Label>
                    <Input
                      type="number"
                      min={0}
                      value={variant.quantity}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx ? { ...v, quantity: e.target.value } : v
                          )
                        )
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Price</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      value={variant.price}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx ? { ...v, price: e.target.value } : v
                          )
                        )
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Variant Image</Label>
                    <label className="flex items-center gap-2 h-9 px-3 rounded-md border bg-background text-xs cursor-pointer hover:bg-accent">
                      <Upload className="h-3.5 w-3.5" />
                      <span className="truncate">
                        {variant.image ? "Uploaded" : "Upload"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleVariantImageUpload(idx, e.target.files?.[0])
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/products")}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Product
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
