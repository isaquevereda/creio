import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, Link2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useList, useRemove, useSave } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { STATUS_LIDER, labelOf, toneOf, fmtDate, daysSince, STATUS_CONTATO } from "@/lib/constants";
import { lastContactByLeader, leaderAlert } from "@/lib/metrics";
import { DataTable, Empty, EntityDialog, NewButton, PageHeader, Pill, type Field } from "@/components/app/ui-kit";

export const Route = createFileRoute("/_authenticated/lideres")({
  head: () => ({ meta: [{ title: "Líderes — Gestão CREIO" }, { name: "description", content: "Cadastro e acompanhamento dos líderes de adolescentes." }, { property: "og:title", content: "Líderes — Gestão CREIO" }, { property: "og:description", content: "Cadastro e acompanhamento dos líderes de adolescentes." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: LideresPage,
});

export function liderFields(congs: { id: string; nome: string }[]): Field[] {
  return [
    { name: "nome", label: "Nome do 1º líder", required: true, full: true },
    { name: "telefone", label: "Telefone", type: "tel" },
    { name: "whatsapp", label: "WhatsApp", type: "tel" },
    { name: "congregacao_id", label: "Igreja / congregação", type: "select", options: congs.map((c) => ({ value: c.id, label: c.nome })) },
    { name: "pastor", label: "Pastor responsável" },
    { name: "qtd_adolescentes", label: "Quantidade de adolescentes", type: "number" },
    { name: "data_nascimento", label: "Data de nascimento", type: "date" },
    { name: "data_inicio", label: "Assumiu a liderança em", type: "date" },
    { name: "status", label: "Situação", type: "select", options: STATUS_LIDER, required: true },
    { name: "segundo_lider_nome", label: "2º Líder (opcional)" },
    { name: "segundo_lider_whatsapp", label: "WhatsApp do 2º líder (opcional)", type: "tel" },
    { name: "observacoes", label: "Observações gerais", type: "textarea" },
  ];
}

export async function syncSecondLeader(
  congregacaoId: string | null | undefined,
  pastor: string | null | undefined,
  qtdAdolescentes: number | null | undefined,
  segundoNome: string | null | undefined,
  segundoWhatsapp: string | null | undefined,
  existingSecondId?: string,
) {
  const nome = typeof segundoNome === "string" ? segundoNome.trim() : "";
  const whatsapp = typeof segundoWhatsapp === "string" && segundoWhatsapp.trim() ? segundoWhatsapp.trim() : null;
  if (!congregacaoId) return;

  if (!nome) {
    if (existingSecondId) {
      await supabase.from("lideres").delete().eq("id", existingSecondId);
    }
    return;
  }

  if (existingSecondId) {
    await supabase
      .from("lideres")
      .update({ nome, whatsapp, pastor: pastor ?? null, qtd_adolescentes: Number(qtdAdolescentes ?? 0) })
      .eq("id", existingSecondId);
  } else {
    await supabase.from("lideres").insert({
      nome,
      whatsapp,
      congregacao_id: congregacaoId,
      pastor: pastor ?? null,
      qtd_adolescentes: Number(qtdAdolescentes ?? 0),
      posicao: "2",
      status: "ativo",
    });
  }
}

const ALERT_OPTS = [
  { value: "sem_contato", label: "Nunca contatado" },
  { value: "atrasado", label: "Sem contato recente" },
  { value: "pendente", label: "Contato pendente" },
  { value: "ok", label: "Em dia" },
];

function LideresPage() {
  const { isGeneral, isCongLeader } = useAuth();
  if (isCongLeader) return <Empty>Os acessos setoriais são exclusivos da coordenação e equipe do setor.</Empty>;
  return <LideresPageInner isGeneral={isGeneral} />;
}

function LideresPageInner({ isGeneral }: { isGeneral: boolean }) {
  const isCongLeader = false;
  const qc = useQueryClient();
  const lideres = useList("lideres", "*, congregacoes(nome, endereco)", "nome", true);
  const congs = useList("congregacoes", "id,nome", "nome", true);
  const contatos = useList("contatos", "lider_id,data,status,created_at");
  const save = useSave("lideres", "Líder salvo");
  const del = useRemove("lideres");
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const last = useMemo(() => lastContactByLeader(contatos.data ?? []), [contatos.data]);
  const allLideres = lideres.data ?? [];
  const secondByCong = useMemo(() => {
    const map = new Map<string, (typeof allLideres)[number]>();
    for (const l of allLideres) {
      if (l.posicao === "2" && l.congregacao_id) map.set(l.congregacao_id, l);
    }
    return map;
  }, [allLideres]);

  const rows = allLideres
    .filter((l) => l.posicao !== "2")
    .map((l) => {
      const lc = last.get(l.id);
      const segundo = l.congregacao_id ? secondByCong.get(l.congregacao_id) ?? null : null;
      return { ...l, _last: lc, _alert: leaderAlert(lc) ?? "ok", _segundo: segundo };
    });
  const alertCount = rows.filter((r) => r._alert !== "ok" && r.status === "ativo").length;

  const openEdit = (r: (typeof rows)[number]) => {
    setEdit({
      ...r,
      segundo_lider_nome: r._segundo?.nome ?? "",
      segundo_lider_whatsapp: r._segundo?.whatsapp ?? "",
      _existingSecondId: r._segundo?.id,
    });
    setOpen(true);
  };

  return (
    <>
      <PageHeader
        title="Líderes das congregações"
        subtitle="Perfis, situação e acompanhamento de relacionamento"
        actions={
          !isCongLeader && (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/cadastro`);
                  toast.success("Link de cadastro copiado!");
                }}
              >
                <Link2 /> Copiar link de cadastro
              </Button>
              <NewButton onClick={() => { setEdit({ status: "ativo" }); setOpen(true); }}>Novo líder</NewButton>
            </>
          )
        }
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
        onEdit={isCongLeader ? undefined : openEdit}
        onDelete={isGeneral ? (r) => del.mutate(r.id) : undefined}
        filters={[
          { key: "status", label: "Situação", options: STATUS_LIDER },
          { key: "congregacao_id", label: "Congregação", options: (congs.data ?? []).map((c) => ({ value: c.id, label: c.nome })) },
          { key: "_alert", label: "Acompanhamento", options: ALERT_OPTS },
        ]}
        cols={[
          { key: "nome", label: "1º Líder", render: (r) => <span className="font-semibold text-foreground">{r.nome}</span> },
          { key: "segundo", label: "2º Líder", text: (r) => r._segundo?.nome ?? "", render: (r) => r._segundo ? <span className="text-foreground">{r._segundo.nome}</span> : <span className="text-muted-foreground">—</span> },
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
        onSubmit={async (v) => {
          const { segundo_lider_nome, segundo_lider_whatsapp, ...main } = v;
          await save.mutateAsync({ ...main, posicao: "1" });
          await syncSecondLeader(
            main.congregacao_id as string | null,
            main.pastor as string | null,
            main.qtd_adolescentes as number | null,
            segundo_lider_nome as string | null,
            segundo_lider_whatsapp as string | null,
            edit?._existingSecondId as string | undefined,
          );
          await qc.invalidateQueries({ queryKey: ["lideres"] });
          setOpen(false);
        }}
      />
    </>
  );
}
