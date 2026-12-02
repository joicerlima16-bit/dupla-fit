# Dupla Fit

App web (PWA) da Joice e do Davi para registrar alimentação e treinos em dupla. Abre no iPhone pela Tela de Início, de graça.

Endereço do app: https://joicerlima16-bit.github.io/dupla-fit/

## Como funciona

- **GitHub Pages** hospeda os arquivos do app (`index.html`).
- **Supabase** cuida do login (senhas guardadas com hash, sessão, link de "esqueci a senha") e do banco de dados.
- A segurança fica no banco (**Row Level Security**): sem login não se lê nada, cada pessoa só vê os próprios dados, e o par só vê o que foi compartilhado. Peso e questionário ficam numa tabela que só o dono enxerga. Não existe modo administrador no app; a administração é feita no painel do Supabase.
- A chave que aparece no código é a *publishable* do Supabase, que é pública por natureza. A chave *secret/service_role* nunca entra no código.

## Configuração (uma vez só)

1. **Banco:** no Supabase, abra *SQL Editor*, cole o conteúdo de [`supabase/migrations/20261127000000_inicial.sql`](supabase/migrations/20261127000000_inicial.sql) (os próximos passos do banco são aplicados pelo GitHub Actions) e toque em *Run*.
2. **Links dos e-mails:** em *Authentication › URL Configuration*, coloque `https://joicerlima16-bit.github.io/dupla-fit/` em *Site URL* e também em *Redirect URLs*.
3. **GitHub Pages:** em *Settings › Pages*, escolha *Deploy from a branch*, branch `main`, pasta `/ (root)`.
4. **Fechar o cadastro:** depois que os dois criarem a conta, em *Authentication › Sign In / Providers*, desligue *Allow new users to sign up*.

## Arquivos

- `index.html`: o app inteiro (telas, estilos e lógica).
- `exercicios.js`: biblioteca de exercícios. Músculos da [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (domínio público); cuidados por lesão só com fonte citada (Kolber 2010 para ombro, Powers 2014 para joelho, McGill 1998 para lombar, Polovinets 2018 para punho), marcando se o estudo fala do exercício ou se a regra foi aplicada por semelhança; fotos livres do Wikimedia Commons com crédito; animação em linha gerada em SVG com os músculos em neon.
- `vendor/supabase-2.118.0.js`: biblioteca oficial do Supabase, guardada aqui para não depender de CDN.
- `supabase/migrations/`: tabelas, funções da dupla, atalho, avisos e regras de segurança.
- `manifest.webmanifest` e `icons/`: ícone e nome na Tela de Início.

## Atualização automática do Supabase

A pasta `supabase/` tem o banco (`migrations/`) e as funções do servidor (`functions/`):

- `avisos`: envia as notificações (lembrete de água e aviso quando o par treina). O banco chama essa função a cada 15 minutos e a cada treino novo.
- `analisar`: manda a foto ou o texto da refeição para o Google Gemini. A chave fica só no servidor.

O GitHub Actions (`.github/workflows/supabase.yml`) aplica tudo sozinho a cada mudança. Para isso, ele precisa destes segredos em *Settings › Secrets and variables › Actions*:

- `SUPABASE_ACCESS_TOKEN`: criado em supabase.com › Account › Access Tokens.
- `SUPABASE_DB_PASSWORD`: a senha do banco criada junto com o projeto (dá para trocar em Project Settings › Database).
- `GEMINI_API_KEY` (opcional): chave grátis do Google AI Studio, para a análise de fotos.

- `exercicios3d.js`: animação 3D de cada exercício (boneco próprio feito com three.js 0.170, licença MIT em `vendor/three-LICENSE.txt`), músculos trabalhados em neon, arraste para girar. Se o aparelho não tiver WebGL, cai na animação 2D de `exercicios.js`.
- `ex3d/`: miniaturas 3D geradas a partir do mesmo boneco.
- `ilustracoes/`: desenhos de início e fim de cada exercício (Everkinetic, CC BY-SA 4.0, cores invertidas; ver `ilustracoes/LEIA-ME.md`). Exercícios sem desenho livre (pranchas e cardio) usam a animação 3D.
