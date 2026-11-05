import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Input = { nome: string; email: string; senha: string; role: string };
const ROLES = ["admin", "coord_geral", "coord_setorial", "secretaria", "tesouraria", "equipe", "colaborador", "lider_cong"];

/** Só o administrador geral cria contas (cadastro público desativado). */
export const createUserAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: Input) => {
    if (!d?.email || !/^\S+@\S+\.\S+$/.test(d.email)) throw new Error("E-mail inválido");
    if (!d.senha || d.senha.length < 6) throw new Error("A senha precisa de pelo menos 6 caracteres");
    if (!d.nome?.trim()) throw new Error("Informe o nome");
    if (!ROLES.includes(d.role)) throw new Error("Perfil inválido");
    return { nome: d.nome.trim().slice(0, 120), email: d.email.trim().toLowerCase(), senha: d.senha, role: d.role };
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: rErr } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (rErr || !isAdmin) throw new Error("Somente o administrador pode cadastrar usuários");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email, password: data.senha, email_confirm: true, user_metadata: { nome: data.nome },
    });
    if (error || !created.user) throw new Error(error?.message ?? "Erro ao criar usuário");
    const uid = created.user.id;
    await supabaseAdmin.from("user_roles").delete().eq("user_id", uid);
    const { error: e2 } = await supabaseAdmin.from("user_roles").insert({ user_id: uid, role: data.role as never });
    if (e2) throw new Error(e2.message);
    return { id: uid };
  });
