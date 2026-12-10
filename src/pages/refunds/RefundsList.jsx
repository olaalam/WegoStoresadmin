import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, Loader2, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";

const ALL = "__all__";

const STATUS_STYLES = {
  pending: "border-zinc-300 bg-zinc-100 text-zinc-700",
  approve: "border-zinc-700 bg-zinc-800 text-white",
  reject: "border-red-200 bg-red-50 text-red-700",
};

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function RefundsList() {
  const navigate = useNavigate();
  const { language } = useI18n();
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [status, setStatus] = useState(ALL);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [customerId, setCustomerId] = useState(ALL);
  const [orderId, setOrderId] = useState(ALL);

  const params = {
    page,
    limit,
    lang: language,
    ...(status !== ALL ? { status } : {}),
    ...(appliedSearch ? { search: appliedSearch } : {}),
    ...(dateFrom ? { date_from: dateFrom } : {}),
    ...(dateTo ? { date_to: dateTo } : {}),
    ...(customerId !== ALL ? { customer_id: customerId } : {}),
    ...(orderId !== ALL ? { order_id: orderId } : {}),
  };

  const refundsQuery = useGet({
    key: [
      "refunds",
      language,
      page,
      limit,
      status,
      appliedSearch,
      dateFrom,
      dateTo,
      customerId,
      orderId,
    ],
    url: "/sub_admin/refunds",
    params,
  });
  const countsQuery = useGet({
    key: ["refund-counts"],
    url: "/sub_admin/refunds/counts",
  });
  const listsQuery = useGet({
    key: ["refund-lists"],
    url: "/sub_admin/refunds/lists",
  });

  const refunds = refundsQuery.data?.data?.refunds ?? [];
  const pagination = refundsQuery.data?.data?.pagination ?? {};
  const counts = countsQuery.data?.data?.counts ?? {};
  const orders = listsQuery.data?.data?.orders ?? [];
  const customers = listsQuery.data?.data?.customers ?? [];
  const totalPages = pagination.totalPages ?? 1;

  const statusCards = useMemo(
    () => [
      { key: "pending", label: "Pending" },
      { key: "approve", label: "Approved" },
      { key: "reject", label: "Rejected" },
    ],
    []
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  };

  const resetFilters = () => {
    setStatus(ALL);
    setSearch("");
    setAppliedSearch("");
    setDateFrom("");
    setDateTo("");
    setCustomerId(ALL);
    setOrderId(ALL);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Refunds</h1>
        <p className="text-sm text-muted-foreground">
          Review customer refund requests and update their status.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {statusCards.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setStatus(item.key);
              setPage(1);
            }}
            className="rounded-xl border bg-card p-4 text-left shadow-sm transition hover:border-zinc-400"
          >
            <div className="text-sm text-muted-foreground">{item.label}</div>
            <div className="mt-1 text-2xl font-bold">
              {countsQuery.isLoading ? "—" : Number(counts[item.key]) || 0}
            </div>
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_170px_170px_170px_170px_170px_auto_auto]"
      >
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Customer, phone, or order number"
        />
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approve">Approved</SelectItem>
            <SelectItem value="reject">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={dateFrom}
          onChange={(event) => {
            setDateFrom(event.target.value);
            setPage(1);
          }}
          aria-label="Date from"
        />
        <Input
          type="date"
          value={dateTo}
          onChange={(event) => {
            setDateTo(event.target.value);
            setPage(1);
          }}
          aria-label="Date to"
        />
        <Select
          value={orderId}
          onValueChange={(value) => {
            setOrderId(value);
            setPage(1);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="All orders" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All orders</SelectItem>
            {orders.map((order) => (
              <SelectItem key={order.id} value={order.id}>
                {order.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={customerId}
          onValueChange={(value) => {
            setCustomerId(value);
            setPage(1);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="All customers" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All customers</SelectItem>
            {customers.map((customer) => (
              <SelectItem key={customer.id} value={customer.id}>
                {customer.name}
                {customer.phone ? ` · ${customer.phone}` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit">Apply</Button>
        <Button type="button" variant="ghost" onClick={resetFilters}>
          <RotateCcw className="mr-2 h-4 w-4" />
          Reset
        </Button>
      </form>

      <div className="overflow-hidden rounded-xl border bg-card">
        {refundsQuery.isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>
        ) : refundsQuery.isError ? (
          <div className="flex h-48 flex-col items-center justify-center gap-3">
            <p className="text-sm text-destructive">Could not load refunds.</p>
            <Button variant="outline" onClick={() => refundsQuery.refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {refunds.map((refund) => (
                <TableRow key={refund.id}>
                  <TableCell className="font-mono text-xs">
                    {refund.order_number || refund.order_id}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">
                      {refund.customer_name || "Guest"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {refund.customer_phone || "—"}
                    </div>
                  </TableCell>
                  <TableCell>{Number(refund.final_price || 0).toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={STATUS_STYLES[refund.status] ?? ""}
                    >
                      {refund.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(refund.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => navigate(`/refunds/${refund.id}`)}
                      aria-label={`View refund ${refund.order_number || refund.id}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {refunds.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-32 text-center text-muted-foreground"
                  >
                    No refunds found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Page {pagination.page ?? page} of {totalPages} (
            {pagination.total ?? refunds.length} total)
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
