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
import { useDelete } from "@/hooks/useDelete";
import { useI18n } from "@/i18n/I18nProvider";

const DeleteDialog = ({
  isOpen,
  onClose,
  apiUrl,
  onSuccessKey,
  id,
  bulkIds,
  supportsDeleteChildren = false,
  deleteChildren = false,
  onDeleteChildrenChange,
  onSuccess,
  title = "Are you sure?",
  description = "This action cannot be undone. This will permanently delete the selected item.",
}) => {
  const { t } = useI18n();
  const deleteMutation = useDelete({
    url: apiUrl,
    invalidateKeys: onSuccessKey
      ? Array.isArray(onSuccessKey)
        ? onSuccessKey
        : [onSuccessKey]
      : [],
    onSuccess: () => {
      onClose?.();
      onSuccess?.();
    },
  });

  const handleConfirm = () => {
    const actualId = id === "single" || id === null ? undefined : id;
    if (bulkIds) {
      deleteMutation.mutate({
        data: {
          ids: bulkIds,
          ...(supportsDeleteChildren && deleteChildren
            ? { delete_children: true }
            : {}),
        },
      });
      return;
    }
    deleteMutation.mutate(
      supportsDeleteChildren && deleteChildren
        ? { id: actualId, data: { delete_children: true } }
        : actualId
    );
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(title)}</AlertDialogTitle>
          <AlertDialogDescription>{t(description)}</AlertDialogDescription>
          {supportsDeleteChildren && (
            <label className="flex items-start gap-2 rounded-md border p-3 text-sm">
              <input
                type="checkbox"
                checked={deleteChildren}
                onChange={(event) =>
                  onDeleteChildrenChange?.(event.target.checked)
                }
                className="mt-0.5 h-4 w-4 accent-primary"
              />
              <span>
                <span className="block font-medium">
                  {t("Also delete child records and their files")}
                </span>
                <span className="text-xs text-muted-foreground">
                  {t("This permanently deletes all dependent records and uploaded files.")}
                </span>
              </span>
            </label>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteMutation.isPending}>
            {t("Cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleConfirm();
            }}
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? t("Deleting...") : t("Delete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteDialog;
