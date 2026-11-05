CREATE OR REPLACE FUNCTION public.can_see_cong(_u uuid, _c uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select public.is_general(_u) or public.has_any_role(_u, array['coord_geral','colaborador']::app_role[]) or exists(select 1 from public.congregacoes c join public.equipe e on e.id=c.coordenador_id where c.id=_c and e.user_id=_u)
$function$;
DROP POLICY IF EXISTS "colab write" ON public.reunioes;
CREATE POLICY "colab write" ON public.reunioes FOR ALL TO authenticated USING (public.has_role(auth.uid(),'colaborador')) WITH CHECK (public.has_role(auth.uid(),'colaborador'));
DROP POLICY IF EXISTS "colab write" ON public.presencas;
CREATE POLICY "colab write" ON public.presencas FOR ALL TO authenticated USING (public.has_role(auth.uid(),'colaborador')) WITH CHECK (public.has_role(auth.uid(),'colaborador'));
DROP POLICY IF EXISTS "colab write" ON public.atividades;
CREATE POLICY "colab write" ON public.atividades FOR ALL TO authenticated USING (public.has_role(auth.uid(),'colaborador')) WITH CHECK (public.has_role(auth.uid(),'colaborador'));
DROP POLICY IF EXISTS "colab lider insert" ON public.lideres;
CREATE POLICY "colab lider insert" ON public.lideres FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'colaborador'));
DROP POLICY IF EXISTS "colab cong insert" ON public.congregacoes;
CREATE POLICY "colab cong insert" ON public.congregacoes FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'colaborador'));