import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Save, Loader2, Search } from "lucide-react";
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
  const [searchQuery, setSearchQuery] = useState("");
  // خريطة: { [moduleName]: { id?: string, actions: string[] } }
  const [permissionsMap, setPermissionsMap] = useState({});

  useEffect(() => {
    if (rawRole) {
      setName(rawRole.name || "");
      const nextMap = {};
      if (Array.isArray(rawRole.permissions)) {
        rawRole.permissions.forEach((p) => {
          if (p?.permission) {
            nextMap[p.permission] = {
              ...(p.id ? { id: p.id } : {}),
              actions: Array.isArray(p.actions) ? p.actions : [],
            };
          }
        });
      }
      setPermissionsMap(nextMap);
    }
  }, [rawRole]);

  const mutation = useMutation({
    url: id ? `/sub_admin/roles/${id}` : "/sub_admin/roles",
    method: id ? "PUT" : "POST",
    invalidateKeys: ["roles", ["role", id]],
    successMessage: id
      ? "Role updated successfully"
      : "Role created successfully",
    onSuccess: () => navigate("/roles"),
  });

  const allModules = useMemo(() => {
    const extraModules = Object.keys(permissionsMap).filter(
      (m) => !SUGGESTED_MODULES.includes(m)
    );
    return [...SUGGESTED_MODULES, ...extraModules];
  }, [permissionsMap]);

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allModules;
    return allModules.filter((m) => m.toLowerCase().includes(q));
  }, [allModules, searchQuery]);

  const allSelected = useMemo(() => {
    if (filteredModules.length === 0) return false;
    return filteredModules.every(
      (mod) =>
        AVAILABLE_ACTIONS.every((act) =>
          (permissionsMap[mod]?.actions || []).includes(act)
        )
    );
  }, [filteredModules, permissionsMap]);

  const toggleSelectAll = () => {
    setPermissionsMap((prev) => {
      const next = { ...prev };
      if (allSelected) {
        filteredModules.forEach((mod) => {
          next[mod] = {
            ...(next[mod]?.id ? { id: next[mod].id } : {}),
            actions: [],
          };
        });
      } else {
        filteredModules.forEach((mod) => {
          next[mod] = {
            ...(next[mod]?.id ? { id: next[mod].id } : {}),
            actions: [...AVAILABLE_ACTIONS],
          };
        });
      }
      return next;
    });
  };

  const toggleModuleAll = (mod) => {
    setPermissionsMap((prev) => {
      const currentActions = prev[mod]?.actions || [];
      const isAllChecked = AVAILABLE_ACTIONS.every((a) =>
        currentActions.includes(a)
      );
      return {
        ...prev,
        [mod]: {
          ...(prev[mod]?.id ? { id: prev[mod].id } : {}),
          actions: isAllChecked ? [] : [...AVAILABLE_ACTIONS],
        },
      };
    });
  };

  const toggleAction = (mod, action) => {
    setPermissionsMap((prev) => {
      const currentActions = prev[mod]?.actions || [];
      const exists = currentActions.includes(action);
      const nextActions = exists
        ? currentActions.filter((a) => a !== action)
        : [...currentActions, action];
      return {
        ...prev,
        [mod]: {
          ...(prev[mod]?.id ? { id: prev[mod].id } : {}),
          actions: nextActions,
        },
      };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Role name is required");
      return;
    }

    const validPerms = Object.entries(permissionsMap)
      .filter(([, cfg]) => Array.isArray(cfg?.actions) && cfg.actions.length > 0)
      .map(([mod, cfg]) => ({
        ...(cfg.id ? { id: cfg.id } : {}),
        permission: mod.trim(),
        actions: cfg.actions,
      }));

    mutation.mutate({
      name: name.trim(),
      permissions: validPerms,
    });
  };

  return (
    <Card className="max-w-full rounded-2xl border-border/70 shadow-sm">
      <CardHeader className="border-b border-border/50 pb-4">
        <CardTitle className="text-2xl font-bold">
          {id ? "Edit Role" : "Add Role"}
        </CardTitle>
        <CardDescription>
          Please fill the following data, the marked fields are required.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Role Name */}
          <div className="space-y-2 max-w-md">
            <Label htmlFor="role-name">
              Role Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="role-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Store Manager"
              required
            />
          </div>

          {/* Search Modules */}
          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search modules..."
              className="pl-9"
            />
          </div>

          {/* Select All */}
          <div className="flex items-center gap-2.5 pt-1">
            <input
              id="select-all-modules"
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
              className="h-4 w-4 rounded border-input accent-primary cursor-pointer"
            />
            <label
              htmlFor="select-all-modules"
              className="text-sm font-semibold cursor-pointer select-none"
            >
              Select All
            </label>
          </div>

          {/* Modules Cards */}
          <div className="space-y-4">
            {filteredModules.map((mod) => {
              const currentActions = permissionsMap[mod]?.actions || [];
              const isModuleAllChecked = AVAILABLE_ACTIONS.every((a) =>
                currentActions.includes(a)
              );

              return (
                <div
                  key={mod}
                  className="rounded-xl border border-border/70 bg-background p-5 space-y-4"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      id={`mod-${mod}`}
                      type="checkbox"
                      checked={isModuleAllChecked}
                      onChange={() => toggleModuleAll(mod)}
                      className="h-4 w-4 rounded border-input accent-primary cursor-pointer"
                    />
                    <label
                      htmlFor={`mod-${mod}`}
                      className="text-sm font-semibold cursor-pointer select-none"
                    >
                      {mod}
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-3 pl-6 max-w-2xl">
                    {AVAILABLE_ACTIONS.map((action) => {
                      const checked = currentActions.includes(action);
                      return (
                        <div key={action} className="flex items-center gap-2.5">
                          <input
                            id={`perm-${mod}-${action}`}
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAction(mod, action)}
                            className="h-4 w-4 rounded border-input accent-primary cursor-pointer"
                          />
                          <label
                            htmlFor={`perm-${mod}-${action}`}
                            className="text-sm text-muted-foreground cursor-pointer select-none"
                          >
                            {action}
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {filteredModules.length === 0 && (
              <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                No matching modules found.
              </div>
            )}
          </div>

          {/* Bottom Actions */}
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
              Save
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
