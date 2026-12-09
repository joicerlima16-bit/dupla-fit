-- Água pelo widget do iPhone: o app Atalhos (ou o Scriptable) chama estas funções com o mesmo
-- código secreto do atalho do Saúde (tabela tokens_atalho). Sem login, só com o código.

-- Soma (ou tira) copos de 250 ml no dia de hoje e devolve um texto curto para o atalho mostrar.
create or replace function public.atalho_agua(token text, copos int default 1)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  quem uuid;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  atual public.registros;
  total int;
begin
  if token is null or length(token) < 40 then raise exception 'código inválido'; end if;
  select dono into quem from public.tokens_atalho
   where token_hash = encode(extensions.digest(token, 'sha256'), 'hex');
  if quem is null then raise exception 'código inválido'; end if;
  update public.tokens_atalho set usado_em = now() where dono = quem;

  select * into atual from public.registros
   where dono = quem and tipo = 'agua' and dia = hoje
   order by criado_em limit 1;
  total := greatest(0, least(16, coalesce((atual.dados->>'copos')::int, 0) + greatest(-16, least(16, coalesce(copos, 1)))));
  if atual.id is null then
    insert into public.registros (dono, tipo, dia, dados) values (quem, 'agua', hoje, jsonb_build_object('copos', total));
  else
    update public.registros set dados = atual.dados || jsonb_build_object('copos', total) where id = atual.id;
  end if;
  return 'Água hoje: ' || replace(to_char(total * 0.25, 'FM990.00'), '.', ',') || ' L de 2 L'
         || case when total >= 8 then ' · meta batida!' else '' end;
end;
$$;

-- Só lê: quanto cada um bebeu hoje (para o widget do Scriptable).
create or replace function public.agua_hoje(token text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  quem uuid;
  parceiro uuid;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if token is null or length(token) < 40 then raise exception 'código inválido'; end if;
  select dono into quem from public.tokens_atalho
   where token_hash = encode(extensions.digest(token, 'sha256'), 'hex');
  if quem is null then raise exception 'código inválido'; end if;
  select p.par_id into parceiro from public.perfis p
   where p.id = quem and exists (select 1 from public.perfis q where q.id = p.par_id and q.par_id = p.id);
  return jsonb_build_object(
    'copos', coalesce((select (r.dados->>'copos')::int from public.registros r where r.dono = quem and r.tipo = 'agua' and r.dia = hoje order by r.criado_em limit 1), 0),
    'meta', 8,
    'par_nome', (select nome from public.perfis where id = parceiro),
    'par_copos', case when parceiro is null then null else coalesce((select (r.dados->>'copos')::int from public.registros r where r.dono = parceiro and r.tipo = 'agua' and r.dia = hoje and r.compartilhado order by r.criado_em limit 1), 0) end
  );
end;
$$;

revoke all on function public.atalho_agua(text, int) from public;
grant execute on function public.atalho_agua(text, int) to anon, authenticated;
revoke all on function public.agua_hoje(text) from public;
grant execute on function public.agua_hoje(text) to anon, authenticated;
