import { createFileRoute } from "@tanstack/react-router";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { useList } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import {
  MEIO_CONTATO, POSICAO_LIDER, STATUS_CONTATO, STATUS_LIDER, STATUS_PRESENCA, TIPO_ATIVIDADE, brl, daysSince, fmtDate, fmtDateTime, labelOf, DIAS_ALERTA_CONTATO,
} from "@/lib/constants";
import { expandOccurrences, frequency, lastContactByLeader } from "@/lib/metrics";
import { exportExcel, exportPDF, type Col } from "@/lib/export";
import { PageHeader, Empty } from "@/components/app/ui-kit";
import { Button } from "@/components/ui/button";
import { monthlyEvolution } from "./adolescentes";

export const Route = createFileRoute("/_authenticated/relatorios")({
  head: () => ({ meta: [{ title: "Relatórios — Gestão CREIO" }, { name: "description", content: "Relatórios estratégicos do setor com exportação em PDF e Excel." }, { property: "og:title", content: "Relatórios — Gestão CREIO" }, { property: "og:description", content: "Relatórios estratégicos do setor com exportação em PDF e Excel." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: RelPage,
});

type Rep = { title: string; desc: string; cols: Col[]; rows: () => Record<string, unknown>[]; show: boolean };

function RelPage() {
  const { isCongLeader } = useAuth();
  if (isCongLeader) return <Empty>Os relatórios gerais são exclusivos da liderança do setor.</Empty>;
  return <RelPageInner />;
}

function RelPageInner() {
  const { canViewFinance, has } = useAuth();
  const cad = has("admin", "coord_geral", "coord_setorial", "secretaria");
  const lideres = useList("lideres", "*, congregacoes(nome)", "nome", true);
  const contatos = useList("contatos", "*, lideres(nome)", "data", false);
  const presencas = useList("presencas", "*, lideres(nome), reunioes(titulo, data)");
  const congs = useList("congregacoes", "*", "nome", true);
  const atividades = useList("atividades", "*, congregacoes(nome)", "data", true);
  const movs = useList("movimentos", "*", "data", false);
  const contagens = useList("contagens", "congregacao_id,data,quantidade", "data", true);

  const L = lideres.data ?? [];
  const last = lastContactByLeader(contatos.data ?? []);
  const freq = frequency(presencas.data ?? []);
  const today = new Date().toISOString().slice(0, 10);

  const reps: Rep[] = [
    { title: "Todos os líderes", desc: "Cadastro completo dos líderes", show: cad,
      cols: [{ key: "nome", label: "Nome" }, { key: "cong", label: "Congregação" }, { key: "posicao", label: "Posição" }, { key: "whatsapp", label: "WhatsApp" }, { key: "pastor", label: "Pastor" }, { key: "qtd_adolescentes", label: "Adolescentes" }, { key: "status", label: "Situação" }, { key: "data_inicio", label: "Desde" }],
      rows: () => L.map((l) => ({ ...l, cong: l.congregacoes?.nome, posicao: labelOf(POSICAO_LIDER, l.posicao), status: labelOf(STATUS_LIDER, l.status), data_inicio: fmtDate(l.data_inicio) })) },
    { title: "Contatos realizados", desc: "Histórico completo de contatos", show: cad,
      cols: [{ key: "data", label: "Data" }, { key: "lider", label: "Líder" }, { key: "responsavel", label: "Responsável" }, { key: "assunto", label: "Assunto" }, { key: "meio", label: "Meio" }, { key: "respondeu", label: "Respondeu" }, { key: "status", label: "Status" }],
      rows: () => (contatos.data ?? []).map((c) => ({ ...c, data: fmtDate(c.data), lider: c.lideres?.nome, meio: labelOf(MEIO_CONTATO, c.meio), respondeu: c.respondeu ? "Sim" : "Não", status: labelOf(STATUS_CONTATO, c.status) })) },
    { title: "Líderes sem contato recente", desc: `Sem contato há ${DIAS_ALERTA_CONTATO}+ dias ou nunca contatados`, show: cad,
      cols: [{ key: "nome", label: "Líder" }, { key: "cong", label: "Congregação" }, { key: "ultimo", label: "Último contato" }, { key: "dias", label: "Dias" }],
      rows: () => L.filter((l) => { const lc = last.get(l.id); return !lc || (daysSince(lc.data) ?? 0) >= DIAS_ALERTA_CONTATO; })
        .map((l) => { const lc = last.get(l.id); return { nome: l.nome, cong: l.congregacoes?.nome, ultimo: lc ? fmtDate(lc.data) : "Nunca", dias: lc ? daysSince(lc.data) : "—" }; }) },
    { title: "Presença nas reuniões", desc: "Frequência e percentual de participação", show: true,
      cols: [{ key: "nome", label: "Líder" }, { key: "total", label: "Reuniões" }, { key: "presente", label: "Presenças" }, { key: "justificada", label: "Faltas justificadas" }, { key: "nao_justificada", label: "Faltas não justificadas" }, { key: "pct", label: "Participação" }],
      rows: () => L.map((l) => { const f = freq.get(l.id) ?? { total: 0, presente: 0, justificada: 0, nao_justificada: 0 }; return { nome: l.nome, ...f, pct: (f.total ? Math.round((f.presente / f.total) * 100) : 0) + "%" }; }) },
    { title: "Faltas justificadas e não justificadas", desc: "Detalhe de cada falta com motivo", show: true,
      cols: [{ key: "reuniao", label: "Reunião" }, { key: "data", label: "Data" }, { key: "lider", label: "Líder" }, { key: "status", label: "Classificação" }, { key: "justificativa", label: "Motivo" }, { key: "registrado_por", label: "Registrado por" }],
      rows: () => (presencas.data ?? []).filter((p) => ["ausente", "justificada", "nao_justificada"].includes(p.status))
        .map((p) => ({ ...p, reuniao: p.reunioes?.titulo, data: fmtDateTime(p.reunioes?.data), lider: p.lideres?.nome, status: labelOf(STATUS_PRESENCA, p.status) })) },
    { title: "Adolescentes por congregação", desc: "Quantidade atual e auxiliares", show: cad,
      cols: [{ key: "nome", label: "Congregação" }, { key: "qtd_adolescentes", label: "Adolescentes" }, { key: "qtd_auxiliares", label: "Auxiliares" }],
      rows: () => [...(congs.data ?? [])].sort((a, b) => b.qtd_adolescentes - a.qtd_adolescentes) },
    { title: "Atividades realizadas", desc: "Atividades marcadas como realizadas", show: true,
      cols: [{ key: "data", label: "Data" }, { key: "titulo", label: "Atividade" }, { key: "tipo", label: "Tipo" }, { key: "cong", label: "Congregação" }],
      rows: () => (atividades.data ?? []).filter((a) => a.realizada || (a.recorrencia === "nenhuma" && a.data < today)).map((a) => ({ data: fmtDate(a.data), titulo: a.titulo, tipo: labelOf(TIPO_ATIVIDADE, a.tipo), cong: a.congregacoes?.nome ?? "Setor" })) },
    { title: "Eventos futuros", desc: "Próximos 90 dias", show: true,
      cols: [{ key: "data", label: "Data" }, { key: "titulo", label: "Atividade" }, { key: "tipo", label: "Tipo" }, { key: "cong", label: "Congregação" }],
      rows: () => expandOccurrences(atividades.data ?? [], new Date(), new Date(Date.now() + 90 * 86400000)).map((a) => ({ data: fmtDate(a.ocorrencia), titulo: a.titulo, tipo: labelOf(TIPO_ATIVIDADE, a.tipo), cong: a.congregacoes?.nome ?? "Setor" })) },
    { title: "Relatório financeiro", desc: "Todas as movimentações do caixa", show: canViewFinance,
      cols: [{ key: "data", label: "Data" }, { key: "tipo", label: "Tipo" }, { key: "descricao", label: "Descrição" }, { key: "categoria", label: "Categoria" }, { key: "responsavel", label: "Responsável" }, { key: "forma_pagamento", label: "Forma" }, { key: "valor", label: "Valor" }, { key: "situacao", label: "Situação" }],
      rows: () => (movs.data ?? []).filter((m) => !m.congregacao_id).map((m) => ({ ...m, data: fmtDate(m.data), tipo: m.tipo === "entrada" ? "Entrada" : "Saída", valor: brl(m.valor) })) },
    { title: "Crescimento do setor", desc: "Evolução mensal de adolescentes (12 meses)", show: cad,
      cols: [{ key: "mes", label: "Mês" }, { key: "total", label: "Total de adolescentes" }],
      rows: () => monthlyEvolution(contagens.data ?? []) },
  ];

  return (
    <>
      <PageHeader title="Relatórios e indicadores" subtitle="Visão estratégica do setor — exporte em PDF ou Excel" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {reps.filter((r) => r.show).map((r) => (
          <div key={r.title} className="flex flex-col rounded-xl border bg-card p-5 shadow-card">
            <h3 className="font-display font-semibold">{r.title}</h3>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{r.desc}</p>
            <p className="mt-2 text-xs text-muted-foreground">{r.rows().length} registros</p>
            <div className="mt-4 flex gap-2">
              <Button size="sm" onClick={() => exportPDF(r.title, r.cols, r.rows())}><FileDown /> PDF</Button>
              <Button size="sm" variant="outline" onClick={() => exportExcel(r.title, r.cols, r.rows())}><FileSpreadsheet /> Excel</Button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
