import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useList, useRemove, useSave } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { expandOccurrences } from "@/lib/metrics";
import { DataTable, EntityDialog, NewButton, PageHeader, Pill, type Field } from "@/components/app/ui-kit";

export const Route = createFileRoute("/_authenticated/congregacoes")({
  head: () => ({ meta: [{ title: "Congregações — Gestão CREIO" }, { name: "description", content: "Perfis, rotinas e atividades das congregações do setor." }, { property: "og:title", content: "Congregações — Gestão CREIO" }, { property: "og:description", content: "Perfis, rotinas e atividades das congregações do setor." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: CongregacoesPage,
});

export function congFields(coords: { id: string; nome: string }[]): Field[] {
  return [
    { name: "nome", label: "Nome da congregação", required: true, full: true },
    { name: "endereco", label: "Endereço", full: true },
    { name: "pastor", label: "Pastor responsável" },
    { name: "coordenador_id", label: "Coordenador setorial", type: "select", options: coords.map((c) => ({ value: c.id, label: c.nome })) },
    { name: "qtd_adolescentes", label: "Quantidade atual de adolescentes", type: "number" },
    { name: "qtd_auxiliares", label: "Quantidade de auxiliares", type: "number" },
    { name: "cultos", label: "Dias e horários dos cultos", type: "textarea" },
    { name: "ensaios", label: "Dias de ensaios", type: "textarea" },
    { name: "reunioes_adolescentes", label: "Dias de reuniões com adolescentes", type: "textarea" },
    { name: "programacao_mensal", label: "Programação mensal", type: "textarea" },
    { name: "trabalhos_evangelisticos", label: "Trabalhos evangelísticos", type: "textarea" },
    { name: "projetos", label: "Projetos em andamento", type: "textarea" },
    { name: "observacoes", label: "Observações", type: "textarea" },
  ];
}

/** Uma congregação é "regular" quando tem rotina recorrente, líder ativo e atividade prevista nos próximos 30 dias. */
export function congHealth(congId: string, atividades: { congregacao_id: string | null; data: string; recorrencia: string }[], lideres: { congregacao_id: string | null; status: string }[]) {
  const own = atividades.filter((a) => a.congregacao_id === congId);
  const recorrentes = own.filter((a) => a.recorrencia !== "nenhuma").length;
  const now = new Date();
  const in30 = new Date(Date.now() + 30 * 86400000);
  const proximas = expandOccurrences(own, now, in30).length;
  const liderAtivo = lideres.some((l) => l.congregacao_id === congId && l.status === "ativo");
  const regular = recorrentes > 0 && proximas > 0 && liderAtivo;
  return { regular, recorrentes, proximas, liderAtivo };
}

function CongregacoesPage() {
  const { isGeneral } = useAuth();
  const congs = useList("congregacoes", "*, equipe(nome)", "nome", true);
  const coords = useList("equipe", "id,nome,categoria", "nome", true);
  const lideres = useList("lideres", "id,nome,congregacao_id,status");
  const atividades = useList("atividades", "congregacao_id,data,recorrencia");
  const save = useSave("congregacoes", "Congregação salva");
  const del = useRemove("congregacoes");
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const coordOpts = (coords.data ?? []).filter((c) => c.categoria === "coordenacao");

  const rows = (congs.data ?? []).map((c) => {
    const h = congHealth(c.id, atividades.data ?? [], lideres.data ?? []);
    const lider = (lideres.data ?? []).find((l) => l.congregacao_id === c.id && l.status === "ativo");
    return { ...c, _h: h, _situacao: h.regular ? "regular" : "acompanhar", _lider: lider?.nome };
  });

  return (
    <>
      <PageHeader title="Congregações" subtitle="Perfil, rotina e saúde das atividades de cada igreja" actions={isGeneral && <NewButton onClick={() => { setEdit({}); setOpen(true); }}>Nova congregação</NewButton>} />
      <DataTable
        rows={rows}
        exportTitle="Congregações do setor"
        onRowClick={(r) => navigate({ to: "/congregacoes/$id", params: { id: r.id } })}
        onEdit={(r) => { setEdit(r); setOpen(true); }}
        onDelete={isGeneral ? (r) => del.mutate(r.id) : undefined}
        filters={[
          { key: "_situacao", label: "Situação", options: [{ value: "regular", label: "Trabalho regular" }, { value: "acompanhar", label: "Precisa de acompanhamento" }] },
          { key: "coordenador_id", label: "Coordenador", options: coordOpts.map((c) => ({ value: c.id, label: c.nome })) },
        ]}
        cols={[
          { key: "nome", label: "Congregação", render: (r) => <span className="font-semibold">{r.nome}</span> },
          { key: "pastor", label: "Pastor", text: (r) => r.pastor ?? "" },
          { key: "lider", label: "Líder de adolescentes", text: (r) => r._lider ?? "" , render: (r) => r._lider ?? <span className="text-destructive">Sem líder ativo</span> },
          { key: "coord", label: "Coordenador", text: (r) => r.equipe?.nome ?? "" },
          { key: "qtd_adolescentes", label: "Adolesc.", text: (r) => String(r.qtd_adolescentes) },
          { key: "situacao", label: "Situação", text: (r) => (r._h.regular ? "Regular" : "Acompanhar"), render: (r) => r._h.regular ? <Pill tone="success">Trabalho regular</Pill> : <Pill tone="warning">Precisa de acompanhamento</Pill> },
        ]}
      />
      <EntityDialog
        open={open}
        onOpenChange={setOpen}
        title={edit?.id ? "Editar congregação" : "Nova congregação"}
        fields={congFields(coordOpts)}
        initial={edit}
        saving={save.isPending}
        onSubmit={async (v) => { await save.mutateAsync(v); setOpen(false); }}
      />
    </>
  );
}
