# Máquina de Prompts

SaaS que vende **JSONs de direção de vídeo** (motion design feito em código) para colar no Claude: cenas cronometradas, câmera, efeitos, legendas palavra a palavra, narração com emoção (ElevenLabs), trilha, efeitos sonoros e mixagem.

- **Landing** com exemplos animados em código, acervo e preços.
- **App** (`/app`): acervo (pagamento único libera todos os estilos), meus prompts, comunidade (publicar, pegar, avaliar, comentar), criar prompt, compra do acesso total (PIX e cartão pela Stripe, com Mercado Pago e MercosulPay como opções; a escolha e as chaves ficam em `/admin/chaves`), perfil com chave ElevenLabs e **estúdio de narração** (escolher voz, ouvir prévia, gerar `.mp3` + `narracao_timings.json` + `.srt`).
- **Admin** (`/admin`): métricas, usuários, pagamentos, planos e preços, acervo, comunidade, vitrine da landing, chaves de API, laboratório de criptografia e textos do site.
- **CMQ-1**: criptografia própria (AES-256-GCM + alfabeto MQ64). Veja [docs/CRIPTOGRAFIA.md](docs/CRIPTOGRAFIA.md).

## Rodar

```bash
cp .env.example .env.local   # preencha as variáveis
npm install
npm run dev
```

## Banco

Supabase (self-host do SeekerAI), tabelas com prefixo `mp_`, acessadas só pelo servidor com a service role. Migração: `supabase/migrations/001_init.sql`.

Acervo: `node scripts/library/build.mjs` gera `data/library.json` (200 estilos) e `node scripts/seed-library.mjs` grava no banco (precisa `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`).

## Deploy

EasyPanel (projeto `sites`), build pelo `Dockerfile`, porta 3000, health em `/api/health`. Variáveis em `.env.example`.
