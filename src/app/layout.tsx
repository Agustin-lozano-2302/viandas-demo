import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  title: "Viandas Corp",
  description: "Gestión de viandas corporativas",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="bg-carbon text-cream">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-carbon text-cream`}>
        {children}
      </body>
    </html>
  );
}
