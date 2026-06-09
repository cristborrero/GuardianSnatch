"use client";

import { Toaster } from "sonner";

/**
 * Sonner toast provider.
 * Add at the root layout level (inside body, after ThemeProvider).
 */
export function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      richColors
      closeButton
      toastOptions={{
        duration: 5000,
      }}
    />
  );
}
