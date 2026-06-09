import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { AuthProvider } from "@/components/layout/auth-provider";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ToastProvider } from "@/components/providers/toast-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "GuardianSnatch — Community Theft Prevention",
    template: "%s | GuardianSnatch",
  },
  description:
    "Protect what's yours. Protect the city. Community-powered theft prevention with real-time alerts, heat maps, and AI-predicted hotspots for London.",
  keywords: [
    "theft prevention",
    "London crime",
    "phone snatch",
    "bike theft",
    "community safety",
    "real-time alerts",
    "AI risk prediction",
    "neighbourhood watch",
  ],
  authors: [{ name: "GuardianSnatch" }],
  creator: "GuardianSnatch",
  publisher: "GuardianSnatch",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "GuardianSnatch",
    title: "GuardianSnatch — Community Theft Prevention",
    description:
      "Real-time theft alerts, heat maps, and AI-predicted hotspots for London. Join your community in preventing phone snatches, bike thefts, and more.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "GuardianSnatch — Community Theft Prevention",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "GuardianSnatch",
    description: "Community-powered theft prevention for London.",
    creator: "@guardiansnatch",
  },
  robots: {
    index: true,
    follow: true,
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "GuardianSnatch",
  },
  applicationName: "GuardianSnatch",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
      suppressHydrationWarning
    >
      <body
        className="flex min-h-full flex-col antialiased"
        suppressHydrationWarning
      >
        {/* Strip browser extension attributes before React hydrates */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var e=document.querySelectorAll("*");for(var i=0;i<e.length;i++){var a=e[i].attributes;for(var j=a.length-1;j>=0;j--){var n=a[j].name;if(n.indexOf("bis_")===0||n.indexOf("__processed_")===0||n.indexOf("cz-")===0||n.indexOf("__react")===0){e[i].removeAttribute(n)}}}})()`,
          }}
        />
        <ThemeProvider>
          <AuthProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <ToastProvider />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
