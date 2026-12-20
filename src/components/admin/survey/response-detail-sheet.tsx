"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type ResponseDetailSheetProps = {
  title: string;
  description: ReactNode;
  /** Where to go when the sheet is closed: the list without the open response. */
  closeHref: string;
  children: ReactNode;
};

/**
 * A side sheet that is open whenever it is rendered. The page decides that
 * from the address, so closing it means going back to the list.
 */
export function ResponseDetailSheet({
  title,
  description,
  closeHref,
  children,
}: ResponseDetailSheetProps) {
  const router = useRouter();

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) router.push(closeHref, { scroll: false });
      }}
    >
      <SheetContent
        showCloseButton={false}
        className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
      >
        <SheetHeader className="pr-14">
          <SheetTitle className="break-words">{title}</SheetTitle>
          <SheetDescription render={<div />}>{description}</SheetDescription>
        </SheetHeader>

        <SheetClose
          render={
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2"
            />
          }
        >
          <XIcon aria-hidden="true" />
          <span className="sr-only">Close</span>
        </SheetClose>

        <div className="px-4 pb-6">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
