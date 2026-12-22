import { useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Controller } from "react-hook-form";
import { Check, ChevronsUpDown } from "lucide-react";
import AddPage from "@/components/AddPage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";

const API_URL = "/sub_admin/points-of-sale";
const BRANCHES_URL = "/sub_admin/branches/select";
const ACCOUNTS_URL = "/sub_admin/financial-accounts";

const getId = (value) => String(value?.id ?? value?._id ?? value);
const getName = (value) =>
  value?.name ?? value?.account_name ?? value?.accountName ?? String(getId(value));

const findList = (value) => {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];
  for (const nested of Object.values(value)) {
    const result = findList(nested);
    if (result.length) return result;
  }
  return [];
};

const fields = [
  {
    name: "name",
    label: "Name",
    requiredWhen: (_values, isEdit) => !isEdit,
  },
  {
    name: "nameAr",
    label: "Arabic Name",
    requiredWhen: (_values, isEdit) => !isEdit,
  },
  {
    name: "branchId",
    label: "Branch",
    type: "select",
    requiredWhen: (_values, isEdit) => !isEdit,
    options: [],
  },
  {
    name: "printType",
    label: "Print Type",
    type: "select",
    requiredWhen: (_values, isEdit) => !isEdit,
    options: [
      { value: "usb", label: "USB" },
      { value: "network", label: "Network" },
    ],
  },
  {
    name: "printerHost",
    label: "Printer Host",
    requiredWhen: (values, isEdit) =>
      !isEdit && values.printType === "network",
  },
  {
    name: "printerName",
    label: "Printer Name",
    requiredWhen: (_values, isEdit) => !isEdit,
  },
  {
    name: "printerIp",
    label: "Printer IP",
    requiredWhen: (_values, isEdit) => !isEdit,
  },
  {
    name: "status",
    label: "Status",
    type: "select",
    requiredWhen: (_values, isEdit) => !isEdit,
    options: [
      { value: "active", label: "Active" },
      { value: "inactive", label: "Inactive" },
    ],
  },
];

export default function POSAdd() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useI18n();
  const [accountsOpen, setAccountsOpen] = useState(false);
  const initialFromState = location.state?.item;

  const pointQuery = useGet({
    key: ["point-of-sale", id],
    url: `${API_URL}/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });
  const branchesQuery = useGet({
    key: ["branches", "select"],
    url: BRANCHES_URL,
  });
  const accountsQuery = useGet({
    key: ["financial-accounts", "options"],
    url: ACCOUNTS_URL,
  });

  const point = initialFromState || pointQuery.data?.data?.item ||
    pointQuery.data?.data?.pointOfSale || pointQuery.data?.data;
  const branches = findList(branchesQuery.data?.data);
  const accounts = findList(accountsQuery.data?.data);

  const formFields = useMemo(
    () =>
      fields.map((field) =>
        field.name === "branchId"
          ? {
              ...field,
              options: branches.map((branch) => ({
                value: getId(branch),
                label: branch.nameAr
                  ? `${branch.name} / ${branch.nameAr}`
                  : branch.name,
              })),
            }
          : field
      ),
    [branches]
  );

  const initialData = useMemo(() => {
    if (!id) {
      return {
        name: "",
        nameAr: "",
        branchId: "",
        printType: "network",
        printerHost: "",
        printerName: "",
        printerIp: "",
        status: "active",
        financialAccountIds: [],
      };
    }
    if (!point) return undefined;
    return {
      id: point.id,
      name: point.name ?? "",
      nameAr: point.nameAr ?? "",
      branchId: point.branchId ?? "",
      printType: point.printType ?? "network",
      printerHost: point.printerHost ?? "",
      printerName: point.printerName ?? "",
      printerIp: point.printerIp ?? "",
      status: point.status ?? "active",
      financialAccountIds: (point.financialAccountIds ??
        point.financialAccounts ??
        []).map(getId),
    };
  }, [id, point]);

  const transformPayload = (values) => {
    const payload = {};
    const textFields = [
      "name",
      "nameAr",
      "branchId",
      "printType",
      "printerName",
      "printerIp",
      "status",
    ];

    textFields.forEach((key) => {
      const value = values[key]?.trim();
      if (!id || value) payload[key] = value;
    });

    if (values.printType === "network" && values.printerHost?.trim()) {
      payload.printerHost = values.printerHost.trim();
    } else if (values.printType === "usb") {
      payload.printerHost = null;
    }

    if (!id || values.financialAccountIds?.length) {
      payload.financialAccountIds = values.financialAccountIds ?? [];
    }

    return payload;
  };

  if (id && pointQuery.isLoading && !initialFromState) {
    return <LoadingSpinner />;
  }

  return (
    <AddPage
      key={id ?? "new"}
      title="Point of Sale"
      apiUrl={API_URL}
      queryKey="points-of-sale"
      method={id ? "PUT" : "POST"}
      fields={formFields}
      initialData={initialData}
      transformPayload={transformPayload}
      onSuccessAction={() => navigate("/pos")}
    >
      {({ control: formControl, formState: { errors } }) => (
        <div className="space-y-2 md:col-span-2">
          <Label>{t("Financial Accounts")} *</Label>
          <Controller
            name="financialAccountIds"
            control={formControl}
            rules={{
              validate: (value) =>
                id ||
                value?.length > 0 ||
                t("This field is required"),
            }}
            render={({ field: { value = [], onChange } }) => {
              const selectedNames = accounts
                .filter((account) => value.includes(getId(account)))
                .map(getName)
                .join(", ");

              return (
                <Popover open={accountsOpen} onOpenChange={setAccountsOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between font-normal"
                    >
                      <span className="truncate">
                        {selectedNames || t("Select financial accounts...")}
                      </span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    className="w-[var(--radix-popover-trigger-width)] p-0"
                    align="start"
                  >
                    <Command>
                      <CommandInput placeholder={t("Search financial accounts...")} />
                      <CommandList>
                        <CommandEmpty>{t("No results found.")}</CommandEmpty>
                        <CommandGroup>
                          {accounts.map((account) => {
                            const accountId = getId(account);
                            const selected = value.includes(accountId);
                            return (
                              <CommandItem
                                key={accountId}
                                value={`${getName(account)} ${accountId}`}
                                onSelect={() =>
                                  onChange(
                                    selected
                                      ? value.filter((item) => item !== accountId)
                                      : [...value, accountId]
                                  )
                                }
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selected ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {getName(account)}
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              );
            }}
          />
          {errors.financialAccountIds && (
            <p className="text-xs text-destructive">
              {errors.financialAccountIds.message}
            </p>
          )}
          {accountsQuery.isLoading && <LoadingSpinner />}
          {accountsQuery.isError && (
            <p className="text-xs text-destructive">
              {t("Failed to load financial accounts")}
            </p>
          )}
        </div>
      )}
    </AddPage>
  );
}