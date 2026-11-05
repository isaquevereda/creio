DROP POLICY IF EXISTS "insert" ON public.lideres;
CREATE POLICY "insert" ON public.lideres FOR INSERT TO authenticated WITH CHECK (public.is_sector(auth.uid()) AND (public.is_general(auth.uid()) OR public.can_see_cong(auth.uid(), congregacao_id)));
DROP POLICY IF EXISTS "update" ON public.lideres;
CREATE POLICY "update" ON public.lideres FOR UPDATE TO authenticated USING (public.is_sector(auth.uid()) AND (public.is_general(auth.uid()) OR public.can_see_cong(auth.uid(), congregacao_id))) WITH CHECK (public.is_sector(auth.uid()) AND (public.is_general(auth.uid()) OR public.can_see_cong(auth.uid(), congregacao_id)));
COMMENT ON POLICY "update" ON public.lideres IS 'Congregation-only leaders consult leader records; sector roles retain existing scoped management.';