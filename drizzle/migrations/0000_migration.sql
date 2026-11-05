
create type public.app_role as enum ('admin','coord_geral','coord_setorial','secretaria','tesouraria','equipe');

create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, nome text, email text, created_at timestamptz not null default now());
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id, role));
grant select, update on public.profiles to authenticated; grant all on public.profiles to service_role;
grant select, insert, delete on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
create or replace function public.has_any_role(_user_id uuid, _roles app_role[]) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where user_id=_user_id and role = any(_roles)) $$;
create or replace function public.is_staff(_u uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where user_id=_u) $$;
create or replace function public.is_general(_u uuid) returns boolean language sql stable security definer set search_path=public as $$ select public.has_any_role(_u, array['admin','coord_geral','secretaria']::app_role[]) $$;
create or replace function public.can_finance(_u uuid) returns boolean language sql stable security definer set search_path=public as $$ select public.has_any_role(_u, array['admin','coord_geral','tesouraria']::app_role[]) $$;

create policy "staff read profiles" on public.profiles for select to authenticated using (id = auth.uid() or public.is_staff(auth.uid()));
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid());
create policy "read own roles or admin" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admin insert roles" on public.user_roles for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "admin delete roles" on public.user_roles for delete to authenticated using (public.has_role(auth.uid(),'admin'));

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id, nome, email) values (new.id, coalesce(new.raw_user_meta_data->>'nome', new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)), new.email);
  if not exists (select 1 from public.user_roles where role='admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Equipe (interna + coordenação setorial)
create table public.equipe (
  id uuid primary key default gen_random_uuid(),
  categoria text not null default 'interna' check (categoria in ('interna','coordenacao')),
  nome text not null, foto_url text, telefone text, funcao text, responsabilidades text, area text,
  status text not null default 'ativo', superior_id uuid references public.equipe(id) on delete set null,
  user_id uuid, created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create table public.congregacoes (
  id uuid primary key default gen_random_uuid(),
  nome text not null, endereco text, pastor text, coordenador_id uuid references public.equipe(id) on delete set null,
  qtd_adolescentes int not null default 0, qtd_auxiliares int not null default 0,
  cultos text, ensaios text, reunioes_adolescentes text, programacao_mensal text, trabalhos_evangelisticos text, projetos text,
  observacoes text, created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create or replace function public.can_see_cong(_u uuid, _c uuid) returns boolean language sql stable security definer set search_path=public as $$
  select public.is_general(_u) or public.has_role(_u,'coord_geral') or exists(select 1 from public.congregacoes c join public.equipe e on e.id=c.coordenador_id where c.id=_c and e.user_id=_u)
$$;
create table public.lideres (
  id uuid primary key default gen_random_uuid(), nome text not null, telefone text, whatsapp text,
  congregacao_id uuid references public.congregacoes(id) on delete set null, pastor text, qtd_adolescentes int not null default 0,
  data_inicio date, status text not null default 'ativo', observacoes text,
  created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create table public.contatos (
  id uuid primary key default gen_random_uuid(), lider_id uuid not null references public.lideres(id) on delete cascade,
  data date not null default current_date, responsavel text, assunto text not null, meio text not null default 'whatsapp',
  conversa text, respondeu boolean not null default false, resposta text, status text not null default 'aguardando',
  created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create table public.reunioes (
  id uuid primary key default gen_random_uuid(), titulo text not null, data timestamptz not null, local text, pauta text,
  created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create table public.presencas (
  id uuid primary key default gen_random_uuid(), reuniao_id uuid not null references public.reunioes(id) on delete cascade,
  lider_id uuid not null references public.lideres(id) on delete cascade, status text not null default 'aguardando',
  justificativa text, data_justificativa date, registrado_por text, unique(reuniao_id, lider_id),
  created_at timestamptz not null default now()
);
create table public.adolescentes (
  id uuid primary key default gen_random_uuid(), nome text not null, congregacao_id uuid references public.congregacoes(id) on delete set null,
  lider_id uuid references public.lideres(id) on delete set null, nascimento date, situacao text not null default 'ativo',
  data_entrada date default current_date, observacoes text, created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create table public.contagens (
  id uuid primary key default gen_random_uuid(), congregacao_id uuid not null references public.congregacoes(id) on delete cascade,
  data date not null default current_date, quantidade int not null, created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create table public.atividades (
  id uuid primary key default gen_random_uuid(), titulo text not null, tipo text not null default 'evento',
  data date not null, hora time, congregacao_id uuid references public.congregacoes(id) on delete cascade,
  recorrencia text not null default 'nenhuma', descricao text, realizada boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create table public.movimentos (
  id uuid primary key default gen_random_uuid(), tipo text not null check (tipo in ('entrada','saida')),
  data date not null default current_date, descricao text not null, categoria text, responsavel text,
  valor numeric(12,2) not null default 0, forma_pagamento text, comprovante_path text, observacoes text,
  situacao text not null default 'realizado' check (situacao in ('realizado','previsto')),
  created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create table public.acoes_financeiras (
  id uuid primary key default gen_random_uuid(), nome text not null, data_prevista date, responsavel text,
  meta numeric(12,2) not null default 0, arrecadado numeric(12,2) not null default 0, despesas numeric(12,2) not null default 0,
  observacoes text, created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create table public.auditoria (
  id bigserial primary key, tabela text not null, registro_id text, acao text not null, user_id uuid, user_email text,
  dados jsonb, created_at timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['equipe','congregacoes','lideres','contatos','reunioes','presencas','adolescentes','contagens','atividades','movimentos','acoes_financeiras'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated; grant all on public.%I to service_role; alter table public.%I enable row level security;', t, t, t);
  end loop; end $$;
grant select on public.auditoria to authenticated; grant all on public.auditoria to service_role;
alter table public.auditoria enable row level security;
create policy "audit read" on public.auditoria for select to authenticated using (public.has_any_role(auth.uid(), array['admin','coord_geral']::app_role[]));

-- equipe
create policy "staff read" on public.equipe for select to authenticated using (public.is_staff(auth.uid()));
create policy "mgr write" on public.equipe for all to authenticated using (public.has_any_role(auth.uid(), array['admin','coord_geral']::app_role[])) with check (public.has_any_role(auth.uid(), array['admin','coord_geral']::app_role[]));
-- congregacoes
create policy "read" on public.congregacoes for select to authenticated using (public.can_see_cong(auth.uid(), id));
create policy "insert" on public.congregacoes for insert to authenticated with check (public.is_general(auth.uid()) or public.has_role(auth.uid(),'coord_geral'));
create policy "update" on public.congregacoes for update to authenticated using (public.can_see_cong(auth.uid(), id));
create policy "delete" on public.congregacoes for delete to authenticated using (public.is_general(auth.uid()));
-- lideres
create policy "read" on public.lideres for select to authenticated using (public.can_see_cong(auth.uid(), congregacao_id) or (congregacao_id is null and public.is_general(auth.uid())));
create policy "insert" on public.lideres for insert to authenticated with check (public.is_general(auth.uid()) or public.can_see_cong(auth.uid(), congregacao_id));
create policy "update" on public.lideres for update to authenticated using (public.is_general(auth.uid()) or public.can_see_cong(auth.uid(), congregacao_id));
create policy "delete" on public.lideres for delete to authenticated using (public.is_general(auth.uid()));
-- contatos (historico: sem edição por coord setorial)
create or replace function public.can_see_lider(_u uuid, _l uuid) returns boolean language sql stable security definer set search_path=public as $$
  select public.is_general(_u) or exists(select 1 from public.lideres l where l.id=_l and public.can_see_cong(_u, l.congregacao_id)) $$;
create policy "read" on public.contatos for select to authenticated using (public.can_see_lider(auth.uid(), lider_id));
create policy "insert" on public.contatos for insert to authenticated with check (public.can_see_lider(auth.uid(), lider_id));
create policy "update" on public.contatos for update to authenticated using (public.is_general(auth.uid()));
create policy "delete" on public.contatos for delete to authenticated using (public.has_role(auth.uid(),'admin'));
-- reunioes/presencas
create policy "read" on public.reunioes for select to authenticated using (public.is_staff(auth.uid()));
create policy "write" on public.reunioes for all to authenticated using (public.is_general(auth.uid())) with check (public.is_general(auth.uid()));
create policy "read" on public.presencas for select to authenticated using (public.is_staff(auth.uid()));
create policy "write" on public.presencas for all to authenticated using (public.is_general(auth.uid())) with check (public.is_general(auth.uid()));
-- adolescentes / contagens
create policy "read" on public.adolescentes for select to authenticated using (public.is_general(auth.uid()) or public.can_see_cong(auth.uid(), congregacao_id));
create policy "write" on public.adolescentes for all to authenticated using (public.is_general(auth.uid()) or public.can_see_cong(auth.uid(), congregacao_id)) with check (public.is_general(auth.uid()) or public.can_see_cong(auth.uid(), congregacao_id));
create policy "read" on public.contagens for select to authenticated using (public.can_see_cong(auth.uid(), congregacao_id));
create policy "write" on public.contagens for all to authenticated using (public.can_see_cong(auth.uid(), congregacao_id)) with check (public.can_see_cong(auth.uid(), congregacao_id));
-- atividades
create policy "read" on public.atividades for select to authenticated using (public.is_staff(auth.uid()) and (congregacao_id is null or public.can_see_cong(auth.uid(), congregacao_id) or public.has_role(auth.uid(),'equipe')));
create policy "write" on public.atividades for all to authenticated using (public.is_general(auth.uid()) or (congregacao_id is not null and public.can_see_cong(auth.uid(), congregacao_id))) with check (public.is_general(auth.uid()) or (congregacao_id is not null and public.can_see_cong(auth.uid(), congregacao_id)));
-- financeiro
create policy "fin" on public.movimentos for all to authenticated using (public.can_finance(auth.uid())) with check (public.can_finance(auth.uid()));
create policy "fin" on public.acoes_financeiras for all to authenticated using (public.can_finance(auth.uid())) with check (public.can_finance(auth.uid()));

-- auditoria trigger
create or replace function public.audit_trigger() returns trigger language plpgsql security definer set search_path=public as $$
declare rid text; d jsonb;
begin
  if tg_op = 'DELETE' then d := to_jsonb(old); else d := to_jsonb(new); end if;
  rid := d->>'id';
  insert into public.auditoria(tabela, registro_id, acao, user_id, user_email, dados)
  values (tg_table_name, rid, tg_op, auth.uid(), (select email from public.profiles where id = auth.uid()), d);
  if tg_op = 'DELETE' then return old; end if; return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['equipe','congregacoes','lideres','contatos','reunioes','presencas','adolescentes','contagens','atividades','movimentos','acoes_financeiras','user_roles'] loop
    execute format('create trigger audit_%I after insert or update or delete on public.%I for each row execute function public.audit_trigger();', t, t);
    if t <> 'user_roles' then execute format('alter publication supabase_realtime add table public.%I;', t); end if;
  end loop; end $$;

-- storage policies (bucket 'arquivos')
create policy "staff read files" on storage.objects for select to authenticated using (bucket_id='arquivos' and public.is_staff(auth.uid()));
create policy "staff upload files" on storage.objects for insert to authenticated with check (bucket_id='arquivos' and public.is_staff(auth.uid()));
create policy "staff delete files" on storage.objects for delete to authenticated using (bucket_id='arquivos' and public.is_general(auth.uid()) or (bucket_id='arquivos' and public.can_finance(auth.uid())));
