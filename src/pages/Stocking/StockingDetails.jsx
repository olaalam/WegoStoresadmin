import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocations } from "../Transfer/transferUtils";

export default function StockingDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { nameOf } = useLocations();
  const { data, isLoading, isError } = useGet({
    key: ["stocking", id],
    url: `/sub_admin/stocking/${id}`,
  });
  const record = data?.data?.item ?? data?.data;

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner className="h-6 w-6 text-primary" />
      </div>
    );
  }

  if (isError || !record) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t("Could not load this record. Go back and try again.")}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Button variant="outline" onClick={() => navigate("/stocking")}>
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
        {t("Back")}
      </Button>

      <section className="rounded-2xl border bg-card p-5">
        <h1 className="text-xl font-bold">
          {record.warehouseId
            ? nameOf("warehouse", record.warehouseId)
            : nameOf("branch", record.branchId)}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t(record.type === "full" ? "Full" : "Partial")} ·{" "}
          {new Date(record.createdAt).toLocaleString("en-GB")}
        </p>
      </section>

      <section className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[640px] text-start text-sm">
          <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
            <tr>
              {["Product", "Difference", "Adjustment", "Note", "Record"].map(
                (title) => (
                  <th key={title} className="px-4 py-3 text-start">
                    {t(title)}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {(record.lines ?? []).map((line, index) => (
              <tr key={index} className="border-t">
                <td className="px-4 py-3 font-semibold">
                  {line.productName ?? line.name ?? line.productId}
                </td>
                <td className="px-4 py-3 tabular-nums" dir="ltr">
                  {line.difference > 0 ? `+${line.difference}` : line.difference}
                </td>
                <td className="px-4 py-3 capitalize">{t(line.adjustment)}</td>
                <td className="px-4 py-3">{line.note || "-"}</td>
                <td className="px-4 py-3">
                  {line.wastedProductId ? (
                    <Link
                      className="underline"
                      to={`/wasted-products/edit/${line.wastedProductId}`}
                    >
                      {t("Waste")}
                    </Link>
                  ) : line.purchaseId ? (
                    t("Purchase")
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}