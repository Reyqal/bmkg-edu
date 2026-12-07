import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BMKG Edu — Edukasi Interaktif & Analitik Literasi Meteorologi",
  description:
    "Platform edukasi meteorologi interaktif, kuis kelas real-time, dan dashboard analitik literasi Stasiun Meteorologi Kelas I Mutiara SIS Al-Jufri Palu (WAML).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-bmkg-page text-bmkg-brown">
        {children}
      </body>
    </html>
  );
}
