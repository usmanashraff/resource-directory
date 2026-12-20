"use client";

import { useState, useTransition, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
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
import { inviteAdminAction } from "@/features/admin/invitation-actions";
import { InviteLinkDialog } from "./invite-link-dialog";

type Role = "OWNER" | "ADMIN" | "EDITOR";

const roleLabels: Record<Role, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  EDITOR: "Editor",
};

export function InviteAdminDialog({ roles }: { roles: Role[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>(roles.at(-1) ?? "EDITOR");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [link, setLink] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = await inviteAdminAction({ email, role });

      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        return;
      }

      setErrors({});
      setIsOpen(false);
      setEmail("");

      if (result.data.emailSent) {
        toast.success("Invitation sent");
      } else {
        setLink(result.data.link);
      }
    });
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger render={<Button type="button" />}>
          <UserPlus aria-hidden="true" />
          Invite admin
        </DialogTrigger>
        <DialogContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <DialogHeader>
              <DialogTitle>Invite an admin</DialogTitle>
              <DialogDescription>
                They get an email with a link to set their name and password.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <Label htmlFor="invite-email">Email</Label>
              <Input
                id="invite-email"
                type="email"
                autoComplete="off"
                value={email}
                maxLength={200}
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={
                  errors.email ? "invite-email-error" : undefined
                }
                onChange={(event) => setEmail(event.target.value)}
              />
              {errors.email ? (
                <p
                  id="invite-email-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="invite-role">Role</Label>
              <select
                id="invite-role"
                value={role}
                onChange={(event) => setRole(event.target.value as Role)}
                className="h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {roles.map((item) => (
                  <option key={item} value={item}>
                    {roleLabels[item]}
                  </option>
                ))}
              </select>
              {errors.role ? (
                <p role="alert" className="text-sm text-destructive">
                  {errors.role}
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Sending..." : "Send invitation"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <InviteLinkDialog link={link} onClose={() => setLink(null)} />
    </>
  );
}
