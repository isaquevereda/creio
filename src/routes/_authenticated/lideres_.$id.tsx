import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, MessageSquarePlus, Phone, MapPin, Church } from "lucide-react";
import { useList, useRemove, useSave } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import {
  MEIO_CONTATO, POSICAO_LIDER, STATUS_CONTATO, STATUS_LIDER, STATUS_PRESENCA, labelOf, toneOf, fmtDate, fmtDateTime, daysSince, DIAS_ALERTA_CONTATO,
} from "@/lib/constants";
import { useQueryClient } from "@tanstack/react-query";
import { EntityDialog, Panel, Pill, Stat, Empty, type Field } from "@/components/app/ui-kit";
import { Button } from "@/components/ui/button";
import { liderFields, syncSecondLeader } from "./lideres";

export const Route = createFileRoute("/_authenticated/lideres_/$id")({
  head: () => ({ meta: [{ title: "Perfil do líder — Gestão CREIO" }, { name: "description", content: "Perfil, histórico de contatos e presença do líder." }, { property: "og:title", content: "Perfil do líder — Gestão CREIO" }, { property: "og:description", content: "Perfil, histórico de contatos e presença do líder." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: LiderProfile,
});

const contatoFields: Field[] = [
  { name: "data", label: "Data do contato", type: "date", required: true },
  { name: "responsavel", label: "Quem realizou o contato", required: true },
  { name: "assunto", label: "Assunto tratado", required: true, full: true },
  { name: "meio", label: "Meio de contato", type: "select", options: MEIO_CONTATO, required: true },
  { name: "status", label: "Status do contato", type: "select", options: STATUS_CONTATO, required: true },
  { name: "conversa", label: "O que foi conversado", type: "textarea" },
  { name: "respondeu", label: "O líder respondeu", type: "checkbox" },
  { name: "resposta", label: "Resposta apresentada", type: "textarea" },
];

function LiderProfile() {
  const { id } = Route.useParams();
  const { user, isGeneral, has, isCongLeader } = useAuth();
  const qc = useQueryClient();
  const lideres = useList("lideres", "*, congregacoes(id, nome, endereco)");
  const congs = useList("congregacoes", "id,nome", "nome", true);
  const contatos = useList("contatos", "*", "data", false);
  const presencas = useList("presencas", "*, reunioes(titulo, data)");
  const saveContato = useSave("contatos", "Contato registrado no histórico");
  const delContato = useRemove("contatos");
  const saveLider = useSave("lideres", "Líder atualizado");
  const [cOpen, setCOpen] = useState(false);
  const [lOpen, setLOpen] = useState(false);
  const [cEdit, setCEdit] = useState<Record<string, unknown> | null>(null);

  const l = lideres.data?.find((x) => x.id === id);
  if (lideres.isLoading) return <Empty>Carregando…</Empty>;
  if (!l) return <Empty>Líder não encontrado ou sem permissão de acesso.</Empty>;

  const segundo = l.congregacao_id
    ? (lideres.data ?? []).find((x) => x.congregacao_id === l.congregacao_id && x.posicao === "2" && x.id !== l.id) ?? null
    : null;

  const hist = (contatos.data ?? []).filter((c) => c.lider_id === id).sort((a, b) => (b.data + b.created_at).localeCompare(a.data + a.created_at));
  const pres = (presencas.data ?? []).filter((p) => p.lider_id === id).sort((a, b) => (b.reunioes?.data ?? "").localeCompare(a.reunioes?.data ?? ""));
  const valid = pres.filter((p) => p.status !== "aguardando");
  const presentes = valid.filter((p) => p.status === "presente").length;
  const pct = valid.length ? Math.round((presentes / valid.length) * 100) : 0;
  const lastDays = hist[0] ? daysSince(hist[0].data) : null;

  return (
    <>
      <Link to="/lideres" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Líderes</Link>
      <div className="mb-6 flex flex-col gap-4 rounded-xl bg-brand p-6 text-primary-foreground shadow-card md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{l.nome}</h1>
            <Pill tone={toneOf(POSICAO_LIDER, l.posicao)}>{labelOf(POSICAO_LIDER, l.posicao)}</Pill>
            <Pill tone={toneOf(STATUS_LIDER, l.status)}>{labelOf(STATUS_LIDER, l.status)}</Pill>
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-sm text-primary-foreground/80">
            {l.congregacoes && <Link to="/congregacoes/$id" params={{ id: l.congregacoes.id }} className="flex items-center gap-1 hover:underline"><Church className="size-4" /> {l.congregacoes.nome}</Link>}
            {l.congregacoes?.endereco && <span className="flex items-center gap-1"><MapPin className="size-4" /> {l.congregacoes.endereco}</span>}
            {(l.whatsapp || l.telefone) && <span className="flex items-center gap-1"><Phone className="size-4" /> {l.whatsapp || l.telefone}</span>}
          </div>
        </div>
        <div className="flex gap-2">
          {l.whatsapp && <Button variant="secondary" asChild><a href={`https://wa.me/55${l.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a></Button>}
          {!isCongLeader && <Button variant="secondary" onClick={() => setLOpen(true)}>Editar perfil</Button>}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Adolescentes" value={l.qtd_adolescentes} />
        <Stat label="Na liderança desde" value={fmtDate(l.data_inicio)} />
        <Stat label="Último contato" value={lastDays === null ? "Nunca" : `${lastDays} dias`} tone={lastDays === null || lastDays >= DIAS_ALERTA_CONTATO ? "danger" : "success"} />
        <Stat label="Frequência em reuniões" value={`${pct}%`} hint={`${presentes} de ${valid.length} reuniões`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Histórico de contatos"
          action={!isCongLeader && <Button size="sm" onClick={() => { setCEdit({ data: new Date().toISOString().slice(0, 10), responsavel: user?.email ?? "", status: "aguardando", meio: "whatsapp", lider_id: id }); setCOpen(true); }}><MessageSquarePlus /> Registrar contato</Button>}
        >
          {hist.length === 0 && <Empty>Nenhum contato registrado ainda.</Empty>}
          <ol className="relative space-y-4 border-l-2 border-border pl-6">
            {hist.map((c) => (
              <li key={c.id} className="relative">
                <span className="absolute -left-[31px] top-1 size-3.5 rounded-full border-2 border-card bg-primary" />
                <div className="rounded-lg border p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{c.assunto}</span>
                    <Pill tone={toneOf(STATUS_CONTATO, c.status)}>{labelOf(STATUS_CONTATO, c.status)}</Pill>
                    <span className="ml-auto text-xs text-muted-foreground">{fmtDate(c.data)} · {labelOf(MEIO_CONTATO, c.meio)} · por {c.responsavel ?? "—"}</span>
                  </div>
                  {c.conversa && <p className="mt-2 text-sm text-muted-foreground">{c.conversa}</p>}
                  <p className="mt-2 text-sm">
                    <b>{c.respondeu ? "Respondeu" : "Não respondeu"}</b>
                    {c.resposta && <>: {c.resposta}</>}
                  </p>
                  {isGeneral && (
                    <div className="mt-2 flex gap-3 text-xs">
                      <button className="text-primary hover:underline" onClick={() => { setCEdit(c); setCOpen(true); }}>Atualizar status</button>
                      {has("admin") && <button className="text-destructive hover:underline" onClick={() => confirm("Excluir este contato do histórico?") && delContato.mutate(c.id)}>Excluir</button>}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Panel>

        <div className="space-y-6">
          <Panel title="Informações">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Posição</dt><dd>{labelOf(POSICAO_LIDER, l.posicao)}</dd></div>
              {segundo && <div className="flex justify-between gap-2"><dt className="text-muted-foreground">2º Líder</dt><dd><Link to="/lideres/$id" params={{ id: segundo.id }} className="text-primary hover:underline">{segundo.nome}</Link></dd></div>}
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Nascimento</dt><dd>{fmtDate(l.data_nascimento)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Telefone</dt><dd>{l.telefone ?? "—"}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Pastor</dt><dd>{l.pastor ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Observações</dt><dd className="mt-1 whitespace-pre-wrap">{l.observacoes ?? "—"}</dd></div>
            </dl>
          </Panel>
          <Panel title="Histórico de presença">
            {pres.length === 0 && <Empty>Sem reuniões registradas.</Empty>}
            <ul className="space-y-2">
              {pres.map((p) => (
                <li key={p.id} className="rounded-lg border p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{p.reunioes?.titulo}</span>
                    <Pill tone={toneOf(STATUS_PRESENCA, p.status)}>{labelOf(STATUS_PRESENCA, p.status)}</Pill>
                  </div>
                  <p className="text-xs text-muted-foreground">{fmtDateTime(p.reunioes?.data)}</p>
                  {p.justificativa && <p className="mt-1 text-xs">Justificativa: {p.justificativa} ({fmtDate(p.data_justificativa)}, {p.registrado_por})</p>}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <EntityDialog
        open={cOpen}
        onOpenChange={setCOpen}
        title={cEdit?.id ? "Atualizar contato" : "Registrar novo contato"}
        fields={contatoFields}
        initial={cEdit}
        saving={saveContato.isPending}
        onSubmit={async (v) => { await saveContato.mutateAsync({ ...v, lider_id: id }); setCOpen(false); }}
      />
      <EntityDialog
        open={lOpen}
        onOpenChange={setLOpen}
        title="Editar líder"
        fields={liderFields(congs.data ?? [])}
        initial={{ ...l, segundo_lider_nome: segundo?.nome ?? "", segundo_lider_whatsapp: segundo?.whatsapp ?? "" }}
        saving={saveLider.isPending}
        onSubmit={async (v) => {
          const { congregacoes: _c, segundo_lider_nome, segundo_lider_whatsapp, ...rest } = v as Record<string, unknown>;
          await saveLider.mutateAsync(rest);
          await syncSecondLeader(
            rest.congregacao_id as string | null,
            rest.pastor as string | null,
            rest.qtd_adolescentes as number | null,
            segundo_lider_nome as string | null,
            segundo_lider_whatsapp as string | null,
            segundo?.id,
          );
          await qc.invalidateQueries({ queryKey: ["lideres"] });
          setLOpen(false);
        }}
      />
    </>
  );
}
