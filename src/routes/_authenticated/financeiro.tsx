import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownCircle, ArrowUpCircle, Paperclip, Target, Wallet } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { useList, useRemove, useSave, uploadFile, openFile } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { CATEGORIA_SAIDA, FORMA_PAGAMENTO, ORIGEM_ENTRADA, brl, fmtDate, toOpts } from "@/lib/constants";
import { cashflow, financeSummary } from "@/lib/finance";
import { DataTable, EntityDialog, PageHeader, Panel, Pill, Stat, Empty, type Field } from "@/components/app/ui-kit";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/financeiro")({
  head: () => ({ meta: [{ title: "Financeiro — Gestão CREIO" }, { name: "description", content: "Caixa, entradas, saídas e planejamento financeiro do CREIO." }, { property: "og:title", content: "Financeiro — Gestão CREIO" }, { property: "og:description", content: "Caixa, entradas, saídas e planejamento financeiro do CREIO." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: FinPage,
});

const movFields = (tipo: string): Field[] => [
  { name: "data", label: tipo === "entrada" ? "Data da entrada" : "Data da despesa", type: "date", required: true },
  { name: "valor", label: "Valor (R$)", type: "number", required: true },
  { name: "descricao", label: "Descrição", required: true, full: true },
  { name: "categoria", label: tipo === "entrada" ? "Origem do recurso" : "Categoria", type: "select", options: toOpts(tipo === "entrada" ? ORIGEM_ENTRADA : CATEGORIA_SAIDA), required: true },
  { name: "responsavel", label: tipo === "entrada" ? "Responsável pelo recebimento" : "Responsável pelo pagamento" },
  { name: "forma_pagamento", label: "Forma de pagamento", type: "select", options: toOpts(FORMA_PAGAMENTO) },
  { name: "situacao", label: "Situação", type: "select", required: true, options: [{ value: "realizado", label: "Realizado" }, { value: "previsto", label: tipo === "entrada" ? "Previsto (a receber)" : "Previsto (a pagar)" }] },
  { name: "comprovante", label: "Comprovante", type: "file" },
  { name: "observacoes", label: "Observações", type: "textarea" },
];

const acaoFields: Field[] = [
  { name: "nome", label: "Ação", required: true, full: true, placeholder: "Ex.: venda de alimentos" },
  { name: "data_prevista", label: "Data prevista", type: "date" },
  { name: "responsavel", label: "Responsável" },
  { name: "meta", label: "Meta de arrecadação (R$)", type: "number" },
  { name: "arrecadado", label: "Valor arrecadado (R$)", type: "number" },
  { name: "despesas", label: "Despesas da ação (R$)", type: "number" },
  { name: "observacoes", label: "Observações", type: "textarea" },
];

function FinPage() {
  const { canFinance, isCongLeader, congId } = useAuth();
  const movsAll = useList("movimentos", "*", "data", false);
  const acoesAll = useList("acoes_financeiras", "*", "data_prevista", true);
  const congs = useList("congregacoes", "id,nome", "nome", true);
  // caixa: "geral" (CREIO), "todos" (consolidado) ou id da congregação
  const [caixa, setCaixa] = useState<string>("geral");
  const box = isCongLeader ? congId ?? "" : caixa;
  const inBox = (r: any) => (box === "todos" ? true : box === "geral" ? !r.congregacao_id : r.congregacao_id === box);
  const movs = { data: (movsAll.data ?? []).filter(inBox) };
  const acoes = { data: (acoesAll.data ?? []).filter(inBox) };
  const boxCong = box === "geral" || box === "todos" ? null : box;
  const save = useSave("movimentos", "Movimentação salva");
  const del = useRemove("movimentos");
  const saveA = useSave("acoes_financeiras", "Ação salva");
  const delA = useRemove("acoes_financeiras");
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [aEdit, setAEdit] = useState<Record<string, unknown> | null>(null);

  if (!canFinance && !isCongLeader) return <Empty>Você não tem acesso ao módulo financeiro.</Empty>;
  const all = movs.data ?? [];
  const s = financeSummary(all);
  const flow = cashflow(all);
  const today = new Date().toISOString().slice(0, 10);
  const tipo = String(edit?.tipo ?? "entrada");

  const movCols = [
    { key: "data", label: "Data", text: (r: any) => fmtDate(r.data) },
    { key: "descricao", label: "Descrição", render: (r: any) => <span className="font-medium">{r.descricao}</span>, text: (r: any) => r.descricao },
    { key: "categoria", label: "Origem/Categoria", text: (r: any) => r.categoria ?? "" },
    { key: "responsavel", label: "Responsável", text: (r: any) => r.responsavel ?? "" },
    { key: "forma_pagamento", label: "Forma", text: (r: any) => r.forma_pagamento ?? "" },
    { key: "valor", label: "Valor", text: (r: any) => brl(r.valor), render: (r: any) => <span className={r.tipo === "entrada" ? "font-semibold text-success" : "font-semibold text-destructive"}>{r.tipo === "entrada" ? "+" : "−"} {brl(r.valor)}</span> },
    { key: "situacao", label: "Situação", text: (r: any) => r.situacao, render: (r: any) => (
      <div className="flex items-center gap-2">
        <Pill tone={r.situacao === "realizado" ? "success" : r.data < today ? "danger" : "warning"}>{r.situacao === "realizado" ? "Realizado" : r.data < today ? "Vencido" : "Previsto"}</Pill>
        {r.comprovante_path && <button onClick={(e) => { e.stopPropagation(); openFile(r.comprovante_path); }} aria-label="Comprovante"><Paperclip className="size-4 text-primary" /></button>}
      </div>
    ) },
  ];

  const congName = (cid: string) => (congs.data ?? []).find((c) => c.id === cid)?.nome ?? "Congregação";
  const porCong = (congs.data ?? []).map((c) => ({ id: c.id, nome: c.nome, ...financeSummary((movsAll.data ?? []).filter((m) => m.congregacao_id === c.id)) }));
  const title = isCongLeader ? `Financeiro — ${congName(box)}` : box === "todos" ? "Comparativo dos caixas (independentes)" : box === "geral" ? "Caixa geral do CREIO" : `Caixa — ${congName(box)}`;

  return (
    <>
      {!isCongLeader && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Caixa:</span>
          <select aria-label="Selecionar caixa" className="h-9 rounded-md border border-input bg-background px-3 text-sm" value={caixa} onChange={(e) => setCaixa(e.target.value)}>
            <option value="todos">Visão comparativa (cada caixa separado)</option>
            <option value="geral">Caixa geral do CREIO</option>
            {(congs.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
      )}
      <PageHeader title={title} subtitle={isCongLeader ? "Caixa exclusivo da sua congregação" : "Previsões, movimentações e ações de arrecadação"}
        actions={box !== "todos" && <>
          <Button onClick={() => setEdit({ tipo: "entrada", data: today, situacao: "realizado" })}><ArrowUpCircle /> Nova entrada</Button>
          <Button variant="outline" onClick={() => setEdit({ tipo: "saida", data: today, situacao: "realizado" })}><ArrowDownCircle /> Nova saída</Button>
        </>} />
      {box !== "todos" && <><div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Saldo atual do caixa" value={brl(s.saldo)} icon={<Wallet className="size-4" />} tone={s.saldo >= 0 ? "success" : "danger"} />
        <Stat label="Entradas no mês" value={brl(s.entMes)} tone="success" />
        <Stat label="Saídas no mês" value={brl(s.saiMes)} tone="danger" />
        <Stat label="Resultado mensal" value={brl(s.resultado)} tone={s.resultado >= 0 ? "success" : "danger"} />
        <Stat label="Valores a receber" value={brl(s.aReceber)} tone="info" />
        <Stat label="Contas a pagar" value={brl(s.aPagar)} tone="warning" />
        <Stat label="Saldo previsto" value={brl(s.saldoPrevisto)} hint="Saldo + a receber − a pagar" />
        <Stat label="Movimentações" value={all.length} />
      </div></>}
      {box === "todos" && (
        <Panel title="Saldo por caixa" className="mb-6">
          <DataTable rows={[{ id: "geral", nome: "Caixa geral do CREIO", ...financeSummary((movsAll.data ?? []).filter((m) => !m.congregacao_id)) }, ...porCong]} exportTitle="Saldo por caixa"
            cols={[
              { key: "nome", label: "Caixa", render: (r: any) => <button className="font-medium text-primary hover:underline" onClick={() => setCaixa(r.id)}>{r.nome}</button>, text: (r: any) => r.nome },
              { key: "saldo", label: "Saldo", text: (r: any) => brl(r.saldo) },
              { key: "entMes", label: "Entradas no mês", text: (r: any) => brl(r.entMes) },
              { key: "saiMes", label: "Saídas no mês", text: (r: any) => brl(r.saiMes) },
              { key: "saldoPrevisto", label: "Saldo previsto", text: (r: any) => brl(r.saldoPrevisto) },
            ]} />
        </Panel>
      )}
      {box !== "todos" && <><Panel title="Fluxo de caixa (6 meses)" className="mb-6">
        <div className="h-64"><ResponsiveContainer><BarChart data={flow}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="mes" fontSize={11} /><YAxis fontSize={11} /><Tooltip formatter={(v) => brl(Number(v))} /><Legend /><Bar dataKey="entradas" name="Entradas" fill="var(--chart-3)" radius={[4, 4, 0, 0]} /><Bar dataKey="saidas" name="Saídas" fill="var(--chart-5)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
      </Panel>
      <Tabs defaultValue="todas">
        <TabsList className="mb-3 flex-wrap">
          <TabsTrigger value="todas">Histórico</TabsTrigger>
          <TabsTrigger value="entradas">Entradas</TabsTrigger>
          <TabsTrigger value="saidas">Saídas</TabsTrigger>
          <TabsTrigger value="previstos">A pagar / receber</TabsTrigger>
          <TabsTrigger value="acoes">Planejamento</TabsTrigger>
        </TabsList>
        {([
          ["todas", all], ["entradas", all.filter((m) => m.tipo === "entrada")], ["saidas", all.filter((m) => m.tipo === "saida")], ["previstos", all.filter((m) => m.situacao === "previsto")],
        ] as const).map(([k, rows]) => (
          <TabsContent key={k} value={k}>
            <DataTable rows={rows as any[]} cols={movCols} exportTitle={`Financeiro - ${k}`} onEdit={(r) => setEdit(r)} onDelete={(r) => del.mutate(r.id)}
              filters={[{ key: "categoria", label: "Categoria", options: toOpts([...ORIGEM_ENTRADA, ...CATEGORIA_SAIDA]) }]} />
          </TabsContent>
        ))}
        <TabsContent value="acoes">
          {box !== "todos" && <div className="mb-3 flex justify-end"><Button onClick={() => setAEdit({})}><Target /> Nova ação</Button></div>}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {(acoes.data ?? []).map((a) => {
              const liq = Number(a.arrecadado) - Number(a.despesas);
              const pct = Number(a.meta) ? Math.min(100, Math.round((liq / Number(a.meta)) * 100)) : 0;
              const ok = liq >= Number(a.meta) && Number(a.meta) > 0;
              return (
                <div key={a.id} className="rounded-xl border bg-card p-4 shadow-card">
                  <div className="flex items-start justify-between gap-2">
                    <div><p className="font-semibold">{a.nome}</p><p className="text-xs text-muted-foreground">{fmtDate(a.data_prevista)} · {a.responsavel ?? "—"}</p></div>
                    <Pill tone={ok ? "success" : "warning"}>{ok ? "Meta alcançada" : "Em andamento"}</Pill>
                  </div>
                  <div className="mt-3 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-accent" style={{ width: `${Math.max(0, pct)}%` }} /></div>
                  <dl className="mt-3 grid grid-cols-2 gap-1 text-xs">
                    <dt className="text-muted-foreground">Meta</dt><dd className="text-right">{brl(a.meta)}</dd>
                    <dt className="text-muted-foreground">Arrecadado</dt><dd className="text-right">{brl(a.arrecadado)}</dd>
                    <dt className="text-muted-foreground">Despesas</dt><dd className="text-right">{brl(a.despesas)}</dd>
                    <dt className="font-semibold">Resultado líquido</dt><dd className="text-right font-semibold">{brl(liq)}</dd>
                  </dl>
                  <div className="mt-3 flex gap-3 text-xs">
                    <button className="text-primary hover:underline" onClick={() => setAEdit(a)}>Editar</button>
                    <button className="text-destructive hover:underline" onClick={() => confirm("Excluir ação?") && delA.mutate(a.id)}>Excluir</button>
                  </div>
                </div>
              );
            })}
          </div>
          {(acoes.data ?? []).length === 0 && <Empty>Nenhuma ação de arrecadação planejada.</Empty>}
        </TabsContent>
      </Tabs></>}
      <EntityDialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={tipo === "entrada" ? "Entrada" : "Saída"} fields={movFields(tipo)} initial={edit} saving={save.isPending}
        onSubmit={async (v, files) => {
          const out: Record<string, unknown> = { ...v, tipo };
          if (!v.id) out.congregacao_id = boxCong;
          if (files.comprovante) out.comprovante_path = await uploadFile(files.comprovante, boxCong ? `cong/${boxCong}/comprovantes` : "comprovantes");
          await save.mutateAsync(out);
          setEdit(null);
        }} />
      <EntityDialog open={!!aEdit} onOpenChange={(o) => !o && setAEdit(null)} title="Ação de arrecadação" fields={acaoFields} initial={aEdit} saving={saveA.isPending}
        onSubmit={async (v) => { await saveA.mutateAsync(v.id ? v : { ...v, congregacao_id: boxCong }); setAEdit(null); }} />
    </>
  );
}
