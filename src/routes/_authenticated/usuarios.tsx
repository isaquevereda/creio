import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { createUserAccount } from "@/lib/users.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useList, useSave } from "@/lib/data";
import { useAuth, type Role } from "@/lib/auth";
import { ROLES, fmtDateTime } from "@/lib/constants";
import { DataTable, EntityDialog, PageHeader, Panel, Pill, Empty } from "@/components/app/ui-kit";

export const Route = createFileRoute("/_authenticated/usuarios")({
  head: () => ({ meta: [{ title: "Usuários e auditoria — Gestão CREIO" }, { name: "description", content: "Níveis de acesso e histórico de alterações." }, { property: "og:title", content: "Usuários e auditoria — Gestão CREIO" }, { property: "og:description", content: "Níveis de acesso e histórico de alterações." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: UsersPage,
});

const ACAO: Record<string, string> = { INSERT: "Criou", UPDATE: "Editou", DELETE: "Excluiu" };

function UsersPage() {
  const { has, user, refresh } = useAuth();
  const isAdmin = has("admin");
  const profiles = useList("profiles", "*", "created_at", true);
  const roles = useList("user_roles", "*", "role", true);
  const equipe = useList("equipe", "id,nome,categoria,user_id", "nome", true);
  const audit = useList("auditoria" as never, "*", "created_at", false);
  const saveEq = useSave("equipe", "Vínculo atualizado");
  const vinculos = useList("vinculos_congregacao", "*", "created_at", true);
  const congs = useList("congregacoes", "id,nome", "nome", true);
  const lideres = useList("lideres", "id,nome,congregacao_id", "nome", true);
  const setVinculo = async (uid: string, congregacao_id: string, lider_id: string | null) => {
    const { error } = congregacao_id
      ? await supabase.from("vinculos_congregacao").upsert({ user_id: uid, congregacao_id, lider_id })
      : await supabase.from("vinculos_congregacao").delete().eq("user_id", uid);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Congregação vinculada");
    qc.invalidateQueries({ queryKey: ["vinculos_congregacao"] });
    if (uid === user?.id) refresh();
  };
  const qc = useQueryClient();
  const createFn = useServerFn(createUserAccount);
  const [novo, setNovo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");

  if (!has("admin", "coord_geral")) return <Empty>Acesso restrito.</Empty>;

  const setSingleRole = async (uid: string, role: Role) => {
    const { error: dErr } = await supabase.from("user_roles").delete().eq("user_id", uid);
    if (dErr) {
      toast.error(dErr.message);
      return;
    }
    const { error: iErr } = await supabase.from("user_roles").insert({ user_id: uid, role });
    if (iErr) {
      toast.error(iErr.message);
      return;
    }
    toast.success("Perfil atualizado");
    qc.invalidateQueries({ queryKey: ["user_roles"] });
    if (uid === user?.id) refresh();
  };

  const filteredProfiles = (profiles.data ?? []).filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${p.nome ?? ""} ${p.email ?? ""}`.toLowerCase().includes(q);
  });

  return (
    <>
      <PageHeader title="Usuários e auditoria" subtitle="Níveis de acesso por usuário e registro de alterações" actions={isAdmin && <Button onClick={() => setNovo(true)}>Novo usuário</Button>} />
      <EntityDialog open={novo} onOpenChange={setNovo} title="Cadastrar usuário" saving={busy} initial={{ role: "lider_cong" }}
        fields={[
          { name: "nome", label: "Nome completo", required: true, full: true },
          { name: "email", label: "E-mail", required: true },
          { name: "senha", label: "Senha inicial (mín. 6)", required: true },
          { name: "role", label: "Perfil de acesso", type: "select", options: ROLES, required: true },
        ]}
        onSubmit={async (v) => {
          setBusy(true);
          try {
            await createFn({ data: v as never });
            toast.success("Usuário cadastrado. Envie o e-mail e a senha para a pessoa.");
            qc.invalidateQueries();
            setNovo(false);
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Erro ao cadastrar");
          } finally {
            setBusy(false);
          }
        }} />
      <Panel title="Usuários e níveis de acesso" className="mb-6">
        {!isAdmin && <p className="mb-3 text-sm text-muted-foreground">Somente o administrador geral pode alterar permissões.</p>}
        <div className="mb-4 max-w-sm">
          <Input placeholder="Pesquisar usuário por nome ou e-mail…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="space-y-3">
          {filteredProfiles.map((p) => {
            const mine = (roles.data ?? []).filter((r) => r.user_id === p.id).map((r) => r.role as Role);
            const mainRole = mine[0] ?? "";
            const isLiderCong = mainRole === "lider_cong";
            const linked = (equipe.data ?? []).find((e) => e.user_id === p.id);
            const vin = (vinculos.data ?? []).find((v) => v.user_id === p.id);
            const selCls = "flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

            return (
              <div key={p.id} className="grid gap-3 rounded-xl border bg-background/50 p-4 md:grid-cols-12 md:items-center">
                <div className="md:col-span-4">
                  <p className="font-semibold text-foreground">{p.nome || "Sem nome"}</p>
                  <p className="truncate text-xs text-muted-foreground">{p.email}</p>
                </div>
                <div className="space-y-1 md:col-span-3">
                  <Label className="text-xs text-muted-foreground">Perfil de acesso</Label>
                  <select
                    aria-label="Perfil de acesso"
                    disabled={!isAdmin}
                    className={selCls}
                    value={mainRole}
                    onChange={(e) => e.target.value && setSingleRole(p.id, e.target.value as Role)}
                  >
                    <option value="">Selecione…</option>
                    {ROLES.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>
                {isLiderCong ? (
                  <>
                    <div className="space-y-1 md:col-span-3">
                      <Label className="text-xs text-muted-foreground">Congregação</Label>
                      <select
                        aria-label="Congregação vinculada"
                        disabled={!isAdmin}
                        className={selCls}
                        value={vin?.congregacao_id ?? ""}
                        onChange={(e) => setVinculo(p.id, e.target.value, null)}
                      >
                        <option value="">— nenhuma —</option>
                        {(congs.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <Label className="text-xs text-muted-foreground">Líder</Label>
                      <select
                        aria-label="Cadastro de líder"
                        disabled={!isAdmin || !vin}
                        className={selCls}
                        value={vin?.lider_id ?? ""}
                        onChange={(e) => vin && setVinculo(p.id, vin.congregacao_id, e.target.value || null)}
                      >
                        <option value="">— líder —</option>
                        {(lideres.data ?? [])
                          .filter((l) => l.congregacao_id === vin?.congregacao_id)
                          .map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
                      </select>
                    </div>
                  </>
                ) : (
                  <div className="space-y-1 md:col-span-5">
                    <Label className="text-xs text-muted-foreground">Integrante no organograma (opcional)</Label>
                    <select
                      aria-label="Vínculo no organograma"
                      disabled={!isAdmin}
                      className={selCls}
                      value={linked?.id ?? ""}
                      onChange={async (e) => {
                        if (linked) await saveEq.mutateAsync({ id: linked.id, user_id: null });
                        if (e.target.value) await saveEq.mutateAsync({ id: e.target.value, user_id: p.id });
                      }}
                    >
                      <option value="">— nenhum —</option>
                      {(equipe.data ?? []).map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.nome}{e.categoria === "coordenacao" ? " (coord.)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            );
          })}
          {filteredProfiles.length === 0 && <Empty>Nenhum usuário encontrado.</Empty>}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Líderes de congregação acessam apenas a própria igreja (selecione o perfil “Líder de congregação”, a igreja e o cadastro de líder). Equipe e coordenação setorial têm visão completa das congregações.
        </p>
      </Panel>
      <h2 className="mb-3 text-lg font-bold">Histórico de alterações</h2>
      <DataTable rows={(audit.data ?? []) as any[]} exportTitle="Auditoria"
        filters={[{ key: "acao", label: "Ação", options: Object.entries(ACAO).map(([value, label]) => ({ value, label })) }]}
        cols={[
          { key: "created_at", label: "Data e hora", text: (r) => fmtDateTime(r.created_at) },
          { key: "user_email", label: "Usuário", text: (r) => r.user_email ?? "sistema" },
          { key: "acao", label: "Ação", text: (r) => ACAO[r.acao] ?? r.acao, render: (r) => <Pill tone={r.acao === "DELETE" ? "danger" : r.acao === "INSERT" ? "success" : "info"}>{ACAO[r.acao] ?? r.acao}</Pill> },
          { key: "tabela", label: "Módulo", text: (r) => r.tabela },
          { key: "registro", label: "Registro", text: (r) => r.dados?.nome ?? r.dados?.titulo ?? r.dados?.descricao ?? r.dados?.assunto ?? r.registro_id ?? "" },
        ]} />
    </>
  );
}
