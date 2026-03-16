import type { Metadata } from "next";
import { Open_Sans } from "next/font/google";
import "./globals.css";

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Viandas Corp",
  description: "Gestión de viandas corporativas",
  icons: {
    icon: "/favico.svg",
    shortcut: "/favico.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="bg-carbon text-cream">
      <body cz-shortcut-listen="true" className={`${openSans.variable} antialiased bg-carbon text-cream `}>
        {children}
      </body>
    </html>
  );
}
