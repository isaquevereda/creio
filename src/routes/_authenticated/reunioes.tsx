import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useList, useRemove, useSave } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { fmtDateTime } from "@/lib/constants";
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
  const { isGeneral } = useAuth();
  const reunioes = useList("reunioes", "*, presencas(status)", "data", false);
  const lideres = useList("lideres", "id,nome,congregacoes(nome)", "nome", true);
  const presencas = useList("presencas", "lider_id,status");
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

  return (
    <>
      <PageHeader title="Reuniões e presença" subtitle="Agenda setorial, pautas e frequência dos líderes" actions={isGeneral && <NewButton onClick={() => { setEdit({}); setOpen(true); }}>Nova reunião</NewButton>} />
      <DataTable
        rows={reunioes.data ?? []}
        exportTitle="Reuniões"
        onRowClick={(r) => navigate({ to: "/reunioes/$id", params: { id: r.id } })}
        onEdit={isGeneral ? (r) => { setEdit({ ...r, data: r.data?.slice(0, 16) }); setOpen(true); } : undefined}
        onDelete={isGeneral ? (r) => del.mutate(r.id) : undefined}
        cols={[
          { key: "titulo", label: "Reunião", render: (r) => <span className="font-semibold">{r.titulo}</span> },
          { key: "data", label: "Data", text: (r) => fmtDateTime(r.data) },
          { key: "local", label: "Local", text: (r) => r.local ?? "" },
          { key: "pres", label: "Presentes", text: (r) => `${(r.presencas ?? []).filter((p: { status: string }) => p.status === "presente").length} / ${(r.presencas ?? []).length}` },
        ]}
      />
      <Panel title="Relatório de frequência por líder" className="mt-6">
        <DataTable
          rows={freqRows}
          exportTitle="Frequência dos líderes"
          cols={[
            { key: "nome", label: "Líder" },
            { key: "cong", label: "Congregação", text: (r) => r.congregacoes?.nome ?? "" },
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
      <EntityDialog open={open} onOpenChange={setOpen} title={edit?.id ? "Editar reunião" : "Nova reunião"} fields={fields} initial={edit} saving={save.isPending}
        onSubmit={async (v) => { await save.mutateAsync({ ...v, data: new Date(String(v.data)).toISOString() }); setOpen(false); }} />
    </>
  );
}
