import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { DemoStoreProvider } from "@/providers/demo-store";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SKY PRODUCTIONS Management System",
    template: "%s — SKY PRODUCTIONS",
  },
  description:
    "Sports broadcasting, tournament production, equipment and financial management workspace for SKY PRODUCTIONS.",
  applicationName: "SKY PRODUCTIONS Management System",
  authors: [{ name: "SKY PRODUCTIONS" }],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#111827",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Red+Hat+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <DemoStoreProvider>
          {children}
          <Toaster
            position="top-right"
            richColors
            closeButton
            toastOptions={{
              style: {
                fontFamily: "Inter, sans-serif",
                borderRadius: "8px",
                border: "1px solid #E2E8F0",
              },
            }}
          />
        </DemoStoreProvider>
      </body>
    </html>
  );
}
