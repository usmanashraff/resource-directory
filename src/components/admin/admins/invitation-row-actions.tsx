"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  resendInvitationAction,
  revokeInvitationAction,
} from "@/features/admin/invitation-actions";
import { InviteLinkDialog } from "./invite-link-dialog";

type InvitationRowActionsProps = { id: number; email: string };

export function InvitationRowActions({ id, email }: InvitationRowActionsProps) {
  const router = useRouter();
  const [link, setLink] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleResend() {
    startTransition(async () => {
      const result = await resendInvitationAction(id);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      if (result.data.emailSent) {
        toast.success("Invitation sent again");
      } else {
        setLink(result.data.link);
      }

      router.refresh();
    });
  }

  function handleRevoke() {
    startTransition(async () => {
      const result = await revokeInvitationAction(id);

      if (result.ok) {
        toast.success("Invitation cancelled");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={handleResend}
      >
        <Send aria-hidden="true" />
        Resend<span className="sr-only"> invitation to {email}</span>
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={handleRevoke}
      >
        <Trash2 aria-hidden="true" />
        Cancel<span className="sr-only"> invitation to {email}</span>
      </Button>
      <InviteLinkDialog link={link} onClose={() => setLink(null)} />
    </div>
  );
}
