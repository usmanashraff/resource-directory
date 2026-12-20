import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "You are offline",
  robots: { index: false, follow: false },
};

/**
 * Shown by the service worker when a page cannot be loaded and nothing
 * saved can stand in. It needs no script: "Try again" is an ordinary link.
 */
export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center gap-4 px-6 py-12 text-center">
      <WifiOff aria-hidden="true" className="size-12 text-muted-foreground" />
      <h1 className="text-2xl font-semibold">You are offline</h1>
      <p className="text-muted-foreground">
        This page could not be loaded because there is no internet connection.
        Pages you opened recently may still work. Check your connection and try
        again.
      </p>
      <Button nativeButton={false} render={<Link href="/" />}>
        Try again
      </Button>
    </main>
  );
}
