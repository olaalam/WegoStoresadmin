import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useWatch } from "react-hook-form";
import AddPage from "@/components/AddPage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const API_URL = "/sub_admin/shifts";
const QUERY_KEY = "shifts";

const TIME_KEYS = ["startTime", "maxStartTime", "endTime"];

const FIELDS = [
  { name: "name", label: "Name", type: "text", required: true },
  { name: "startTime", label: "Start Time", type: "time", required: true },
  { name: "maxStartTime", label: "Max Start Time", type: "time", required: true },
  { name: "endTime", label: "End Time", type: "time", required: true },
  { name: "status", label: "Active", type: "switch" },
];

function ShiftHints({ control }) {
  const { t } = useI18n();
  const [startTime, endTime] = useWatch({
    control,
    name: ["startTime", "endTime"],
  });

  return (
    <div className="space-y-1 text-sm text-muted-foreground">
      {startTime && endTime && endTime < startTime && (
        <p className="font-medium text-foreground">
          {t("This shift ends the next day.")}
        </p>
      )}
      <p>
        {t("Max start time is for display only. It does not block the cashier.")}
      </p>
    </div>
  );
}

export default function ShiftAdd() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const isEdit = Boolean(id);

  const { data, isLoading, isError } = useGet({
    key: [QUERY_KEY, id],
    url: `${API_URL}/${id}`,
    enabled: isEdit,
  });

  const shift = data?.data?.item ?? data?.data;

  const initialData = useMemo(() => {
    if (!isEdit) return { status: true };
    if (!shift) return undefined;
    const values = {
      id: shift.id,
      name: shift.name,
      status: shift.status === "active",
    };
    // A time input expects HH:mm, so drop seconds if the API sends them
    TIME_KEYS.forEach((key) => {
      values[key] = shift[key]?.slice(0, 5) ?? "";
    });
    return values;
  }, [isEdit, shift]);

  const transformPayload = (values) => ({
    name: values.name.trim(),
    startTime: values.startTime,
    maxStartTime: values.maxStartTime,
    endTime: values.endTime,
    status: values.status ? "active" : "inactive",
  });

  if (isEdit && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner className="h-6 w-6 text-primary" />
      </div>
    );
  }

  if (isEdit && (isError || !shift)) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t("Could not load this shift. Go back and try again.")}
      </p>
    );
  }

  return (
    <AddPage
      key={id ?? "new"}
      title="Shift"
      apiUrl={API_URL}
      queryKey={QUERY_KEY}
      method={isEdit ? "PUT" : "POST"}
      fields={FIELDS}
      initialData={initialData}
      transformPayload={transformPayload}
      onSuccessAction={() => navigate("/shifts")}
    >
      {({ control }) => <ShiftHints control={control} />}
    </AddPage>
  );
}