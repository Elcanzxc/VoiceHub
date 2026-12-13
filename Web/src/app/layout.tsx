import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VoiceHub",
  description: "Приватное пространство для текстового и голосового общения",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className="dark">
      <body className="h-screen w-screen antialiased">{children}</body>
    </html>
  );
}
