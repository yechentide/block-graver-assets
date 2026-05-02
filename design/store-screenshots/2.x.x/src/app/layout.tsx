import type { Metadata } from "next";
import { Space_Mono, Noto_Sans_JP } from "next/font/google";

const spaceMono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-mono" });
const notoJP = Noto_Sans_JP({ subsets: ["latin"], weight: ["400", "700", "900"], variable: "--font-sans" });

export const metadata: Metadata = { title: "BlockGraver · App Store Screenshots" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${spaceMono.variable} ${notoJP.variable}`}>{children}</body>
    </html>
  );
}
