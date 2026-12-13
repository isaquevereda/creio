import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, UserPlus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useList, useSave } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { POSICAO_LIDER, STATUS_PRESENCA, labelOf, toneOf, fmtDate, fmtDateTime } from "@/lib/constants";
import { EntityDialog, Panel, Pill, Stat, Empty } from "@/components/app/ui-kit";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/reunioes_/$id")({
  head: () => ({ meta: [{ title: "Reunião — Gestão CREIO" }, { name: "description", content: "Pauta e presença da reunião setorial." }, { property: "og:title", content: "Reunião — Gestão CREIO" }, { property: "og:description", content: "Pauta e presença da reunião setorial." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ReuniaoPage,
});

function ReuniaoPage() {
  const { id } = Route.useParams();
  const { user, canMeetings, liderId } = useAuth();
  const qc = useQueryClient();
  const reunioes = useList("reunioes");
  const lideres = useList("lideres", "id,nome,status,posicao,congregacao_id,congregacoes(id,nome)", "nome", true);
  const presencas = useList("presencas");
  const save = useSave("presencas", "Presença atualizada");
  const [just, setJust] = useState<Record<string, unknown> | null>(null);
  const [rep, setRep] = useState<Record<string, unknown> | null>(null);
  const [adding, setAdding] = useState(false);

  const r = reunioes.data?.find((x) => x.id === id);
  if (!r) return <Empty>{reunioes.isLoading ? "Carregando…" : "Reunião não encontrada."}</Empty>;
  const pres = (presencas.data ?? []).filter((p) => p.reuniao_id === id);
  const inList = new Set(pres.map((p) => p.lider_id));
  const lidMap = new Map((lideres.data ?? []).map((l) => [l.id, l]));
  const count = (s: string) => pres.filter((p) => p.status === s).length;

  const groups = (() => {
    const map = new Map<string, { congId: string; congNome: string; items: typeof pres }>();
    for (const p of pres) {
      const l = lidMap.get(p.lider_id);
      const cid = l?.congregacao_id ?? "__sem__";
      const cnome = l?.congregacoes?.nome ?? "Sem congregação";
      const g = map.get(cid) ?? { congId: cid, congNome: cnome, items: [] };
      g.items.push(p);
      map.set(cid, g);
    }
    return [...map.values()]
      .map((g) => ({
        ...g,
        items: g.items.sort((a, b) => (lidMap.get(a.lider_id)?.posicao ?? "1").localeCompare(lidMap.get(b.lider_id)?.posicao ?? "1")),
        representada: g.items.some((p) => p.status === "presente" || p.status === "representada"),
      }))
      .sort((a, b) => a.congNome.localeCompare(b.congNome, "pt-BR"));
  })();
  const repCount = groups.filter((g) => g.representada).length;

  const addAll = async () => {
    const novos = (lideres.data ?? []).filter((l) => l.status === "ativo" && !inList.has(l.id));
    if (novos.length === 0) {
      toast.info("Todos os líderes ativos já estão na lista");
      return;
    }
    setAdding(true);
    try {
      const rows = novos.map((l) => ({ reuniao_id: id, lider_id: l.id, status: "aguardando" }));
      const { error } = await supabase.from("presencas").insert(rows);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["presencas"] });
      await qc.invalidateQueries({ queryKey: ["reunioes"] });
      toast.success(`${novos.length} líder(es) adicionado(s)`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erro ao adicionar líderes");
    } finally {
      setAdding(false);
    }
  };

  const setStatus = (p: Record<string, any>, status: string) => {
    if (status === "representada") {
      setRep({
        id: p.id,
        representante: String(p.justificativa ?? "").replace(/^Representante:\s*/i, ""),
        data_justificativa: p.data_justificativa ?? new Date().toISOString().slice(0, 10),
        registrado_por: p.registrado_por ?? user?.email,
      });
    } else if (status === "justificada" || status === "nao_justificada") {
      setJust({ ...p, status, data_justificativa: p.data_justificativa ?? new Date().toISOString().slice(0, 10), registrado_por: p.registrado_por ?? user?.email });
    } else save.mutate({ id: p.id, status });
  };

  return (
    <>
      <Link to="/reunioes" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Reuniões</Link>
      <div className="mb-6 rounded-xl bg-brand p-6 text-primary-foreground shadow-card">
        <h1 className="text-2xl font-bold">{r.titulo}</h1>
        <p className="mt-1 text-sm text-primary-foreground/80">{fmtDateTime(r.data)} · {r.local ?? "Local a definir"}</p>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-6">
        <Stat label="Congregações representadas" value={`${repCount} / ${groups.length}`} tone="success" />
        <Stat label="Presente" value={count("presente")} tone="success" />
        <Stat label="Representante" value={count("representada")} tone="info" />
        <Stat label="Ausente" value={count("ausente")} tone="danger" />
        <Stat label="Falta justificada" value={count("justificada")} />
        <Stat label="Aguardando" value={count("aguardando")} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Pauta"><p className="whitespace-pre-wrap text-sm">{r.pauta || "—"}</p></Panel>
        <Panel className="lg:col-span-2" title="Participantes e presença por congregação" action={canMeetings && <Button size="sm" disabled={adding} onClick={addAll}><UserPlus /> {adding ? "Adicionando…" : "Adicionar líderes ativos"}</Button>}>
          {pres.length === 0 && <Empty>Nenhum participante. Adicione os líderes ativos.</Empty>}
          <div className="space-y-3">
            {groups.map((g) => (
              <div key={g.congId} className="rounded-xl border p-3">
                <div className="mb-2 flex items-center justify-between gap-2 border-b pb-2">
                  <span className="font-semibold text-foreground">{g.congNome}</span>
                  {g.representada ? (
                    <Pill tone="success">Congregação representada</Pill>
                  ) : g.items.some((p) => p.status === "justificada") ? (
                    <Pill tone="info">Falta justificada</Pill>
                  ) : g.items.every((p) => p.status === "aguardando") ? (
                    <Pill tone="muted">Aguardando</Pill>
                  ) : (
                    <Pill tone="danger">Sem representação</Pill>
                  )}
                </div>
                <ul className="divide-y">
                  {g.items.map((p) => {
                    const l = lidMap.get(p.lider_id);
                    return (
                      <li key={p.id} className="flex flex-col gap-2 py-2.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{l?.nome ?? "—"}</p>
                            <Pill tone={toneOf(POSICAO_LIDER, l?.posicao)}>{labelOf(POSICAO_LIDER, l?.posicao)}</Pill>
                          </div>
                          {p.justificativa && (
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {p.status === "representada" ? p.justificativa : `Motivo: ${p.justificativa}`} · {fmtDate(p.data_justificativa)} · por {p.registrado_por}
                            </p>
                          )}
                        </div>
                        {canMeetings ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Button size="sm" variant={p.status === "presente" ? "default" : "outline"} onClick={() => setStatus(p, "presente")}>Presente</Button>
                            <Button size="sm" variant={p.status === "representada" ? "secondary" : "outline"} onClick={() => setStatus(p, "representada")}>Representante</Button>
                            <Button size="sm" variant={p.status === "ausente" ? "destructive" : "outline"} onClick={() => setStatus(p, "ausente")}>Ausente</Button>
                            <select className="h-8 rounded-md border border-input bg-background px-2 text-xs" value={p.status} onChange={(e) => setStatus(p, e.target.value)}>
                              {STATUS_PRESENCA.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                            </select>
                          </div>
                        ) : p.lider_id === liderId ? (
                          <div className="flex items-center gap-2">
                            <Pill tone={toneOf(STATUS_PRESENCA, p.status)}>{labelOf(STATUS_PRESENCA, p.status)}</Pill>
                            <Button size="sm" variant="outline" onClick={() => setJust({ id: p.id, status: "justificada", justificativa: p.justificativa, data_justificativa: new Date().toISOString().slice(0, 10), registrado_por: user?.email })}>Justificar falta</Button>
                          </div>
                        ) : <Pill tone={toneOf(STATUS_PRESENCA, p.status)}>{labelOf(STATUS_PRESENCA, p.status)}</Pill>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <EntityDialog open={!!just} onOpenChange={(o) => !o && setJust(null)} title="Registrar falta / justificativa"
        fields={[
          ...(canMeetings ? [{ name: "status", label: "Classificação", type: "select" as const, options: STATUS_PRESENCA, required: true }] : []),
          { name: "data_justificativa", label: "Data da justificativa", type: "date" },
          { name: "registrado_por", label: "Registrado por" },
          { name: "justificativa", label: "Motivo", type: "textarea" },
        ]}
        initial={just} saving={save.isPending}
        onSubmit={async (v) => { await save.mutateAsync(canMeetings ? v : { ...v, id: just?.id, status: "justificada" }); setJust(null); }} />
      <EntityDialog open={!!rep} onOpenChange={(o) => !o && setRep(null)} title="Registrar representante na reunião"
        fields={[
          { name: "representante", label: "Nome do representante", required: true, full: true, placeholder: "Quem representou a congregação?" },
          { name: "data_justificativa", label: "Data", type: "date" },
          { name: "registrado_por", label: "Registrado por" },
        ]}
        initial={rep} saving={save.isPending}
        onSubmit={async (v) => {
          await save.mutateAsync({
            id: rep?.id,
            status: "representada",
            justificativa: `Representante: ${String(v.representante ?? "").trim()}`,
            data_justificativa: v.data_justificativa,
            registrado_por: v.registrado_por,
          });
          setRep(null);
        }} />
    </>
  );
}
