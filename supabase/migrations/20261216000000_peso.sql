-- Peso da semana (16/12/2026): registros com tipo 'peso' e dados {kg}.
-- O peso é só de quem anotou: a regra abaixo impede que um registro de peso seja compartilhado,
-- então a política de leitura do par ("compartilhado and dono = meu_par()") nunca o mostra.
alter table public.registros drop constraint if exists registros_tipo_check;
alter table public.registros add constraint registros_tipo_check
  check (tipo in ('refeicao', 'treino', 'corrida', 'caminhada', 'agua', 'passos', 'incentivo', 'aparelho', 'local', 'peso'));
alter table public.registros drop constraint if exists registros_peso_privado;
alter table public.registros add constraint registros_peso_privado check (tipo <> 'peso' or not compartilhado);
create index if not exists registros_peso on public.registros (dono, dia) where tipo = 'peso';
