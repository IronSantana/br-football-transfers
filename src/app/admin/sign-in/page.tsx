import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Entrar", robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  denied: "Esta conta do GitHub não tem acesso ao painel.",
  failed: "Não foi possível entrar com o GitHub. Tente de novo.",
  config: "O login ainda não foi configurado neste servidor (variáveis GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, ADMIN_GITHUB_LOGIN e ADMIN_SESSION_SECRET).",
};

async function ErrorMessage({ searchParams }: { searchParams: PageProps<"/admin/sign-in">["searchParams"] }) {
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;
  return message ? (
    <p role="alert" className="mt-4 text-sm text-red-600">
      {message}
    </p>
  ) : null;
}

export default function SignInPage({ searchParams }: PageProps<"/admin/sign-in">) {
  return (
    <div className="mx-auto max-w-md rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
      <h1 className="text-2xl font-bold tracking-tight">Painel de curadoria</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Acesso restrito ao administrador do site.</p>
      <a
        href="/admin/auth/github"
        className="mt-5 inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
      >
        Entrar com GitHub
      </a>
      <Suspense fallback={null}>
        <ErrorMessage searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
