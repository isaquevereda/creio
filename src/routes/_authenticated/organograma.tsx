import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useList, useRemove, useSave, uploadFile, signedUrl } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { FUNCOES_EQUIPE, toOpts } from "@/lib/constants";
import { DataTable, EntityDialog, NewButton, PageHeader, Panel, Pill, Empty, type Field } from "@/components/app/ui-kit";

export const Route = createFileRoute("/_authenticated/organograma")({
  head: () => ({ meta: [{ title: "Organograma e liderança — Gestão CREIO" }, { name: "description", content: "Equipe interna e coordenação setorial do CREIO." }, { property: "og:title", content: "Organograma e liderança — Gestão CREIO" }, { property: "og:description", content: "Equipe interna e coordenação setorial do CREIO." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: OrgPage,
});

type M = { id: string; nome: string; funcao: string | null; superior_id: string | null; categoria: string; foto_url: string | null; status: string; area: string | null };

function Avatar({ path, nome }: { path: string | null; nome: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => { if (path) signedUrl(path).then(setUrl); }, [path]);
  return url ? <img src={url} alt={nome} className="size-12 rounded-full object-cover" /> : (
    <div className="grid size-12 place-items-center rounded-full bg-primary/10 font-display font-bold text-primary">{nome.split(" ").map((p) => p[0]).slice(0, 2).join("")}</div>
  );
}

function Node({ m, all }: { m: M; all: M[] }) {
  const kids = all.filter((x) => x.superior_id === m.id);
  return (
    <div className="flex flex-col items-center">
      <div className={`w-44 rounded-xl border bg-card p-3 text-center shadow-card ${m.categoria === "coordenacao" ? "border-accent" : ""}`}>
        <div className="flex justify-center"><Avatar path={m.foto_url} nome={m.nome} /></div>
        <p className="mt-2 text-sm font-semibold leading-tight">{m.nome}</p>
        <p className="text-xs text-muted-foreground">{m.funcao ?? "—"}</p>
        {m.categoria === "coordenacao" && <span className="mt-1 inline-block"><Pill tone="warning">Coord. setorial</Pill></span>}
      </div>
      {kids.length > 0 && (
        <>
          <div className="h-5 w-px bg-border" />
          <div className="flex gap-4 border-t border-border pt-5">{kids.map((k) => <Node key={k.id} m={k} all={all} />)}</div>
        </>
      )}
    </div>
  );
}

function OrgPage() {
  const { has } = useAuth();
  const canEdit = has("admin", "coord_geral");
  const equipe = useList("equipe", "*", "nome", true);
  const congs = useList("congregacoes", "id,nome,coordenador_id");
  const lideres = useList("lideres", "id,congregacao_id");
  const contatos = useList("contatos", "lider_id");
  const save = useSave("equipe", "Integrante salvo");
  const del = useRemove("equipe");
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null);
  const [open, setOpen] = useState(false);
  const all = (equipe.data ?? []) as M[];
  const roots = all.filter((m) => !m.superior_id || !all.some((x) => x.id === m.superior_id));

  const fields: Field[] = [
    { name: "nome", label: "Nome completo", required: true, full: true },
    { name: "categoria", label: "Categoria", type: "select", required: true, options: [{ value: "interna", label: "Equipe interna" }, { value: "coordenacao", label: "Coordenação setorial" }] },
    { name: "funcao", label: "Função", type: "select", options: [...toOpts(FUNCOES_EQUIPE), { value: "Coordenador setorial", label: "Coordenador setorial" }] },
    { name: "telefone", label: "Telefone", type: "tel" },
    { name: "area", label: "Área de atuação / responsabilidade" },
    { name: "superior_id", label: "Responde a", type: "select", options: all.filter((m) => m.id !== edit?.id).map((m) => ({ value: m.id, label: m.nome })) },
    { name: "status", label: "Status", type: "select", required: true, options: [{ value: "ativo", label: "Ativo" }, { value: "inativo", label: "Inativo" }] },
    { name: "foto", label: "Fotografia", type: "file" },
    { name: "responsabilidades", label: "Responsabilidades", type: "textarea" },
  ];

  const coordRows = all.filter((m) => m.categoria === "coordenacao").map((m) => {
    const cs = (congs.data ?? []).filter((c) => c.coordenador_id === m.id);
    const ids = new Set(cs.map((c) => c.id));
    const ls = (lideres.data ?? []).filter((l) => l.congregacao_id && ids.has(l.congregacao_id));
    const lids = new Set(ls.map((l) => l.id));
    return { ...m, _congs: cs.map((c) => c.nome).join(", "), _lid: ls.length, _cont: (contatos.data ?? []).filter((c) => lids.has(c.lider_id)).length };
  });

  return (
    <>
      <PageHeader title="Organograma e liderança" subtitle="Equipe interna do CREIO e coordenação setorial" actions={canEdit && <NewButton onClick={() => { setEdit({ categoria: "interna", status: "ativo" }); setOpen(true); }}>Novo integrante</NewButton>} />
      <Panel title="Estrutura organizacional" className="mb-6">
        {roots.length === 0 ? <Empty>Cadastre os integrantes e defina a quem cada um responde.</Empty> : (
          <div className="overflow-x-auto pb-4"><div className="flex min-w-max justify-center gap-8">{roots.map((r) => <Node key={r.id} m={r} all={all} />)}</div></div>
        )}
      </Panel>
      <h2 className="mb-3 text-lg font-bold">Equipe interna</h2>
      <DataTable rows={all.filter((m) => m.categoria === "interna")} exportTitle="Equipe interna"
        onEdit={canEdit ? (r) => { setEdit(r); setOpen(true); } : undefined} onDelete={canEdit ? (r) => del.mutate(r.id) : undefined}
        cols={[
          { key: "nome", label: "Nome", render: (r) => <div className="flex items-center gap-3"><Avatar path={r.foto_url} nome={r.nome} /><span className="font-semibold">{r.nome}</span></div> },
          { key: "funcao", label: "Função", text: (r) => r.funcao ?? "" },
          { key: "area", label: "Área", text: (r) => r.area ?? "" },
          { key: "telefone", label: "Telefone", text: (r) => (r as M & { telefone?: string }).telefone ?? "" },
          { key: "status", label: "Status", text: (r) => r.status, render: (r) => <Pill tone={r.status === "ativo" ? "success" : "muted"}>{r.status}</Pill> },
        ]} />
      <h2 className="mb-3 mt-8 text-lg font-bold">Coordenação setorial</h2>
      <DataTable rows={coordRows} exportTitle="Coordenação setorial"
        onEdit={canEdit ? (r) => { setEdit(r); setOpen(true); } : undefined} onDelete={canEdit ? (r) => del.mutate(r.id) : undefined}
        cols={[
          { key: "nome", label: "Coordenador", render: (r) => <span className="font-semibold">{r.nome}</span> },
          { key: "area", label: "Área de responsabilidade", text: (r) => r.area ?? "" },
          { key: "_congs", label: "Congregações acompanhadas", text: (r) => r._congs || "—" },
          { key: "_lid", label: "Líderes", text: (r) => String(r._lid) },
          { key: "_cont", label: "Contatos registrados", text: (r) => String(r._cont) },
        ]} />
      <p className="mt-2 text-xs text-muted-foreground">Vincule congregações a um coordenador no perfil da congregação. Para restringir o acesso do coordenador, associe sua conta em Usuários.</p>
      <EntityDialog open={open} onOpenChange={setOpen} title={edit?.id ? "Editar integrante" : "Novo integrante"} fields={fields} initial={edit} saving={save.isPending}
        onSubmit={async (v, files) => {
          const out = { ...v };
          if (files.foto) out.foto_url = await uploadFile(files.foto, "fotos");
          delete out.foto;
          await save.mutateAsync(out);
          setOpen(false);
        }} />
    </>
  );
}
