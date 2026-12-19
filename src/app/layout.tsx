import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Geist } from "next/font/google";
import { LastUpdated } from "@/presentation/components/LastUpdated";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Mercado da Bola BR", template: "%s · Mercado da Bola BR" },
  description: "Contratações e saídas dos clubes das Séries A e B do futebol brasileiro, atualizadas automaticamente.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-100">
        <header className="bg-emerald-800 text-white">
          <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="text-lg font-bold tracking-tight">
              Mercado da Bola <span className="text-yellow-300">BR</span>
            </Link>
            <div className="flex gap-4 text-sm font-medium">
              <Link href="/serie-a" className="hover:text-yellow-300">Série A</Link>
              <Link href="/serie-b" className="hover:text-yellow-300">Série B</Link>
            </div>
            <div className="ml-auto text-xs text-emerald-100">
              <Suspense fallback={null}>
                <LastUpdated />
              </Suspense>
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-500 dark:border-zinc-800">
          <p>
            Dados de transferências: anúncios dos sites oficiais dos clubes, revisados à mão, e{" "}
            <a className="underline" href="https://www.api-football.com" target="_blank" rel="noopener noreferrer">API-Football</a>.
            Para confirmação oficial, consulte o <a className="underline" href="https://bid.cbf.com.br/home" target="_blank" rel="noopener noreferrer">BID da CBF</a>.
          </p>
          <p className="mt-1">
            Projeto de portfólio · <a className="underline" href="https://github.com/IronSantana/br-football-transfers" target="_blank" rel="noopener noreferrer">código no GitHub</a>
          </p>
        </footer>
      </body>
    </html>
  );
}
