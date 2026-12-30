import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MapPin,
  Package,
  Phone,
  User,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";
import { useI18n } from "@/i18n/I18nProvider";

function DetailRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b py-3 last:border-0 flex-wrap">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="max-w-[70%] text-end text-sm font-medium">{value || "—"}</span>
    </div>
  );
}

export default function RefundDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useI18n();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [nextStatus, setNextStatus] = useState("approve");
  const [rejectReason, setRejectReason] = useState("");

  const { data, isLoading, isError, refetch } = useGet({
    key: ["refund", id, language],
    url: `/sub_admin/refunds/${id}`,
    params: { lang: language },
  });
  const refund = data?.data?.refund;

  const statusMutation = useMutation({
    url: `/sub_admin/refunds/${id}/status`,
    method: "patch",
    invalidateKeys: [["refund", id], ["refunds"], ["refund-counts"]],
    successMessage: "Refund status updated successfully",
    errorMessage: "Could not update refund status",
    onSuccess: () => {
      setDialogOpen(false);
      setRejectReason("");
    },
  });

  const openStatusDialog = (status) => {
    setNextStatus(status);
    setRejectReason("");
    setDialogOpen(true);
  };

  const submitStatus = () => {
    statusMutation.mutate({
      status: nextStatus,
      ...(nextStatus === "reject" ? { reject_reason: rejectReason.trim() } : {}),
    });
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (isError || !refund) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-12">
          <p className="text-sm text-destructive">{t("Could not load this refund.")}</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate("/refunds")}>
              {t("Back to refunds")}
            </Button>
            <Button onClick={() => refetch()}>{t("Try again")}</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/refunds")}
            aria-label="Back to refunds"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {t("Refund")}{" "}{refund.order_number || refund.id}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t("Review the request and update its decision.")}
            </p>
          </div>
        </div>
        <Badge variant="outline" className="capitalize">
          {refund.status}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("Refund details")}</CardTitle>
            <CardDescription>{t("Customer request and payment summary.")}</CardDescription>
          </CardHeader>
          <CardContent>
            <DetailRow label="Order" value={refund.order_number || refund.order_id} />
            <DetailRow label="Amount" value={Number(refund.final_price || 0).toFixed(2)} />
            <DetailRow label="Reason" value={refund.reasons} />
            <DetailRow label="Reject reason" value={refund.reject_reason} />
            <DetailRow label="Created" value={refund.createdAt} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("Customer")}</CardTitle>
            <CardDescription>{t("Contact and address information.")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <User className="h-4 w-4 text-muted-foreground" />
              {refund.customer_name || t("Guest")}
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Phone className="h-4 w-4 text-muted-foreground" />
              {refund.customer_phone || "—"}
            </div>
            <div className="flex items-start gap-3 text-sm">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <span>
                {[refund.address?.address, refund.address?.street, refund.address?.zone?.name, refund.address?.city?.name]
                  .filter(Boolean)
                  .join(", ") || "—"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("Refund products")}</CardTitle>
          <CardDescription>
            {t("Items included in this refund request.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {(refund.products ?? []).map((item, index) => (
            <div
              key={`${item.product?.id || item.bundle?.id || "item"}-${index}`}
              className="flex items-start gap-3 rounded-lg border p-4"
            >
              <Package className="mt-0.5 h-4 w-4 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <div className="font-medium">
                  {item.product?.name || item.bundle?.name || t("Unknown item")}
                </div>
                <div className="text-xs text-muted-foreground">
                  {t("Quantity:")}{" "}{item.quantity ?? 1}
                  {item.values?.length
                    ? ` · ${item.values.map((value) => value.name).join(", ")}`
                    : ""}
                </div>
              </div>
            </div>
          ))}
          {(refund.products ?? []).length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {t("No products found.")}
            </p>
          )}
        </CardContent>
      </Card>

      {refund.status === "pending" && (
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => openStatusDialog("reject")}
            className="text-destructive"
          >
            <XCircle className="me-2 h-4 w-4" />
            {t("Reject")}
          </Button>
          <Button onClick={() => openStatusDialog("approve")}>
            <CheckCircle2 className="me-2 h-4 w-4" />
            {t("Approve")}
          </Button>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {nextStatus === "approve" ? t("Approve refund") : t("Reject refund")}
            </DialogTitle>
            <DialogDescription>
              {nextStatus === "approve"
                ? t("Confirm approval of this refund request.")
                : t("Provide a reason for rejecting this refund request.")}
            </DialogDescription>
          </DialogHeader>
          {nextStatus === "reject" && (
            <div className="space-y-2">
              <Label htmlFor="reject-reason">{t("Reject reason *")}</Label>
              <Textarea
                id="reject-reason"
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                required
              />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={statusMutation.isPending}
            >
              {t("Cancel")}
            </Button>
            <Button
              onClick={submitStatus}
              disabled={
                statusMutation.isPending ||
                (nextStatus === "reject" && !rejectReason.trim())
              }
            >
              {statusMutation.isPending && (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              )}
              {t("Confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
