import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Laporan progres",
  description: "Susun laporan progres pagi dan sore, lalu salin teksnya.",
  robots: { index: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const tema = (await cookies()).get("tema")?.value;
  return (
    <html lang="id" data-tema={tema === "gelap" ? "gelap" : "terang"}>
      <body>
        <Providers tema={tema === "gelap" || tema === "terang" ? tema : null}>{children}</Providers>
      </body>
    </html>
  );
}
