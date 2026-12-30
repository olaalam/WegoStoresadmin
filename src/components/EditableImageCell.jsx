import { useState } from "react";
import { Pencil, Loader2, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMutation } from "@/hooks/useMutation";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/I18nProvider";

/**
 * Displays an image thumbnail in a table cell. Clicking it opens a dialog
 * to select a new image file and update only that image field via PUT.
 */
export default function EditableImageCell({
  src,
  alt = "Image",
  editUrl,
  fieldName = "image",
  queryKey,
  className,
  fallbackText,
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(src || "");

  const mutation = useMutation({
    url: editUrl,
    method: "PUT",
    invalidateKeys: Array.isArray(queryKey) ? queryKey : [queryKey],
    successMessage: "Image updated successfully",
    onSuccess: () => {
      setSelectedFile(null);
      setOpen(false);
    },
  });

  const handleOpen = () => {
    setSelectedFile(null);
    setPreviewUrl(src || "");
    setOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error(t("Please select an image file"));
      return;
    }
    const fd = new FormData();
    fd.append(fieldName, selectedFile);
    mutation.mutate(fd);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        title={t("Click to edit image")}
        className="group relative inline-flex items-center justify-center cursor-pointer"
      >
        {src ? (
          <img
            src={src}
            alt={alt}
            className={cn(
              "h-9 w-9 rounded-lg object-cover border transition-opacity group-hover:opacity-75",
              className
            )}
          />
        ) : (
          <div
            className={cn(
              "h-9 w-9 rounded-lg bg-muted border flex items-center justify-center text-xs font-semibold text-muted-foreground group-hover:bg-accent",
              className
            )}
          >
            {fallbackText || <ImageIcon className="h-4 w-4" />}
          </div>
        )}
        <span className="absolute -bottom-1 -end-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground shadow opacity-0 group-hover:opacity-100 transition-opacity">
          <Pencil className="h-2.5 w-2.5" />
        </span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("Update Image")}</DialogTitle>
            <DialogDescription>
              {t("Choose a new image file to update only this image.")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="inline-image-file">{t("Image File")}</Label>
              <Input
                id="inline-image-file"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
              />
            </div>

            {previewUrl && (
              <div className="flex justify-center">
                <img
                  src={previewUrl}
                  alt={t("Preview")}
                  className="h-28 w-28 rounded-xl object-cover border bg-muted"
                />
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                {t("Cancel")}
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending && (
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                )}
                {t("Save Image")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
