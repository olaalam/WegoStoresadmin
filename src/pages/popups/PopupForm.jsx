import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Save, Loader2, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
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
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";

export default function PopupForm() {
  const { t } = useI18n();
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["popup", id],
    url: `/sub_admin/popups/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });
  const { data: popupListsData } = useGet({
    key: ["popup-lists"],
    url: "/sub_admin/popups/lists",
  });
  const popupLists = popupListsData?.data || {};

  const raw = initialFromState || data?.data?.popup;

  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [descAr, setDescAr] = useState("");
  const [descEn, setDescEn] = useState("");
  const [link, setLink] = useState("");
  const [type, setType] = useState("link");
  const [productId, setProductId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [discountId, setDiscountId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState(true);
  const [imageUrl, setImageUrl] = useState("");
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);

  useEffect(() => {
    if (raw) {
      setNameAr(raw.names?.ar || raw.name || "");
      setNameEn(raw.names?.en || "");
      setDescAr(raw.descriptions?.ar || raw.description || "");
      setDescEn(raw.descriptions?.en || "");
      setLink(raw.link || "");
      setType(raw.type || "link");
      setProductId(raw.product_id || raw.product?.id || "");
      setCategoryId(raw.category_id || raw.category?.id || "");
      setDiscountId(raw.discount_id || raw.discount?.id || "");
      setStartDate(raw.start_date?.slice(0, 10) || "");
      setEndDate(raw.end_date?.slice(0, 10) || "");
      setStatus(raw.status !== undefined ? Boolean(raw.status) : true);
      setExistingImages(Array.isArray(raw.image) ? raw.image : []);
    }
  }, [raw]);

  const mutation = useMutation({
    url: id ? `/sub_admin/popups/${id}` : "/sub_admin/popups",
    method: id ? "PUT" : "POST",
    invalidateKeys: ["popups", ["popup", id]],
    successMessage: id
      ? "Popup updated successfully"
      : "Popup created successfully",
    onSuccess: () => navigate("/popups"),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!nameAr.trim()) {
      toast.error(t("Arabic popup name is required"));
      return;
    }
    if (existingImages.length === 0 && newFiles.length === 0) {
      toast.error(t("At least one popup image file is required"));
      return;
    }
    if (existingImages.length + newFiles.length > 10) {
      toast.error(t("A popup can contain at most 10 images"));
      return;
    }
    if (startDate && endDate && endDate < startDate) {
      toast.error(t("End date must be on or after the start date"));
      return;
    }
    if (type === "link" && !link.trim()) {
      toast.error(t("A link is required for this popup type"));
      return;
    }
    if (type === "product" && !productId) {
      toast.error(t("Select a product for this popup"));
      return;
    }
    if (type === "category" && !categoryId) {
      toast.error(t("Select a category for this popup"));
      return;
    }
    if (type === "discount" && !discountId) {
      toast.error(t("Select a discount for this popup"));
      return;
    }

    const nameObj = { ar: nameAr.trim() };
    if (nameEn.trim()) nameObj.en = nameEn.trim();

    const descObj = {};
    if (descAr.trim()) descObj.ar = descAr.trim();
    if (descEn.trim()) descObj.en = descEn.trim();

    const payload = {
      name: nameObj,
      image: existingImages,
      type,
      link: type === "link" ? link.trim() : null,
      product_id: type === "product" ? productId : null,
      category_id: type === "category" ? categoryId : null,
      discount_id: type === "discount" ? discountId : null,
      description: Object.keys(descObj).length > 0 ? descObj : null,
      start_date: startDate || null,
      end_date: endDate || null,
      status,
    };

    if (newFiles.length > 0) {
      const fd = new FormData();
      fd.append("name", JSON.stringify(nameObj));
      fd.append("description", JSON.stringify(payload.description));
      fd.append("type", type);
      fd.append("link", JSON.stringify(payload.link));
      fd.append("product_id", JSON.stringify(payload.product_id));
      fd.append("category_id", JSON.stringify(payload.category_id));
      fd.append("discount_id", JSON.stringify(payload.discount_id));
      fd.append("start_date", JSON.stringify(payload.start_date));
      fd.append("end_date", JSON.stringify(payload.end_date));
      fd.append("status", String(status));
      fd.append("image", JSON.stringify(existingImages));
      newFiles.forEach((file) => fd.append("image", file));
      mutation.mutate(fd);
      return;
    }

    mutation.mutate(payload);
  };

  const relatedOptions = {
    product: popupLists.products || [],
    category: popupLists.categories || [],
    discount: popupLists.discounts || [],
  }[type];
  const relatedValue = {
    product: productId,
    category: categoryId,
    discount: discountId,
  }[type];
  const setRelatedValue = {
    product: setProductId,
    category: setCategoryId,
    discount: setDiscountId,
  }[type];

  return (
    <Card className="mx-auto max-w-4xl rounded-2xl border-border/70 shadow-lg">
      <CardHeader className="border-b border-border/50">
        <CardTitle className="text-2xl font-bold">
          {id ? t("Edit Popup") : t("Add Popup")}
        </CardTitle>
        <CardDescription>
          {t("Configure popup banner images, text, and target link.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                {t("Name (Arabic)")}{" "}<span className="text-destructive">*</span>
              </Label>
              <Input
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="عرض الجمعة"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Name (English)")}</Label>
              <Input
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder={t("Friday Offer")}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Description (Arabic)")}</Label>
              <Input
                value={descAr}
                onChange={(e) => setDescAr(e.target.value)}
                placeholder="خصم 50%"
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Description (English)")}</Label>
              <Input
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                placeholder={t("50% Off")}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="popup-type">{t("Popup type")}</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger id="popup-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["link", "product", "category", "discount", "without"].map(
                    (value) => (
                      <SelectItem key={value} value={value}>
                        {value}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>
            {type === "link" && (
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="popup-link">{t("Link")}</Label>
              <Input
                id="popup-link"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://wegostores.com/offers"
              />
              </div>
            )}
            {["product", "category", "discount"].includes(type) && (
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="popup-related">{t("Target {v1}", { v1: type })}</Label>
                <Select value={relatedValue} onValueChange={setRelatedValue}>
                  <SelectTrigger id="popup-related">
                    <SelectValue placeholder={t("Select {v1}", { v1: type })} />
                  </SelectTrigger>
                  <SelectContent>
                    {relatedOptions.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="popup-start-date">{t("Start date")}</Label>
              <Input
                id="popup-start-date"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="popup-end-date">{t("End date")}</Label>
              <Input
                id="popup-end-date"
                type="date"
                min={startDate || undefined}
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </div>
            <div className="flex items-center justify-between rounded-md border p-3 md:col-span-2 flex-wrap gap-2">
              <Label htmlFor="popup-status">{t("Active")}</Label>
              <Switch
                id="popup-status"
                checked={status}
                onCheckedChange={setStatus}
              />
            </div>
          </div>

          <div className="space-y-3">
            <Label>
              {t("Images (up to 10)")}{" "}{!id && <span className="text-destructive">*</span>}
            </Label>
            <Input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                const remaining = Math.max(0, 10 - existingImages.length);
                if (files.length > remaining) {
                  toast.error(t("A popup can contain at most 10 images"));
                }
                setNewFiles(files.slice(0, remaining));
              }}
            />
            <div className="flex gap-2">
              <Input
                aria-label={t("Image URL")}
                type="url"
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                placeholder="https://example.com/popup.jpg"
              />
              <Button
                type="button"
                variant="outline"
                disabled={
                  !imageUrl.trim() ||
                  existingImages.length + newFiles.length >= 10
                }
                onClick={() => {
                  setExistingImages((images) => [...images, imageUrl.trim()]);
                  setImageUrl("");
                }}
              >
                <Plus className="me-1 h-4 w-4" />
                {t("Add URL")}
              </Button>
            </div>
            {existingImages.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-2">
                {existingImages.map((url, idx) => (
                  <div key={idx} className="relative group">
                    <img
                      src={url}
                      alt={t("Popup {v1}", { v1: idx })}
                      className="h-20 w-20 rounded-lg object-cover border"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setExistingImages((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="absolute -top-2 -end-2 h-6 w-6 rounded-full bg-destructive text-white flex items-center justify-center shadow cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {newFiles.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {newFiles.map((file) => file.name).join(", ")}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/popups")}
            >
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="me-2 h-4 w-4" />
              )}
              {t("Save Popup")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
