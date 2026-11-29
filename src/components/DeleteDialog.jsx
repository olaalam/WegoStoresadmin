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

const DeleteDialog = ({
  isOpen,
  onClose,
  apiUrl,
  onSuccessKey,
  id,
  title = "Are you sure?",
  description = "This action cannot be undone. This will permanently delete the selected item.",
}) => {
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
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteMutation.isPending}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleConfirm();
            }}
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteDialog;
