import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard, Home, Users, Church, CalendarCheck, Baby, Network, Wallet, CalendarDays, FileBarChart, ShieldCheck, LogOut, Menu, X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, type Role } from "@/lib/auth";
import { ROLES, labelOf } from "@/lib/constants";
import { useRealtimeSync } from "@/lib/data";
import { cn } from "@/lib/utils";
import { GlobalSearch } from "./GlobalSearch";
import { congregationMenuAllows } from "@/lib/access";

type Item = { to: string; label: string; icon: typeof Users; roles?: Role[] };
const STAFF: Role[] = ["admin", "coord_geral", "coord_setorial", "secretaria", "tesouraria", "equipe"];
const LC: Role[] = ["lider_cong"];
const NAV: Item[] = [
  { to: "/minha-congregacao", label: "Minha congregação", icon: Home, roles: LC },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: STAFF },
  { to: "/lideres", label: "Líderes", icon: Users, roles: ["admin", "coord_geral", "coord_setorial", "secretaria", "colaborador", "lider_cong"] },
  { to: "/congregacoes", label: "Congregações", icon: Church, roles: ["admin", "coord_geral", "coord_setorial", "secretaria", "colaborador", "lider_cong"] },
  { to: "/reunioes", label: "Reuniões e presença", icon: CalendarCheck },
  { to: "/adolescentes", label: "Adolescentes", icon: Baby, roles: ["admin", "coord_geral", "coord_setorial", "secretaria", "colaborador", "lider_cong"] },
  { to: "/organograma", label: "Organograma e liderança", icon: Network },
  { to: "/financeiro", label: "Financeiro", icon: Wallet, roles: ["admin", "coord_geral", "tesouraria", "lider_cong"] },
  { to: "/calendario", label: "Calendário", icon: CalendarDays },
  { to: "/relatorios", label: "Relatórios", icon: FileBarChart, roles: STAFF },
  { to: "/usuarios", label: "Usuários e auditoria", icon: ShieldCheck, roles: ["admin", "coord_geral"] },
];

export function AppShell({ children }: { children: ReactNode }) {
  useRealtimeSync();
  const { user, roles, has, isCongLeader, congId, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  if (loading) return <div className="grid min-h-screen place-items-center bg-background text-muted-foreground" role="status">Carregando acesso…</div>;
  const items = NAV.filter((i) => {
    if (isCongLeader) return congregationMenuAllows(i.to) && (!i.roles || i.roles.includes("lider_cong"));
    return !i.roles || has(...i.roles.filter((r) => r !== "lider_cong"));
  });

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const nav = (
    <nav className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 px-5 py-6">
        <div className="grid size-10 place-items-center rounded-xl bg-sidebar-primary font-display text-lg font-black text-sidebar-primary-foreground">C</div>
        <div>
          <p className="font-display text-sm font-bold tracking-wide text-sidebar-accent-foreground">GESTÃO CREIO</p>
          <p className="text-[11px] text-sidebar-foreground/70">{isCongLeader ? "Gestão da congregação" : "Gestão geral do setor"}</p>
        </div>
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto px-3">
        {items.map((i) => (
          <Link
            key={i.to}
            to={i.to}
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground [&>svg]:text-sidebar-primary" }}
          >
            <i.icon className="size-4" /> {i.label}
          </Link>
        ))}
      </div>
      <div className="border-t border-sidebar-border p-4">
        <p className="truncate text-sm font-medium text-sidebar-accent-foreground">{user?.email}</p>
        <p className="text-xs text-sidebar-foreground/70">{roles.length ? roles.map((r) => labelOf(ROLES, r)).join(", ") : "Sem perfil de acesso"}</p>
        <button onClick={signOut} className="mt-3 flex items-center gap-2 text-xs font-medium text-sidebar-foreground/80 hover:text-sidebar-primary">
          <LogOut className="size-3.5" /> Sair
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64">{nav}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur sm:px-8">
          <button className="lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
          <GlobalSearch />
        </header>
        <main className={cn("mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8")}>
          {roles.length === 0 ? (
            <div className="rounded-xl border bg-card p-8 text-center shadow-card">
              <h2 className="text-xl font-bold">Aguardando liberação de acesso</h2>
              <p className="mt-2 text-sm text-muted-foreground">Sua conta foi criada. Peça ao administrador do CREIO para atribuir seu nível de acesso.</p>
            </div>
          ) : isCongLeader && !congId ? (
            <div className="rounded-xl border bg-card p-8 text-center shadow-card">
              <h2 className="text-xl font-bold">Congregação não vinculada</h2>
              <p className="mt-2 text-sm text-muted-foreground">Peça ao administrador para vincular sua conta a uma congregação na tela Usuários.</p>
            </div>
          ) : children}
        </main>
      </div>
    </div>
  );
}
