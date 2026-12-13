import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useList, useRemove, useSave } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { fmtDateTime, STATUS_PRESENCA } from "@/lib/constants";
import { frequency } from "@/lib/metrics";
import { DataTable, EntityDialog, NewButton, PageHeader, Panel, type Field } from "@/components/app/ui-kit";

export const Route = createFileRoute("/_authenticated/reunioes")({
  head: () => ({ meta: [{ title: "Reuniões e presença — Gestão CREIO" }, { name: "description", content: "Reuniões setoriais e controle de presença dos líderes." }, { property: "og:title", content: "Reuniões e presença — Gestão CREIO" }, { property: "og:description", content: "Reuniões setoriais e controle de presença dos líderes." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ReunioesPage,
});

const fields: Field[] = [
  { name: "titulo", label: "Título", required: true, full: true },
  { name: "data", label: "Data e horário", type: "datetime-local", required: true },
  { name: "local", label: "Local" },
  { name: "pauta", label: "Pauta da reunião", type: "textarea" },
];

function ReunioesPage() {
  const { canMeetings, isCongLeader, liderId } = useAuth();
  const reunioes = useList("reunioes", "*, presencas(status)", "data", false);
  const lideres = useList("lideres", "id,nome,congregacoes(nome)", "nome", true);
  const presencas = useList("presencas", "lider_id,status,reuniao_id");
  const save = useSave("reunioes", "Reunião salva");
  const del = useRemove("reunioes");
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const freq = frequency(presencas.data ?? []);

  const freqRows = (lideres.data ?? []).map((l) => {
    const f = freq.get(l.id) ?? { total: 0, presente: 0, justificada: 0, nao_justificada: 0 };
    return { ...l, ...f, pct: f.total ? Math.round((f.presente / f.total) * 100) : 0 };
  });

  const mine = (presencas.data ?? []).filter((p) => p.lider_id === liderId);
  const myStatus = (reuniaoId: string) => mine.find((p) => p.reuniao_id === reuniaoId)?.status as string | undefined;
  const myF = liderId ? freq.get(liderId) ?? { total: 0, presente: 0, justificada: 0, nao_justificada: 0 } : null;
  const statusLabel = (s?: string) => STATUS_PRESENCA.find((o) => o.value === s)?.label ?? "Sem registro";
  const statusClass = (s?: string) => s === "presente" ? "bg-primary/15 text-primary" : s === "aguardando" || !s ? "bg-muted text-muted-foreground" : "bg-destructive/15 text-destructive";

  return (
    <>
      <PageHeader title="Reuniões e presença" subtitle="Agenda setorial, pautas e frequência dos líderes" actions={canMeetings && <NewButton onClick={() => { setEdit({}); setOpen(true); }}>Nova reunião</NewButton>} />
      <DataTable
        rows={reunioes.data ?? []}
        exportTitle="Reuniões"
        onRowClick={(r) => navigate({ to: "/reunioes/$id", params: { id: r.id } })}
        onEdit={canMeetings ? (r) => { setEdit({ ...r, data: r.data?.slice(0, 16) }); setOpen(true); } : undefined}
        onDelete={canMeetings ? (r) => del.mutate(r.id) : undefined}
        cols={[
          { key: "titulo", label: "Reunião", render: (r) => <span className="font-semibold">{r.titulo}</span> },
          { key: "data", label: "Data", text: (r) => fmtDateTime(r.data), render: (r) => fmtDateTime(r.data) },
          { key: "local", label: "Local", text: (r) => r.local ?? "" },
          ...(isCongLeader
            ? [{ key: "minha", label: "Minha presença", text: (r: any) => statusLabel(myStatus(r.id)), render: (r: any) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(myStatus(r.id))}`}>{statusLabel(myStatus(r.id))}</span> }]
            : [{
                key: "pres",
                label: "Presentes",
                text: (r: any) => `${(r.presencas ?? []).filter((p: { status: string }) => p.status === "presente").length} / ${(r.presencas ?? []).length}`,
                render: (r: any) => {
                  const total = (r.presencas ?? []).length;
                  const presCount = (r.presencas ?? []).filter((p: { status: string }) => p.status === "presente").length;
                  return (
                    <div className="flex items-center gap-3">
                      <span>{presCount} / {total}</span>
                      <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">Fazer chamada →</span>
                    </div>
                  );
                },
              }]),
        ]}
      />
      {isCongLeader ? (
      <Panel title="Minha frequência" className="mt-6">
        {myF ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[["Reuniões", myF.total], ["Presenças", myF.presente], ["Faltas justif.", myF.justificada], ["Faltas não justif.", myF.nao_justificada]].map(([l, v]) => (
              <div key={l} className="rounded-lg border bg-card p-3"><div className="text-xs text-muted-foreground">{l}</div><div className="font-display text-2xl font-bold">{v}</div></div>
            ))}
            <div className="col-span-2 text-sm text-muted-foreground sm:col-span-4">Participação: <b className="text-foreground">{myF.total ? Math.round((myF.presente / myF.total) * 100) : 0}%</b></div>
          </div>
        ) : <p className="text-sm text-muted-foreground">Sua conta ainda não está vinculada ao seu cadastro de líder. Peça ao administrador para fazer o vínculo em Usuários.</p>}
      </Panel>
      ) : (
      <Panel title="Relatório de frequência por líder" className="mt-6">
        <DataTable
          rows={freqRows}
          exportTitle="Frequência dos líderes"
          cols={[
            { key: "nome", label: "Líder" },
            { key: "cong", label: "Congregação", text: (r) => r.congregacoes?.nome ?? "", render: (r) => r.congregacoes?.nome ?? "—" },
            { key: "total", label: "Reuniões", text: (r) => String(r.total) },
            { key: "presente", label: "Presenças", text: (r) => String(r.presente) },
            { key: "justificada", label: "Faltas justif.", text: (r) => String(r.justificada) },
            { key: "nao_justificada", label: "Faltas não justif.", text: (r) => String(r.nao_justificada) },
            { key: "pct", label: "Participação", text: (r) => `${r.pct}%`, render: (r) => (
              <div className="flex items-center gap-2"><div className="h-2 w-20 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${r.pct}%` }} /></div>{r.pct}%</div>
            ) },
          ]}
        />
      </Panel>
      )}
      <EntityDialog open={open} onOpenChange={setOpen} title={edit?.id ? "Editar reunião" : "Nova reunião"} fields={fields} initial={edit} saving={save.isPending}
        onSubmit={async (v) => { await save.mutateAsync({ ...v, data: new Date(String(v.data)).toISOString() }); setOpen(false); }} />
    </>
  );
}
