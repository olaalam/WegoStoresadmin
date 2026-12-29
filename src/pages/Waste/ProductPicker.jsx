import { useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import { PATHS, lineKey, serialText } from "@/pages/Transfer/transferUtils";

// Searches the source's stock and lists what can be added
export default function ProductPicker({ type, id, added, onAdd }) {
  const { t, isRTL } = useI18n();
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 400);
    return () => clearTimeout(timer);
  }, [input]);

  const { data, isLoading } = useGet({
    key: ["location-stock", type, id],
    url: `/sub_admin/${PATHS[type]}/${id}/stock`,
    params: { page: 1, limit: 20, ...(search && { search }) },
    enabled: Boolean(id),
  });

  const label = (item) => (isRTL && item?.nameAr) || item?.name;

  // One choice per variation, or the product itself when it has none
  const choices = (data?.data?.items ?? []).flatMap((product) => {
    const variations = product.productValues?.length
      ? product.productValues
      : [null];
    return variations.map((variation) => {
      const source = variation ?? product;
      return {
        productId: product.productId,
        productValueId: variation?.productValueId ?? null,
        name: product.name,
        variationName: (variation?.attributes ?? [])
          .map((a) => `${label(a)}: ${label(a.value)}`)
          .join(" / "),
        attributes: variation?.attributes ?? [],
        hasSerial: Boolean(product.hasSerial),
        available: Number(source.stock ?? 0),
        serialOptions: (source.serials ?? []).map(serialText),
      };
    });
  });

  if (!id) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("Select a source to see its products.")}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          // Enter must not submit the transfer
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          placeholder={t("Search by name, code or scan code")}
          className="ps-9"
        />
      </div>
      <div className="max-h-64 divide-y overflow-y-auto rounded-xl border">
        {choices.map((choice) => (
          <button
            key={lineKey(choice)}
            type="button"
            disabled={!choice.available || added.has(lineKey(choice))}
            onClick={() =>
              onAdd({
                ...choice,
                quantity: choice.hasSerial ? 0 : 1,
                serials: [],
              })
            }
            className="flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>
              <span className="font-semibold">{choice.name}</span>{" "}
              <span className="text-muted-foreground">
                {choice.variationName}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2 tabular-nums">
              {choice.available}
              <Plus className="h-4 w-4" />
            </span>
          </button>
        ))}
        {!choices.length && (
          <p className="p-4 text-center text-sm text-muted-foreground">
            {isLoading ? t("Loading...") : t("No products found.")}
          </p>
        )}
      </div>
    </div>
  );
}