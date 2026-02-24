import "./globals.css";
import type { Metadata } from "next";
import { Manrope, Sora } from "next/font/google";

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  weight: ["400", "600", "700"],
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "PulseChat - Private Rooms that Fade",
  description: "Create private rooms, chat in real time, and let messages self-destruct on a timer.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sora.variable} ${manrope.variable}`}>
      <body>
        <main className="main">{children}</main>
      </body>
    </html>
  );
}
