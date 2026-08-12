"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { logoutAction } from "@/lib/actions/auth";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/produtos", label: "Produtos" },
  { href: "/vendas", label: "Vendas" },
  { href: "/fiado", label: "Fiado" },
  { href: "/configuracoes", label: "Configurações" },
];

export function TopNav({ email, isAdmin }: { email: string; isAdmin: boolean }) {
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const links = isAdmin ? [...LINKS, { href: "/usuarios", label: "Usuários" }] : LINKS;

  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-zinc-900">Controle Financeiro</span>
          <span className="text-xs text-zinc-400 sm:hidden">{email}</span>
        </div>
        <nav className="flex flex-wrap gap-1 text-sm">
          {links.map((link) => {
            const active = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden items-center gap-3 sm:flex">
          <span className="text-xs text-zinc-400">{email}</span>
          <button
            onClick={() => startTransition(() => logoutAction())}
            disabled={pending}
            className="rounded-md border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100"
          >
            Sair
          </button>
        </div>
        <button
          onClick={() => startTransition(() => logoutAction())}
          disabled={pending}
          className="rounded-md border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 sm:hidden"
        >
          Sair
        </button>
      </div>
    </header>
  );
}
