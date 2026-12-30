import { useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Loader2, Plus, Save, Trash2, Upload } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";

const NONE = "__none__";

function getInitialForm(item) {
  return {
    nameAr: item?.names?.ar || item?.name || "",
    nameEn: item?.names?.en || "",
    descriptionAr: item?.descriptions?.ar || item?.description?.ar || "",
    descriptionEn: item?.descriptions?.en || item?.description?.en || "",
    fitType: item?.fit_type || NONE,
    stretchType: item?.stretch_type || NONE,
    hasCm: item?.has_cm !== false,
    hasInches: Boolean(item?.has_inches),
    combinations: Array.isArray(item?.combinations)
      ? item.combinations.map((combination) => ({
          size_value_id: combination.size_value_id || "",
          measurement_point_id: combination.measurement_point_id || "",
          cm_value: combination.cm_value ?? "",
          inch_value: combination.inch_value ?? "",
        }))
      : [],
    existingImages: Array.isArray(item?.images) ? item.images : [],
  };
}

function SizeChartFormContent({ id, item }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { data: listsData, isLoading: listsLoading } = useGet({
    key: ["size-chart-lists"],
    url: "/sub_admin/size_charts/lists",
  });
  const [form, setForm] = useState(() => getInitialForm(item));
  const [newImages, setNewImages] = useState([]);

  const lists = listsData?.data || {};
  const measurementPoints = lists.measurement_points || [];
  const attributes = lists.attributes || [];
  const sizeValues = useMemo(
    () =>
      attributes.flatMap((attribute) =>
        (attribute.values || []).map((value) => ({
          ...value,
          attributeName: attribute.name,
        }))
      ),
    [attributes]
  );

  const mutation = useMutation({
    url: id ? `/sub_admin/size_charts/${id}` : "/sub_admin/size_charts",
    method: id ? "put" : "post",
    invalidateKeys: [["size-charts"], ["size-chart", id]],
    successMessage: id
      ? "Size chart updated successfully"
      : "Size chart created successfully",
    errorMessage: "Could not save size chart",
    onSuccess: () => navigate("/size-charts"),
  });

  const updateCombination = (index, field, value) =>
    setForm((current) => ({
      ...current,
      combinations: current.combinations.map((combination, currentIndex) =>
        currentIndex === index ? { ...combination, [field]: value } : combination
      ),
    }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.nameAr.trim()) {
      toast.error(t("Arabic size chart name is required"));
      return;
    }
    if (
      form.combinations.some(
        ({ size_value_id, measurement_point_id }) =>
          !size_value_id || !measurement_point_id
      )
    ) {
      toast.error(t("Every combination needs a size and measurement point"));
      return;
    }

    const fd = new FormData();
    fd.append(
      "name",
      JSON.stringify({
        ar: form.nameAr.trim(),
        ...(form.nameEn.trim() ? { en: form.nameEn.trim() } : {}),
      })
    );
    const description = {
      ...(form.descriptionAr.trim() ? { ar: form.descriptionAr.trim() } : {}),
      ...(form.descriptionEn.trim() ? { en: form.descriptionEn.trim() } : {}),
    };
    fd.append("description", JSON.stringify(description));
    fd.append("fit_type", form.fitType === NONE ? "" : form.fitType);
    fd.append("stretch_type", form.stretchType === NONE ? "" : form.stretchType);
    fd.append("has_cm", String(form.hasCm));
    fd.append("has_inches", String(form.hasInches));
    fd.append("combinations", JSON.stringify(form.combinations));
    form.existingImages.forEach((image) => fd.append("images", image));
    newImages.forEach((image) => fd.append("images", image));
    mutation.mutate(fd);
  };

  if (listsLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <Card className="mx-auto max-w-6xl">
      <CardHeader>
        <CardTitle>{id ? t("Edit Size Chart") : t("Add Size Chart")}</CardTitle>
        <CardDescription>
          {t("Define the chart name, units, and measurement matrix.")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("Name (Arabic) *")}</Label>
              <Input
                value={form.nameAr}
                onChange={(event) =>
                  setForm((current) => ({ ...current, nameAr: event.target.value }))
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Name (English)")}</Label>
              <Input
                value={form.nameEn}
                onChange={(event) =>
                  setForm((current) => ({ ...current, nameEn: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Description (Arabic)")}</Label>
              <Input
                value={form.descriptionAr}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    descriptionAr: event.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Description (English)")}</Label>
              <Input
                value={form.descriptionEn}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    descriptionEn: event.target.value,
                  }))
                }
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("Fit type")}</Label>
              <Select
                value={form.fitType}
                onValueChange={(value) =>
                  setForm((current) => ({ ...current, fitType: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t("None")}</SelectItem>
                  {(lists.fit_types || []).map((value) => (
                    <SelectItem key={value} value={value}>
                      {value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("Stretch type")}</Label>
              <Select
                value={form.stretchType}
                onValueChange={(value) =>
                  setForm((current) => ({ ...current, stretchType: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t("None")}</SelectItem>
                  {(lists.stretch_types || []).map((value) => (
                    <SelectItem key={value} value={value}>
                      {value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 rounded-lg border p-4">
            <label className="flex items-center gap-2">
              <Switch
                checked={form.hasCm}
                onCheckedChange={(checked) =>
                  setForm((current) => ({ ...current, hasCm: checked }))
                }
              />
              {t("Centimeters")}
            </label>
            <label className="flex items-center gap-2">
              <Switch
                checked={form.hasInches}
                onCheckedChange={(checked) =>
                  setForm((current) => ({ ...current, hasInches: checked }))
                }
              />
              {t("Inches")}
            </label>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <Label className="text-base font-semibold">{t("Measurements")}</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    combinations: [
                      ...current.combinations,
                      {
                        size_value_id: "",
                        measurement_point_id: "",
                        cm_value: "",
                        inch_value: "",
                      },
                    ],
                  }))
                }
              >
                <Plus className="me-2 h-4 w-4" />
                {t("Add row")}
              </Button>
            </div>
            {form.combinations.map((combination, index) => (
              <div
                key={index}
                className="grid gap-3 rounded-lg border p-3 md:grid-cols-[1fr_1fr_1fr_1fr_auto]"
              >
                <Select
                  value={combination.size_value_id || undefined}
                  onValueChange={(value) =>
                    updateCombination(index, "size_value_id", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("Size")} />
                  </SelectTrigger>
                  <SelectContent>
                    {sizeValues.map((value) => (
                      <SelectItem key={value.id} value={value.id}>
                        {value.attributeName}: {value.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={combination.measurement_point_id || undefined}
                  onValueChange={(value) =>
                    updateCombination(index, "measurement_point_id", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("Measurement point")} />
                  </SelectTrigger>
                  <SelectContent>
                    {measurementPoints.map((point) => (
                      <SelectItem key={point.id} value={point.id}>
                        {point.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  value={combination.cm_value}
                  onChange={(event) =>
                    updateCombination(index, "cm_value", event.target.value)
                  }
                  placeholder={t("cm")}
                />
                <Input
                  value={combination.inch_value}
                  onChange={(event) =>
                    updateCombination(index, "inch_value", event.target.value)
                  }
                  placeholder={t("inches")}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      combinations: current.combinations.filter(
                        (_, itemIndex) => itemIndex !== index
                      ),
                    }))
                  }
                  aria-label="Remove measurement"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="size-chart-images">{t("Images")}</Label>
            <Input
              id="size-chart-images"
              type="file"
              accept="image/*"
              multiple
              onChange={(event) =>
                setNewImages(Array.from(event.target.files || []).slice(0, 10))
              }
            />
            <p className="text-xs text-muted-foreground">
              {t("Existing images are kept unless removed below. Up to 10 images.")}
            </p>
            {form.existingImages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.existingImages.map((image) => (
                  <div key={image} className="flex items-center gap-2 rounded border p-2">
                    <span className="max-w-48 truncate text-xs">{image}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          existingImages: current.existingImages.filter(
                            (item) => item !== image
                          ),
                        }))
                      }
                      aria-label="Remove existing image"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {newImages.length > 0 && (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Upload className="h-3 w-3" />
                {newImages.length}{" "}{t("new image(s) selected")}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/size-charts")}
            >
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="me-2 h-4 w-4" />
              )}
              {t("Save size chart")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export default function SizeChartForm() {
  const { id } = useParams();
  const location = useLocation();
  const initialFromState = location.state?.item;
  const { data, isLoading } = useGet({
    key: ["size-chart", id],
    url: `/sub_admin/size_charts/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });
  const item = initialFromState || data?.data?.size_chart;

  if (id && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <SizeChartFormContent
      key={item?.id || "new"}
      id={id}
      item={item}
    />
  );
}
