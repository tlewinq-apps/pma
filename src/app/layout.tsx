import type { Metadata } from "next";
import { Fraunces, Fragment_Mono, Manrope } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";

// PMA's type: Fraunces, a soft serif, for display; Manrope for copy.
const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const mono = Fragment_Mono({
  variable: "--font-fragment-mono",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  // Absolute links for the preview image (LinkedIn, Slack and others read og:image as a full URL).
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  title: "PMA",
  description: "PMA, the Product Manager Assistant: feedback in, shipped fixes out.",
  openGraph: {
    title: "PMA, the Product Manager Assistant",
    description: "Feedback in, shipped fixes out. Open source; look around the live demo with no sign-in.",
    images: [{ url: "/og.jpg", width: 1200, height: 630 }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${manrope.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><TooltipProvider>{children}</TooltipProvider></body>
    </html>
  );
}
