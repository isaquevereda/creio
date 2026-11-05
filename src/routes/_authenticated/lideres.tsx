import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { useList, useRemove, useSave } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { STATUS_LIDER, labelOf, toneOf, fmtDate, daysSince, STATUS_CONTATO } from "@/lib/constants";
import { lastContactByLeader, leaderAlert } from "@/lib/metrics";
import { DataTable, EntityDialog, NewButton, PageHeader, Pill, type Field } from "@/components/app/ui-kit";

export const Route = createFileRoute("/_authenticated/lideres")({
  head: () => ({ meta: [{ title: "Líderes — Gestão CREIO" }, { name: "description", content: "Cadastro e acompanhamento dos líderes de adolescentes." }, { property: "og:title", content: "Líderes — Gestão CREIO" }, { property: "og:description", content: "Cadastro e acompanhamento dos líderes de adolescentes." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: LideresPage,
});

export function liderFields(congs: { id: string; nome: string }[]): Field[] {
  return [
    { name: "nome", label: "Nome completo", required: true, full: true },
    { name: "telefone", label: "Telefone", type: "tel" },
    { name: "whatsapp", label: "WhatsApp", type: "tel" },
    { name: "congregacao_id", label: "Igreja / congregação", type: "select", options: congs.map((c) => ({ value: c.id, label: c.nome })) },
    { name: "pastor", label: "Pastor responsável" },
    { name: "qtd_adolescentes", label: "Quantidade de adolescentes", type: "number" },
    { name: "data_inicio", label: "Assumiu a liderança em", type: "date" },
    { name: "status", label: "Situação", type: "select", options: STATUS_LIDER, required: true },
    { name: "observacoes", label: "Observações gerais", type: "textarea" },
  ];
}

const ALERT_OPTS = [
  { value: "sem_contato", label: "Nunca contatado" },
  { value: "atrasado", label: "Sem contato recente" },
  { value: "pendente", label: "Contato pendente" },
  { value: "ok", label: "Em dia" },
];

function LideresPage() {
  const { isGeneral, isCongLeader } = useAuth();
  const lideres = useList("lideres", "*, congregacoes(nome, endereco)", "nome", true);
  const congs = useList("congregacoes", "id,nome", "nome", true);
  const contatos = useList("contatos", "lider_id,data,status,created_at");
  const save = useSave("lideres", "Líder salvo");
  const del = useRemove("lideres");
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const last = useMemo(() => lastContactByLeader(contatos.data ?? []), [contatos.data]);
  const rows = (lideres.data ?? []).map((l) => {
    const lc = last.get(l.id);
    return { ...l, _last: lc, _alert: leaderAlert(lc) ?? "ok" };
  });
  const alertCount = rows.filter((r) => r._alert !== "ok" && r.status === "ativo").length;

  return (
    <>
      <PageHeader
        title="Líderes das congregações"
        subtitle="Perfis, situação e acompanhamento de relacionamento"
        actions={!isCongLeader && <NewButton onClick={() => { setEdit({ status: "ativo" }); setOpen(true); }}>Novo líder</NewButton>}
      />
      {alertCount > 0 && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-warning/50 bg-warning/15 p-4 text-sm text-warning-foreground">
          <AlertTriangle className="size-5" />
          <span><b>{alertCount}</b> líder(es) ativo(s) precisam de acompanhamento (sem contato recente ou com retorno pendente).</span>
        </div>
      )}
      <DataTable
        rows={rows}
        exportTitle="Relatório de líderes"
        onRowClick={(r) => navigate({ to: "/lideres/$id", params: { id: r.id } })}
        onEdit={isCongLeader ? undefined : (r) => { setEdit(r); setOpen(true); }}
        onDelete={isGeneral ? (r) => del.mutate(r.id) : undefined}
        filters={[
          { key: "status", label: "Situação", options: STATUS_LIDER },
          { key: "congregacao_id", label: "Congregação", options: (congs.data ?? []).map((c) => ({ value: c.id, label: c.nome })) },
          { key: "_alert", label: "Acompanhamento", options: ALERT_OPTS },
        ]}
        cols={[
          { key: "nome", label: "Nome", render: (r) => <span className="font-semibold text-foreground">{r.nome}</span> },
          { key: "congregacao", label: "Congregação", text: (r) => r.congregacoes?.nome ?? "", render: (r) => r.congregacoes?.nome ?? "—" },
          { key: "whatsapp", label: "WhatsApp", text: (r) => r.whatsapp ?? "" },
          { key: "qtd_adolescentes", label: "Adolesc.", text: (r) => String(r.qtd_adolescentes) },
          { key: "status", label: "Situação", text: (r) => labelOf(STATUS_LIDER, r.status), render: (r) => <Pill tone={toneOf(STATUS_LIDER, r.status)}>{labelOf(STATUS_LIDER, r.status)}</Pill> },
          {
            key: "ultimo", label: "Último contato",
            text: (r) => (r._last ? `${fmtDate(r._last.data)} (${labelOf(STATUS_CONTATO, r._last.status)})` : "Nunca"),
            render: (r) => {
              if (!r._last) return <Pill tone="danger">Nunca contatado</Pill>;
              const d = daysSince(r._last.data);
              return (
                <div className="flex flex-col gap-1">
                  <span>{fmtDate(r._last.data)} <span className="text-xs text-muted-foreground">({d}d)</span></span>
                  {r._alert === "atrasado" && <Pill tone="danger">Sem contato recente</Pill>}
                  {r._alert === "pendente" && <Pill tone={toneOf(STATUS_CONTATO, r._last.status)}>{labelOf(STATUS_CONTATO, r._last.status)}</Pill>}
                </div>
              );
            },
          },
        ]}
      />
      <EntityDialog
        open={open}
        onOpenChange={setOpen}
        title={edit?.id ? "Editar líder" : "Novo líder"}
        fields={liderFields(congs.data ?? [])}
        initial={edit}
        saving={save.isPending}
        onSubmit={async (v) => { await save.mutateAsync(v); setOpen(false); }}
      />
    </>
  );
}
