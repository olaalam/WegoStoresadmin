import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Plus, Trash2, Save, Loader2 } from "lucide-react";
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

const AVAILABLE_ACTIONS = ["view", "create", "edit", "delete"];
const SUGGESTED_MODULES = [
  "admins",
  "roles",
  "staff",
  "languages",
  "customers",
  "addresses",
  "cities",
  "zones",
  "categories",
  "brands",
  "products",
  "attributes",
  "taxes",
  "discounts",
  "flash_discounts",
  "warranties",
  "popups",
  "payment_methods",
  "orders",
];

export default function RoleForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialFromState = location.state?.item;

  const { data } = useGet({
    key: ["role", id],
    url: `/sub_admin/roles/${id}`,
    enabled: Boolean(id) && !initialFromState,
  });

  const rawRole = initialFromState || data?.data?.role;

  const [name, setName] = useState("");
  const [permissions, setPermissions] = useState([
    { permission: "products", actions: ["view"] },
  ]);

  useEffect(() => {
    if (rawRole) {
      setName(rawRole.name || "");
      setPermissions(
        Array.isArray(rawRole.permissions) && rawRole.permissions.length > 0
          ? rawRole.permissions.map((p) => ({
              id: p.id,
              permission: p.permission,
              actions: Array.isArray(p.actions) ? p.actions : [],
            }))
          : []
      );
    }
  }, [rawRole]);

  const mutation = useMutation({
    url: id ? `/sub_admin/roles/${id}` : "/sub_admin/roles",
    method: id ? "PUT" : "POST",
    invalidateKeys: ["roles", ["role", id]],
    successMessage: id ? "Role updated successfully" : "Role created successfully",
    onSuccess: () => navigate("/roles"),
  });

  const addPermissionRow = () => {
    setPermissions((prev) => [...prev, { permission: "", actions: ["view"] }]);
  };

  const removePermissionRow = (index) => {
    setPermissions((prev) => prev.filter((_, i) => i !== index));
  };

  const updatePermissionName = (index, val) => {
    setPermissions((prev) =>
      prev.map((item, i) => (i === index ? { ...item, permission: val } : item))
    );
  };

  const toggleAction = (index, action) => {
    setPermissions((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const exists = item.actions.includes(action);
        const nextActions = exists
          ? item.actions.filter((a) => a !== action)
          : [...item.actions, action];
        return { ...item, actions: nextActions };
      })
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Role name is required");
      return;
    }

    const validPerms = permissions
      .filter((p) => p.permission.trim() && p.actions.length > 0)
      .map((p) => ({
        ...(p.id ? { id: p.id } : {}),
        permission: p.permission.trim(),
        actions: p.actions,
      }));

    mutation.mutate({
      name: name.trim(),
      permissions: validPerms,
    });
  };

  return (
    <Card className="mx-auto max-w-4xl rounded-2xl border-border/70 shadow-lg">
      <CardHeader className="border-b border-border/50">
        <CardTitle className="text-2xl font-bold">
          {id ? "Edit Role" : "Add Role"}
        </CardTitle>
        <CardDescription>
          Define role name and assign module permissions with allowed actions.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="role-name">
              Role Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="role-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Manager / Editor"
              required
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Permissions</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addPermissionRow}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Add Permission
              </Button>
            </div>

            <datalist id="permission-modules">
              {SUGGESTED_MODULES.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>

            <div className="space-y-3">
              {permissions.map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border bg-muted/20"
                >
                  <div className="flex-1">
                    <Input
                      list="permission-modules"
                      value={item.permission}
                      onChange={(e) => updatePermissionName(idx, e.target.value)}
                      placeholder="Module (e.g. products, orders)"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {AVAILABLE_ACTIONS.map((action) => {
                      const active = item.actions.includes(action);
                      return (
                        <button
                          key={action}
                          type="button"
                          onClick={() => toggleAction(idx, action)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer capitalize ${
                            active
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background text-muted-foreground hover:bg-accent"
                          }`}
                        >
                          {action}
                        </button>
                      );
                    })}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive shrink-0"
                    onClick={() => removePermissionRow(idx)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/roles")}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Role
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
