"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Chrome and Edge fire this when the app can be installed. */
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function subscribeNothing() {
  return () => undefined;
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

/**
 * Offers to install the app. Where the browser can install it directly, one
 * click does it. Safari on iPhone and iPad cannot, so there it explains the
 * Add to Home Screen steps instead. Nothing shows once the app is installed.
 */
export function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  // These need the browser, so the server renders nothing for them.
  const standalone = useSyncExternalStore(
    subscribeNothing,
    isStandalone,
    () => true,
  );
  const ios = useSyncExternalStore(subscribeNothing, isIos, () => false);

  useEffect(() => {
    function onPrompt(event: Event) {
      // Keep it for our own button instead of the browser's mini bar.
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
    }

    function onInstalled() {
      setInstalled(true);
      setPrompt(null);
    }

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (standalone || installed || (!prompt && !ios)) return null;

  async function install() {
    if (!prompt) {
      setShowSteps(true);
      return;
    }

    await prompt.prompt();
    await prompt.userChoice;
    // A prompt can only be used once.
    setPrompt(null);
  }

  return (
    <>
      <Button variant="outline" onClick={install}>
        <Download aria-hidden="true" />
        Install app
      </Button>
      <Dialog open={showSteps} onOpenChange={setShowSteps}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Install on your iPhone or iPad</DialogTitle>
            <DialogDescription>
              Open this page in Safari, tap the Share button, then choose
              &quot;Add to Home Screen&quot;.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </>
  );
}
