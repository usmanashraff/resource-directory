"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type InviteLinkDialogProps = {
  link: string | null;
  onClose: () => void;
};

/**
 * Shown when an invitation was saved but its email could not be sent, so the
 * inviter can pass the link on themselves.
 */
export function InviteLinkDialog({ link, onClose }: InviteLinkDialogProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!link) return;

    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // The link is selectable in the field if copying is not allowed.
    }
  }

  return (
    <Dialog open={link !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>The email could not be sent</DialogTitle>
          <DialogDescription>
            The invitation is saved. Send this link to the person yourself. It
            works once and expires in 48 hours, and it will not be shown again.
          </DialogDescription>
        </DialogHeader>
        <Input
          readOnly
          value={link ?? ""}
          aria-label="Invitation link"
          onFocus={(event) => event.target.select()}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleCopy}>
            {copied ? (
              <Check aria-hidden="true" />
            ) : (
              <Copy aria-hidden="true" />
            )}
            {copied ? "Copied" : "Copy link"}
          </Button>
          <Button type="button" onClick={onClose}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
