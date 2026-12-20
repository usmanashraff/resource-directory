"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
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
  deleteResourceAction,
  setResourceActiveAction,
} from "@/features/resource/resource-actions";

type ResourceRowActionsProps = {
  id: number;
  name: string;
  isActive: boolean;
  editHref: string;
};

export function ResourceRowActions({
  id,
  name,
  isActive,
  editHref,
}: ResourceRowActionsProps) {
  const router = useRouter();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    startTransition(async () => {
      const result = await setResourceActiveAction(id, !isActive);

      if (result.ok) {
        toast.success(isActive ? "Resource hidden" : "Resource shown");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteResourceAction(id);

      if (result.ok) {
        setIsDeleteOpen(false);
        toast.success("Resource deleted");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        nativeButton={false}
        render={<Link href={editHref} scroll={false} />}
      >
        <Pencil aria-hidden="true" />
        Edit<span className="sr-only"> {name}</span>
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={handleToggle}
        disabled={isPending}
        aria-pressed={!isActive}
      >
        {isActive ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        {isActive ? "Hide" : "Show"}
        <span className="sr-only"> {name}</span>
      </Button>

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogTrigger
          render={<Button type="button" variant="destructive" />}
        >
          <Trash2 aria-hidden="true" />
          Delete<span className="sr-only"> {name}</span>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this resource?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{name}&rdquo; will be removed from the directory. The
              response it came from is kept. To keep it but stop showing it,
              hide it instead.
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
              {isPending ? "Deleting..." : "Delete resource"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
