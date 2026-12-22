import { useState } from "react";
import GenericDataTable from "@/components/GenericDataTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

export default function ThemeSections() {
  const { language, t } = useI18n();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const { data, isLoading, isError, refetch } = useGet({
    key: ["sections", language, name, pagination.pageIndex, pagination.pageSize],
    url: "/sub_admin/sections",
    params: {
      lang: language,
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      ...(name ? { name } : {}),
    },
  });

  const sections = data?.data?.sections || [];
  const totalPages = data?.data?.pagination?.totalPages || 1;
  const columns = [
    { accessorKey: "name", header: "Section" },
    { accessorKey: "theme_name", header: "Theme" },
    { accessorKey: "theme_id", header: "Theme ID" },
    { accessorKey: "status", header: "Active" },
  ];

  if (isError) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-destructive">{t("Could not load sections.")}</p>
          <Button type="button" variant="outline" onClick={() => refetch()}>
            {t("Try again")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setPagination((current) => ({ ...current, pageIndex: 0 }));
          setName(search.trim());
        }}
      >
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("Filter sections by name")}
          className="max-w-sm"
        />
        <Button type="submit">{t("Apply")}</Button>
      </form>
      <GenericDataTable
        title="Sections"
        columns={columns}
        data={sections}
        isLoading={isLoading}
        actions={false}
        pagination={pagination}
        setPagination={setPagination}
        pageCount={totalPages}
        hideSearch
      />
    </div>
  );
}
