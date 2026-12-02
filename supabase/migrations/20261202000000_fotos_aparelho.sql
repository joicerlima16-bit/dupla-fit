-- Fotos dos aparelhos tiradas pelo casal na academia (aparecem no detalhe do exercício
-- para os dois). Ficam na tabela registros com tipo 'aparelho' e dados {ex, foto}.
alter table public.registros drop constraint if exists registros_tipo_check;
alter table public.registros add constraint registros_tipo_check
  check (tipo in ('refeicao', 'treino', 'corrida', 'caminhada', 'agua', 'passos', 'incentivo', 'aparelho'));
