import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { createUserAccount } from "@/lib/users.functions";
import { Button } from "@/components/ui/button";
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

  if (!has("admin", "coord_geral")) return <Empty>Acesso restrito.</Empty>;

  const toggle = async (uid: string, role: Role, on: boolean) => {
    const q = on ? supabase.from("user_roles").insert({ user_id: uid, role }) : supabase.from("user_roles").delete().eq("user_id", uid).eq("role", role);
    const { error } = await q;
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Permissão atualizada");
    qc.invalidateQueries({ queryKey: ["user_roles"] });
    if (uid === user?.id) refresh();
  };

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
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground"><th className="py-2 pr-4">Usuário</th>{ROLES.map((r) => <th key={r.value} className="px-2 py-2 text-center">{r.label}</th>)}<th className="px-2">Vínculo no organograma</th><th className="px-2">Congregação (líder)</th></tr></thead>
            <tbody>
              {(profiles.data ?? []).map((p) => {
                const mine = (roles.data ?? []).filter((r) => r.user_id === p.id).map((r) => r.role);
                const linked = (equipe.data ?? []).find((e) => e.user_id === p.id);
                const vin = (vinculos.data ?? []).find((v) => v.user_id === p.id);
                return (
                  <tr key={p.id} className="border-b last:border-0">
                    <td className="py-3 pr-4"><p className="font-medium">{p.nome}</p><p className="text-xs text-muted-foreground">{p.email}</p></td>
                    {ROLES.map((r) => (
                      <td key={r.value} className="px-2 text-center">
                        <input type="checkbox" className="size-4 accent-primary" disabled={!isAdmin} checked={mine.includes(r.value as Role)} onChange={(e) => toggle(p.id, r.value as Role, e.target.checked)} />
                      </td>
                    ))}
                    <td className="px-2">
                      <select className="h-8 rounded-md border border-input bg-background px-2 text-xs" value={linked?.id ?? ""}
                        onChange={async (e) => {
                          if (linked) await saveEq.mutateAsync({ id: linked.id, user_id: null });
                          if (e.target.value) await saveEq.mutateAsync({ id: e.target.value, user_id: p.id });
                        }}>
                        <option value="">— nenhum —</option>
                        {(equipe.data ?? []).map((e) => <option key={e.id} value={e.id}>{e.nome}{e.categoria === "coordenacao" ? " (coord.)" : ""}</option>)}
                      </select>
                    </td>
                    <td className="px-2">
                      <div className="flex flex-col gap-1">
                        <select aria-label="Congregação vinculada" disabled={!isAdmin} className="h-8 rounded-md border border-input bg-background px-2 text-xs" value={vin?.congregacao_id ?? ""}
                          onChange={(e) => setVinculo(p.id, e.target.value, null)}>
                          <option value="">— nenhuma —</option>
                          {(congs.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                        </select>
                        {vin && (
                          <select aria-label="Cadastro de líder" disabled={!isAdmin} className="h-8 rounded-md border border-input bg-background px-2 text-xs" value={vin.lider_id ?? ""}
                            onChange={(e) => setVinculo(p.id, vin.congregacao_id, e.target.value || null)}>
                            <option value="">— cadastro de líder —</option>
                            {(lideres.data ?? []).filter((l) => l.congregacao_id === vin.congregacao_id).map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
                          </select>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Líderes de congregação veem somente a congregação vinculada (marque o perfil “Líder de congregação” e escolha a igreja e o cadastro de líder dele). Coordenadores setoriais veem apenas as congregações vinculadas ao seu cadastro no organograma. Somente o administrador cadastra novos usuários pelo botão “Novo usuário”.</p>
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
