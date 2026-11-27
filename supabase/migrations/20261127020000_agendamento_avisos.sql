-- Agenda os lembretes de água e avisa o par quando alguém treina ou manda incentivo.
-- Usa pg_cron (agenda) e pg_net (chama a função "avisos"), que vêm no plano grátis do Supabase.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Segredo que só o banco e a função conhecem, para ninguém mais disparar avisos.
insert into public.config_privada (chave, valor)
values ('segredo_avisos', encode(extensions.gen_random_bytes(24), 'hex'))
on conflict (chave) do nothing;

create or replace function public.chamar_avisos(corpo jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://bwjjslmjyimvguwvxfad.supabase.co/functions/v1/avisos',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-segredo', (select valor from public.config_privada where chave = 'segredo_avisos')),
    body := corpo,
    timeout_milliseconds := 8000);
end;
$$;
revoke all on function public.chamar_avisos(jsonb) from public, anon, authenticated;

-- Quando alguém registra treino, corrida, caminhada ou incentivo, o par recebe um aviso.
create or replace function public.ao_registrar()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.tipo in ('treino', 'corrida', 'caminhada', 'incentivo') and new.compartilhado then
    perform public.chamar_avisos(jsonb_build_object('evento', 'registro', 'id', new.id));
  end if;
  return new;
end;
$$;
revoke all on function public.ao_registrar() from public, anon, authenticated;
drop trigger if exists avisar_par on public.registros;
create trigger avisar_par after insert on public.registros
  for each row execute function public.ao_registrar();

-- A cada 15 minutos, a função confere quem precisa de lembrete de água.
do $$
begin
  if exists (select 1 from cron.job where jobname = 'lembretes-agua') then
    perform cron.unschedule('lembretes-agua');
  end if;
  perform cron.schedule('lembretes-agua', '*/15 * * * *', $c$select public.chamar_avisos('{"evento":"agua"}'::jsonb)$c$);
end;
$$;
