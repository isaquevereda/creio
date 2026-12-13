import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line, Legend } from "recharts";
import { useList, useRemove, useSave } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { SIM_NAO, SITUACAO_ADOL, labelOf, toneOf, fmtDate } from "@/lib/constants";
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
  const adol = useList("adolescentes", "*, congregacoes(nome)", "nome", true);
  const congs = useList("congregacoes", "id,nome,qtd_adolescentes", "nome", true);
  const contagens = useList("contagens", "congregacao_id,data,quantidade", "data", true);
  const save = useSave("adolescentes", "Adolescente salvo");
  const del = useRemove("adolescentes");
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [open, setOpen] = useState(false);

  const totalBase = (congs.data ?? []).reduce((s, c) => s + (c.qtd_adolescentes ?? 0), 0);
  const reaisAtivos = (adol.data ?? []).filter((a) => a.situacao === "ativo");
  const realCountByCong = new Map<string, number>();
  for (const a of reaisAtivos) {
    if (a.congregacao_id) realCountByCong.set(a.congregacao_id, (realCountByCong.get(a.congregacao_id) ?? 0) + 1);
  }
  const byCong = [...(congs.data ?? [])]
    .sort((a, b) => b.qtd_adolescentes - a.qtd_adolescentes)
    .map((c) => ({ nome: c.nome, base: c.qtd_adolescentes, real: realCountByCong.get(c.id) ?? 0 }));
  const evo = monthlyEvolution(contagens.data ?? []);
  const diff = evo.length > 1 ? evo[evo.length - 1].total - evo[evo.length - 2].total : 0;

  return (
    <>
      <PageHeader title="Adolescentes" subtitle="Comparativo entre base estimada e cadastros individuais reais" actions={<NewButton onClick={() => { setEdit({ situacao: "ativo", congregacao_id: isCongLeader ? congId : null }); setOpen(true); }}>Novo adolescente</NewButton>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label={isCongLeader ? "Base / Expectativa" : "Base no setor"} value={totalBase} hint="Estimativa informada" />
        <Stat label="Cadastrados (real)" value={reaisAtivos.length} tone="success" hint={`${adol.data?.length ?? 0} total · ${totalBase ? Math.round((reaisAtivos.length / totalBase) * 100) : 0}% da base`} />
        <Stat label="Variação no mês" value={(diff > 0 ? "+" : "") + diff} tone={diff >= 0 ? "success" : "danger"} />
        <Stat label={isCongLeader ? "Congregação" : "Maior congregação"} value={byCong[0]?.nome ?? "—"} hint={byCong[0] ? `Base: ${byCong[0].base} · Real: ${byCong[0].real}` : undefined} />
      </div>
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Por congregação (Base vs Real)">
          <div className="h-64"><ResponsiveContainer><BarChart data={byCong.slice(0, 12)}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="nome" fontSize={10} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip /><Legend /><Bar dataKey="base" name="Base (expectativa)" fill="var(--chart-1)" radius={[6, 6, 0, 0]} /><Bar dataKey="real" name="Cadastrados (real)" fill="var(--chart-3)" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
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
          { key: "cong", label: "Congregação", text: (r) => r.congregacoes?.nome ?? "", render: (r) => r.congregacoes?.nome ?? "—" },
          { key: "nascimento", label: "Nascimento", text: (r) => fmtDate(r.nascimento), render: (r) => fmtDate(r.nascimento) },
          { key: "batizado_aguas", label: "Bat. águas", text: (r) => labelOf(SIM_NAO, r.batizado_aguas), render: (r) => r.batizado_aguas ? <Pill tone={toneOf(SIM_NAO, r.batizado_aguas)}>{labelOf(SIM_NAO, r.batizado_aguas)}</Pill> : "—" },
          { key: "batizado_espirito_santo", label: "Bat. E.S.", text: (r) => labelOf(SIM_NAO, r.batizado_espirito_santo), render: (r) => r.batizado_espirito_santo ? <Pill tone={toneOf(SIM_NAO, r.batizado_espirito_santo)}>{labelOf(SIM_NAO, r.batizado_espirito_santo)}</Pill> : "—" },
          { key: "responsavel_nome", label: "Responsável", text: (r) => r.responsavel_nome ?? "" },
          { key: "responsavel_whatsapp", label: "WhatsApp resp.", text: (r) => r.responsavel_whatsapp ?? "" },
          { key: "situacao", label: "Situação", text: (r) => labelOf(SITUACAO_ADOL, r.situacao), render: (r) => <Pill tone={toneOf(SITUACAO_ADOL, r.situacao)}>{labelOf(SITUACAO_ADOL, r.situacao)}</Pill> },
        ]}
      />
      <EntityDialog open={open} onOpenChange={setOpen} title={edit?.id ? "Editar adolescente" : "Novo adolescente"} initial={edit} saving={save.isPending}
        fields={[
          { name: "nome", label: "Nome completo", required: true, full: true },
          { name: "congregacao_id", label: "Congregação", type: "select", required: isCongLeader, options: (congs.data ?? []).map((c) => ({ value: c.id, label: c.nome })) },
          { name: "situacao", label: "Situação", type: "select", options: SITUACAO_ADOL, required: true },
          { name: "nascimento", label: "Data de nascimento", type: "date" },
          { name: "data_entrada", label: "Entrada no grupo", type: "date" },
          { name: "batizado_aguas", label: "Batizado(a) nas águas?", type: "select", options: SIM_NAO },
          { name: "batizado_espirito_santo", label: "Batizado(a) no Espírito Santo?", type: "select", options: SIM_NAO },
          { name: "responsavel_nome", label: "Nome do responsável (pai, mãe ou responsável)" },
          { name: "responsavel_whatsapp", label: "WhatsApp do responsável", type: "tel" },
          { name: "observacoes", label: "Observações", type: "textarea" },
        ]}
        onSubmit={async (v) => { await save.mutateAsync(v); setOpen(false); }} />
    </>
  );
}
