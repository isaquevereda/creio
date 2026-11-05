ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'lider_cong';

CREATE TABLE public.vinculos_congregacao (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  congregacao_id uuid NOT NULL REFERENCES public.congregacoes(id) ON DELETE CASCADE,
  lider_id uuid REFERENCES public.lideres(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vinculos_congregacao TO authenticated;
GRANT ALL ON public.vinculos_congregacao TO service_role;
ALTER TABLE public.vinculos_congregacao ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read" ON public.vinculos_congregacao FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_any_role(auth.uid(), ARRAY['admin','coord_geral']::app_role[]));
CREATE POLICY "admin write" ON public.vinculos_congregacao FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- usuário do setor = possui qualquer papel diferente de líder de congregação
CREATE OR REPLACE FUNCTION public.is_sector(_u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  select exists(select 1 from public.user_roles where user_id=_u and role::text <> 'lider_cong') $$;
CREATE OR REPLACE FUNCTION public.my_cong(_u uuid) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  select v.congregacao_id from public.vinculos_congregacao v where v.user_id=_u
    and exists(select 1 from public.user_roles r where r.user_id=_u and r.role::text='lider_cong') $$;
CREATE OR REPLACE FUNCTION public.my_lider(_u uuid) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  select v.lider_id from public.vinculos_congregacao v where v.user_id=_u
    and exists(select 1 from public.user_roles r where r.user_id=_u and r.role::text='lider_cong') $$;

CREATE OR REPLACE FUNCTION public.can_see_cong(_u uuid, _c uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select public.is_general(_u) or public.has_any_role(_u, array['coord_geral','colaborador']::app_role[])
    or exists(select 1 from public.congregacoes c join public.equipe e on e.id=c.coordenador_id where c.id=_c and e.user_id=_u)
    or (_c is not null and public.my_cong(_u) = _c)
$function$;

-- contatos: líder de congregação apenas visualiza
DROP POLICY IF EXISTS "insert" ON public.contatos;
CREATE POLICY "insert" ON public.contatos FOR INSERT TO authenticated WITH CHECK (public.is_sector(auth.uid()) AND public.can_see_lider(auth.uid(), lider_id));

-- presenças: líder vê só a própria e pode justificar
DROP POLICY IF EXISTS "read" ON public.presencas;
CREATE POLICY "read" ON public.presencas FOR SELECT TO authenticated USING (public.is_sector(auth.uid()) OR lider_id = public.my_lider(auth.uid()));
CREATE POLICY "own justify" ON public.presencas FOR UPDATE TO authenticated USING (lider_id = public.my_lider(auth.uid())) WITH CHECK (lider_id = public.my_lider(auth.uid()));
CREATE OR REPLACE FUNCTION public.presenca_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
begin
  if public.is_sector(auth.uid()) then return new; end if;
  if new.reuniao_id <> old.reuniao_id or new.lider_id <> old.lider_id then raise exception 'Alteração não permitida'; end if;
  if new.status <> old.status and new.status <> 'justificada' then raise exception 'O líder só pode registrar justificativa'; end if;
  return new;
end $$;
CREATE TRIGGER presenca_guard BEFORE UPDATE ON public.presencas FOR EACH ROW EXECUTE FUNCTION public.presenca_guard();

-- perfis: líder não vê dados de outros usuários
DROP POLICY IF EXISTS "staff read profiles" ON public.profiles;
CREATE POLICY "staff read profiles" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.is_sector(auth.uid()));

-- financeiro por congregação (null = caixa geral do CREIO)
ALTER TABLE public.movimentos ADD COLUMN congregacao_id uuid REFERENCES public.congregacoes(id) ON DELETE SET NULL;
ALTER TABLE public.acoes_financeiras ADD COLUMN congregacao_id uuid REFERENCES public.congregacoes(id) ON DELETE SET NULL;
CREATE INDEX movimentos_cong_idx ON public.movimentos(congregacao_id);
DROP POLICY IF EXISTS "fin" ON public.movimentos;
CREATE POLICY "fin" ON public.movimentos FOR ALL TO authenticated
  USING (public.can_finance(auth.uid()) OR (congregacao_id IS NOT NULL AND congregacao_id = public.my_cong(auth.uid())))
  WITH CHECK (public.can_finance(auth.uid()) OR (congregacao_id IS NOT NULL AND congregacao_id = public.my_cong(auth.uid())));
DROP POLICY IF EXISTS "fin" ON public.acoes_financeiras;
CREATE POLICY "fin" ON public.acoes_financeiras FOR ALL TO authenticated
  USING (public.can_finance(auth.uid()) OR (congregacao_id IS NOT NULL AND congregacao_id = public.my_cong(auth.uid())))
  WITH CHECK (public.can_finance(auth.uid()) OR (congregacao_id IS NOT NULL AND congregacao_id = public.my_cong(auth.uid())));

-- arquivos: líder só lê/envia na pasta da própria congregação
DROP POLICY IF EXISTS "staff read files" ON storage.objects;
CREATE POLICY "staff read files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='arquivos' AND (public.is_sector(auth.uid()) OR name LIKE 'cong/' || public.my_cong(auth.uid())::text || '/%'));
DROP POLICY IF EXISTS "staff upload files" ON storage.objects;
CREATE POLICY "staff upload files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='arquivos' AND (public.is_sector(auth.uid()) OR name LIKE 'cong/' || public.my_cong(auth.uid())::text || '/%'));

CREATE TRIGGER audit_vinculos AFTER INSERT OR UPDATE OR DELETE ON public.vinculos_congregacao FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();