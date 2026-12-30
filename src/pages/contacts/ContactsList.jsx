import { useState } from "react";
import { useMutation as useTanstackMutation, useQueryClient } from "@tanstack/react-query";
import { Contact, Eye, Loader2, Mail, MessageSquareText, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useGet } from "@/hooks/useGet";
import api, { extractApiError } from "@/lib/axios";
import { useI18n } from "@/i18n/I18nProvider";

const ENDPOINT = "/sub_admin/contacts";

function formatDate(value, language) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(language === "ar" ? "ar" : "en");
}

export default function ContactsList() {
  const { language, t } = useI18n();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteTargets, setDeleteTargets] = useState(null);
  const [contactId, setContactId] = useState(null);

  const { data, isLoading, isError, error, refetch } = useGet({
    key: ["contacts", page],
    url: ENDPOINT,
    params: { page, limit: 10 },
  });
  const {
    data: contactData,
    isLoading: isContactLoading,
    isError: isContactError,
    error: contactError,
    refetch: refetchContact,
  } = useGet({
    key: ["contacts", "detail", contactId],
    url: contactId ? `${ENDPOINT}/${contactId}` : "",
    enabled: Boolean(contactId),
  });

  const deleteMutation = useTanstackMutation({
    mutationFn: async ({ ids, bulk }) => {
      const response =
        bulk || ids.length !== 1
          ? await api.delete(ENDPOINT, { data: { ids } })
          : await api.delete(`${ENDPOINT}/${ids[0]}`);
      return response.data;
    },
    onSuccess: (response, variables) => {
      toast.success(
        response?.data?.message ||
          t("{count} contact(s) deleted successfully", {
            count: variables.ids.length,
          })
      );
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      setSelectedIds((current) =>
        current.filter((id) => !variables.ids.includes(id))
      );
      if (variables.ids.includes(contactId)) setContactId(null);
      setDeleteTargets(null);
    },
    onError: (deleteError) => {
      toast.error(t(extractApiError(deleteError, "Failed to delete contacts")));
    },
  });

  const contacts = data?.data?.contacts || [];
  const pagination = data?.data?.pagination || {};
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
  const allPageSelected =
    contacts.length > 0 && contacts.every((contact) => selectedIds.includes(contact.id));
  const selectedContact = contactData?.data?.contact;

  const toggleContact = (id, checked) => {
    setSelectedIds((current) =>
      checked
        ? [...new Set([...current, id])]
        : current.filter((selectedId) => selectedId !== id)
    );
  };

  const toggleCurrentPage = (checked) => {
    const pageIds = contacts.map((contact) => contact.id);
    setSelectedIds((current) =>
      checked
        ? [...new Set([...current, ...pageIds])]
        : current.filter((id) => !pageIds.includes(id))
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <Contact className="h-5 w-5 text-primary" />
          <div>
            <h1 className="text-gradient text-xl font-bold">{t("Contacts")}</h1>
            <p className="text-sm text-muted-foreground">
              {t("Review and manage customer contact messages.")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {pagination.total !== undefined && (
            <span className="text-sm text-muted-foreground">
              {t("{count} messages", { count: pagination.total })}
            </span>
          )}
          {selectedIds.length > 0 && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() =>
                setDeleteTargets({ ids: selectedIds, bulk: true })
              }
            >
              <Trash2 className="me-2 h-4 w-4" />
              {t("Delete selected ({count})", {
                count: selectedIds.length,
              })}
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
        {isError ? (
          <div className="space-y-3 p-8 text-center">
            <p role="alert" className="text-sm text-destructive">
              {t("Could not load contacts: {error}", {
                error: extractApiError(error),
              })}
            </p>
            <Button variant="outline" onClick={() => refetch()}>
              {t("Try again")}
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-start text-xs uppercase text-muted-foreground">
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={t("Select all contacts on this page")}
                      checked={allPageSelected}
                      onChange={(event) => toggleCurrentPage(event.target.checked)}
                    />
                  </th>
                  <th className="px-4 py-3">{t("Name")}</th>
                  <th className="px-4 py-3">{t("Contact")}</th>
                  <th className="px-4 py-3">{t("Subject")}</th>
                  <th className="px-4 py-3">{t("Received")}</th>
                  <th className="px-4 py-3 text-end">{t("Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                      <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                    </td>
                  </tr>
                ) : contacts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                      {t("No contact messages found.")}
                    </td>
                  </tr>
                ) : (
                  contacts.map((contact) => (
                    <tr key={contact.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={t("Select message from {name}", {
                            name: `${contact.f_name} ${contact.l_name}`.trim(),
                          })}
                          checked={selectedIds.includes(contact.id)}
                          onChange={(event) =>
                            toggleContact(contact.id, event.target.checked)
                          }
                        />
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {[contact.f_name, contact.l_name].filter(Boolean).join(" ") || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1 text-xs">
                          {contact.email && (
                            <div className="flex items-center gap-1.5">
                              <Mail className="h-3 w-3 text-muted-foreground" />
                              {contact.email}
                            </div>
                          )}
                          {contact.phone && (
                            <div className="flex items-center gap-1.5 text-muted-foreground">
                              <Phone className="h-3 w-3" />
                              {contact.phone}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">{contact.title || "—"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                        {formatDate(contact.createdAt, language)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("View contact message")}
                            title={t("View message")}
                            onClick={() => setContactId(contact.id)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("Delete contact message")}
                            title={t("Delete message")}
                            onClick={() =>
                              setDeleteTargets({ ids: [contact.id], bulk: false })
                            }
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {!isError && (
          <div className="flex items-center justify-between border-t px-4 py-3 text-sm flex-wrap gap-2">
            <span className="text-muted-foreground">
              {t("Page {page} of {totalPages}", {
                page: pagination.page || page,
                totalPages,
              })}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || isLoading}
                onClick={() => {
                  setSelectedIds([]);
                  setPage((current) => Math.max(1, current - 1));
                }}
              >
                {t("Previous")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages || isLoading}
                onClick={() => {
                  setSelectedIds([]);
                  setPage((current) => Math.min(totalPages, current + 1));
                }}
              >
                {t("Next")}
              </Button>
            </div>
          </div>
        )}
      </div>

      <Dialog open={Boolean(contactId)} onOpenChange={(open) => !open && setContactId(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquareText className="h-5 w-5" />
              {t("Contact message")}
            </DialogTitle>
            <DialogDescription>
              {selectedContact?.title || t("Message details")}
            </DialogDescription>
          </DialogHeader>
          {isContactLoading ? (
            <Loader2 className="mx-auto h-6 w-6 animate-spin" />
          ) : isContactError ? (
            <div className="space-y-3">
              <p role="alert" className="text-sm text-destructive">
                {t("Could not load this message: {error}", {
                  error: extractApiError(contactError),
                })}
              </p>
              <Button variant="outline" size="sm" onClick={() => refetchContact()}>
                {t("Try again")}
              </Button>
            </div>
          ) : selectedContact ? (
            <div className="space-y-4">
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <p>
                  <span className="text-muted-foreground">{t("Name")}: </span>
                  {[selectedContact.f_name, selectedContact.l_name]
                    .filter(Boolean)
                    .join(" ") || "—"}
                </p>
                <p>
                  <span className="text-muted-foreground">{t("Received")}: </span>
                  {formatDate(selectedContact.createdAt, language)}
                </p>
                <p>
                  <span className="text-muted-foreground">{t("Email")}: </span>
                  {selectedContact.email || "—"}
                </p>
                <p>
                  <span className="text-muted-foreground">{t("Phone")}: </span>
                  {selectedContact.phone || "—"}
                </p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="whitespace-pre-wrap text-sm">
                  {selectedContact.message || t("No message content.")}
                </p>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTargets)}
        onOpenChange={(open) => !open && setDeleteTargets(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Delete contact message(s)?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("This permanently deletes {count} selected message(s). This action cannot be undone.", {
                count: deleteTargets?.ids.length || 0,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              {t("Cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleteTargets) deleteMutation.mutate(deleteTargets);
              }}
            >
              {deleteMutation.isPending ? t("Deleting...") : t("Delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
