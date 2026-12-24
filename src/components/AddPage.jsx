import { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Controller, useForm } from "react-hook-form";
import { useMutation } from "@/hooks/useMutation";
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
import { Loader2, Save, Check, ChevronsUpDown } from "lucide-react";
import { Switch } from "@/components/ui/switch";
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
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/I18nProvider";

function ComboboxField({
  fieldItem,
  value,
  onChange,
  hasError,
  isOpen,
  onOpenChange,
}) {
  const { t } = useI18n();
  const [searchVal, setSearchVal] = useState("");
  const stringVal = value != null ? String(value) : "";

  const filteredOptions = searchVal.trim()
    ? fieldItem.options?.filter((o) =>
        o.label.toLowerCase().includes(searchVal.toLowerCase())
      )
    : fieldItem.options;

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        onOpenChange(open);
        if (!open) setSearchVal("");
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          className={cn(
            "w-full justify-between font-normal text-left h-10 bg-background",
            hasError && "border-destructive text-destructive"
          )}
        >
          {stringVal
            ? fieldItem.options?.find(
                (option) => String(option.value) === stringVal
              )?.label
            : t("Select {label}...", { label: t(fieldItem.label) })}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] p-0"
        align="start"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={t("Search {label}...", { label: t(fieldItem.label) })}
            value={searchVal}
            onValueChange={setSearchVal}
          />
          <CommandList>
            <CommandEmpty>{t("No results found.")}</CommandEmpty>
            <CommandGroup>
              {filteredOptions?.map((option) => (
                <CommandItem
                  key={option.value}
                  value={String(option.value)}
                  onSelect={() => {
                    const selectedValue = String(option.value);
                    onChange(selectedValue);
                    fieldItem.onChange?.(selectedValue);
                    onOpenChange(false);
                    setSearchVal("");
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      stringVal === String(option.value)
                        ? "opacity-100"
                        : "opacity-0"
                    )}
                  />
                  {t(option.label)}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

const AddPage = ({
  title,
  apiUrl,
  queryKey,
  method,
  fields = [],
  initialData,
  onSuccessAction,
  children,
  transformPayload,
  bypassIdInEdit = false,
}) => {
  const { t } = useI18n();
  const isEdit =
    method?.toUpperCase() === "PUT" ||
    method?.toUpperCase() === "PATCH" ||
    !!(initialData?.id || initialData?._id);
  const navigate = useNavigate();
  const location = useLocation();
  const formMethods = useForm({
    defaultValues: initialData || {},
  });
  const {
    control,
    handleSubmit,
    register,
    reset,
    watch,
    formState: { errors },
  } = formMethods;

  const invalidateKeys = queryKey
    ? Array.isArray(queryKey)
      ? queryKey
      : [queryKey]
    : [];

  const postMutation = useMutation({
    url: apiUrl,
    method: "post",
    invalidateKeys,
    successMessage: "Saved successfully",
  });

  const updateMutation = useMutation({
    url: (vars) => (bypassIdInEdit ? apiUrl : `${apiUrl}/${vars.id}`),
    method: method?.toLowerCase() === "patch" ? "patch" : "put",
    invalidateKeys,
    successMessage: "Updated successfully",
  });

  const [openCombobox, setOpenCombobox] = useState({});

  const handleCancel = () => {
    const editMatch = location.pathname.match(/^(\/.*?)\/edit\/([^/]+)$/);
    if (editMatch) {
      navigate(editMatch[1], {
        state: {
          highlightedId: initialData?.id || initialData?._id || editMatch[2],
          pageIndex: location.state?.fromPage,
        },
      });
      return;
    }

    const addMatch = location.pathname.match(/^(\/.*?)\/add$/);
    if (addMatch) {
      navigate(addMatch[1], {
        state: { pageIndex: location.state?.fromPage },
      });
      return;
    }

    if (window.history.length <= 2) {
      navigate("/");
    } else {
      navigate(-1);
    }
  };

  const fieldsRef = useRef(fields);
  useEffect(() => {
    fieldsRef.current = fields;
  }, [fields]);

  const initialDataString = JSON.stringify(initialData);

  useEffect(() => {
    if (initialData) {
      const formattedData = { ...initialData };
      fieldsRef.current.forEach((field) => {
        if (field.type === "date" && initialData[field.name]) {
          try {
            formattedData[field.name] = new Date(initialData[field.name])
              .toISOString()
              .split("T")[0];
          } catch (e) {
            console.error("Error formatting date:", e);
          }
        }
      });
      reset(formattedData, { keepDirtyValues: true });
    }
  }, [initialDataString, reset, initialData]);

  const buildFormData = (obj) => {
    const fd = new FormData();
    Object.entries(obj).forEach(([key, val]) => {
      if (val === undefined || val === null || val === "") return;
      if (val instanceof File) {
        fd.append(key, val);
      } else if (typeof val === "object") {
        fd.append(key, JSON.stringify(val));
      } else {
        fd.append(key, String(val));
      }
    });
    return fd;
  };

  const onSubmit = (data) => {
    const rawPayload = transformPayload ? transformPayload(data) : data;
    const hasFile = Object.values(rawPayload || {}).some(
      (v) => v instanceof File
    );
    const payloadToSend = hasFile ? buildFormData(rawPayload) : rawPayload;

    if (isEdit && method?.toUpperCase() === "POST") {
      postMutation.mutate(payloadToSend, {
        onSuccess: (res) => onSuccessAction?.(res),
      });
    } else if (isEdit) {
      const itemId =
        initialData?.id || initialData?._id || data?.id || data?._id;
      updateMutation.mutate(
        {
          id: itemId,
          data: payloadToSend,
        },
        {
          onSuccess: (res) => onSuccessAction?.(res),
        }
      );
    } else {
      postMutation.mutate(payloadToSend, {
        onSuccess: (res) => onSuccessAction?.(res),
      });
    }
  };

  const isLoading = postMutation.isPending || updateMutation.isPending;

  return (
    <Card className=" max-w-full rounded-2xl border-border/70 shadow-lg shadow-slate-200/40 dark:shadow-none overflow-hidden">
      <CardHeader className="space-y-1 border-b border-border/50 bg-gradient-to-r from-slate-50 to-white dark:from-slate-900/60 dark:to-zinc-900/40">
        <CardTitle className="text-2xl font-bold tracking-tight capitalize">
          {isEdit
            ? t("Edit {title}", { title: t(title) })
            : t("Add {title}", { title: t(title) })}
        </CardTitle>
        <CardDescription>
          {t("Fill in the required details below.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {fields.map((fieldItem) => {
              const isRequired =
                fieldItem.required ||
                fieldItem.requiredWhen?.(watch(), isEdit);

              return (
              <div
                key={fieldItem.name}
                className={cn(
                  "space-y-2",
                  fieldItem.fullWidth && "md:col-span-2"
                )}
              >
                <Label htmlFor={fieldItem.name}>
                  {t(fieldItem.label)}{" "}
                  {isRequired && (
                    <span className="text-destructive">*</span>
                  )}
                </Label>

                {fieldItem.type === "select" ||
                fieldItem.type === "combobox" ? (
                  <Controller
                    name={fieldItem.name}
                    control={control}
                    defaultValue={initialData?.[fieldItem.name] ?? ""}
                    rules={{ required: isRequired }}
                    render={({ field: { onChange, value } }) => (
                      <ComboboxField
                        fieldItem={fieldItem}
                        value={value}
                        onChange={onChange}
                        hasError={!!errors[fieldItem.name]}
                        isOpen={openCombobox[fieldItem.name] || false}
                        onOpenChange={(isOpen) =>
                          setOpenCombobox((prev) => ({
                            ...prev,
                            [fieldItem.name]: isOpen,
                          }))
                        }
                      />
                    )}
                  />
                ) : fieldItem.type === "file" ? (
                  <Controller
                    name={fieldItem.name}
                    control={control}
                    rules={{ required: isEdit ? false : isRequired }}
                    render={({ field: { onChange: formOnChange, value } }) => {
                      const previewUrl =
                        value instanceof File
                          ? URL.createObjectURL(value)
                          : typeof value === "string"
                            ? value
                            : null;

                      return (
                        <div className="space-y-3">
                          <Input
                            type="file"
                            accept={fieldItem.accept || "image/*"}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                formOnChange(file);
                                fieldItem.onChange?.(file);
                              }
                            }}
                            className={
                              errors[fieldItem.name] ? "border-destructive" : ""
                            }
                          />
                          {previewUrl && !previewUrl.endsWith(".pdf") && (
                            <div className="relative w-28 h-28 border rounded-lg overflow-hidden bg-muted">
                              <img
                                src={previewUrl}
                                alt="Preview"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                ) : fieldItem.type === "multi-select" ? (
                  <Controller
                    name={fieldItem.name}
                    control={control}
                    defaultValue={initialData?.[fieldItem.name] ?? []}
                    render={({ field: { onChange, value = [] } }) => (
                      <div className="max-h-52 space-y-2 overflow-y-auto rounded-md border border-input bg-background p-3">
                        {fieldItem.options?.map((option) => {
                          const optionValue = String(option.value);
                          const selected = value
                            .map((item) => String(item))
                            .includes(optionValue);
                          return (
                            <label
                              key={optionValue}
                              htmlFor={`${fieldItem.name}-${optionValue}`}
                              className="flex cursor-pointer items-center gap-2 text-sm"
                            >
                              <input
                                id={`${fieldItem.name}-${optionValue}`}
                                type="checkbox"
                                checked={selected}
                                onChange={(e) => {
                                  const nextValue = e.target.checked
                                    ? [...value, option.value]
                                    : value.filter(
                                        (item) =>
                                          String(item) !== optionValue
                                      );
                                  onChange(nextValue);
                                }}
                                className="h-4 w-4 rounded border-input"
                              />
                              <span>{t(option.label)}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  />
                ) : fieldItem.type === "switch" ? (
                  <div className="pt-1">
                    <Controller
                      name={fieldItem.name}
                      control={control}
                      defaultValue={initialData?.[fieldItem.name] ?? true}
                      render={({ field: { onChange: formOnChange, value } }) => (
                        <Switch
                          checked={!!value}
                          onCheckedChange={(checked) => {
                            formOnChange(checked);
                            fieldItem.onChange?.(checked);
                          }}
                        />
                      )}
                    />
                  </div>
                ) : fieldItem.type === "textarea" ? (
                  <textarea
                    id={fieldItem.name}
                    rows={3}
                    placeholder={t(fieldItem.placeholder || "")}
                    {...register(fieldItem.name, {
                      required: isRequired,
                    })}
                    className={cn(
                      "w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                      errors[fieldItem.name] && "border-destructive"
                    )}
                  />
                ) : (
                  <Input
                    id={fieldItem.name}
                    type={fieldItem.type || "text"}
                    placeholder={fieldItem.placeholder}
                    step={fieldItem.type === "number" ? "any" : undefined}
                    {...register(fieldItem.name, {
                      required: isRequired,
                      valueAsNumber: fieldItem.type === "number",
                      onChange: (e) => fieldItem.onChange?.(e.target.value),
                    })}
                    className={
                      errors[fieldItem.name] ? "border-destructive" : ""
                    }
                  />
                )}

                {errors[fieldItem.name] && (
                  <p className="text-destructive text-xs">
                    {t("This field is required")}
                  </p>
                )}
              </div>
              );
            })}
            {children && (
              <div className="col-span-full">
                {typeof children === "function"
                  ? children(formMethods)
                  : children}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-4 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              className="w-full md:w-32"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full md:w-36 rounded-xl bg-gradient-to-r from-slate-950 via-zinc-900 to-slate-800 text-white shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {isEdit ? "Update" : "Save"}
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default AddPage;
