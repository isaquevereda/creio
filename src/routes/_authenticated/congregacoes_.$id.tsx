import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarPlus, TrendingUp } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useList, useRemove, useSave } from "@/lib/data";
import { POSICAO_LIDER, RECORRENCIA, SITUACAO_CONG, STATUS_LIDER, TIPO_ATIVIDADE, labelOf, toneOf, fmtDate } from "@/lib/constants";
import { expandOccurrences } from "@/lib/metrics";
import { EntityDialog, Panel, Pill, Stat, Empty, type Field } from "@/components/app/ui-kit";
import { Button } from "@/components/ui/button";
import { congFields, congHealth } from "./congregacoes";

export const Route = createFileRoute("/_authenticated/congregacoes_/$id")({
  head: () => ({ meta: [{ title: "Perfil da congregação — Gestão CREIO" }, { name: "description", content: "Rotina, calendário e indicadores da congregação." }, { property: "og:title", content: "Perfil da congregação — Gestão CREIO" }, { property: "og:description", content: "Rotina, calendário e indicadores da congregação." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: CongProfile,
});

export const atividadeFields = (congs?: { id: string; nome: string }[]): Field[] => [
  { name: "titulo", label: "Título", required: true, full: true },
  { name: "tipo", label: "Tipo de atividade", type: "select", options: TIPO_ATIVIDADE, required: true },
  { name: "recorrencia", label: "Recorrência", type: "select", options: RECORRENCIA, required: true },
  { name: "data", label: "Data (primeira ocorrência)", type: "date", required: true },
  { name: "hora", label: "Horário", type: "time" },
  ...(congs ? [{ name: "congregacao_id", label: "Congregação (vazio = setor)", type: "select" as const, options: congs.map((c) => ({ value: c.id, label: c.nome })) }] : []),
  { name: "realizada", label: "Já realizada", type: "checkbox" },
  { name: "descricao", label: "Descrição", type: "textarea" },
];

function CongProfile() {
  const { id } = Route.useParams();
  const congs = useList("congregacoes", "*");
  const lideres = useList("lideres", "*");
  const atividades = useList("atividades", "*", "data", true);
  const contagens = useList("contagens", "*", "data", true);
  const saveCong = useSave("congregacoes", "Congregação atualizada");
  const saveAt = useSave("atividades", "Atividade salva");
  const delAt = useRemove("atividades");
  const saveCount = useSave("contagens", "Quantidade atualizada");
  const [eOpen, setEOpen] = useState(false);
  const [aOpen, setAOpen] = useState(false);
  const [aEdit, setAEdit] = useState<Record<string, unknown> | null>(null);
  const [cOpen, setCOpen] = useState(false);

  const c = congs.data?.find((x) => x.id === id);
  if (congs.isLoading) return <Empty>Carregando…</Empty>;
  if (!c) return <Empty>Congregação não encontrada ou sem permissão.</Empty>;

  const myLid = (lideres.data ?? [])
    .filter((l) => l.congregacao_id === id)
    .sort((a, b) => (a.posicao ?? "1").localeCompare(b.posicao ?? "1"));
  const myAt = (atividades.data ?? []).filter((a) => a.congregacao_id === id);
  const h = congHealth(id, atividades.data ?? [], lideres.data ?? []);
  const now = new Date();
  const proximas = expandOccurrences(myAt, now, new Date(Date.now() + 90 * 86400000)).slice(0, 15);
  const hist = (contagens.data ?? []).filter((x) => x.congregacao_id === id).map((x) => ({ data: fmtDate(x.data), quantidade: x.quantidade }));

  const info: [string, string | null][] = [
    ["Cultos", c.cultos], ["Ensaios", c.ensaios], ["Reuniões com adolescentes", c.reunioes_adolescentes],
    ["Programação mensal", c.programacao_mensal], ["Trabalhos evangelísticos", c.trabalhos_evangelisticos], ["Projetos em andamento", c.projetos],
  ];

  return (
    <>
      <Link to="/congregacoes" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Congregações</Link>
      <div className="mb-6 flex flex-col gap-4 rounded-xl bg-brand p-6 text-primary-foreground shadow-card md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{c.nome}</h1>
            {(() => {
              const sit = c.situacao || (h.regular ? "regular" : myLid.some((l) => l.status === "ativo") ? "acompanhar" : "sem_lider");
              return <Pill tone={toneOf(SITUACAO_CONG, sit)}>{labelOf(SITUACAO_CONG, sit)}</Pill>;
            })()}
          </div>
          <p className="mt-1 text-sm text-primary-foreground/80">{c.endereco ?? "Endereço não informado"} · Pastor: {c.pastor ?? "—"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setCOpen(true)}><TrendingUp /> Atualizar quantidade</Button>
          <Button variant="secondary" onClick={() => setEOpen(true)}>Editar perfil</Button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Adolescentes" value={c.qtd_adolescentes} />
        <Stat label="Auxiliares" value={c.qtd_auxiliares} />
        <Stat label="Rotinas recorrentes" value={h.recorrentes} tone={h.recorrentes ? "success" : "warning"} />
        <Stat label="Atividades (30 dias)" value={h.proximas} tone={h.proximas ? "success" : "warning"} hint={proximas[0] ? `Próx.: ${fmtDate(proximas[0].ocorrencia)} · ${proximas[0].titulo}` : "Nenhum trabalho previsto"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Cronograma e calendário" action={<Button size="sm" onClick={() => { setAEdit({ tipo: "culto", recorrencia: "semanal", congregacao_id: id }); setAOpen(true); }}><CalendarPlus /> Nova atividade</Button>}>
            <h4 className="mb-2 text-sm font-semibold">Rotina cadastrada</h4>
            {myAt.length === 0 && <Empty>Nenhuma atividade cadastrada.</Empty>}
            <ul className="mb-6 divide-y">
              {myAt.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                  <Pill tone={toneOf(TIPO_ATIVIDADE, a.tipo)}>{labelOf(TIPO_ATIVIDADE, a.tipo)}</Pill>
                  <span className="font-medium">{a.titulo}</span>
                  <span className="text-muted-foreground">{labelOf(RECORRENCIA, a.recorrencia)} · desde {fmtDate(a.data)}{a.hora ? ` · ${a.hora.slice(0, 5)}` : ""}</span>
                  {a.realizada && <Pill tone="success">Realizada</Pill>}
                  <span className="ml-auto flex gap-2 text-xs">
                    <button className="text-primary hover:underline" onClick={() => { setAEdit(a); setAOpen(true); }}>Editar</button>
                    <button className="text-destructive hover:underline" onClick={() => confirm("Excluir atividade?") && delAt.mutate(a.id)}>Excluir</button>
                  </span>
                </li>
              ))}
            </ul>
            <h4 className="mb-2 text-sm font-semibold">Próximas ocorrências (90 dias)</h4>
            {proximas.length === 0 && <Empty>Nada previsto.</Empty>}
            <div className="grid gap-2 sm:grid-cols-2">
              {proximas.map((p, i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg border p-2 text-sm">
                  <div className="grid w-12 place-items-center rounded-md bg-primary/10 py-1 text-primary">
                    <span className="text-lg font-bold leading-none">{p.ocorrencia.slice(8, 10)}</span>
                    <span className="text-[10px] uppercase">{new Date(p.ocorrencia + "T12:00").toLocaleDateString("pt-BR", { month: "short" })}</span>
                  </div>
                  <div><p className="font-medium">{p.titulo}</p><p className="text-xs text-muted-foreground">{labelOf(TIPO_ATIVIDADE, p.tipo)}</p></div>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Evolução de adolescentes">
            {hist.length < 1 ? <Empty>Registre a quantidade periodicamente para ver a evolução.</Empty> : (
              <div className="h-56">
                <ResponsiveContainer>
                  <LineChart data={hist}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="data" fontSize={11} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip />
                    <Line type="monotone" dataKey="quantidade" stroke="var(--chart-1)" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Líderes">
            {myLid.length === 0 && <Empty>Nenhum líder vinculado.</Empty>}
            <ul className="space-y-2">
              {myLid.map((l) => (
                <li key={l.id}>
                  <Link to="/lideres/$id" params={{ id: l.id }} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm hover:bg-muted">
                    <span className="font-medium">{l.nome}</span>
                    <div className="flex items-center gap-1.5">
                      <Pill tone={toneOf(POSICAO_LIDER, l.posicao)}>{labelOf(POSICAO_LIDER, l.posicao)}</Pill>
                      <Pill tone={toneOf(STATUS_LIDER, l.status)}>{labelOf(STATUS_LIDER, l.status)}</Pill>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Rotina da igreja">
            <dl className="space-y-3 text-sm">
              {info.map(([k, v]) => (
                <div key={k}><dt className="text-xs font-semibold uppercase text-muted-foreground">{k}</dt><dd className="whitespace-pre-wrap">{v || "—"}</dd></div>
              ))}
            </dl>
          </Panel>
        </div>
      </div>

      <EntityDialog open={eOpen} onOpenChange={setEOpen} title="Editar congregação" fields={congFields()} initial={c} saving={saveCong.isPending}
        onSubmit={async (v) => { await saveCong.mutateAsync(v); setEOpen(false); }} />
      <EntityDialog open={aOpen} onOpenChange={setAOpen} title={aEdit?.id ? "Editar atividade" : "Nova atividade"} fields={atividadeFields()} initial={aEdit} saving={saveAt.isPending}
        onSubmit={async (v) => { await saveAt.mutateAsync({ ...v, congregacao_id: id }); setAOpen(false); }} />
      <EntityDialog open={cOpen} onOpenChange={setCOpen} title="Atualizar quantidade de adolescentes"
        fields={[{ name: "data", label: "Data da contagem", type: "date", required: true }, { name: "quantidade", label: "Quantidade", type: "number", required: true }]}
        initial={{ data: new Date().toISOString().slice(0, 10), quantidade: c.qtd_adolescentes }} saving={saveCount.isPending}
        onSubmit={async (v) => {
          await saveCount.mutateAsync({ data: v.data, quantidade: v.quantidade, congregacao_id: id });
          await saveCong.mutateAsync({ id, qtd_adolescentes: v.quantidade });
          setCOpen(false);
        }} />
    </>
  );
}
