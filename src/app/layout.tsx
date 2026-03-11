import type { Metadata } from "next";
import { Lora, DM_Sans } from "next/font/google";
import "./globals.css";

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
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
      <body className={`${lora.variable} ${dmSans.variable} antialiased bg-carbon text-cream`}>
        {children}
      </body>
    </html>
  );
}
