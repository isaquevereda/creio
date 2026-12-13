import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { Church, Users, Baby, UserCheck, AlertTriangle, Network, Wallet, CalendarClock } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, AreaChart, Area } from "recharts";
import { useList } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { STATUS_LIDER, TIPO_ATIVIDADE, brl, daysSince, fmtDate, fmtDateTime, labelOf, toneOf } from "@/lib/constants";
import { expandOccurrences, lastContactByLeader, leaderAlert } from "@/lib/metrics";
import { cashflow, financeSummary } from "@/lib/finance";
import { PageHeader, Panel, Pill, Stat, Empty } from "@/components/app/ui-kit";
import { monthlyEvolution } from "./adolescentes";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Gestão CREIO" }, { name: "description", content: "Visão geral do setor: líderes, congregações, reuniões e finanças." }, { property: "og:title", content: "Dashboard — Gestão CREIO" }, { property: "og:description", content: "Visão geral do setor: líderes, congregações, reuniões e finanças." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Dashboard,
});

const PIE = ["var(--chart-3)", "var(--chart-4)", "var(--chart-2)"];

function Dashboard() {
  const { roles, loading, isCongLeader } = useAuth();
  if (loading) return null;
  if (isCongLeader) return <Navigate to="/minha-congregacao" replace />;
  if (roles.length > 0 && roles.every((r) => r === "colaborador")) return <Navigate to="/lideres" replace />;
  return <DashboardFull />;
}

function DashboardFull() {
  const { canViewFinance, user } = useAuth();
  const congs = useList("congregacoes", "id,nome,qtd_adolescentes");
  const adol = useList("adolescentes", "id,situacao");
  const lideres = useList("lideres", "id,nome,status,congregacoes(nome)");
  const equipe = useList("equipe", "id,categoria,status");
  const contatos = useList("contatos", "lider_id,data,status,created_at");
  const reunioes = useList("reunioes", "id,titulo,data,local", "data", true);
  const atividades = useList("atividades", "*, congregacoes(nome)", "data", true);
  const contagens = useList("contagens", "congregacao_id,data,quantidade", "data", true);
  const movs = useList("movimentos", "tipo,data,valor,situacao,congregacao_id");

  const L = lideres.data ?? [];
  const C = congs.data ?? [];
  const last = lastContactByLeader(contatos.data ?? []);
  const semContato = L.filter((l) => l.status === "ativo" && ["sem_contato", "atrasado"].includes(leaderAlert(last.get(l.id)) ?? ""));
  const totalAdol = C.reduce((s, c) => s + (c.qtd_adolescentes ?? 0), 0);
  const realAdol = (adol.data ?? []).filter((a) => a.situacao === "ativo").length;
  const coords = (equipe.data ?? []).filter((e) => e.categoria === "coordenacao" && e.status === "ativo").length;
  const now = new Date();
  const proxReunioes = (reunioes.data ?? []).filter((r) => new Date(r.data) >= now).slice(0, 5);
  const proxEventos = expandOccurrences(atividades.data ?? [], now, new Date(Date.now() + 60 * 86400000)).filter((a) => a.tipo !== "culto" && a.tipo !== "ensaio").slice(0, 6);
  const ultimas = (atividades.data ?? []).filter((a) => a.realizada || (a.recorrencia === "nenhuma" && new Date(a.data) < now)).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 5);
  const geral = (movs.data ?? []).filter((m) => !m.congregacao_id);
  const fin = financeSummary(geral);
  const flow = cashflow(geral);
  const evo = monthlyEvolution(contagens.data ?? [], 6);
  const statusData = STATUS_LIDER.map((s) => ({ name: s.label, value: L.filter((l) => l.status === s.value).length }));

  return (
    <>
      <PageHeader title="Visão geral do setor" subtitle={`Bem-vindo(a), ${user?.user_metadata?.nome ?? user?.email ?? ""}. Dados atualizados em tempo real.`} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <Stat label="Congregações" value={C.length} icon={<Church className="size-4" />} />
        <Stat label="Líderes" value={L.length} icon={<Users className="size-4" />} />
        <Stat label="Líderes ativos" value={L.filter((l) => l.status === "ativo").length} icon={<UserCheck className="size-4" />} tone="success" />
        <Stat label="Adolescentes (real / base)" value={`${realAdol} / ${totalAdol}`} hint={`Base estimada: ${totalAdol}`} icon={<Baby className="size-4" />} tone="info" />
        <Stat label="Coord. setoriais" value={coords} icon={<Network className="size-4" />} tone="warning" />
        <Stat label="Sem contato recente" value={semContato.length} icon={<AlertTriangle className="size-4" />} tone={semContato.length ? "danger" : "success"} />
      </div>

      {canViewFinance && (
        <div className="mb-6 grid gap-4 lg:grid-cols-4">
          <div className="rounded-xl bg-brand p-5 text-primary-foreground shadow-card">
            <p className="flex items-center gap-2 text-xs uppercase tracking-wide text-primary-foreground/70"><Wallet className="size-4" /> Caixa geral do CREIO</p>
            <p className="mt-2 font-display text-3xl font-bold">{brl(fin.saldo)}</p>
            <p className="mt-1 text-xs text-primary-foreground/70">Resultado do mês: {brl(fin.resultado)}</p>
          </div>
          <Stat label="Previsão de entradas" value={brl(fin.aReceber)} tone="success" />
          <Stat label="Previsão de saídas" value={brl(fin.aPagar)} tone="danger" />
          <Stat label="Saldo previsto" value={brl(fin.saldoPrevisto)} tone={fin.saldoPrevisto >= 0 ? "info" : "danger"} />
        </div>
      )}

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Crescimento de adolescentes" className="lg:col-span-2">
          <div className="h-60"><ResponsiveContainer><AreaChart data={evo}><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} /><stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="mes" fontSize={11} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip /><Area dataKey="total" name="Adolescentes" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#g)" /></AreaChart></ResponsiveContainer></div>
        </Panel>
        <Panel title="Situação dos líderes">
          <div className="h-60"><ResponsiveContainer><PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>{statusData.map((_, i) => <Cell key={i} fill={PIE[i]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
          <div className="flex justify-center gap-3 text-xs">{statusData.map((s, i) => <span key={s.name} className="flex items-center gap-1"><span className="size-2 rounded-full" style={{ background: PIE[i] }} />{s.name} ({s.value})</span>)}</div>
        </Panel>
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Líderes que precisam de contato" action={<Link to="/lideres" className="text-xs text-primary hover:underline">Ver todos</Link>}>
          {semContato.length === 0 ? <Empty>Todos os líderes ativos estão em dia. 🎉</Empty> : (
            <ul className="space-y-2">{semContato.slice(0, 6).map((l) => { const lc = last.get(l.id); return (
              <li key={l.id}><Link to="/lideres/$id" params={{ id: l.id }} className="flex items-center justify-between rounded-lg border border-destructive/30 bg-destructive/5 p-2.5 text-sm hover:bg-destructive/10">
                <span><span className="font-medium">{l.nome}</span><br /><span className="text-xs text-muted-foreground">{l.congregacoes?.nome}</span></span>
                <Pill tone="danger">{lc ? `${daysSince(lc.data)} dias` : "Nunca"}</Pill>
              </Link></li>); })}</ul>
          )}
        </Panel>
        <Panel title="Próximas reuniões" action={<Link to="/reunioes" className="text-xs text-primary hover:underline">Ver todas</Link>}>
          {proxReunioes.length === 0 ? <Empty>Nenhuma reunião agendada.</Empty> : (
            <ul className="space-y-2">{proxReunioes.map((r) => (
              <li key={r.id}><Link to="/reunioes/$id" params={{ id: r.id }} className="flex items-center gap-3 rounded-lg border p-2.5 text-sm hover:bg-muted">
                <CalendarClock className="size-5 text-primary" /><span><span className="font-medium">{r.titulo}</span><br /><span className="text-xs text-muted-foreground">{fmtDateTime(r.data)} · {r.local ?? "—"}</span></span>
              </Link></li>))}</ul>
          )}
        </Panel>
        <Panel title="Próximos eventos do setor" action={<Link to="/calendario" className="text-xs text-primary hover:underline">Calendário</Link>}>
          {proxEventos.length === 0 ? <Empty>Nenhum evento nos próximos 60 dias.</Empty> : (
            <ul className="space-y-2">{proxEventos.map((e, i) => (
              <li key={i} className="flex items-center justify-between gap-2 rounded-lg border p-2.5 text-sm">
                <span><span className="font-medium">{e.titulo}</span><br /><span className="text-xs text-muted-foreground">{fmtDate(e.ocorrencia)} · {e.congregacoes?.nome ?? "Setor"}</span></span>
                <Pill tone={toneOf(TIPO_ATIVIDADE, e.tipo)}>{labelOf(TIPO_ATIVIDADE, e.tipo)}</Pill>
              </li>))}</ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Últimas atividades realizadas">
          {ultimas.length === 0 ? <Empty>Nenhuma atividade realizada registrada.</Empty> : (
            <ul className="divide-y text-sm">{ultimas.map((a) => <li key={a.id} className="py-2"><span className="font-medium">{a.titulo}</span><p className="text-xs text-muted-foreground">{fmtDate(a.data)} · {a.congregacoes?.nome ?? "Setor"}</p></li>)}</ul>
          )}
        </Panel>
        {canViewFinance && (
          <Panel title="Fluxo de caixa" className="lg:col-span-2">
            <div className="h-56"><ResponsiveContainer><BarChart data={flow}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="mes" fontSize={11} /><YAxis fontSize={11} /><Tooltip formatter={(v) => brl(Number(v))} /><Bar dataKey="entradas" name="Entradas" fill="var(--chart-3)" radius={[4, 4, 0, 0]} /><Bar dataKey="saidas" name="Saídas" fill="var(--chart-5)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
          </Panel>
        )}
      </div>
    </>
  );
}
