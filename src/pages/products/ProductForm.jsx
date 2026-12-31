import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Plus,
  Trash2,
  Save,
  Loader2,
  Upload,
  X,
  Sparkles,
} from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import api, { extractApiError } from "@/lib/axios";
import ProductBranchPrices from "./ProductBranchPrices";
import { useI18n } from "@/i18n/I18nProvider";
import useAuthStore from "@/store/useAuthStore";
import { canAccessRoute } from "@/lib/permissions";

const NONE = "__none__";

const EMPTY_DISCOUNT = {
  name_ar: "",
  name_en: "",
  amount: "",
  type: "percentage",
  status: true,
};

// 13-digit EAN-style code. The leading 2 is the range reserved for in-store codes.
function makeProductCode() {
  const random = crypto.getRandomValues(new Uint8Array(11));
  const digits = "2" + Array.from(random, (n) => n % 10).join("");
  const sum = [...digits].reduce(
    (total, digit, index) => total + Number(digit) * (index % 2 ? 3 : 1),
    0
  );
  return digits + ((10 - (sum % 10)) % 10);
}

// Value names sent with the product itself, e.g. "Red / XL".
function getApiVariantName(variant, isRTL) {
  const label = (item) =>
    typeof item === "string"
      ? item
      : (isRTL && (item?.nameAr || item?.name?.ar)) ||
        item?.name?.en ||
        item?.name?.ar ||
        (typeof item?.name === "string" ? item.name : "");
  // value_ids comes back from the API as [{ id, name }].
  const named = [variant.value_ids, variant.values].find(
    (list) => Array.isArray(list) && list.some((value) => value?.name)
  );
  const parts = named
    ? named.map(label)
    : (variant.attributes ?? []).map((a) => label(a?.value) || a?.valueName);
  return parts.filter(Boolean).join(" / ") || label(variant);
}

const TABS = [
  {
    id: "basic",
    label: "Basic Info",
    description: "Add the product name, description, category, and sub-category.",
  },
  {
    id: "details",
    label: "Details",
    description: "Set brand, warranty, size chart, and product flags.",
  },
  {
    id: "pricing",
    label: "Pricing & Stock",
    description: "Set price, discounts, tax, stock behavior, and recommendations.",
  },
  {
    id: "variants",
    label: "Variants",
    description: "Choose attribute values and generate product variants.",
  },
  {
    id: "media",
    label: "Images & Gallery",
    description: "Upload the main product image and gallery images.",
  },
  {
    id: "branch-prices",
    label: "Branch Prices & Stock",
    description: "Configure branch price overrides and view location stock.",
  },
];

export default function ProductForm() {
  const { t, isRTL } = useI18n();
  const user = useAuthStore((state) => state.user);
  const permissions = useAuthStore((state) => state.permissions);
  const canAddDiscount = canAccessRoute(user, permissions, "/discounts/add");
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const [activeTab, setActiveTab] = useState("basic");
  const activeTabIndex = TABS.findIndex((tab) => tab.id === activeTab);
  const activeTabMeta = TABS[activeTabIndex] || TABS[0];

  const {
    data,
    isLoading: productLoading,
    isError: productError,
    refetch: refetchProduct,
  } = useGet({
    key: ["product", id],
    url: `/sub_admin/products/${id}`,
    enabled: Boolean(id),
  });

  const { data: listsRes, refetch: refetchLists } = useGet({
    key: ["products-lists"],
    url: "/sub_admin/products/lists",
    refetchOnMount: "always",
  });

  const { data: attrsRes, refetch: refetchAttributes } = useGet({
    key: ["attributes-lists"],
    url: "/sub_admin/attributes/lists",
  });
  const { data: productSelectRes, isError: productSelectError } = useGet({
    key: ["products-select"],
    url: "/sub_admin/products/select",
  });

  const lists = listsRes?.data || {};
  const categories = Array.isArray(lists.categories) ? lists.categories : [];
  const attributes = attrsRes?.data?.attributes || [];
  const rawProduct = data?.data?.product || initialFromState;
  const recommendedProducts = productSelectRes?.data?.products || [];

  // خريطة سريعة لمعرفة كل valueId يتبع أي attributeId
  const valueToAttrMap = useMemo(() => {
    const map = {};
    attributes.forEach((attr) => {
      (attr.values || []).forEach((val) => {
        map[val.id] = attr.id;
      });
    });
    return map;
  }, [attributes]);

  const [form, setForm] = useState({
    name_ar: "",
    name_en: "",
    code: "",
    desc_ar: "",
    desc_en: "",
    category_id: "",
    sub_category_id: "",
    brand_id: "",
    discount_id: "",
    flash_discount_id: "",
    tax_id: "",
    warrantly_id: "",
    size_chart_id: "",
    custom_label_id: "",
    warrantly_note: "",
    price: 0,
    stock: 0,
    shipping_days: 0,
    today_deal: false,
    free_shipping: false,
    published: true,

    is_featured: false,
    recomm_products_ids: [],
    related_stock: true,
    stock_status: "show",
    specific_stock: "",
    has_serial: false,
    alertStock: 0,
    alertExpiryDateByDays: "",
    visibility: "all",
    price_tiers: [],
  });

  const [mainImageFile, setMainImageFile] = useState(null);
  const [mainImagePreview, setMainImagePreview] = useState("");
  const [existingGallery, setExistingGallery] = useState([]);
  // كل عنصر: { file, preview }
  const [galleryItems, setGalleryItems] = useState([]);
  // كل variant يحتوي على selections: { [attrId]: valueId } و imagePreview و uploading و generatingSku
  const [variants, setVariants] = useState([]);
  const [activeAttributeIds, setActiveAttributeIds] = useState([]);
  const [selectedAttributeValues, setSelectedAttributeValues] = useState({});
  const [attributeToAdd, setAttributeToAdd] = useState(NONE);
  const [attributeSearch, setAttributeSearch] = useState({});
  const [attributeDialogOpen, setAttributeDialogOpen] = useState(false);
  const [attributeNameAr, setAttributeNameAr] = useState("");
  const [attributeNameEn, setAttributeNameEn] = useState("");
  const [attributeValues, setAttributeValues] = useState([
    { ar: "", en: "" },
  ]);

  const {
    data: categorySubCategoriesRes,
    isLoading: subCategoriesLoading,
    isError: subCategoriesError,
  } = useGet({
    key: ["products-category-subcategories", form.category_id],
    url: form.category_id
      ? `/sub_admin/products/lists/categories/${form.category_id}`
      : null,
    enabled: Boolean(form.category_id),
  });

  const subCategories =
    categorySubCategoriesRes?.data?.sub_categories ||
    categorySubCategoriesRes?.data?.categories ||
    [];

  useEffect(() => {
    if (rawProduct) {
      setForm({
        name_ar: rawProduct.names?.ar || rawProduct.name || "",
        name_en: rawProduct.names?.en || "",
        code: rawProduct.code || "",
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
        size_chart_id:
          rawProduct.size_chart?.id || rawProduct.size_chart_id || "",
        custom_label_id:
          rawProduct.custom_label?.id || rawProduct.custom_label_id || "",
        warrantly_note: rawProduct.warrantly_note || "",
        price: rawProduct.price ?? 0,
        stock: rawProduct.stock ?? 0,
        shipping_days: rawProduct.shipping_days ?? 0,
        today_deal: Boolean(rawProduct.today_deal),
        free_shipping: Boolean(rawProduct.free_shipping),
        published:
          rawProduct.published !== undefined ? Boolean(rawProduct.published) : true,

        is_featured: Boolean(rawProduct.is_featured),
        recomm_products_ids: Array.isArray(rawProduct.recomm_products_ids)
          ? rawProduct.recomm_products_ids.map((product) =>
              typeof product === "string" ? product : product.id
            )
          : [],
        related_stock:
          rawProduct.related_stock !== undefined
            ? Boolean(rawProduct.related_stock)
            : true,
        stock_status: rawProduct.stock_status || "show",
        specific_stock: rawProduct.specific_stock ?? "",
        has_serial: Boolean(
          rawProduct.has_serial ?? rawProduct.hasSerial ?? false
        ),
        alertStock: rawProduct.alertStock ?? 0,
        alertExpiryDateByDays:
          rawProduct.alertExpiryDateByDays !== null &&
          rawProduct.alertExpiryDateByDays !== undefined
            ? String(rawProduct.alertExpiryDateByDays)
            : "",
        visibility: rawProduct.visibility || "all",
        price_tiers: Array.isArray(rawProduct.price_tiers)
          ? rawProduct.price_tiers.map((tier) => ({
              quantity: tier.quantity,
              price: tier.price,
            }))
          : [],
      });
      setMainImagePreview(rawProduct.image || "");
      setExistingGallery(
        Array.isArray(rawProduct.gallery) ? rawProduct.gallery : []
      );
      const productValues =
        rawProduct.productValues ??
        rawProduct.product_values ??
        rawProduct.variants ??
        [];
      const mappedVariants = Array.isArray(productValues)
        ? productValues.map((v) => {
              const valueIds = (
                Array.isArray(v.value_ids) && v.value_ids.length > 0
                  ? v.value_ids
                  : (Array.isArray(v.attributes)
                      ? v.attributes.map(
                          (attribute) =>
                            attribute?.value?.id ??
                            attribute?.valueId ??
                            attribute?.value_id
                        )
                      : (v.values ?? v.valueIds ?? []))
              )
                // Keep plain IDs: they are matched and saved as IDs.
                .map((value) => value?.id ?? value)
                .filter(Boolean);
              const selections = {};
              valueIds.forEach((valId) => {
                const attrId = valueToAttrMap[valId];
                if (attrId) {
                  selections[attrId] = valId;
                }
              });
              return {
                id:
                  v.productValueId ??
                  v.product_value_id ??
                  v.id ??
                  null,
                selections,
                apiName: getApiVariantName(v, isRTL),
                extraValueIds: valueIds.filter(
                  (valId) => !valueToAttrMap[valId]
                ),
                sku: v.sku || "",
                quantity: v.quantity ?? 1,
                price: v.price ?? 0,
                price_tiers: Array.isArray(v.price_tiers)
                  ? v.price_tiers.map((tier) => ({
                      quantity: tier.quantity,
                      price: tier.price,
                    }))
                  : [],
                image: v.image || "",
                imagePreview: v.image || "",
                uploading: false,
                generatingSku: false,
              };
            })
        : [];
      setVariants(mappedVariants);

      const existingAttributeIds = [];
      const existingSelections = {};
      mappedVariants.forEach((variant) => {
        Object.entries(variant.selections || {}).forEach(
          ([attrId, valueId]) => {
            if (!existingAttributeIds.includes(attrId)) {
              existingAttributeIds.push(attrId);
            }
            existingSelections[attrId] = [
              ...new Set([
                ...(existingSelections[attrId] || []),
                valueId,
              ]),
            ];
          }
        );
      });
      setActiveAttributeIds(existingAttributeIds);
      setSelectedAttributeValues(existingSelections);
    }
    // isRTL is left out on purpose: switching language must not reset the form.
  }, [rawProduct, valueToAttrMap]);

  const mutation = useMutation({
    url: id ? `/sub_admin/products/${id}` : "/sub_admin/products",
    method: id ? "PUT" : "POST",
    invalidateKeys: ["products", ["product", id]],
    successMessage: id
      ? "Product updated successfully"
      : "Product created successfully",
    onSuccess: () => navigate("/products"),
  });

  const attributeMutation = useMutation({
    url: "/sub_admin/attributes",
    method: "POST",
    invalidateKeys: [["attributes-lists"]],
    successMessage: "Attribute created successfully",
    onSuccess: (response) => {
      const createdAttribute =
        response?.data?.attribute || response?.attribute || {};
      const createdId = createdAttribute.id;

      if (createdId) {
        const stringId = String(createdId);
        setActiveAttributeIds((current) =>
          current.includes(stringId) ? current : [...current, stringId]
        );
      }

      setAttributeDialogOpen(false);
      setAttributeNameAr("");
      setAttributeNameEn("");
      setAttributeValues([{ ar: "", en: "" }]);
      refetchAttributes();
    },
  });

  const [discountDialogOpen, setDiscountDialogOpen] = useState(false);
  const [discount, setDiscount] = useState(EMPTY_DISCOUNT);

  const discountMutation = useMutation({
    url: "/sub_admin/discounts",
    method: "POST",
    invalidateKeys: ["discounts"],
    successMessage: "Saved successfully",
    onSuccess: async (response) => {
      const knownIds = new Set((lists.discounts || []).map((item) => item.id));
      setDiscountDialogOpen(false);
      setDiscount(EMPTY_DISCOUNT);
      // Reload the list, then select the discount that was just added.
      const { data: fresh } = await refetchLists();
      const createdId =
        response?.data?.discount?.id ||
        response?.data?.id ||
        fresh?.data?.discounts?.find((item) => !knownIds.has(item.id))?.id;
      if (fresh?.data?.discounts?.some((item) => item.id === createdId)) {
        setForm((current) => ({ ...current, discount_id: createdId }));
      }
    },
  });

  const handleDiscountSubmit = (event) => {
    event.preventDefault();
    const name = { ar: discount.name_ar.trim() };
    if (!name.ar) {
      toast.error(t("This field is required"));
      return;
    }
    if (discount.name_en.trim()) name.en = discount.name_en.trim();
    discountMutation.mutate({
      name,
      amount: Number(discount.amount),
      type: discount.type,
      status: discount.status,
    });
  };

  const resetAttributeDialog = () => {
    setAttributeNameAr("");
    setAttributeNameEn("");
    setAttributeValues([{ ar: "", en: "" }]);
  };

  const handleAttributeDialogOpenChange = (open) => {
    setAttributeDialogOpen(open);
    if (!open) resetAttributeDialog();
  };

  const handleAttributeSubmit = (event) => {
    event.preventDefault();

    if (!attributeNameAr.trim()) {
      toast.error(t("Arabic attribute name is required"));
      return;
    }

    const name = { ar: attributeNameAr.trim() };
    if (attributeNameEn.trim()) name.en = attributeNameEn.trim();

    const values = attributeValues
      .filter((value) => value.ar.trim())
      .map((value) => {
        const valueName = { ar: value.ar.trim() };
        if (value.en.trim()) valueName.en = value.en.trim();
        return { name: valueName };
      });

    attributeMutation.mutate({ name, values });
  };

  if (id && productLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t("Loading product details...")}
      </div>
    );
  }

  if (id && productError) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-destructive">
            {t("Could not load complete product details.")}
          </p>
          <Button type="button" variant="outline" onClick={() => refetchProduct()}>
            {t("Try again")}
          </Button>
        </CardContent>

      </Card>
    );
  }

  // e.g. "Red / XL", built from the values chosen for this variant.
  const getVariantName = (variant, idx) => {
    const names = activeAttributeIds
      .map((attrId) => {
        const attr = attributes.find((item) => String(item.id) === attrId);
        const valueId = variant.selections?.[attrId];
        return (attr?.values || []).find(
          (value) => String(value.id) === String(valueId)
        )?.name;
      })
      .filter(Boolean);
    return (
      names.join(" / ") ||
      variant.apiName ||
      `${t("Variant #")}${idx + 1}`
    );
  };

  const handleVariantAttributeChange = (variantIdx, attrId, val) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== variantIdx) return v;
        const nextSelections = { ...v.selections };
        if (!val || val === NONE) {
          delete nextSelections[attrId];
        } else {
          nextSelections[attrId] = val;
        }
        return { ...v, selections: nextSelections };
      })
    );
  };

  const goToTab = (tabId, focusPanel = false) => {
    setActiveTab(tabId);
    if (focusPanel) {
      window.requestAnimationFrame(() =>
        document.getElementById(`${tabId}-panel`)?.focus()
      );
    }
  };

  const goToPreviousTab = () =>
    goToTab(TABS[Math.max(0, activeTabIndex - 1)].id, true);

  const goToNextTab = () =>
    goToTab(TABS[Math.min(TABS.length - 1, activeTabIndex + 1)].id, true);

  const handleTabKeyDown = (event, tabId) => {
    const currentIndex = TABS.findIndex((tab) => tab.id === tabId);
    let nextIndex;

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = TABS.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const nextTab = TABS[nextIndex];
    goToTab(nextTab.id);
    window.requestAnimationFrame(() =>
      document.getElementById(`${nextTab.id}-tab`)?.focus()
    );
  };

  const addAttribute = () => {
    if (
      !attributeToAdd ||
      attributeToAdd === NONE ||
      activeAttributeIds.includes(attributeToAdd)
    ) {
      return;
    }
    setActiveAttributeIds((current) => [...current, attributeToAdd]);
    setAttributeToAdd(NONE);
  };

  const removeAttribute = (attrId) => {
    setActiveAttributeIds((current) =>
      current.filter((currentId) => currentId !== attrId)
    );
    setSelectedAttributeValues((current) => {
      const next = { ...current };
      delete next[attrId];
      return next;
    });
  };

  const toggleAttributeValue = (attrId, valueId) => {
    setSelectedAttributeValues((current) => {
      const selected = current[attrId] || [];
      return {
        ...current,
        [attrId]: selected.includes(valueId)
          ? selected.filter((id) => id !== valueId)
          : [...selected, valueId],
      };
    });
  };

  const generateVariants = () => {
    const selectedAttributes = activeAttributeIds
      .map((attrId) => ({
        attrId,
        valueIds: selectedAttributeValues[attrId] || [],
      }))
      .filter(({ valueIds }) => valueIds.length > 0);

    if (selectedAttributes.length === 0) {
      toast.error(t("Select at least one attribute value"));
      return;
    }

    const combinations = selectedAttributes.reduce(
      (current, { attrId, valueIds }) =>
        current.flatMap((selection) =>
          valueIds.map((valueId) => ({
            ...selection,
            [attrId]: valueId,
          }))
        ),
      [{}]
    );

    setVariants((current) =>
      combinations.map((selections) => {
        const matching = current.find((variant) =>
          Object.entries(selections).every(
            ([attrId, valueId]) =>
              variant.selections?.[attrId] === valueId
          )
        );
        return (
          matching || {
            selections,
            extraValueIds: [],
            sku: "",
            quantity: 1,
            price: 0,
            price_tiers: [],
            image: "",
            imagePreview: "",
            uploading: false,
            generatingSku: false,
          }
        );
      })
    );
  };

  const handleVariantImageChange = async (variantIdx, file) => {
    if (!file) return;
    const localPreview = URL.createObjectURL(file);
    setVariants((prev) =>
      prev.map((v, i) =>
        i === variantIdx
          ? { ...v, imagePreview: localPreview, uploading: true }
          : v
      )
    );

    const fd = new FormData();
    fd.append("image", file);
    try {
      const { data: res } = await api.post("/sub_admin/upload", fd);
      const uploadedUrl =
        res?.data?.url || res?.data?.image || res?.url || "";
      setVariants((prev) =>
        prev.map((v, i) =>
          i === variantIdx
            ? {
                ...v,
                image: uploadedUrl || v.image,
                imagePreview: uploadedUrl || localPreview,
                uploading: false,
              }
            : v
        )
      );
      if (uploadedUrl) {
        toast.success(t("Variant image uploaded"));
      }
    } catch (err) {
      setVariants((prev) =>
        prev.map((v, i) =>
          i === variantIdx ? { ...v, uploading: false } : v
        )
      );
      toast.error(extractApiError(err, "Failed to upload variant image"));
    }
  };

  const getVariantValueIds = (variant) => {
    const selectedFromAttrs = Object.values(variant.selections || {}).filter(
      Boolean
    );
    const extras = Array.isArray(variant.extraValueIds)
      ? variant.extraValueIds
      : [];
    return Array.from(new Set([...selectedFromAttrs, ...extras]));
  };

  const handleGenerateSku = async (variantIdx) => {
    const targetVariant = variants[variantIdx];
    if (!targetVariant) return;

    setVariants((prev) =>
      prev.map((v, i) => (i === variantIdx ? { ...v, generatingSku: true } : v))
    );

    const requestBody = {
      name: form.name_en.trim() || form.name_ar.trim() || undefined,
      name_ar: form.name_ar.trim() || undefined,
      name_en: form.name_en.trim() || undefined,
      category_id: form.category_id || undefined,
      brand_id: form.brand_id || undefined,
      value_ids: getVariantValueIds(targetVariant),
      current_sku: targetVariant.sku || undefined,
    };

    try {
      let resData;
      try {
        const { data: res } = await api.get(
          "/sub_admin/products/generate-sku",
          requestBody
        );
        resData = res;
      } catch (err) {
        if (err?.response?.status === 404) {
          const { data: fallbackRes } = await api.get(
            "/sub_admin/products/generate-sku",
            requestBody
          );
          resData = fallbackRes;
        } else {
          throw err;
        }
      }

      const generatedSku =
        resData?.data?.sku ||
        resData?.sku ||
        (typeof resData?.data === "string" ? resData.data : "");

      if (!generatedSku) {
        toast.error(t("SKU was not received from the server"));
        return;
      }

      setVariants((prev) =>
        prev.map((v, i) =>
          i === variantIdx ? { ...v, sku: generatedSku, generatingSku: false } : v
        )
      );
      toast.success(t("SKU generated successfully"));
    } catch (err) {
      toast.error(extractApiError(err, "تعذر توليد الـ SKU"));
    } finally {
      setVariants((prev) =>
        prev.map((v, i) =>
          i === variantIdx ? { ...v, generatingSku: false } : v
        )
      );
    }
  };

  const handleGallerySelect = (e) => {
    const chosen = Array.from(e.target.files || []);
    if (!chosen.length) return;
    setGalleryItems((prev) => {
      const remainingSlots = Math.max(0, 10 - prev.length);
      const added = chosen.slice(0, remainingSlots).map((file) => ({
        file,
        preview: URL.createObjectURL(file),
      }));
      return [...prev, ...added];
    });
    e.target.value = "";
  };

  const handleRemoveGalleryItem = (index) => {
    setGalleryItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveExistingGallery = (index) => {
    setExistingGallery((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name_ar.trim()) {
      setActiveTab("basic");
      toast.error(t("Product Arabic name is required"));
      return;
    }
    if (!form.category_id) {
      setActiveTab("basic");
      toast.error(t("Category is required"));
      return;
    }
    if (!id && !mainImageFile && !mainImagePreview) {
      setActiveTab("media");
      toast.error(t("Main product image is required"));
      return;
    }

    const nameObj = { ar: form.name_ar.trim() };
    if (form.name_en.trim()) nameObj.en = form.name_en.trim();

    const descObj = {};
    if (form.desc_ar.trim()) descObj.ar = form.desc_ar.trim();
    if (form.desc_en.trim()) descObj.en = form.desc_en.trim();

    const formattedVariants = variants
      .map((v) => {
        const value = {
          value_ids: getVariantValueIds(v),
          sku: v.sku || null,
          quantity: Number(v.quantity || 1),
          price: Number(v.price || 0),
          price_tiers: (v.price_tiers || []).map((tier) => ({
            quantity: Number(tier.quantity),
            price: Number(tier.price),
          })),
          image: v.image || null,
        };
        if (v.id) value.id = v.id;
        return value;
      })
      .filter((v) => v.value_ids.length > 0);

    const galleryFiles = galleryItems.map((item) => item.file);
    const validateTiers = (tiers) => {
      const quantities = tiers.map((tier) => Number(tier.quantity));
      return (
        tiers.every(
          (tier) =>
            Number.isInteger(Number(tier.quantity)) &&
            Number(tier.quantity) >= 1 &&
            Number.isFinite(Number(tier.price)) &&
            Number(tier.price) >= 0
        ) && new Set(quantities).size === quantities.length
      );
    };
    if (
      !validateTiers(form.price_tiers) ||
      variants.some((variant) => !validateTiers(variant.price_tiers || []))
    ) {
      setActiveTab("pricing");
      toast.error(t("Price tiers need unique positive quantities and valid prices"));
      return;
    }
    if (
      form.stock_status === "specific" &&
      (!Number.isInteger(Number(form.specific_stock)) ||
        Number(form.specific_stock) <= 0)
    ) {
      setActiveTab("pricing");
      toast.error(t("Specific stock must be a positive whole number"));
      return;
    }

    const payload = {
      // Only a product without variations has its own code.
      ...(variants.length === 0 && { code: form.code.trim() || null }),
      name: nameObj,
      description: Object.keys(descObj).length > 0 ? descObj : null,
      category_id: form.category_id,
      sub_category_id: form.sub_category_id || null,
      brand_id: form.brand_id || null,
      discount_id: form.discount_id || null,
      flash_discount_id: form.flash_discount_id || null,
      tax_id: form.tax_id || null,
      warrantly_id: form.warrantly_id || null,
      size_chart_id: form.size_chart_id || null,
      custom_label_id: form.custom_label_id || null,
      warrantly_note: form.warrantly_note.trim() || null,
      price: Number(form.price || 0),
      stock: Number(form.stock || 0),
      shipping_days: Number(form.shipping_days || 0),
      today_deal: Boolean(form.today_deal),
      free_shipping: Boolean(form.free_shipping),
      published: Boolean(form.published),

      is_featured: Boolean(form.is_featured),
      recomm_products_ids: form.recomm_products_ids.filter(
        (productId) => productId !== id
      ),
      related_stock: Boolean(form.related_stock),
      stock_status: form.stock_status,
      has_serial: Boolean(form.has_serial),
      hasSerial: Boolean(form.has_serial),
      alertStock: Number(form.alertStock || 0),
      alertExpiryDateByDays:
        form.alertExpiryDateByDays === "" || form.alertExpiryDateByDays === null
          ? null
          : Number(form.alertExpiryDateByDays),
      visibility: form.visibility || "all",
      specific_stock:
        form.stock_status === "specific" ? Number(form.specific_stock) : null,
      price_tiers: form.price_tiers.map((tier) => ({
        quantity: Number(tier.quantity),
        price: Number(tier.price),
      })),
      image: mainImagePreview || undefined,
      gallery: existingGallery.length > 0 ? existingGallery : null,
    };

    if (formattedVariants.length > 0 || id) {
      payload.product_values = formattedVariants;
    }

    if (mainImageFile || galleryFiles.length > 0) {
      const fd = new FormData();
      Object.entries(payload).forEach(([k, v]) => {
        if (v === undefined || v === null) return;
        if (k === "image" || k === "gallery") return;
        if (typeof v === "object") {
          fd.append(k, JSON.stringify(v));
        } else {
          fd.append(k, String(v));
        }
      });
      if (mainImageFile) {
        fd.append("image", mainImageFile);
      } else if (mainImagePreview) {
        fd.append("image", mainImagePreview);
      }
      if (galleryFiles.length > 0) {
        galleryFiles.forEach((f) => fd.append("gallery", f));
      } else if (existingGallery.length > 0) {
        fd.append("gallery", JSON.stringify(existingGallery));
      }
      mutation.mutate(fd);
      return;
    }

    mutation.mutate(payload);
  };

  const updateProductTier = (index, field, value) =>
    setForm((current) => ({
      ...current,
      price_tiers: current.price_tiers.map((tier, tierIndex) =>
        tierIndex === index ? { ...tier, [field]: value } : tier
      ),
    }));

  const updateVariantTier = (variantIndex, tierIndex, field, value) =>
    setVariants((current) =>
      current.map((variant, index) =>
        index === variantIndex
          ? {
              ...variant,
              price_tiers: variant.price_tiers.map((tier, index) =>
                index === tierIndex ? { ...tier, [field]: value } : tier
              ),
            }
          : variant
      )
    );

  const renderSelect = (
    label,
    fieldKey,
    options = [],
    required = false,
    { onChange, disabled = false, placeholder, action } = {}
  ) => (
    <div className="min-w-0 space-y-2">
      <Label>
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      <div className="flex items-center gap-1.5">
      <Select
        value={form[fieldKey] || NONE}
        disabled={disabled}
        onValueChange={(val) => {
          const next = val === NONE ? "" : val;
          if (onChange) onChange(next);
          else setForm((prev) => ({ ...prev, [fieldKey]: next }));
        }}
      >
        <SelectTrigger
          className="w-full min-w-0 overflow-hidden"
          title={options.find((opt) => opt.id === form[fieldKey])?.name || ""}
        >
          <span className="block min-w-0 flex-1 truncate text-start">
            <SelectValue placeholder={placeholder || t("Select {v1}", { v1: label })} />
          </span>
        </SelectTrigger>
        <SelectContent className="max-w-[min(92vw,28rem)]">
          {!required && <SelectItem value={NONE}>{t("None")}</SelectItem>}
          {options.map((opt) => (
            <SelectItem
              key={opt.id}
              value={opt.id}
              className="whitespace-normal break-words leading-snug"
            >
              {opt.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {action}
      </div>
    </div>
  );

  return (
    <Card className="max-w-full rounded-2xl border-border/70 shadow-sm">
      <CardHeader className="border-b border-border/50 pb-4">
        <CardTitle className="text-2xl font-bold">
          {id ? t("Edit Product") : t("Add Product")}
        </CardTitle>
        <CardDescription>
          {t("Complete each step. Fields marked with * are required.")}
        </CardDescription>

        {/* Top Tabs Bar */}
        <div
          role="tablist"
          aria-label={t("Add product steps")}
          className="mt-4 flex gap-1 overflow-x-auto rounded-xl bg-muted/60 p-1"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`${tab.id}-tab`}
                role="tab"
                aria-selected={isActive}
                aria-controls={`${tab.id}-panel`}
                tabIndex={isActive ? 0 : -1}
                type="button"
                onClick={() => goToTab(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, tab.id)}
                className={`flex-1 shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs sm:text-sm font-medium transition-all ${
                  isActive
                    ? "bg-background text-foreground shadow-sm border border-border/60"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="block">
                  {TABS.findIndex((item) => item.id === tab.id) + 1}.{" "}
                  {t(tab.label)}
                </span>
              </button>
            );
          })}
        </div>

        <div
          aria-live="polite"
          className="mt-3 flex items-center gap-3 text-sm text-muted-foreground"
        >
          <span className="font-semibold text-foreground">
            {t("Step")}{" "}{activeTabIndex + 1}{" "}{t("of")}{" "}{TABS.length}
          </span>
          <span aria-hidden="true">•</span>
          <span>{t(activeTabMeta.description)}</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{
              width: `${((activeTabIndex + 1) / TABS.length) * 100}%`,
            }}
          />
        </div>
      </CardHeader>

      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Tab 1: Basic Info */}
          {activeTab === "basic" && (
            <div
              id="basic-panel"
              role="tabpanel"
              aria-labelledby="basic-tab"
              tabIndex={-1}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>
                    {t("Name (Arabic)")}{" "}<span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={form.name_ar}
                    onChange={(e) =>
                      setForm({ ...form, name_ar: e.target.value })
                    }
                    placeholder="مثال: آيفون 15"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("Name (English)")}</Label>
                  <Input
                    value={form.name_en}
                    onChange={(e) =>
                      setForm({ ...form, name_en: e.target.value })
                    }
                    placeholder={t("e.g. iPhone 15")}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("Description (Arabic)")}</Label>
                  <textarea
                    rows={3}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={form.desc_ar}
                    onChange={(e) =>
                      setForm({ ...form, desc_ar: e.target.value })
                    }
                    placeholder="وصف مختصر للمنتج..."
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("Description (English)")}</Label>
                  <textarea
                    rows={3}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={form.desc_en}
                    onChange={(e) =>
                      setForm({ ...form, desc_en: e.target.value })
                    }
                    placeholder={t("Brief product description...")}
                  />
                </div>
              </div>

              {variants.length === 0 && (
                <div className="space-y-2 md:max-w-[calc(50%-0.5rem)]">
                  <Label htmlFor="product-code">{t("Code")}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="product-code"
                      dir="ltr"
                      value={form.code}
                      onChange={(e) =>
                        setForm({ ...form, code: e.target.value })
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 shrink-0"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          code: makeProductCode(),
                        }))
                      }
                    >
                      <Sparkles className="me-1.5 h-4 w-4" />
                      {t("Generate Code")}
                    </Button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {renderSelect("Category", "category_id", categories, true, {
                  onChange: (val) =>
                    setForm((prev) => ({
                      ...prev,
                      category_id: val,
                      sub_category_id: "",
                    })),
                })}
                {renderSelect(
                  "Sub Category",
                  "sub_category_id",
                  subCategories,
                  false,
                  {
                    disabled:
                      !form.category_id ||
                      subCategoriesLoading ||
                      subCategoriesError,
                    placeholder: !form.category_id
                      ? "Select a category first"
                      : subCategoriesLoading
                        ? "Loading sub categories..."
                        : subCategoriesError
                          ? "Could not load sub categories"
                          : subCategories.length === 0
                        ? "No sub categories for this category"
                        : "Select Sub Category",
                  }
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Details */}
          {activeTab === "details" && (
            <div
              id="details-panel"
              role="tabpanel"
              aria-labelledby="details-tab"
              tabIndex={-1}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {renderSelect("Brand", "brand_id", lists.brands)}
                {renderSelect("Size Chart", "size_chart_id", lists.size_charts)}
                {renderSelect(
                  "Custom Label",
                  "custom_label_id",
                  lists.custom_labels
                )}
                {/* Warranty names are long, so it gets the full row on tablets and 2 columns on wide screens */}
                <div className="min-w-0 sm:col-span-2 sm:row-start-2 xl:row-start-auto">
                  {renderSelect("Warranty", "warrantly_id", lists.warranties)}
                </div>
                <div className="min-w-0 space-y-2">
                  <Label>{t("Shipping Days")}</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.shipping_days}
                    onChange={(e) =>
                      setForm({ ...form, shipping_days: e.target.value })
                    }
                  />
                </div>
                <div className="min-w-0 space-y-2 sm:col-span-2 xl:col-span-4">
                  <Label>{t("Warranty Note")}</Label>
                  <Input
                    value={form.warrantly_note}
                    onChange={(e) =>
                      setForm({ ...form, warrantly_note: e.target.value })
                    }
                    placeholder={t("Includes manufacturing defects")}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 p-4 rounded-xl border bg-muted/20">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={form.published}
                    onCheckedChange={(v) => setForm({ ...form, published: v })}
                  />
                  <Label>{t("Published")}</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={form.today_deal}
                    onCheckedChange={(v) => setForm({ ...form, today_deal: v })}
                  />
                  <Label>{t("Today Deal")}</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={form.free_shipping}
                    onCheckedChange={(v) =>
                      setForm({ ...form, free_shipping: v })
                    }
                  />
                  <Label>{t("Free Shipping")}</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={form.is_featured}
                    onCheckedChange={(v) =>
                      setForm((current) => ({ ...current, is_featured: v }))
                    }
                  />
                  <Label>{t("Featured")}</Label>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Pricing & Stock */}
          {activeTab === "pricing" && (
            <div
              id="pricing-panel"
              role="tabpanel"
              aria-labelledby="pricing-tab"
              tabIndex={-1}
              className="space-y-6"
            >
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>{t("Price")}</Label>
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              {renderSelect("Discount", "discount_id", lists.discounts, false, {
                action: canAddDiscount && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-10 w-10 shrink-0"
                    title={t("Add {title}", { title: t("Discount") })}
                    aria-label={t("Add {title}", { title: t("Discount") })}
                    onClick={() => setDiscountDialogOpen(true)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                ),
              })}
              {renderSelect(
                "Flash Discount",
                "flash_discount_id",
                lists.flash_discounts
              )}
              {renderSelect("Tax", "tax_id", lists.taxes)}
              <div className="space-y-2">
                <Label>{t("Stock")}</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  placeholder="0"
                />
              </div>
              {/* <div className="space-y-2">
                <Label>Seller Count</Label>
                <Input
                  type="number"
                  min={0}
                  step={1}
                  value={form.seller_count}
                  onChange={(e) =>
                    setForm({ ...form, seller_count: e.target.value })
                  }
                  required
                />
              </div> */}
              <div className="space-y-2">
                <Label>{t("Stock Display")}</Label>
                <Select
                  value={form.stock_status}
                  onValueChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      stock_status: value,
                      specific_stock:
                        value === "specific" ? current.specific_stock : "",
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="show">{t("Show actual stock")}</SelectItem>
                    <SelectItem value="hide">{t("Hide stock")}</SelectItem>
                    <SelectItem value="specific">{t("Show specific stock")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.stock_status === "specific" && (
                <div className="space-y-2">
                  <Label>{t("Specific Stock")}</Label>
                  <Input
                    type="number"
                    min={1}
                    step={1}
                    value={form.specific_stock}
                    onChange={(e) =>
                      setForm({ ...form, specific_stock: e.target.value })
                    }
                    required
                  />
                </div>
              )}
              <div className="flex items-center gap-2">
                <Switch
                  checked={form.related_stock}
                  onCheckedChange={(value) =>
                    setForm((current) => ({ ...current, related_stock: value }))
                  }
                />
                <Label>{t("Link order to stock availability")}</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={form.has_serial}
                  onCheckedChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      has_serial: value,
                    }))
                  }
                />
                <Label>{t("Track a unique serial for every unit")}</Label>
              </div>
              <div className="space-y-2">
                <Label>{t("Low Stock Alert Level")}</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.alertStock}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      alertStock: e.target.value,
                    }))
                  }
                  placeholder="0"
                />
              </div>
              <div className="space-y-2">
                <Label>{t("Expiry Alert (Days Before)")}</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.alertExpiryDateByDays}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      alertExpiryDateByDays: e.target.value,
                    }))
                  }
                  placeholder={t("None")}
                />
              </div>
              <div className="space-y-2">
                <Label>{t("Visibility")}</Label>
                <Select
                  value={form.visibility}
                  onValueChange={(val) =>
                    setForm((current) => ({ ...current, visibility: val }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("All (POS & Online)")}</SelectItem>
                    <SelectItem value="pos">{t("POS Only")}</SelectItem>
                    <SelectItem value="online">{t("Online Only")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 sm:col-span-2 md:col-span-3">
                <Label>{t("Recommended Products")}</Label>
                <div className="max-h-48 space-y-2 overflow-y-auto rounded-md border p-3">
                  {productSelectError && (
                    <p className="text-sm text-destructive">
                      {t("Could not load recommended products.")}
                    </p>
                  )}
                  {recommendedProducts
                    .filter((product) => product.id !== id)
                    .map((product) => (
                      <label key={product.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={form.recomm_products_ids.includes(product.id)}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              recomm_products_ids: event.target.checked
                                ? [...current.recomm_products_ids, product.id]
                                : current.recomm_products_ids.filter(
                                    (productId) => productId !== product.id
                                  ),
                            }))
                          }
                        />
                        {product.name}
                      </label>
                    ))}
                  {!productSelectError && recommendedProducts.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      {t("No products available.")}
                    </p>
                  )}
                </div>
              </div>
            </div>
            <section className="space-y-3 rounded-xl border p-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <Label className="text-base font-semibold">{t("Quantity Price Tiers")}</Label>
                  <p className="text-xs text-muted-foreground">
                    {t("Set the total price for each bundle quantity.")}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      price_tiers: [
                        ...current.price_tiers,
                        { quantity: 1, price: "" },
                      ],
                    }))
                  }
                >
                  {t("Add Tier")}
                </Button>
              </div>
              {form.price_tiers.map((tier, index) => (
                <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                  <Input
                    type="number"
                    min={1}
                    step={1}
                    aria-label={t("Tier {v1} quantity", { v1: index + 1 })}
                    placeholder={t("Quantity")}
                    value={tier.quantity}
                    onChange={(event) =>
                      updateProductTier(index, "quantity", event.target.value)
                    }
                  />
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    aria-label={t("Tier {v1} total price", { v1: index + 1 })}
                    placeholder={t("Total price")}
                    value={tier.price}
                    onChange={(event) =>
                      updateProductTier(index, "price", event.target.value)
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove tier"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        price_tiers: current.price_tiers.filter(
                          (_, tierIndex) => tierIndex !== index
                        ),
                      }))
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </section>
            </div>
          )}

          {/* Tab 4: Variants */}
          {activeTab === "variants" && (
            <div
              id="variants-panel"
              role="tabpanel"
              aria-labelledby="variants-tab"
              tabIndex={-1}
              className="space-y-4"
            >
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <Label className="text-base font-semibold">
                    {t("Product Variants")}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {t("Select one value per attribute (e.g. Color, Size), SKU, quantity, price, and image.")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    value={attributeToAdd}
                    onValueChange={setAttributeToAdd}
                  >
                    <SelectTrigger
                      aria-label="Attribute to add"
                      className="w-[190px]"
                    >
                      <SelectValue placeholder={t("Select attribute")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>{t("Select attribute")}</SelectItem>
                      {attributes
                        .filter(
                          (attr) =>
                            !activeAttributeIds.includes(String(attr.id))
                        )
                        .map((attr) => (
                          <SelectItem key={attr.id} value={String(attr.id)}>
                            {attr.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addAttribute}
                  >
                    <Plus className="me-1.5 h-4 w-4" />
                    {t("Add Selected")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setAttributeDialogOpen(true)}
                  >
                    <Plus className="me-1.5 h-4 w-4" />
                    {t("Add Attribute")}
                  </Button>
                </div>
              </div>

              {activeAttributeIds.length > 0 && (
                <div className="space-y-3">
                  {activeAttributeIds.map((attrId) => {
                    const attribute = attributes.find(
                      (item) => String(item.id) === attrId
                    );
                    if (!attribute) return null;

                    const selectedValues =
                      selectedAttributeValues[attrId] || [];
                    const search = (
                      attributeSearch[attrId] || ""
                    ).toLocaleLowerCase();
                    const values = (attribute.values || []).filter((value) =>
                      String(value.name || "")
                        .toLocaleLowerCase()
                        .includes(search)
                    );

                    return (
                      <div
                        key={attrId}
                        className="rounded-xl border bg-card p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <div>
                            <Label className="font-semibold">
                              {attribute.name}{" "}{t("Options")}
                            </Label>
                            <p className="text-xs text-muted-foreground">
                              {t("Select all values that should create variants.")}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            aria-label={t("Remove {name}", { name: attribute.name })}
                            onClick={() => removeAttribute(attrId)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>

                        <Input
                          value={attributeSearch[attrId] || ""}
                          onChange={(event) =>
                            setAttributeSearch((current) => ({
                              ...current,
                              [attrId]: event.target.value,
                            }))
                          }
                          placeholder={t("Search {v1} options...", { v1: attribute.name })}
                        />

                        <div className="flex flex-wrap gap-2">
                          {values.map((value) => {
                            const valueId = String(value.id);
                            const checked = selectedValues.includes(valueId);
                            return (
                              <label
                                key={value.id}
                                className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors ${
                                  checked
                                    ? "border-primary bg-primary/10"
                                    : "hover:bg-muted"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    toggleAttributeValue(attrId, valueId)
                                  }
                                  className="accent-primary"
                                />
                                {value.name}
                              </label>
                            );
                          })}
                        </div>

                        {selectedValues.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {selectedValues.map((valueId) => {
                              const value = (attribute.values || []).find(
                                (item) => String(item.id) === valueId
                              );
                              return (
                                <button
                                  key={valueId}
                                  type="button"
                                  onClick={() =>
                                    toggleAttributeValue(attrId, valueId)
                                  }
                                  className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                                >
                                  {value?.name || valueId} ×
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <Button type="button" onClick={generateVariants}>
                    <Sparkles className="me-1.5 h-4 w-4" />
                    {t("Generate Variants")}
                  </Button>
                </div>
              )}

              {variants.map((variant, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border bg-muted/15 space-y-4"
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-sm font-semibold">
                      {getVariantName(variant, idx)}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      aria-label={t("Remove {name}", { name: getVariantName(variant, idx) })}
                      onClick={() =>
                        setVariants((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    {activeAttributeIds.map((attrId) => {
                      const attr = attributes.find(
                        (item) => String(item.id) === attrId
                      );
                      if (!attr) return null;

                      return (
                        <div key={attr.id} className="space-y-1.5">
                          <Label className="text-xs font-medium">
                            {attr.name}
                          </Label>
                          <Select
                            value={
                              variant.selections?.[attrId] || NONE
                            }
                            onValueChange={(val) =>
                              handleVariantAttributeChange(
                                idx,
                                attrId,
                                val
                              )
                            }
                          >
                            <SelectTrigger
                              aria-label={t("Select {v1}", { v1: attr.name })}
                            >
                              <SelectValue
                                placeholder={t("Select {v1}", { v1: attr.name })}
                              />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={NONE}>{t("None")}</SelectItem>
                              {(attr.values || []).map((val) => (
                                <SelectItem key={val.id} value={val.id}>
                                  {val.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">{t("SKU")}</Label>
                      <div className="flex items-center gap-1.5">
                        <Input
                          aria-label={t("Variant {v1} SKU", { v1: idx + 1 })}
                          value={variant.sku}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((v, i) =>
                                i === idx ? { ...v, sku: e.target.value } : v
                              )
                            )
                          }
                          placeholder={t("IP15-BLK")}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="shrink-0"
                          title="Generate SKU"
                          disabled={variant.generatingSku}
                          onClick={() => handleGenerateSku(idx)}
                        >
                          {variant.generatingSku ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Sparkles className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                      <section className="space-y-3 border-t pt-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <Label className="text-sm font-semibold">{t("Variant Quantity Tiers")}</Label>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setVariants((current) =>
                                current.map((item, index) =>
                                  index === idx
                                    ? {
                                        ...item,
                                        price_tiers: [
                                          ...item.price_tiers,
                                          { quantity: 1, price: "" },
                                        ],
                                      }
                                    : item
                                )
                              )
                            }
                          >
                            {t("Add Tier")}
                          </Button>
                        </div>
                        {(variant.price_tiers || []).map((tier, tierIdx) => (
                          <div
                            key={tierIdx}
                            className="grid grid-cols-[1fr_1fr_auto] gap-2"
                          >
                            <Input
                              type="number"
                              min={1}
                              step={1}
                              aria-label={t("Variant {v1} tier {v2} quantity", { v1: idx + 1, v2: tierIdx + 1 })}
                              placeholder={t("Quantity")}
                              value={tier.quantity}
                              onChange={(event) =>
                                updateVariantTier(
                                  idx,
                                  tierIdx,
                                  "quantity",
                                  event.target.value
                                )
                              }
                            />
                            <Input
                              type="number"
                              min={0}
                              step="0.01"
                              aria-label={t("Variant {v1} tier {v2} total price", { v1: idx + 1, v2: tierIdx + 1 })}
                              placeholder={t("Total price")}
                              value={tier.price}
                              onChange={(event) =>
                                updateVariantTier(
                                  idx,
                                  tierIdx,
                                  "price",
                                  event.target.value
                                )
                              }
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="Remove variant tier"
                              onClick={() =>
                                setVariants((current) =>
                                  current.map((item, index) =>
                                    index === idx
                                      ? {
                                          ...item,
                                          price_tiers: item.price_tiers.filter(
                                            (_, i) => i !== tierIdx
                                          ),
                                        }
                                      : item
                                  )
                                )
                              }
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </section>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("Quantity")}</Label>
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
                      <Label className="text-xs">{t("Price")}</Label>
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
                      <Label className="text-xs">{t("Variant Image")}</Label>
                      <div className="flex items-center gap-2">
                        <label className="flex flex-1 items-center justify-center gap-2 h-9 px-3 rounded-md border bg-background text-xs cursor-pointer hover:bg-accent">
                          {variant.uploading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          <span className="truncate">
                            {variant.uploading
                              ? t("Uploading...")
                              : variant.imagePreview
                                ? t("Change Image")
                                : t("Choose File")}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            aria-label={t("Variant {v1} image", { v1: idx + 1 })}
                            onChange={(e) =>
                              handleVariantImageChange(
                                idx,
                                e.target.files?.[0]
                              )
                            }
                          />
                        </label>
                        {variant.imagePreview && (
                          <img
                            src={variant.imagePreview}
                            alt={t("Variant {v1}", { v1: idx + 1 })}
                            className="h-9 w-9 rounded-md object-cover border shrink-0"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tab 5: Images & Gallery */}
          {activeTab === "media" && (
            <div
              id="media-panel"
              role="tabpanel"
              aria-labelledby="media-tab"
              tabIndex={-1}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              <div className="space-y-2">
                <Label>
                  {t("Main Image")}{" "}{!id && <span className="text-destructive">*</span>}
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
                    alt={t("Preview")}
                    className="h-24 w-24 rounded-lg object-cover border mt-2"
                  />
                )}
              </div>

              <div className="space-y-2">
                <Label>{t("Gallery Images (up to 10)")}</Label>
                <Input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleGallerySelect}
                />

                {/* عرض كل الصور الجديدة المختارة + الصور القديمة عند التعديل */}
                {(galleryItems.length > 0 || existingGallery.length > 0) && (
                  <div className="flex flex-wrap gap-3 mt-3">
                    {existingGallery.map((url, idx) => (
                      <div key={`old-${idx}`} className="relative group">
                        <img
                          src={url}
                          alt={t("Existing Gallery {v1}", { v1: idx + 1 })}
                          className="h-20 w-20 rounded-lg object-cover border"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveExistingGallery(idx)}
                          className="absolute -top-1.5 -end-1.5 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow"
                          title={t("Remove image")}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}

                    {galleryItems.map((item, idx) => (
                      <div key={`new-${idx}`} className="relative group">
                        <img
                          src={item.preview}
                          alt={item.file?.name || t("Gallery {v1}", { v1: idx + 1 })}
                          className="h-20 w-20 rounded-lg object-cover border"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveGalleryItem(idx)}
                          className="absolute -top-1.5 -end-1.5 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow"
                          title={t("Remove image")}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 6: Branch Prices & Stock */}
          {activeTab === "branch-prices" && (
            <div
              id="branch-prices-panel"
              role="tabpanel"
              aria-labelledby="branch-prices-tab"
              tabIndex={0}
              className="focus-visible:outline-none"
            >
              {id ? (
                <ProductBranchPrices
                  productId={id}
                  mainPrice={form.price}
                  variants={variants.map((variant, idx) => ({
                    ...variant,
                    name: getVariantName(variant, idx),
                  }))}
                  branchQuantity={rawProduct?.branchQuantity || []}
                  warehouseStock={rawProduct?.warehouseStock || []}
                />
              ) : (
                <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                  {t("Save the product first to configure branch price overrides and view location stock.")}
                </p>
              )}
            </div>
          )}

          {/* Bottom Actions */}
          <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t bg-background/95 px-1 py-4 backdrop-blur">
            <Button
              type="button"
              variant="outline"
              disabled={activeTabIndex === 0}
              onClick={goToPreviousTab}
            >
              {t("Previous")}
            </Button>

            <div className="flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/products")}
            >
              {t("Cancel")}
            </Button>
            {activeTabIndex < TABS.length - 1 && (
              <Button type="button" onClick={goToNextTab}>
                {t("Next:")}{" "}{t(TABS[activeTabIndex + 1].label)}
              </Button>
            )}
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="me-2 h-4 w-4" />
              )}
              {t("Save Product")}
            </Button>
            </div>
          </div>
        </form>
      </CardContent>
      <Dialog
        open={discountDialogOpen}
        onOpenChange={(open) => {
          setDiscountDialogOpen(open);
          if (!open) setDiscount(EMPTY_DISCOUNT);
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <form onSubmit={handleDiscountSubmit} className="space-y-6">
            <DialogHeader>
              <DialogTitle>
                {t("Add {title}", { title: t("Discount") })}
              </DialogTitle>
              <DialogDescription>
                {t("Fill in the required details below.")}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="discount-name-ar">
                  {t("Name (Arabic)")}
                  <span className="text-destructive"> *</span>
                </Label>
                <Input
                  id="discount-name-ar"
                  value={discount.name_ar}
                  onChange={(e) =>
                    setDiscount({ ...discount, name_ar: e.target.value })
                  }
                  placeholder="خصم الصيف"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="discount-name-en">{t("Name (English)")}</Label>
                <Input
                  id="discount-name-en"
                  value={discount.name_en}
                  onChange={(e) =>
                    setDiscount({ ...discount, name_en: e.target.value })
                  }
                  placeholder="Summer Sale"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="discount-amount">
                  {t("Amount")}
                  <span className="text-destructive"> *</span>
                </Label>
                <Input
                  id="discount-amount"
                  type="number"
                  step="any"
                  min={0}
                  value={discount.amount}
                  onChange={(e) =>
                    setDiscount({ ...discount, amount: e.target.value })
                  }
                  placeholder="10"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>{t("Type")}</Label>
                <Select
                  value={discount.type}
                  onValueChange={(type) =>
                    setDiscount((current) => ({ ...current, type }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent searchable={false}>
                    <SelectItem value="percentage">{t("Percentage")}</SelectItem>
                    <SelectItem value="value">{t("Value")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="discount-status"
                  checked={discount.status}
                  onCheckedChange={(status) =>
                    setDiscount((current) => ({ ...current, status }))
                  }
                />
                <Label htmlFor="discount-status">{t("Active")}</Label>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDiscountDialogOpen(false);
                  setDiscount(EMPTY_DISCOUNT);
                }}
              >
                {t("Cancel")}
              </Button>
              <Button type="submit" disabled={discountMutation.isPending}>
                {discountMutation.isPending ? (
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="me-2 h-4 w-4" />
                )}
                {t("Save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={attributeDialogOpen}
        onOpenChange={handleAttributeDialogOpenChange}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <form onSubmit={handleAttributeSubmit} className="space-y-6">
            <DialogHeader>
              <DialogTitle>{t("Add Attribute")}</DialogTitle>
              <DialogDescription>
                {t("Create an attribute and its selectable values.")}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>
                  {t("Attribute Name (Arabic)")}
                  <span className="text-destructive"> *</span>
                </Label>
                <Input
                  value={attributeNameAr}
                  onChange={(event) =>
                    setAttributeNameAr(event.target.value)
                  }
                  placeholder="اللون"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>{t("Attribute Name (English)")}</Label>
                <Input
                  value={attributeNameEn}
                  onChange={(event) =>
                    setAttributeNameEn(event.target.value)
                  }
                  placeholder={t("Color")}
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <Label className="text-base font-semibold">{t("Values")}</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setAttributeValues((current) => [
                      ...current,
                      { ar: "", en: "" },
                    ])
                  }
                >
                  <Plus className="me-1.5 h-4 w-4" />
                  {t("Add Value")}
                </Button>
              </div>

              {attributeValues.map((value, index) => (
                <div
                  key={index}
                  className="grid gap-3 rounded-xl border bg-muted/20 p-3 sm:grid-cols-[1fr_1fr_auto]"
                >
                  <Input
                    value={value.ar}
                    onChange={(event) =>
                      setAttributeValues((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, ar: event.target.value }
                            : item
                        )
                      )
                    }
                    placeholder={t("Value (Arabic)")}
                  />
                  <Input
                    value={value.en}
                    onChange={(event) =>
                      setAttributeValues((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, en: event.target.value }
                            : item
                        )
                      )
                    }
                    placeholder={t("Value (English)")}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    aria-label={t("Remove value {number}", { number: index + 1 })}
                    onClick={() =>
                      setAttributeValues((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index)
                      )
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleAttributeDialogOpenChange(false)}
              >
                {t("Cancel")}
              </Button>
              <Button type="submit" disabled={attributeMutation.isPending}>
                {attributeMutation.isPending ? (
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="me-2 h-4 w-4" />
                )}
                {t("Save Attribute")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}