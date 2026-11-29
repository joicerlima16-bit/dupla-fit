-- As funções do servidor (avisos) usam a chave service_role: garante acesso às tabelas que elas leem/escrevem.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.config_privada, public.preferencias, public.push_assinaturas,
  public.perfis, public.registros to service_role;
