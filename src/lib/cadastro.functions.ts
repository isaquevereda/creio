import { createServerFn } from "@tanstack/react-start";

type OptionCong = { id: string; nome: string };
type OptionLider = { id: string; nome: string; congregacao_id: string | null; posicao: string };
type OptionEquipe = { id: string; nome: string; categoria: string; funcao: string | null; area: string | null };

export const getCadastroOptions = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [congsRes, lidRes, eqRes] = await Promise.all([
    supabaseAdmin.from("congregacoes").select("id, nome").order("nome", { ascending: true }),
    supabaseAdmin.from("lideres").select("id, nome, congregacao_id, posicao").order("posicao", { ascending: true }).order("nome", { ascending: true }),
    supabaseAdmin.from("equipe").select("id, nome, categoria, funcao, area").order("nome", { ascending: true }),
  ]);

  if (congsRes.error) throw new Error(congsRes.error.message);
  if (lidRes.error) throw new Error(lidRes.error.message);
  if (eqRes.error) throw new Error(eqRes.error.message);

  return {
    congregacoes: (congsRes.data ?? []) as OptionCong[],
    lideres: (lidRes.data ?? []) as OptionLider[],
    equipe: (eqRes.data ?? []) as OptionEquipe[],
  };
});

export type SubmitCadastroInput = {
  tipo: "lider" | "equipe" | "coordenacao";
  nome: string;
  email?: string;
  senha?: string;
  data_nascimento?: string;
  whatsapp: string;
  telefone?: string;
  congregacao_id?: string;
  lider_id?: string;
  posicao?: "1" | "2";
  data_inicio?: string;
  equipe_id?: string;
  funcao?: string;
  area?: string;
  observacoes?: string;
};

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

export const submitCadastro = createServerFn({ method: "POST" })
  .inputValidator((d: SubmitCadastroInput) => {
    if (!d || !["lider", "equipe", "coordenacao"].includes(d.tipo)) throw new Error("Tipo de cadastro inválido");
    const nome = d.nome?.trim();
    if (!nome || nome.length < 3) throw new Error("Informe seu nome completo");
    const whatsapp = d.whatsapp?.trim();
    if (!whatsapp || whatsapp.replace(/\D/g, "").length < 8) throw new Error("Informe um WhatsApp válido com DDD");
    const email = d.email?.trim().toLowerCase() || "";
    const senha = d.senha || "";
    if (d.tipo === "lider") {
      if (!d.congregacao_id) throw new Error("Selecione sua congregação");
      if (!d.data_nascimento) throw new Error("Informe sua data de nascimento");
      if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("Informe um e-mail válido");
      if (!senha || senha.length < 6) throw new Error("A senha precisa ter pelo menos 6 caracteres");
    } else if (email) {
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Informe um e-mail válido");
      if (senha.length < 6) throw new Error("A senha precisa ter pelo menos 6 caracteres");
    }
    return {
      ...d,
      nome: nome.slice(0, 120),
      email: email || undefined,
      senha: senha || undefined,
      data_nascimento: d.data_nascimento || undefined,
      whatsapp: whatsapp.slice(0, 30),
      telefone: d.telefone?.trim().slice(0, 30) || undefined,
      observacoes: d.observacoes?.trim().slice(0, 1000) || undefined,
      funcao: d.funcao?.trim().slice(0, 80) || undefined,
      area: d.area?.trim().slice(0, 120) || undefined,
    };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let createdUserId: string | undefined;
    if (data.email && data.senha) {
      const { data: listData } = await supabaseAdmin.auth.admin.listUsers();
      const alreadyExists = listData?.users?.some((u) => u.email?.toLowerCase() === data.email);
      if (alreadyExists) {
        throw new Error("Este e-mail já possui uma conta cadastrada. Use outro e-mail ou faça login.");
      }
      const { data: created, error: authErr } = await supabaseAdmin.auth.admin.createUser({
        email: data.email,
        password: data.senha,
        email_confirm: true,
        user_metadata: { nome: data.nome },
      });
      if (authErr || !created.user) throw new Error(authErr?.message ?? "Erro ao criar usuário de acesso");
      createdUserId = created.user.id;
    }

    if (data.tipo === "lider") {
      const congId = data.congregacao_id!;
      const { data: existingInCong, error: fErr } = await supabaseAdmin
        .from("lideres")
        .select("id, nome, posicao")
        .eq("congregacao_id", congId);
      if (fErr) throw new Error(fErr.message);

      const list = existingInCong ?? [];
      let target = data.lider_id ? list.find((l) => l.id === data.lider_id) : undefined;
      if (!target) {
        const wanted = norm(data.nome);
        target = list.find((l) => {
          const n = norm(l.nome);
          return n === wanted || wanted.startsWith(n + " ") || n.startsWith(wanted + " ");
        });
      }

      let savedLiderId: string;
      if (target) {
        const { error: uErr } = await supabaseAdmin
          .from("lideres")
          .update({
            nome: data.nome,
            whatsapp: data.whatsapp,
            telefone: data.telefone ?? null,
            data_inicio: data.data_inicio || null,
            data_nascimento: data.data_nascimento || null,
            observacoes: data.observacoes ?? null,
            status: "ativo",
          })
          .eq("id", target.id);
        if (uErr) throw new Error(uErr.message);
        savedLiderId = target.id;
      } else {
        const { data: cong } = await supabaseAdmin
          .from("congregacoes")
          .select("pastor, qtd_adolescentes")
          .eq("id", congId)
          .single();

        const hasFirst = list.some((l) => l.posicao !== "2");
        const posicao = data.posicao ?? (hasFirst ? "2" : "1");

        const { data: inserted, error: iErr } = await supabaseAdmin
          .from("lideres")
          .insert({
            nome: data.nome,
            whatsapp: data.whatsapp,
            telefone: data.telefone ?? null,
            congregacao_id: congId,
            pastor: cong?.pastor ?? null,
            qtd_adolescentes: cong?.qtd_adolescentes ?? 0,
            data_inicio: data.data_inicio || null,
            data_nascimento: data.data_nascimento || null,
            observacoes: data.observacoes ?? null,
            posicao,
            status: "ativo",
          })
          .select("id")
          .single();
        if (iErr) throw new Error(iErr.message);
        savedLiderId = inserted.id;
      }

      if (createdUserId) {
        await supabaseAdmin.from("user_roles").delete().eq("user_id", createdUserId);
        await supabaseAdmin.from("user_roles").insert({ user_id: createdUserId, role: "lider_cong" });
        await supabaseAdmin.from("vinculos_congregacao").upsert({
          user_id: createdUserId,
          congregacao_id: congId,
          lider_id: savedLiderId,
        });
      }

      return { mode: target ? ("updated" as const) : ("created" as const), id: savedLiderId };
    }

    const categoria = data.tipo === "coordenacao" ? "coordenacao" : "interna";
    const { data: existingEq, error: eErr } = await supabaseAdmin
      .from("equipe")
      .select("id, nome, categoria")
      .eq("categoria", categoria);
    if (eErr) throw new Error(eErr.message);

    const eqList = existingEq ?? [];
    let targetEq = data.equipe_id ? eqList.find((e) => e.id === data.equipe_id) : undefined;
    if (!targetEq) {
      const wanted = norm(data.nome);
      targetEq = eqList.find((e) => {
        const n = norm(e.nome);
        return n === wanted || wanted.startsWith(n + " ") || n.startsWith(wanted + " ");
      });
    }

    let savedEqId: string;
    if (targetEq) {
      const { error: uErr } = await supabaseAdmin
        .from("equipe")
        .update({
          nome: data.nome,
          telefone: data.whatsapp,
          ...(createdUserId ? { user_id: createdUserId } : {}),
          ...(data.funcao ? { funcao: data.funcao } : {}),
          ...(data.area ? { area: data.area } : {}),
          ...(data.observacoes ? { responsabilidades: data.observacoes } : {}),
          status: "ativo",
        })
        .eq("id", targetEq.id);
      if (uErr) throw new Error(uErr.message);
      savedEqId = targetEq.id;
    } else {
      const { data: insertedEq, error: iErr } = await supabaseAdmin
        .from("equipe")
        .insert({
          nome: data.nome,
          categoria,
          telefone: data.whatsapp,
          ...(createdUserId ? { user_id: createdUserId } : {}),
          funcao: data.funcao ?? (categoria === "coordenacao" ? "Coordenador auxiliar" : "Equipe de apoio"),
          area: data.area ?? null,
          responsabilidades: data.observacoes ?? null,
          status: "ativo",
        })
        .select("id")
        .single();
      if (iErr) throw new Error(iErr.message);
      savedEqId = insertedEq.id;
    }

    if (createdUserId) {
      await supabaseAdmin.from("user_roles").delete().eq("user_id", createdUserId);
      await supabaseAdmin
        .from("user_roles")
        .insert({ user_id: createdUserId, role: categoria === "coordenacao" ? "coord_setorial" : "equipe" });
    }

    return { mode: targetEq ? ("updated" as const) : ("created" as const), id: savedEqId };
  });
