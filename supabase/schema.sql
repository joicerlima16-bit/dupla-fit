-- Dupla Fit: banco de dados com regras de segurança (Row Level Security).
-- Como usar: no Supabase, abra "SQL Editor", cole este arquivo inteiro e toque em "Run".
-- Pode rodar de novo sem problema: ele recria funções e regras sem apagar dados.

-- =========================================================================
-- 1. Perfil público (o que o par pode ver: nome e cor)
-- =========================================================================
create table if not exists public.perfis (
  id          uuid primary key references auth.users(id) on delete cascade,
  nome        text not null default '' check (char_length(nome) <= 40),
  cor         text not null default 'coral' check (cor in ('coral', 'lima')),
  par_id      uuid references public.perfis(id) on delete set null,
  codigo      text unique,
  codigo_ate  timestamptz,
  criado_em   timestamptz not null default now()
);
alter table public.perfis enable row level security;

-- =========================================================================
-- 2. Dados privados (questionário, peso, metas): só o próprio dono vê
-- =========================================================================
create table if not exists public.dados_privados (
  id            uuid primary key references auth.users(id) on delete cascade,
  questionario  jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);
alter table public.dados_privados enable row level security;

-- =========================================================================
-- 3. Registros do dia a dia (refeições, treinos, corridas, água, passos)
--    "compartilhado" = o par pode ver na aba Dupla.
-- =========================================================================
create table if not exists public.registros (
  id            uuid primary key default gen_random_uuid(),
  dono          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo          text not null check (tipo in ('refeicao', 'treino', 'corrida', 'caminhada', 'agua', 'passos', 'incentivo')),
  dia           date not null default current_date,
  dados         jsonb not null default '{}'::jsonb,
  compartilhado boolean not null default true,
  criado_em     timestamptz not null default now()
);
create index if not exists registros_dono_dia on public.registros (dono, dia desc);
alter table public.registros enable row level security;

-- =========================================================================
-- Funções auxiliares
-- =========================================================================

-- Quem é o par de quem está logado (null se ainda não formou dupla).
-- security definer para poder ser usada dentro das regras sem recursão.
create or replace function public.meu_par()
returns uuid
language sql stable security definer set search_path = ''
as $$
  select p.par_id from public.perfis p
  where p.id = auth.uid()
    and exists (select 1 from public.perfis q where q.id = p.par_id and q.par_id = p.id);
$$;

-- Cria o perfil automaticamente quando alguém se cadastra.
create or replace function public.novo_usuario()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.perfis (id, nome, cor)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'nome'), ''), 'Eu'), 40),
    case when new.raw_user_meta_data->>'cor' = 'lima' then 'lima' else 'coral' end
  )
  on conflict (id) do nothing;
  insert into public.dados_privados (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_usuario();

-- Gera (ou renova) o código de convite de 6 letras, válido por 24 horas.
create or replace function public.gerar_codigo()
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  novo text;
  i int;
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  if public.meu_par() is not null then raise exception 'você já está em uma dupla'; end if;
  loop
    novo := '';
    for i in 1..6 loop
      novo := novo || substr(letras, 1 + floor(random() * length(letras))::int, 1);
    end loop;
    begin
      update public.perfis set codigo = novo, codigo_ate = now() + interval '24 hours'
      where id = auth.uid();
      exit;
    exception when unique_violation then
      -- código repetido: tenta outro
    end;
  end loop;
  return novo;
end;
$$;

-- Entra na dupla usando o código que o par mandou.
create or replace function public.entrar_na_dupla(codigo_par text)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  alvo public.perfis;
begin
  if eu is null then raise exception 'não autenticado'; end if;
  select * into alvo from public.perfis
   where codigo = upper(trim(codigo_par)) and codigo_ate > now()
   for update;
  if alvo.id is null then raise exception 'código inválido ou vencido'; end if;
  if alvo.id = eu then raise exception 'esse é o seu próprio código'; end if;
  if alvo.par_id is not null then raise exception 'essa pessoa já está em uma dupla'; end if;
  if exists (select 1 from public.perfis where id = eu and par_id is not null) then
    raise exception 'você já está em uma dupla';
  end if;
  update public.perfis set par_id = eu, codigo = null, codigo_ate = null where id = alvo.id;
  update public.perfis set par_id = alvo.id, codigo = null, codigo_ate = null where id = eu;
  return alvo.nome;
end;
$$;

-- Desfaz a dupla (os dois lados).
create or replace function public.sair_da_dupla()
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  eu uuid := auth.uid();
begin
  if eu is null then raise exception 'não autenticado'; end if;
  update public.perfis set par_id = null where id = eu or par_id = eu;
end;
$$;

-- Só usuários logados podem chamar as funções.
revoke all on function public.meu_par() from public, anon;
revoke all on function public.gerar_codigo() from public, anon;
revoke all on function public.entrar_na_dupla(text) from public, anon;
revoke all on function public.sair_da_dupla() from public, anon;
revoke all on function public.novo_usuario() from public, anon, authenticated;
grant execute on function public.meu_par() to authenticated;
grant execute on function public.gerar_codigo() to authenticated;
grant execute on function public.entrar_na_dupla(text) to authenticated;
grant execute on function public.sair_da_dupla() to authenticated;

-- =========================================================================
-- Permissões por tabela (visitante sem login não acessa nada)
-- =========================================================================
revoke all on public.perfis, public.dados_privados, public.registros from anon;
revoke all on public.perfis from authenticated;
grant select on public.perfis to authenticated;
-- No perfil, a pessoa só pode mudar o próprio nome e cor.
-- A dupla e o código só mudam pelas funções acima.
grant update (nome, cor) on public.perfis to authenticated;
grant select, insert, update on public.dados_privados to authenticated;
grant select, insert, update, delete on public.registros to authenticated;

-- =========================================================================
-- Regras de segurança (Row Level Security)
-- =========================================================================
drop policy if exists "ver meu perfil e do meu par" on public.perfis;
create policy "ver meu perfil e do meu par" on public.perfis
  for select to authenticated
  using (id = auth.uid() or id = public.meu_par());

drop policy if exists "editar meu perfil" on public.perfis;
create policy "editar meu perfil" on public.perfis
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "só eu vejo meus dados privados" on public.dados_privados;
create policy "só eu vejo meus dados privados" on public.dados_privados
  for select to authenticated using (id = auth.uid());
drop policy if exists "só eu crio meus dados privados" on public.dados_privados;
create policy "só eu crio meus dados privados" on public.dados_privados
  for insert to authenticated with check (id = auth.uid());
drop policy if exists "só eu edito meus dados privados" on public.dados_privados;
create policy "só eu edito meus dados privados" on public.dados_privados
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "ver meus registros e os compartilhados do par" on public.registros;
create policy "ver meus registros e os compartilhados do par" on public.registros
  for select to authenticated
  using (dono = auth.uid() or (compartilhado and dono = public.meu_par()));
drop policy if exists "criar meus registros" on public.registros;
create policy "criar meus registros" on public.registros
  for insert to authenticated with check (dono = auth.uid());
drop policy if exists "editar meus registros" on public.registros;
create policy "editar meus registros" on public.registros
  for update to authenticated using (dono = auth.uid()) with check (dono = auth.uid());
drop policy if exists "apagar meus registros" on public.registros;
create policy "apagar meus registros" on public.registros
  for delete to authenticated using (dono = auth.uid());
