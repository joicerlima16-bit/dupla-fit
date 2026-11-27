-- Atalho do app Saúde, preferências de avisos e assinaturas de notificação.

create extension if not exists pgcrypto with schema extensions;

-- =========================================================================
-- Configuração privada (só o servidor lê: RLS ligado e nenhuma regra de acesso)
-- =========================================================================
create table if not exists public.config_privada (
  chave text primary key,
  valor text not null
);
alter table public.config_privada enable row level security;
revoke all on public.config_privada from anon, authenticated;

-- =========================================================================
-- Atalho do app Saúde: cada pessoa tem um código secreto próprio.
-- Guardamos só o "hash" do código; o código em si aparece uma vez no app.
-- =========================================================================
create table if not exists public.tokens_atalho (
  dono       uuid primary key references auth.users(id) on delete cascade,
  token_hash text not null unique,
  criado_em  timestamptz not null default now(),
  usado_em   timestamptz
);
alter table public.tokens_atalho enable row level security;
revoke all on public.tokens_atalho from anon, authenticated;
grant select (dono, criado_em, usado_em) on public.tokens_atalho to authenticated;
drop policy if exists "ver meu atalho" on public.tokens_atalho;
create policy "ver meu atalho" on public.tokens_atalho for select to authenticated using (dono = auth.uid());

create or replace function public.gerar_token_atalho()
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  novo text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  insert into public.tokens_atalho (dono, token_hash)
  values (auth.uid(), encode(extensions.digest(novo, 'sha256'), 'hex'))
  on conflict (dono) do update set token_hash = excluded.token_hash, criado_em = now(), usado_em = null;
  return novo;
end;
$$;

-- Chamado pelo atalho do iPhone (sem login, só com o código secreto).
-- Grava (ou atualiza) os passos e as calorias em movimento do dia.
create or replace function public.atalho_saude(token text, passos numeric default null, ativo numeric default null, distancia numeric default null)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  quem uuid;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  atual public.registros;
  novos jsonb;
begin
  if token is null or length(token) < 40 then raise exception 'código inválido'; end if;
  select dono into quem from public.tokens_atalho
   where token_hash = encode(extensions.digest(token, 'sha256'), 'hex');
  if quem is null then raise exception 'código inválido'; end if;
  update public.tokens_atalho set usado_em = now() where dono = quem;

  novos := jsonb_strip_nulls(jsonb_build_object(
    'passos', round(greatest(0, least(coalesce(passos, 0), 200000))),
    'ativo', round(greatest(0, least(coalesce(ativo, 0), 10000))),
    'distancia', case when distancia is null then null else round(greatest(0, least(distancia, 300))::numeric, 2) end,
    'fonte', 'atalho'));

  select * into atual from public.registros
   where dono = quem and tipo = 'passos' and dia = hoje
   order by criado_em limit 1;
  if atual.id is null then
    insert into public.registros (dono, tipo, dia, dados) values (quem, 'passos', hoje, novos);
  else
    update public.registros set dados = novos where id = atual.id;
  end if;
  return 'ok';
end;
$$;

revoke all on function public.gerar_token_atalho() from public, anon;
grant execute on function public.gerar_token_atalho() to authenticated;
revoke all on function public.atalho_saude(text, numeric, numeric, numeric) from public;
grant execute on function public.atalho_saude(text, numeric, numeric, numeric) to anon, authenticated;

-- =========================================================================
-- Preferências de avisos (cada um só vê e muda as próprias)
-- =========================================================================
create table if not exists public.preferencias (
  dono            uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  agua_ligado     boolean not null default false,
  agua_intervalo  int not null default 90 check (agua_intervalo between 30 and 240),
  agua_inicio     int not null default 8 check (agua_inicio between 0 and 23),
  agua_fim        int not null default 22 check (agua_fim between 1 and 24),
  avisar_par      boolean not null default true,
  ultimo_aviso_agua timestamptz
);
alter table public.preferencias enable row level security;
revoke all on public.preferencias from anon, authenticated;
grant select, insert on public.preferencias to authenticated;
grant update (agua_ligado, agua_intervalo, agua_inicio, agua_fim, avisar_par) on public.preferencias to authenticated;
drop policy if exists "minhas preferencias" on public.preferencias;
create policy "minhas preferencias" on public.preferencias for all to authenticated
  using (dono = auth.uid()) with check (dono = auth.uid());

-- =========================================================================
-- Assinaturas de notificação (um registro por aparelho)
-- =========================================================================
create table if not exists public.push_assinaturas (
  id        uuid primary key default gen_random_uuid(),
  dono      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint  text not null unique check (endpoint like 'https://%'),
  p256dh    text not null,
  auth      text not null,
  criado_em timestamptz not null default now()
);
alter table public.push_assinaturas enable row level security;
revoke all on public.push_assinaturas from anon, authenticated;
grant select, insert, delete on public.push_assinaturas to authenticated;
drop policy if exists "minhas assinaturas" on public.push_assinaturas;
create policy "minhas assinaturas" on public.push_assinaturas for all to authenticated
  using (dono = auth.uid()) with check (dono = auth.uid());
