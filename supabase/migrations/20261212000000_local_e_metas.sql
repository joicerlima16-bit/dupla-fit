-- Visual "Do sol à lua" + competição da dupla (12/12/2026)
-- 1) Status de local: registros com tipo 'local' e dados {lugar, evento}. Só a palavra do lugar,
--    nunca endereço ou coordenadas. Vem do app (troca na mão) ou do app Atalhos (ao chegar/sair).
alter table public.registros drop constraint if exists registros_tipo_check;
alter table public.registros add constraint registros_tipo_check
  check (tipo in ('refeicao', 'treino', 'corrida', 'caminhada', 'agua', 'passos', 'incentivo', 'aparelho', 'local'));
create index if not exists registros_local_recente on public.registros (dono, criado_em desc) where tipo = 'local';

-- 2) Metas que o par pode ver, para a competição da semana (dias de academia combinados e
--    "comeu limpo"). Ficam no perfil (o par já vê nome e cor); o resto do questionário segue privado.
alter table public.perfis add column if not exists meta_kcal int check (meta_kcal between 800 and 6000);
alter table public.perfis add column if not exists meta_prot int check (meta_prot between 20 and 400);
alter table public.perfis add column if not exists dias_semana int check (dias_semana between 1 and 7);
grant update (meta_kcal, meta_prot, dias_semana) on public.perfis to authenticated;

-- 3) Chamado pela automação do app Atalhos ("ao chegar" / "ao sair" de um lugar), sem login,
--    com o mesmo código secreto do atalho do Saúde.
create or replace function public.atalho_local(token text, lugar text, evento text default 'chegou')
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  quem uuid;
  l text := lower(trim(coalesce(lugar, '')));
  e text := lower(trim(coalesce(evento, 'chegou')));
begin
  if token is null or length(token) < 40 then raise exception 'código inválido'; end if;
  select dono into quem from public.tokens_atalho
   where token_hash = encode(extensions.digest(token, 'sha256'), 'hex');
  if quem is null then raise exception 'código inválido'; end if;
  if l not in ('academia', 'trabalho', 'faculdade', 'casa') then raise exception 'lugar inválido'; end if;
  if e not in ('chegou', 'saiu') then e := 'chegou'; end if;
  update public.tokens_atalho set usado_em = now() where dono = quem;
  insert into public.registros (dono, tipo, dia, dados)
  values (quem, 'local', (now() at time zone 'America/Sao_Paulo')::date,
          jsonb_build_object('lugar', l, 'evento', e, 'fonte', 'atalho'));
  return case when e = 'chegou'
    then 'Status: ' || case l when 'academia' then 'na academia' when 'trabalho' then 'no trabalho' when 'faculdade' then 'na faculdade' else 'em casa' end
    else 'Status: saiu ' || case l when 'academia' then 'da academia' when 'trabalho' then 'do trabalho' when 'faculdade' then 'da faculdade' else 'de casa' end
  end;
end;
$$;
revoke all on function public.atalho_local(text, text, text) from public;
grant execute on function public.atalho_local(text, text, text) to anon, authenticated;
