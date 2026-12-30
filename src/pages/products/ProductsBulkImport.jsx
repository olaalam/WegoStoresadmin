import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/I18nProvider";
import api, { extractApiError } from "@/lib/axios";

const IMPORT_URL = "/sub_admin/products/import";

function getResult(response) {
  return response?.data?.data || response?.data;
}

export default function ProductsBulkImport({
  canDownload,
  canImport,
}) {
  const { t, language } = useI18n();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [requestMode, setRequestMode] = useState(null);

  const reset = () => {
    setFile(null);
    setResult(null);
    setRequestMode(null);
  };

  const downloadTemplate = async () => {
    try {
      const response = await api.get(`${IMPORT_URL}/template`, {
        responseType: "blob",
      });
      const objectUrl = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = "products-import-template.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      toast.error(extractApiError(error, "Failed to download the template"));
    }
  };

  const runImport = async (mode) => {
    if (!file) return;
    setRequestMode(mode);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await api.post(IMPORT_URL, formData, {
        params: { mode },
      });
      const importResult = getResult(response);
      if (!importResult?.summary) {
        toast.error(t("Product import returned an unexpected response"));
        return;
      }
      setResult(importResult);

      if (mode === "commit" && importResult?.valid) {
        toast.success(t("Products imported successfully"));
        queryClient.invalidateQueries({ queryKey: ["products"] });
      }
    } catch (error) {
      const importResult = getResult(error?.response);
      if (importResult?.summary) {
        setResult(importResult);
      } else {
        toast.error(extractApiError(error, "Product import failed"));
      }
    } finally {
      setRequestMode(null);
    }
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0] || null;
    setResult(null);
    if (!selectedFile) {
      setFile(null);
      return;
    }
    if (!selectedFile.name.toLowerCase().endsWith(".xlsx")) {
      setFile(null);
      event.target.value = "";
      toast.error(t("Only .xlsx Excel files are allowed"));
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      setFile(null);
      event.target.value = "";
      toast.error(t("Excel file must be 5 MB or smaller"));
      return;
    }
    setFile(selectedFile);
  };

  return (
    <>
      {canDownload && (
        <Button
          variant="outline"
          onClick={downloadTemplate}
          className="h-10 shrink-0 gap-2 rounded-xl"
        >
          <Download className="h-4 w-4" />
          <span>{t("Download Excel Template")}</span>
        </Button>
      )}
      {canImport && (
        <Button
          variant="secondary"
          onClick={() => setOpen(true)}
          className="h-10 shrink-0 gap-2 rounded-xl"
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>{t("Import Excel")}</span>
        </Button>
      )}

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && requestMode) return;
          setOpen(nextOpen);
          if (!nextOpen && !requestMode) reset();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t("Import Products from Excel")}</DialogTitle>
            <DialogDescription>
              {t("Upload an .xlsx file up to 5 MB. Each sheet supports up to 500 rows. Validate before committing.")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Input
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={handleFileChange}
              disabled={Boolean(requestMode)}
            />
            {file && (
              <p className="text-sm text-muted-foreground">
                {file.name} · {(file.size / (1024 * 1024)).toFixed(2)}{" "}{t("MB")}
              </p>
            )}

            {result?.summary && (
              <section className="space-y-3 rounded-xl border p-4">
                <h3 className="font-semibold">{t("Import summary")}</h3>
                <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
                  {[
                    ["Total rows", result.summary.totalRows],
                    ["Valid rows", result.summary.validCount],
                    ["Created", result.summary.createdCount],
                    ["Skipped", result.summary.skippedCount],
                    ["Errors", result.summary.errorCount],
                  ].map(([label, count]) => (
                    <div key={label} className="rounded-lg bg-muted/60 p-3">
                      <div className="text-muted-foreground">{t(label)}</div>
                      <div className="mt-1 text-lg font-semibold">
                        {count ?? 0}
                      </div>
                    </div>
                  ))}
                </div>

                {Array.isArray(result.errors) && result.errors.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium">{t("Errors")}</h4>
                    <div className="max-h-56 space-y-2 overflow-y-auto">
                      {result.errors.map((item, index) => (
                        <div
                          key={`${item.sheet}-${item.row}-${item.column}-${index}`}
                          className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
                        >
                          <div className="font-medium">
                            {item.sheet} · {t("Row")} {item.row}
                            {item.column ? ` · ${item.column}` : ""}
                          </div>
                          <div className="text-muted-foreground">
                            {item.message}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(result.skipped) && result.skipped.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium">{t("Skipped products")}</h4>
                    <div className="max-h-40 space-y-2 overflow-y-auto">
                      {result.skipped.map((item, index) => (
                        <div
                          key={`${item.row}-${index}`}
                          className="rounded-lg border p-3 text-sm"
                        >
                          <span className="font-medium">
                            {t("Row")} {item.row}: {item.name || "—"}
                          </span>
                          <span className="text-muted-foreground">
                            {" "}· {item.reason}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(result.createdProducts) &&
                  result.createdProducts.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-medium">{t("Created products")}</h4>
                      <div className="max-h-40 space-y-2 overflow-y-auto">
                        {result.createdProducts.map((item, index) => (
                          <div
                            key={`${item.id || item.row}-${index}`}
                            className="rounded-lg border p-3 text-sm"
                          >
                            {item.name?.[language] ||
                              item.name?.ar ||
                              item.name?.en ||
                              "—"}
                            <span className="text-muted-foreground">
                              {" "}· {t("Row")} {item.row}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {Array.isArray(result.preview) &&
                  result.preview.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-medium">{t("Preview")}</h4>
                      <div className="max-h-48 overflow-auto rounded-lg border">
                        <table className="w-full text-start text-sm">
                          <thead className="sticky top-0 bg-muted">
                            <tr>
                              <th className="p-2">{t("Row")}</th>
                              <th className="p-2">{t("Product")}</th>
                              <th className="p-2">{t("Price")}</th>
                              <th className="p-2">{t("Stock")}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {result.preview.map((item, index) => (
                              <tr
                                key={`${item.row}-${index}`}
                                className="border-t"
                              >
                                <td className="p-2">{item.row}</td>
                                <td className="p-2">
                                  {item.name?.[language] ||
                                    item.name?.ar ||
                                    item.name?.en ||
                                    "—"}
                                </td>
                                <td className="p-2">{item.price ?? "—"}</td>
                                <td className="p-2">{item.stock ?? "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
              </section>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={Boolean(requestMode)}
            >
              {t("Close")}
            </Button>
            <Button
              variant="secondary"
              onClick={() => runImport("validate")}
              disabled={!file || Boolean(requestMode)}
            >
              {requestMode === "validate" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {t(requestMode === "validate" ? "Validating..." : "Validate")}
            </Button>
            <Button
              onClick={() => runImport("commit")}
              disabled={!file || !result?.valid || Boolean(requestMode)}
            >
              {requestMode === "commit" && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              {t(requestMode === "commit" ? "Importing..." : "Commit Import")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
