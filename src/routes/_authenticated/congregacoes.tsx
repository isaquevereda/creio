import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useList, useRemove, useSave } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { SITUACAO_CONG, fmtDate, labelOf, toneOf } from "@/lib/constants";
import { expandOccurrences } from "@/lib/metrics";
import { DataTable, Empty, EntityDialog, NewButton, PageHeader, Pill, type Field } from "@/components/app/ui-kit";

export const Route = createFileRoute("/_authenticated/congregacoes")({
  head: () => ({ meta: [{ title: "Congregações — Gestão CREIO" }, { name: "description", content: "Perfis, rotinas e atividades das congregações do setor." }, { property: "og:title", content: "Congregações — Gestão CREIO" }, { property: "og:description", content: "Perfis, rotinas e atividades das congregações do setor." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: CongregacoesPage,
});

export function congFields(): Field[] {
  return [
    { name: "nome", label: "Nome da congregação", required: true, full: true },
    { name: "endereco", label: "Endereço", full: true },
    { name: "pastor", label: "Pastor responsável" },
    { name: "situacao", label: "Situação da congregação", type: "select", options: SITUACAO_CONG, required: true },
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
  const { isGeneral, isCongLeader } = useAuth();
  if (isCongLeader) return <Empty>Os acessos setoriais são exclusivos da coordenação e equipe do setor.</Empty>;
  return <CongregacoesPageInner isGeneral={isGeneral} />;
}

function CongregacoesPageInner({ isGeneral }: { isGeneral: boolean }) {
  const congs = useList("congregacoes", "*", "nome", true);
  const lideres = useList("lideres", "*");
  const adol = useList("adolescentes", "id,congregacao_id,situacao");
  const atividades = useList("atividades", "congregacao_id,data,recorrencia");
  const save = useSave("congregacoes", "Congregação salva");
  const del = useRemove("congregacoes");
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const now = new Date();
  const in30 = new Date(Date.now() + 30 * 86400000);

  const rows = (congs.data ?? []).map((c) => {
    const h = congHealth(c.id, atividades.data ?? [], lideres.data ?? []);
    const ativos = (lideres.data ?? [])
      .filter((l) => l.congregacao_id === c.id && l.status === "ativo")
      .sort((a, b) => (a.posicao ?? "1").localeCompare(b.posicao ?? "1"));
    const _lider = ativos.map((l) => `${l.posicao === "2" ? "2º" : "1º"}: ${l.nome}`).join(" · ");
    const ownAt = (atividades.data ?? []).filter((a) => a.congregacao_id === c.id);
    const prox = expandOccurrences(ownAt, now, in30)[0] ?? null;
    const situacao = c.situacao || (h.regular ? "regular" : ativos.length === 0 ? "sem_lider" : "acompanhar");
    const reais = (adol.data ?? []).filter((a) => a.congregacao_id === c.id && a.situacao === "ativo").length;
    return { ...c, _h: h, _situacao: situacao, _lider, _ativos: ativos, _prox: prox, _reais: reais };
  });

  return (
    <>
      <PageHeader title="Congregações" subtitle="Perfil, rotina e andamento das atividades de cada igreja" actions={isGeneral && <NewButton onClick={() => { setEdit({ situacao: "acompanhar" }); setOpen(true); }}>Nova congregação</NewButton>} />
      <DataTable
        rows={rows}
        exportTitle="Congregações do setor"
        onRowClick={(r) => navigate({ to: "/congregacoes/$id", params: { id: r.id } })}
        onEdit={(r) => { setEdit({ ...r, situacao: r._situacao }); setOpen(true); }}
        onDelete={isGeneral ? (r) => del.mutate(r.id) : undefined}
        filters={[
          { key: "_situacao", label: "Situação", options: SITUACAO_CONG },
        ]}
        cols={[
          { key: "nome", label: "Congregação", render: (r) => <span className="font-semibold">{r.nome}</span> },
          { key: "pastor", label: "Pastor", text: (r) => r.pastor ?? "" },
          {
            key: "lider",
            label: "Líder de adolescentes",
            text: (r) => r._lider ?? "",
            render: (r) =>
              r._ativos.length > 0 ? (
                <div className="flex flex-col gap-0.5 text-sm">
                  {r._ativos.map((l) => (
                    <span key={l.id}>
                      <span className="text-xs font-medium text-muted-foreground">{l.posicao === "2" ? "2º" : "1º"}: </span>
                      <span>{l.nome}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-destructive">Sem líder ativo</span>
              ),
          },
          {
            key: "qtd_adolescentes",
            label: "Adolesc. (Real / Base)",
            text: (r) => `${r._reais} / ${r.qtd_adolescentes}`,
            render: (r) => (
              <span>
                <b className="text-foreground">{r._reais}</b>
                <span className="text-muted-foreground"> / {r.qtd_adolescentes}</span>
              </span>
            ),
          },
          {
            key: "prox_trabalho",
            label: "Próx. trabalho (30d)",
            text: (r) => (r._prox ? `${fmtDate(r._prox.ocorrencia)} — ${r._prox.titulo}` : "Nenhum previsto"),
            render: (r) =>
              r._prox ? (
                <Pill tone="info">{fmtDate(r._prox.ocorrencia)} · {r._prox.titulo}</Pill>
              ) : (
                <span className="text-xs text-muted-foreground">Nenhum previsto</span>
              ),
          },
          { key: "situacao", label: "Situação", text: (r) => labelOf(SITUACAO_CONG, r._situacao), render: (r) => <Pill tone={toneOf(SITUACAO_CONG, r._situacao)}>{labelOf(SITUACAO_CONG, r._situacao)}</Pill> },
        ]}
      />
      <EntityDialog
        open={open}
        onOpenChange={setOpen}
        title={edit?.id ? "Editar congregação" : "Nova congregação"}
        fields={congFields()}
        initial={edit}
        saving={save.isPending}
        onSubmit={async (v) => { await save.mutateAsync(v); setOpen(false); }}
      />
    </>
  );
}
