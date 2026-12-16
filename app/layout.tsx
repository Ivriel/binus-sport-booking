import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "BINUS Sports Facility Booking System",
    template: "%s | BINUS Sports @Malang",
  },
  description:
    "Sistem reservasi terpusat fasilitas olahraga Sports and Multipurpose Hall BINUS @Malang.",
};

export const viewport: Viewport = {
  themeColor: "#0B3D6B",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-canvas text-ink" suppressHydrationWarning>
        {children}
        <Toaster position="top-center" richColors={false} />
      </body>
    </html>
  );
}
