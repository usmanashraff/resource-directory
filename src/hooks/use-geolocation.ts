"use client";

import { useCallback, useState } from "react";

export type Position = { lat: number; lng: number };

type Status = "idle" | "loading" | "error";

/** Turns a browser geolocation error into a message a visitor can act on. */
export function describeGeolocationError(code: number | null) {
  switch (code) {
    case 1:
      return "Location access was blocked. You can allow it in your browser settings, or keep browsing and searching without it.";
    case 2:
      return "Your location could not be found right now. You can keep browsing and searching without it.";
    case 3:
      return "Finding your location took too long. Try again, or keep browsing and searching without it.";
    default:
      return "Your browser cannot share your location. You can keep browsing and searching without it.";
  }
}

/** Coordinates to about a hundred metres, which is plenty to sort by distance. */
function roundCoordinate(value: number) {
  return Math.round(value * 1000) / 1000;
}

/**
 * Asks the browser for the visitor's position when they press a button. It
 * never asks on its own, keeps nothing, and reports a refusal, a failure or
 * a timeout as a message instead of throwing.
 */
export function useGeolocation() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  const request = useCallback((onPosition: (position: Position) => void) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("error");
      setError(describeGeolocationError(null));
      return;
    }

    setStatus("loading");
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (result) => {
        setStatus("idle");
        onPosition({
          lat: roundCoordinate(result.coords.latitude),
          lng: roundCoordinate(result.coords.longitude),
        });
      },
      (failure) => {
        setStatus("error");
        setError(describeGeolocationError(failure.code));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  const clearError = useCallback(() => {
    setStatus("idle");
    setError(null);
  }, []);

  return { status, error, request, clearError };
}
