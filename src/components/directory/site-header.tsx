import Link from "next/link";
import { MapPinned } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InstallButton } from "@/components/pwa/install-button";

export function SiteHeader() {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2 text-lg font-semibold"
        >
          <MapPinned aria-hidden="true" className="size-6" />
          Resource Directory
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <InstallButton />
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/admin" />}
          >
            Admin sign in
          </Button>
        </div>
      </div>
    </header>
  );
}
