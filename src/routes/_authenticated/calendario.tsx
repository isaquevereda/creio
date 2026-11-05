import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { useList, useSave, useRemove } from "@/lib/data";
import { activityPayload, canManageActivity } from "@/lib/access";
import { useAuth } from "@/lib/auth";
import { TIPO_ATIVIDADE, labelOf, toneOf } from "@/lib/constants";
import { expandOccurrences } from "@/lib/metrics";
import { EntityDialog, NewButton, PageHeader, Panel, Pill } from "@/components/app/ui-kit";
import { Button } from "@/components/ui/button";
import { atividadeFields } from "./congregacoes_.$id";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/calendario")({
  head: () => ({ meta: [{ title: "Calendário — Gestão CREIO" }, { name: "description", content: "Calendário centralizado de reuniões, eventos e atividades do setor." }, { property: "og:title", content: "Calendário — Gestão CREIO" }, { property: "og:description", content: "Calendário centralizado de reuniões, eventos e atividades do setor." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: CalPage,
});

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function CalPage() {
  const { isGeneral, isCongLeader, congId } = useAuth();
  const atividades = useList("atividades", "*, congregacoes(nome, coordenador_id)", "data", true);
  const reunioes = useList("reunioes", "id,titulo,data,local", "data", true);
  const congs = useList("congregacoes", "id,nome", "nome", true);
  const coords = useList("equipe", "id,nome,categoria", "nome", true);
  const save = useSave("atividades", "Atividade salva");
  const remove = useRemove("atividades");
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [fCong, setFCong] = useState("");
  const [fTipo, setFTipo] = useState("");
  const [fCoord, setFCoord] = useState("");
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);

  const from = new Date(month.getFullYear(), month.getMonth(), 1);
  const to = new Date(month.getFullYear(), month.getMonth() + 1, 0, 23, 59);

  const events = useMemo(() => {
    const at = expandOccurrences((atividades.data ?? []).filter((a) =>
      (!fCong || a.congregacao_id === fCong) && (!fTipo || a.tipo === fTipo) && (!fCoord || a.congregacoes?.coordenador_id === fCoord)), from, to)
      .map((a) => ({ key: a.id + a.ocorrencia, date: a.ocorrencia, titulo: a.titulo, tipo: a.tipo, sub: a.congregacoes?.nome ?? "Setor", activity: a }));
    const re = (!fCong && !fCoord && (!fTipo || fTipo === "reuniao_lideranca")) ? (reunioes.data ?? []).filter((r) => { const d = new Date(r.data); return d >= from && d <= to; })
      .map((r) => ({ key: r.id, date: iso(new Date(r.data)), titulo: r.titulo, tipo: "reuniao_lideranca", sub: r.local ?? "Reunião setorial", activity: null })) : [];
    return [...at, ...re].sort((a, b) => a.date.localeCompare(b.date));
  }, [atividades.data, reunioes.data, fCong, fTipo, fCoord, month]);

  const startPad = from.getDay();
  const days = to.getDate();
  const cells = Array.from({ length: Math.ceil((startPad + days) / 7) * 7 }, (_, i) => i - startPad + 1);
  const todayIso = iso(new Date());
  const sel = "h-9 rounded-md border border-input bg-background px-3 text-sm";

  return (
    <>
      <PageHeader title={isCongLeader ? "Calendário da congregação e do setor" : "Calendário geral do setor"} subtitle="Reuniões, congressos, ensaios, evangelismo e programações" actions={(isGeneral || (isCongLeader && congId)) && <NewButton onClick={() => setEdit({ tipo: "evento", recorrencia: "nenhuma", data: todayIso, congregacao_id: isCongLeader ? congId : null })}>Nova atividade</NewButton>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button size="icon" variant="outline" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft /></Button>
        <span className="min-w-40 text-center font-display font-semibold capitalize">{month.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</span>
        <Button size="icon" variant="outline" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight /></Button>
        <div className="ml-auto flex flex-wrap gap-2">
          <select aria-label="Filtrar congregação" className={sel} value={fCong} onChange={(e) => setFCong(e.target.value)}><option value="">{isCongLeader ? "Minha congregação e setor" : "Todas as congregações"}</option>{(congs.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
          {!isCongLeader && <select className={sel} value={fCoord} onChange={(e) => setFCoord(e.target.value)}><option value="">Todos os coordenadores</option>{(coords.data ?? []).filter((c) => c.categoria === "coordenacao").map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}
          <select className={sel} value={fTipo} onChange={(e) => setFTipo(e.target.value)}><option value="">Todos os tipos</option>{TIPO_ATIVIDADE.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-4">
        <div className="overflow-hidden rounded-xl border bg-card shadow-card xl:col-span-3">
          <div className="grid grid-cols-7 border-b bg-muted/50 text-center text-xs font-semibold uppercase text-muted-foreground">
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => <div key={d} className="py-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((d, i) => {
              const date = d >= 1 && d <= days ? iso(new Date(month.getFullYear(), month.getMonth(), d)) : null;
              const evs = date ? events.filter((e) => e.date === date) : [];
              return (
                <div key={i} className={cn("min-h-24 border-b border-r p-1.5", !date && "bg-muted/30")}>
                  {date && <span className={cn("inline-grid size-6 place-items-center rounded-full text-xs", date === todayIso && "bg-primary font-bold text-primary-foreground")}>{d}</span>}
                  <div className="mt-1 space-y-1">
                    {evs.slice(0, 3).map((e) => <div key={e.key} title={`${e.titulo} — ${e.sub}`} className="truncate rounded bg-primary/10 px-1 text-[11px] text-primary">{e.titulo}</div>)}
                    {evs.length > 3 && <div className="text-[11px] text-muted-foreground">+{evs.length - 3}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <Panel title="Agenda do mês">
          <ul className="max-h-[600px] space-y-2 overflow-y-auto">
            {events.map((e) => (
              <li key={e.key} className="rounded-lg border p-2 text-sm">
                <div className="flex items-center justify-between gap-2"><span className="font-semibold">{e.date.slice(8, 10)}/{e.date.slice(5, 7)}</span><Pill tone={toneOf(TIPO_ATIVIDADE, e.tipo)}>{labelOf(TIPO_ATIVIDADE, e.tipo)}</Pill></div>
                <p className="mt-1 font-medium">{e.titulo}</p><p className="text-xs text-muted-foreground">{e.sub}</p>
                {e.activity && canManageActivity(isGeneral, isCongLeader, congId, e.activity.congregacao_id) && <div className="mt-2 flex justify-end gap-1">
                  <Button size="icon" variant="ghost" aria-label={`Editar ${e.titulo}`} title="Editar atividade" onClick={() => setEdit(e.activity)}><Pencil /></Button>
                  <Button size="icon" variant="ghost" aria-label={`Excluir ${e.titulo}`} title="Excluir atividade" onClick={() => { if (e.activity && confirm("Excluir atividade?")) remove.mutate(e.activity.id); }}><Trash2 className="text-destructive" /></Button>
                </div>}
              </li>
            ))}
            {events.length === 0 && <li className="text-sm text-muted-foreground">Nada neste período.</li>}
          </ul>
        </Panel>
      </div>
      <EntityDialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? "Editar atividade" : "Nova atividade"} fields={atividadeFields(isCongLeader ? undefined : congs.data ?? [])} initial={edit} saving={save.isPending}
        onSubmit={async (v) => { await save.mutateAsync(activityPayload(v, isCongLeader, congId)); setEdit(null); }} />
    </>
  );
}
