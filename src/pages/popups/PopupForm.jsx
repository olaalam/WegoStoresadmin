import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Save, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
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
import { useGet } from "@/hooks/useGet";
import { useMutation } from "@/hooks/useMutation";

export default function PopupForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["popup", id],
    url: `/sub_admin/popups/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const raw = initialFromState || data?.data?.popup;

  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [descAr, setDescAr] = useState("");
  const [descEn, setDescEn] = useState("");
  const [link, setLink] = useState("");
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);

  useEffect(() => {
    if (raw) {
      setNameAr(raw.names?.ar || raw.name || "");
      setNameEn(raw.names?.en || "");
      setDescAr(raw.descriptions?.ar || raw.description || "");
      setDescEn(raw.descriptions?.en || "");
      setLink(raw.link || "");
      setExistingImages(Array.isArray(raw.image) ? raw.image : []);
    }
  }, [raw]);

  const mutation = useMutation({
    url: id ? `/sub_admin/popups/${id}` : "/sub_admin/popups",
    method: id ? "PUT" : "POST",
    invalidateKeys: ["popups", ["popup", id]],
    successMessage: id
      ? "Popup updated successfully"
      : "Popup created successfully",
    onSuccess: () => navigate("/popups"),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!nameAr.trim()) {
      toast.error("Arabic popup name is required");
      return;
    }
    if (existingImages.length === 0 && newFiles.length === 0) {
      toast.error("At least one popup image file is required");
      return;
    }

    const nameObj = { ar: nameAr.trim() };
    if (nameEn.trim()) nameObj.en = nameEn.trim();

    const descObj = {};
    if (descAr.trim()) descObj.ar = descAr.trim();
    if (descEn.trim()) descObj.en = descEn.trim();

    if (newFiles.length > 0) {
      const fd = new FormData();
      fd.append("name", JSON.stringify(nameObj));
      if (Object.keys(descObj).length > 0) {
        fd.append("description", JSON.stringify(descObj));
      }
      if (link.trim()) fd.append("link", link.trim());
      newFiles.forEach((file) => fd.append("image", file));
      mutation.mutate(fd);
      return;
    }

    mutation.mutate({
      name: nameObj,
      image: existingImages,
      link: link.trim() || null,
      description: Object.keys(descObj).length > 0 ? descObj : null,
    });
  };

  return (
    <Card className="mx-auto max-w-4xl rounded-2xl border-border/70 shadow-lg">
      <CardHeader className="border-b border-border/50">
        <CardTitle className="text-2xl font-bold">
          {id ? "Edit Popup" : "Add Popup"}
        </CardTitle>
        <CardDescription>
          Configure popup banner images, text, and target link.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                Name (Arabic) <span className="text-destructive">*</span>
              </Label>
              <Input
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="عرض الجمعة"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Name (English)</Label>
              <Input
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="Friday Offer"
              />
            </div>
            <div className="space-y-2">
              <Label>Description (Arabic)</Label>
              <Input
                value={descAr}
                onChange={(e) => setDescAr(e.target.value)}
                placeholder="خصم 50%"
              />
            </div>
            <div className="space-y-2">
              <Label>Description (English)</Label>
              <Input
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                placeholder="50% Off"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Link</Label>
              <Input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://wegostores.com/offers"
              />
            </div>
          </div>

          <div className="space-y-3">
            <Label>
              Images (up to 10) {!id && <span className="text-destructive">*</span>}
            </Label>
            <Input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) =>
                setNewFiles(Array.from(e.target.files || []).slice(0, 10))
              }
            />
            {existingImages.length > 0 && newFiles.length === 0 && (
              <div className="flex flex-wrap gap-3 pt-2">
                {existingImages.map((url, idx) => (
                  <div key={idx} className="relative group">
                    <img
                      src={url}
                      alt={`Popup ${idx}`}
                      className="h-20 w-20 rounded-lg object-cover border"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setExistingImages((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-destructive text-white flex items-center justify-center shadow cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/popups")}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Popup
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
