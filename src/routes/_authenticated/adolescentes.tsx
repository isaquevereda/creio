import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line } from "recharts";
import { useList, useRemove, useSave } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { SITUACAO_ADOL, labelOf, toneOf, fmtDate } from "@/lib/constants";
import { DataTable, EntityDialog, NewButton, PageHeader, Panel, Pill, Stat } from "@/components/app/ui-kit";

export const Route = createFileRoute("/_authenticated/adolescentes")({
  head: () => ({ meta: [{ title: "Adolescentes — Gestão CREIO" }, { name: "description", content: "Cadastro e crescimento de adolescentes por congregação." }, { property: "og:title", content: "Adolescentes — Gestão CREIO" }, { property: "og:description", content: "Cadastro e crescimento de adolescentes por congregação." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AdolPage,
});

/** Total do setor por mês: soma da última contagem de cada congregação até o fim do mês. */
export function monthlyEvolution(contagens: { congregacao_id: string; data: string; quantidade: number }[], months = 12) {
  const out: { mes: string; total: number }[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
    const endIso = end.toISOString().slice(0, 10);
    const last = new Map<string, { data: string; q: number }>();
    for (const c of contagens) if (c.data <= endIso) {
      const cur = last.get(c.congregacao_id);
      if (!cur || c.data > cur.data) last.set(c.congregacao_id, { data: c.data, q: c.quantidade });
    }
    out.push({ mes: end.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }), total: [...last.values()].reduce((s, x) => s + x.q, 0) });
  }
  return out;
}

function AdolPage() {
  const { isCongLeader, congId } = useAuth();
  const adol = useList("adolescentes", "*, congregacoes(nome), lideres(nome)", "nome", true);
  const congs = useList("congregacoes", "id,nome,qtd_adolescentes", "nome", true);
  const lideres = useList("lideres", "id,nome", "nome", true);
  const contagens = useList("contagens", "congregacao_id,data,quantidade", "data", true);
  const save = useSave("adolescentes", "Adolescente salvo");
  const del = useRemove("adolescentes");
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [open, setOpen] = useState(false);

  const total = (congs.data ?? []).reduce((s, c) => s + (c.qtd_adolescentes ?? 0), 0);
  const byCong = [...(congs.data ?? [])].sort((a, b) => b.qtd_adolescentes - a.qtd_adolescentes).map((c) => ({ nome: c.nome, qtd: c.qtd_adolescentes }));
  const evo = monthlyEvolution(contagens.data ?? []);
  const diff = evo.length > 1 ? evo[evo.length - 1].total - evo[evo.length - 2].total : 0;

  return (
    <>
      <PageHeader title="Adolescentes" subtitle="Quantidade, crescimento e cadastros individuais" actions={<NewButton onClick={() => { setEdit({ situacao: "ativo", congregacao_id: isCongLeader ? congId : null }); setOpen(true); }}>Novo adolescente</NewButton>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label={isCongLeader ? "Total na congregação" : "Total no setor"} value={total} />
        <Stat label="Cadastros individuais" value={adol.data?.length ?? 0} />
        <Stat label="Variação no mês" value={(diff > 0 ? "+" : "") + diff} tone={diff >= 0 ? "success" : "danger"} />
        <Stat label={isCongLeader ? "Congregação" : "Maior congregação"} value={byCong[0]?.nome ?? "—"} hint={byCong[0] ? `${byCong[0].qtd} adolescentes` : undefined} />
      </div>
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Por congregação">
          <div className="h-64"><ResponsiveContainer><BarChart data={byCong.slice(0, 12)}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="nome" fontSize={10} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip /><Bar dataKey="qtd" name="Adolescentes" fill="var(--chart-1)" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </Panel>
        <Panel title={isCongLeader ? "Evolução mensal da congregação" : "Evolução mensal do setor"}>
          <div className="h-64"><ResponsiveContainer><LineChart data={evo}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="mes" fontSize={11} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip /><Line dataKey="total" name="Total" stroke="var(--chart-2)" strokeWidth={2.5} /></LineChart></ResponsiveContainer></div>
          <p className="mt-2 text-xs text-muted-foreground">Atualize a quantidade no perfil de cada congregação para alimentar este gráfico.</p>
        </Panel>
      </div>
      <DataTable
        rows={adol.data ?? []}
        exportTitle="Adolescentes"
        onEdit={(r) => { setEdit(r); setOpen(true); }}
        onDelete={(r) => del.mutate(r.id)}
        filters={[
          { key: "situacao", label: "Situação", options: SITUACAO_ADOL },
          { key: "congregacao_id", label: "Congregação", options: (congs.data ?? []).map((c) => ({ value: c.id, label: c.nome })) },
        ]}
        cols={[
          { key: "nome", label: "Nome", render: (r) => <span className="font-semibold">{r.nome}</span> },
          { key: "cong", label: "Congregação", text: (r) => r.congregacoes?.nome ?? "" },
          { key: "lider", label: "Líder", text: (r) => r.lideres?.nome ?? "" },
          { key: "nascimento", label: "Nascimento", text: (r) => fmtDate(r.nascimento) },
          { key: "data_entrada", label: "Entrada", text: (r) => fmtDate(r.data_entrada) },
          { key: "situacao", label: "Situação", text: (r) => labelOf(SITUACAO_ADOL, r.situacao), render: (r) => <Pill tone={toneOf(SITUACAO_ADOL, r.situacao)}>{labelOf(SITUACAO_ADOL, r.situacao)}</Pill> },
        ]}
      />
      <EntityDialog open={open} onOpenChange={setOpen} title={edit?.id ? "Editar adolescente" : "Novo adolescente"} initial={edit} saving={save.isPending}
        fields={[
          { name: "nome", label: "Nome completo", required: true, full: true },
          { name: "congregacao_id", label: "Congregação", type: "select", required: isCongLeader, options: (congs.data ?? []).map((c) => ({ value: c.id, label: c.nome })) },
          { name: "lider_id", label: "Líder responsável", type: "select", options: (lideres.data ?? []).map((c) => ({ value: c.id, label: c.nome })) },
          { name: "nascimento", label: "Data de nascimento", type: "date" },
          { name: "data_entrada", label: "Entrada no grupo", type: "date" },
          { name: "situacao", label: "Situação", type: "select", options: SITUACAO_ADOL, required: true },
          { name: "observacoes", label: "Observações", type: "textarea" },
        ]}
        onSubmit={async (v) => { await save.mutateAsync(v); setOpen(false); }} />
    </>
  );
}
