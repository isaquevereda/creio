import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { Baby, Users, CalendarClock, Church } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useList } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { POSICAO_LIDER, STATUS_PRESENCA, TIPO_ATIVIDADE, fmtDate, fmtDateTime, labelOf, toneOf } from "@/lib/constants";
import { expandOccurrences } from "@/lib/metrics";
import { PageHeader, Panel, Pill, Stat, Empty } from "@/components/app/ui-kit";
import { monthlyEvolution } from "./adolescentes";

export const Route = createFileRoute("/_authenticated/minha-congregacao")({
  head: () => ({ meta: [{ title: "Minha congregação — Gestão CREIO" }, { name: "description", content: "Painel individual da congregação: adolescentes, atividades, reuniões e caixa." }, { property: "og:title", content: "Minha congregação — Gestão CREIO" }, { property: "og:description", content: "Painel individual da congregação: adolescentes, atividades, reuniões e caixa." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: MinhaCong,
});

function MinhaCong() {
  const { isCongLeader, congId, liderId, loading } = useAuth();
  const congs = useList("congregacoes", "*", "nome", true);
  const lideres = useList("lideres", "*", "nome", true);
  const adol = useList("adolescentes", "id,situacao,congregacao_id");
  const atividades = useList("atividades", "*, congregacoes(nome)", "data", true);
  const reunioes = useList("reunioes", "id,titulo,data,local", "data", true);
  const presencas = useList("presencas", "reuniao_id,lider_id,status");
  const contagens = useList("contagens", "congregacao_id,data,quantidade", "data", true);

  if (loading) return null;
  if (!isCongLeader) return <Navigate to="/dashboard" replace />;
  const c = (congs.data ?? []).find((x) => x.id === congId);
  if (!c) return <Empty>{congs.isLoading ? "Carregando…" : "Congregação não encontrada."}</Empty>;

  const now = new Date();
  const prox = expandOccurrences((atividades.data ?? []).filter((a) => a.congregacao_id === congId || !a.congregacao_id), now, new Date(Date.now() + 60 * 86400000)).slice(0, 8);
  const proxReun = (reunioes.data ?? []).filter((r) => new Date(r.data) >= now).slice(0, 5);
  const minhasPres = (presencas.data ?? []).filter((p) => p.lider_id === liderId);
  const presentes = minhasPres.filter((p) => p.status === "presente").length;
  const evo = monthlyEvolution((contagens.data ?? []).filter((x) => x.congregacao_id === congId), 6);
  const meusLideres = (lideres.data ?? [])
    .filter((l) => l.congregacao_id === congId)
    .sort((a, b) => (a.posicao ?? "1").localeCompare(b.posicao ?? "1"));
  const adolAtivos = (adol.data ?? []).filter((a) => a.congregacao_id === congId && a.situacao === "ativo").length;

  return (
    <>
      <PageHeader title={c.nome} subtitle="Gestão individual da congregação" actions={<Link to="/congregacoes/$id" params={{ id: c.id }} className="text-sm font-medium text-primary hover:underline">Ver perfil completo</Link>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Base / Expectativa" value={c.qtd_adolescentes} icon={<Baby className="size-4" />} tone="info" />
        <Stat label="Cadastrados (real)" value={adolAtivos} icon={<Users className="size-4" />} tone="success" />
        <Stat
          label="Líderes"
          value={meusLideres.length}
          hint={meusLideres.map((l) => `${labelOf(POSICAO_LIDER, l.posicao)}: ${l.nome}`).join(" · ") || "Sem líder"}
          icon={<Church className="size-4" />}
        />
        <Stat label="Minha presença" value={minhasPres.length ? `${Math.round((presentes / minhasPres.length) * 100)}%` : "—"} hint={`${presentes} de ${minhasPres.length} reuniões`} tone="success" />
      </div>
      <div className="mb-6">
        <Panel title="Crescimento de adolescentes">
          <div className="h-56"><ResponsiveContainer><AreaChart data={evo}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="mes" fontSize={11} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip /><Area dataKey="total" name="Adolescentes" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.2} /></AreaChart></ResponsiveContainer></div>
        </Panel>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Próximas atividades e programações">
          {prox.length === 0 && <Empty>Nada agendado nos próximos 60 dias.</Empty>}
          <ul className="divide-y">
            {prox.map((a) => (
              <li key={a.id + a.ocorrencia} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div><p className="font-medium">{a.titulo}</p><p className="text-xs text-muted-foreground">{fmtDate(a.ocorrencia)} · {a.congregacoes?.nome ?? "Setor"}</p></div>
                <Pill tone={toneOf(TIPO_ATIVIDADE, a.tipo)}>{labelOf(TIPO_ATIVIDADE, a.tipo)}</Pill>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Reuniões do setor">
          {proxReun.length === 0 && <Empty>Nenhuma reunião agendada.</Empty>}
          <ul className="divide-y">
            {proxReun.map((r) => {
              const p = minhasPres.find((x) => x.reuniao_id === r.id);
              return (
                <li key={r.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <Link to="/reunioes/$id" params={{ id: r.id }} className="hover:underline"><p className="font-medium">{r.titulo}</p><p className="text-xs text-muted-foreground"><CalendarClock className="mr-1 inline size-3" />{fmtDateTime(r.data)} · {r.local ?? "—"}</p></Link>
                  {p && <Pill tone={toneOf(STATUS_PRESENCA, p.status)}>{labelOf(STATUS_PRESENCA, p.status)}</Pill>}
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </>
  );
}
