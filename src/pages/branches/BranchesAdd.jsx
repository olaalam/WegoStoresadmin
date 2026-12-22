import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Controller } from "react-hook-form";
import { Check, ChevronsUpDown } from "lucide-react";
import AddPage from "@/components/AddPage";
import LoadingSpinner from "@/components/LoadingSpinner";
import MapComponent from "@/components/Maps/MapComponent";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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

// Change these if your endpoints are different
const BRANCHES_URL = "/sub_admin/branches";
const ACCOUNTS_URL = "/sub_admin/financial-accounts";

const toList = (res) => {
  if (Array.isArray(res)) return res;
  if (!res || typeof res !== "object") return [];

  const visited = new Set();
  const findAccounts = (value) => {
    if (!value || typeof value !== "object" || visited.has(value)) return null;
    visited.add(value);

    if (Array.isArray(value)) {
      const hasAccount = value.some(
        (item) =>
          item &&
          typeof item === "object" &&
          (item.id != null || item._id != null) &&
          (item.name != null ||
            item.account_name != null ||
            item.accountName != null ||
            item.title != null)
      );
      return hasAccount ? value : null;
    }

    for (const nested of Object.values(value)) {
      const accounts = findAccounts(nested);
      if (accounts) return accounts;
    }

    return null;
  };

  return findAccounts(res) ?? [];
};

const toRecord = (res) => {
  let node = res;
  while (node && !node.id && !node._id) node = node.branch ?? node.data;
  return node;
};

const getId = (value) => String(value?.id ?? value?._id ?? value);
const getName = (value) =>
  value?.name ??
  value?.account_name ??
  value?.accountName ??
  value?.title ??
  String(getId(value));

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

const isEmpty = (value) => String(value ?? "").trim() === "";

export default function BranchesAdd() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { t } = useI18n();
  const [locationOverride, setLocationOverride] = useState(null);
  const [accountsOpen, setAccountsOpen] = useState(false);

  const branchQuery = useGet({
    key: ["branches", id],
    url: `${BRANCHES_URL}/${id}`,
    enabled: isEdit,
  });
  const accountsQuery = useGet({ key: "financial-accounts", url: ACCOUNTS_URL });

  const accounts = toList(accountsQuery.data);
  const branch = isEdit ? toRecord(branchQuery.data) : null;
  const linked = branch?.financialAccountIds ?? branch?.financialAccounts;

  const initialData = useMemo(() => {
    if (!isEdit) {
      return { name: "", nameAr: "", status: "active", financialAccountIds: [], lat: "", lng: "" };
    }
    if (!branch) return null;
    return {
      id: branch.id || branch._id,
      name: branch.name ?? "",
      nameAr: branch.nameAr ?? "",
      status: branch.status ?? "active",
      financialAccountIds: (linked ?? []).map(getId),
      lat: branch.lat ?? "",
      lng: branch.lng ?? "",
    };
  }, [isEdit, branch, linked]);

  const initialLocation = useMemo(() => {
    const lat = Number(initialData?.lat);
    const lng = Number(initialData?.lng);
    return Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180
      ? { lat, lng }
      : null;
  }, [initialData]);

  const selectedLocation =
    locationOverride?.initialData === initialData
      ? locationOverride.location
      : initialLocation;
  const setSelectedLocation = (location) =>
    setLocationOverride({ initialData, location });

  // stock, showedStock and hideStock are read-only, so they are never sent
  const transformPayload = (data) => {
    const payload = {
      financialAccountIds: data.financialAccountIds ?? [],
    };
    const name = data.name.trim();
    if (!isEdit || name) payload.name = name;
    if (!isEdit || data.status) payload.status = data.status;
    const nameAr = String(data.nameAr ?? "").trim();
    if (!isEdit || nameAr) payload.nameAr = nameAr;
    // Don't wipe existing links if the branch response did not include them
    if (isEdit && !linked && payload.financialAccountIds.length === 0) {
      delete payload.financialAccountIds;
    }
    if (!isEmpty(data.lat) && !isEmpty(data.lng)) {
      payload.lat = Number(data.lat);
      payload.lng = Number(data.lng);
    }
    return payload;
  };

  if (isEdit && branchQuery.isLoading) return <LoadingSpinner />;
  if (isEdit && !initialData) {
    return <p className="text-center text-destructive py-10">{t("Failed to load branch")}</p>;
  }

  return (
    <AddPage
      title="Branch"
      apiUrl={BRANCHES_URL}
      queryKey="branches"
      method={isEdit ? "PUT" : "POST"}
      fields={fields}
      initialData={initialData}
      transformPayload={transformPayload}
      onSuccessAction={() => navigate("/branch")}
    >
      {(formMethods) => {
        const {
          control,
          register,
          getValues,
          formState: { errors },
        } = formMethods;

        const updateLocationState = (name, value) => {
          const lat = Number(name === "lat" ? value : getValues("lat"));
          const lng = Number(name === "lng" ? value : getValues("lng"));

          if (
            Number.isFinite(lat) &&
            Number.isFinite(lng) &&
            Math.abs(lat) <= 90 &&
            Math.abs(lng) <= 180
          ) {
            setSelectedLocation({ lat, lng });
          } else {
            setSelectedLocation(null);
          }
        };

        const coordinate = (name, label, otherName, limit) => (
          <div className="space-y-2">
            <Label htmlFor={name}>{t(label)}</Label>
            {(() => {
              const field = register(name, {
                validate: (value) => {
                  if (isEmpty(value)) {
                    return isEmpty(getValues(otherName)) || t("Enter both latitude and longitude");
                  }
                  return Math.abs(Number(value)) <= limit || t("Invalid coordinate");
                },
              });

              return (
                <Input
                  id={name}
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  {...field}
                  onChange={(event) => {
                    field.onChange(event);
                    updateLocationState(name, event.target.value);
                  }}
                />
              );
            })()}
            {errors[name] && (
              <p className="text-destructive text-xs">{errors[name].message}</p>
            )}
          </div>
        );

        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-[420px] overflow-hidden rounded-xl border md:col-span-2">
              <MapComponent
                selectedLocation={selectedLocation}
                setLocationState={setSelectedLocation}
                form={formMethods}
              />
            </div>

            {coordinate("lat", "Latitude", "lng", 90)}
            {coordinate("lng", "Longitude", "lat", 180)}

            <div className="space-y-2 md:col-span-2">
              <Label>{t("Financial Accounts")}</Label>
              <Controller
                name="financialAccountIds"
                control={control}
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
                                    value={`${account.name} ${accountId}`}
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
              {accountsQuery.isLoading && <LoadingSpinner />}
              {accountsQuery.isError && (
                <p className="text-destructive text-xs">{t("Failed to load financial accounts")}</p>
              )}
              {accountsQuery.isSuccess && accounts.length === 0 && (
                <p className="text-sm text-muted-foreground">{t("No results found.")}</p>
              )}
            </div>
          </div>
        );
      }}
    </AddPage>
  );
}