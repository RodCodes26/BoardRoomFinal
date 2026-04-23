import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import {
  createEmptyPermissions,
  deleteCustomRole,
  PERMISSION_DEFINITIONS,
  upsertCustomRole,
} from '@/lib/roles';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';

const getEnabledPermissionLabels = (permissions) =>
  PERMISSION_DEFINITIONS.filter((permission) => permissions?.[permission.key]).map(
    (permission) => permission.label
  );

export default function RoleManagerDialog() {
  const { availableRoles } = useCurrentUser();
  const presetRoles = useMemo(
    () => availableRoles.filter((role) => role.type === 'preset'),
    [availableRoles]
  );
  const customRoles = useMemo(
    () => availableRoles.filter((role) => role.type === 'custom'),
    [availableRoles]
  );

  const [open, setOpen] = useState(false);
  const [editingRoleName, setEditingRoleName] = useState(null);
  const [roleName, setRoleName] = useState('');
  const [permissions, setPermissions] = useState(createEmptyPermissions);
  const [errorMessage, setErrorMessage] = useState('');

  const resetEditor = () => {
    setEditingRoleName(null);
    setRoleName('');
    setPermissions(createEmptyPermissions());
    setErrorMessage('');
  };

  const handleOpenChange = (nextOpen) => {
    setOpen(nextOpen);

    if (!nextOpen) {
      resetEditor();
    }
  };

  const handlePermissionChange = (permissionKey, checked) => {
    setPermissions((currentPermissions) => ({
      ...currentPermissions,
      [permissionKey]: Boolean(checked),
    }));
  };

  const startEditingRole = (role) => {
    setEditingRoleName(role.name);
    setRoleName(role.name);
    setPermissions({ ...createEmptyPermissions(), ...role.permissions });
    setErrorMessage('');
  };

  const handleDeleteRole = (roleNameToDelete) => {
    if (!window.confirm(`Delete the custom role "${roleNameToDelete}"?`)) {
      return;
    }

    deleteCustomRole(roleNameToDelete);

    if (editingRoleName === roleNameToDelete) {
      resetEditor();
    }
  };

  const handleSaveRole = (event) => {
    event.preventDefault();

    try {
      const savedRole = upsertCustomRole(
        {
          name: roleName,
          permissions,
        },
        editingRoleName
      );

      startEditingRole(savedRole);
    } catch (error) {
      setErrorMessage(error.message || 'Unable to save the custom role.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="border-gray-400">
          <Settings2 className="h-4 w-4" />
          Manage Roles
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[min(820px,calc(100%-2rem))] sm:max-w-none max-h-[78vh] overflow-hidden p-0">
        <div className="flex max-h-[78vh] flex-col">
          <div className="border-b border-gray-300 p-5">
            <DialogHeader>
              <DialogTitle>Custom Role Access</DialogTitle>
              <DialogDescription>
                Create roles with custom access. Roles save automatically to this browser and show up in the role switcher.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="flex-1 overflow-auto p-5">
            <div className="grid gap-6 lg:grid-cols-[1fr_1.35fr]">
              <section className="space-y-4 rounded-2xl border border-gray-300 bg-gray-50 p-5">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Preset Roles</h3>
                </div>

                <ScrollArea className="h-[260px] pr-3">
                  <div className="space-y-3">
                    {presetRoles.map((role) => (
                      <div
                        key={role.name}
                        className="rounded-xl border border-gray-300 bg-white p-3"
                      >
                        <p className="font-medium text-gray-900">{role.name}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {getEnabledPermissionLabels(role.permissions).map((label) => (
                            <span
                              key={label}
                              className="rounded-full bg-indigo-100 px-2 py-1 text-[11px] font-medium text-indigo-800"
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </section>

              <section className="space-y-5 rounded-2xl border border-gray-300 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">Custom Roles</h3>
                    <p className="text-xs text-gray-600">
                      Create and edit your own roles below.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-gray-400"
                    onClick={resetEditor}
                  >
                    <Plus className="h-4 w-4" />
                    New Role
                  </Button>
                </div>

                {customRoles.length > 0 && (
                  <div className="rounded-xl border border-gray-300 bg-gray-50 p-3">
                    <ScrollArea className="h-[150px] pr-3">
                      <div className="space-y-2">
                        {customRoles.map((role) => (
                          <div
                            key={role.name}
                            className="flex items-center justify-between gap-3 rounded-lg border border-gray-300 bg-white p-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-gray-900">{role.name}</p>
                              <p className="text-xs text-gray-500">
                                {getEnabledPermissionLabels(role.permissions).length} permissions enabled
                              </p>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => startEditingRole(role)}
                                title={`Edit ${role.name}`}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => handleDeleteRole(role.name)}
                                title={`Delete ${role.name}`}
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                )}

                <form onSubmit={handleSaveRole} className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="custom-role-name">Role name</Label>
                    <Input
                      id="custom-role-name"
                      value={roleName}
                      onChange={(event) => setRoleName(event.target.value)}
                      placeholder="Ex: Fundraising Chair"
                      className="border-gray-400"
                    />
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-gray-900">Permissions</h4>
                    <div className="rounded-xl border border-gray-300 bg-gray-50 p-3">
                      <ScrollArea className="h-[260px] pr-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          {PERMISSION_DEFINITIONS.map((permission) => (
                            <label
                              key={permission.key}
                              className="flex items-start gap-3 rounded-xl border border-gray-300 bg-white p-3"
                            >
                              <Checkbox
                                checked={permissions[permission.key]}
                                onCheckedChange={(checked) =>
                                  handlePermissionChange(permission.key, checked)
                                }
                                className="mt-0.5"
                              />
                              <div>
                                <p className="text-sm font-medium text-gray-900">{permission.label}</p>
                                <p className="mt-1 text-xs text-gray-600">{permission.description}</p>
                              </div>
                            </label>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  </div>

                  {errorMessage && (
                    <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
                      {errorMessage}
                    </div>
                  )}

                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="border-gray-400"
                      onClick={resetEditor}
                    >
                      Clear
                    </Button>
                    <Button
                      type="submit"
                      className="border border-indigo-900 bg-indigo-700 font-semibold text-white hover:bg-indigo-800"
                    >
                      {editingRoleName ? 'Save Changes' : 'Create Role'}
                    </Button>
                  </div>
                </form>
              </section>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
