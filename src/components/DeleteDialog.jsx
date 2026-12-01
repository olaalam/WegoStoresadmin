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
    },
  });

  const handleConfirm = () => {
    const actualId = id === "single" || id === null ? undefined : id;
    deleteMutation.mutate(actualId);
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(title)}</AlertDialogTitle>
          <AlertDialogDescription>{t(description)}</AlertDialogDescription>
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
