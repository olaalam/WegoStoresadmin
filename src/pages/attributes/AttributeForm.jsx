import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Plus, Trash2, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export default function AttributeForm() {
  const { t } = useI18n();
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["attribute", id],
    url: `/sub_admin/attributes/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const rawAttr = initialFromState || data?.data?.attribute;

  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [values, setValues] = useState([{ ar: "", en: "" }]);

  useEffect(() => {
    if (rawAttr) {
      setNameAr(rawAttr.names?.ar || rawAttr.name || "");
      setNameEn(rawAttr.names?.en || "");
      setValues(
        Array.isArray(rawAttr.values) && rawAttr.values.length > 0
          ? rawAttr.values.map((v) => ({
              id: v.id,
              ar: v.names?.ar || v.name || "",
              en: v.names?.en || "",
            }))
          : []
      );
    }
  }, [rawAttr]);

  const mutation = useMutation({
    url: id ? `/sub_admin/attributes/${id}` : "/sub_admin/attributes",
    method: id ? "PUT" : "POST",
    invalidateKeys: ["attributes", ["attribute", id]],
    successMessage: id
      ? "Attribute updated successfully"
      : "Attribute created successfully",
    onSuccess: () => navigate("/attributes"),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!nameAr.trim()) {
      toast.error(t("Arabic attribute name is required"));
      return;
    }

    const nameObj = { ar: nameAr.trim() };
    if (nameEn.trim()) nameObj.en = nameEn.trim();

    const formattedValues = values
      .filter((v) => v.ar.trim())
      .map((v) => {
        const vName = { ar: v.ar.trim() };
        if (v.en.trim()) vName.en = v.en.trim();
        return {
          ...(v.id ? { id: v.id } : {}),
          name: vName,
        };
      });

    mutation.mutate({
      name: nameObj,
      values: formattedValues,
    });
  };

  return (
    <Card className="mx-auto max-w-4xl rounded-2xl border-border/70 shadow-lg">
      <CardHeader className="border-b border-border/50">
        <CardTitle className="text-2xl font-bold">
          {id ? t("Edit Attribute") : t("Add Attribute")}
        </CardTitle>
        <CardDescription>
          {t("Define attribute names and its selectable values.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                {t("Attribute Name (Arabic)")}{" "}<span className="text-destructive">*</span>
              </Label>
              <Input
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="اللون"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>{t("Attribute Name (English)")}</Label>
              <Input
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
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
                onClick={() => setValues((prev) => [...prev, { ar: "", en: "" }])}
              >
                <Plus className="me-1.5 h-4 w-4" />
                {t("Add Value")}
              </Button>
            </div>

            {values.map((val, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-center p-3 rounded-xl border bg-muted/20"
              >
                <Input
                  value={val.ar}
                  onChange={(e) =>
                    setValues((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, ar: e.target.value } : item
                      )
                    )
                  }
                  placeholder={t("Value (Arabic) e.g. أحمر")}
                />
                <Input
                  value={val.en}
                  onChange={(e) =>
                    setValues((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, en: e.target.value } : item
                      )
                    )
                  }
                  placeholder={t("Value (English) e.g. Red")}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive"
                  onClick={() =>
                    setValues((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/attributes")}
            >
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="me-2 h-4 w-4" />
              )}
              {t("Save Attribute")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
