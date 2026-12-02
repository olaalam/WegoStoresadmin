import { useState } from "react";
import { Palette, Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

export default function ThemesSettings() {
  const { t } = useI18n();
  const [selectedName, setSelectedName] = useState("");

  const {
    data: availableData,
    isLoading: availableLoading,
    isError: availableError,
  } = useGet({
    key: ["central-themes"],
    url: "/sub_admin/themes/central",
  });
  const {
    data: selectedData,
    isLoading: selectedLoading,
    isError: selectedError,
  } = useGet({
    key: ["store-theme"],
    url: "/sub_admin/themes",
  });

  const themeMutation = useMutation({
    url: "/sub_admin/themes",
    method: "post",
    invalidateKeys: [["store-theme"]],
    successMessage: "Store theme updated",
    errorMessage: "Could not update store theme",
  });

  const themes = availableData?.data?.themes || [];
  const selectedTheme = selectedData?.data?.theme;
  const currentName = selectedName || selectedTheme?.name || "";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-muted p-3 text-foreground">
          <Palette className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-gradient text-2xl font-bold tracking-tight">{t("Store Theme")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("Choose one of the active themes available to your store.")}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("Available themes")}</CardTitle>
          <CardDescription>
            {t("The selected theme is saved to your store immediately after confirmation.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {availableError || selectedError ? (
            <p className="text-sm text-destructive">
              {t("Could not load theme settings. Refresh the page to try again.")}
            </p>
          ) : availableLoading || selectedLoading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {t("Loading themes...")}
            </div>
          ) : themes.length === 0 ? (
            <p className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
              {t("There are no active themes available.")}
            </p>
          ) : (
            <>
              <div className="space-y-2">
                <label htmlFor="store-theme" className="text-sm font-medium">
                  {t("Theme")}
                </label>
                <Select value={currentName} onValueChange={setSelectedName}>
                  <SelectTrigger id="store-theme">
                    <SelectValue placeholder={t("Choose a theme")} />
                  </SelectTrigger>
                  <SelectContent>
                    {themes.map((theme) => (
                      <SelectItem key={theme.id} value={theme.name}>
                        {theme.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedTheme?.name && (
                <p className="text-xs text-muted-foreground">
                  {t("Currently selected:")}{" "}
                  <span className="font-semibold text-foreground">
                    {selectedTheme.name}
                  </span>
                </p>
              )}

              <div className="flex justify-end border-t pt-4">
                <Button
                  type="button"
                  disabled={
                    !currentName ||
                    currentName === selectedTheme?.name ||
                    themeMutation.isPending
                  }
                  onClick={() => themeMutation.mutate({ name: currentName })}
                >
                  {themeMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  {t("Save theme")}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
