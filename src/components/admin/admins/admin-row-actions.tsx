"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  deleteAdminAction,
  updateAdminAction,
} from "@/features/admin/manage-admin-actions";

type Role = "OWNER" | "ADMIN" | "EDITOR";
type Status = "ACTIVE" | "DISABLED";

const roleLabels: Record<Role, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  EDITOR: "Editor",
};

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

type AdminRowActionsProps = {
  id: number;
  name: string;
  email: string;
  role: Role;
  status: Status;
  /** The roles the signed-in admin may give. */
  roles: Role[];
  isSelf: boolean;
};

export function AdminRowActions({
  id,
  name,
  email,
  role,
  status,
  roles,
  isSelf,
}: AdminRowActionsProps) {
  const router = useRouter();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [values, setValues] = useState({ name, role, status });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  function handleEditOpenChange(open: boolean) {
    setIsEditOpen(open);

    if (open) {
      setValues({ name, role, status });
      setErrors({});
    }
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = await updateAdminAction({ id, ...values });

      if (result.ok) {
        setIsEditOpen(false);
        toast.success("Admin updated");
        router.refresh();
        return;
      }

      setErrors(result.fieldErrors ?? {});
      toast.error(result.error);
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteAdminAction(id);

      if (result.ok) {
        setIsDeleteOpen(false);
        toast.success("Admin deleted");
        router.refresh();
      } else {
        setIsDeleteOpen(false);
        toast.error(result.error);
      }
    });
  }

  const editRoles = roles.includes(role) ? roles : [...roles, role];

  return (
    <div className="flex flex-wrap gap-2">
      <Dialog open={isEditOpen} onOpenChange={handleEditOpenChange}>
        <DialogTrigger render={<Button type="button" variant="outline" />}>
          <Pencil aria-hidden="true" />
          Edit<span className="sr-only"> {name}</span>
        </DialogTrigger>
        <DialogContent>
          <form onSubmit={handleSave} noValidate className="space-y-4">
            <DialogHeader>
              <DialogTitle>Edit admin</DialogTitle>
              <DialogDescription className="break-all">
                {email}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <Label htmlFor={`admin-name-${id}`}>Name</Label>
              <Input
                id={`admin-name-${id}`}
                value={values.name}
                maxLength={100}
                aria-invalid={errors.name ? true : undefined}
                onChange={(event) =>
                  setValues((v) => ({ ...v, name: event.target.value }))
                }
              />
              {errors.name ? (
                <p role="alert" className="text-sm text-destructive">
                  {errors.name}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor={`admin-role-${id}`}>Role</Label>
              <select
                id={`admin-role-${id}`}
                className={selectClass}
                value={values.role}
                disabled={isSelf}
                onChange={(event) =>
                  setValues((v) => ({ ...v, role: event.target.value as Role }))
                }
              >
                {editRoles.map((item) => (
                  <option key={item} value={item}>
                    {roleLabels[item]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor={`admin-status-${id}`}>Status</Label>
              <select
                id={`admin-status-${id}`}
                className={selectClass}
                value={values.status}
                disabled={isSelf}
                onChange={(event) =>
                  setValues((v) => ({
                    ...v,
                    status: event.target.value as Status,
                  }))
                }
              >
                <option value="ACTIVE">Active</option>
                <option value="DISABLED">Disabled</option>
              </select>
              {isSelf ? (
                <p className="text-sm text-muted-foreground">
                  You cannot change your own role or status.
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  A disabled admin is signed out and cannot sign in.
                </p>
              )}
            </div>

            <DialogFooter>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving..." : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {isSelf ? null : (
        <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <AlertDialogTrigger
            render={<Button type="button" variant="destructive" />}
          >
            <Trash2 aria-hidden="true" />
            Delete<span className="sr-only"> {name}</span>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this admin?</AlertDialogTitle>
              <AlertDialogDescription>
                {name} ({email}) will lose access and the account is removed.
                This cannot be undone. To keep the account but stop them signing
                in, disable it instead.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                disabled={isPending}
              >
                {isPending ? "Deleting..." : "Delete admin"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
