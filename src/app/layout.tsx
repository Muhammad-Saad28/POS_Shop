import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { PosProvider } from "@/context/PosContext";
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
  title: "ShopPOS — Point of Sale & Inventory Management",
  description:
    "Modern, lightweight retail Point of Sale and Inventory Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full bg-[#F8FAFC] text-slate-900 flex flex-col"
      >
        <PosProvider>{children}</PosProvider>
      </body>
    </html>
  );
}
