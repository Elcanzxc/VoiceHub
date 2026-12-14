import type { Metadata } from "next";
import {
  JetBrains_Mono,
  Manrope,
  Outfit,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { BRAND } from "@/config/brand";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  weight: ["500", "600", "700"],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "cyrillic-ext"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
});

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  variable: "--font-manrope",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  variable: "--font-mono",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: BRAND.name,
  description: BRAND.tagline,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`dark ${outfit.variable} ${jakarta.variable} ${manrope.variable} ${jetbrainsMono.variable}`}
    >
      <body className="h-screen w-screen overflow-hidden font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
