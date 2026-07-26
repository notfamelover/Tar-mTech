import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "@/styles/globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "TarımTech — Kapsama Rotası",
  description: "Parsel bazlı tarım alanı kapsama rotası planlayıcısı",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className={`${dmSans.variable} h-full antialiased`}>
      <body className="h-full overflow-hidden font-[family-name:var(--font-dm-sans)]">
        {children}
      </body>
    </html>
  );
}
