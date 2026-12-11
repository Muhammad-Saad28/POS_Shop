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
  title: "Bilal Traders — Point of Sale & Inventory Management",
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
        <a
          href="https://3dotcreatives.agency/"
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-2 right-2 sm:bottom-3 sm:right-3 z-40 flex flex-col items-center gap-0.5 sm:gap-1 select-none group [perspective:600px] cursor-pointer"
        >
          <div className="h-9 w-9 sm:h-11 sm:w-11 rounded-full overflow-hidden border-2 border-white shadow-md bg-white transition-all duration-300 ease-out group-hover:[transform:rotateX(12deg)_rotateY(-12deg)_scale(1.12)] group-hover:shadow-xl">
            <img
              src="/logo.jpeg"
              alt="3dotcreatives logo"
              className="h-full w-full object-cover"
            />
          </div>
          <span className="text-[10px] font-semibold text-[#172337] bg-white/85 backdrop-blur-sm px-2 py-0.5 rounded-full border border-[#E2E8F0] shadow-xs transition-transform duration-300 ease-out group-hover:translate-y-0.5">
            Powered by 3dotcreatives
          </span>
        </a>
      </body>
    </html>
  );
}
