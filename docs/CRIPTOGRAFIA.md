# CMQ-1 — a Cifra da Máquina

Este é o resumo de como a criptografia da Máquina de Prompts funciona e de **como descriptografar** para conferir.

## Ideia em uma frase

Os dados sensíveis são cifrados com **AES-256-GCM**, que é o padrão de mercado e garante a segurança. Depois os bytes cifrados são escritos num **alfabeto próprio de 64 símbolos (MQ64)**, com um rotor que gira a cada símbolo e um símbolo final de verificação. O alfabeto é a "língua" que as nossas APIs entendem: um texto fora dela é recusado antes mesmo de tentar abrir.

> O alfabeto sozinho **não** é segredo (qualquer um com este documento consegue ler a camada MQ64). Quem protege o conteúdo é o AES-256-GCM com chaves que só o servidor tem. Assim a gente tem um formato próprio sem inventar criptografia caseira, que é o erro clássico.

## Onde ela é usada

| Prefixo | O que é | Chave |
|---|---|---|
| `mq1.` | Valor guardado no banco (chaves ElevenLabs dos usuários, chaves dos gateways de pagamento salvas no painel, chave privada ECDH do servidor) | HKDF da `MQ_MASTER_KEY` + propósito |
| `mq1e.` | Pedido do navegador para a API (login, cadastro, salvar chave ElevenLabs, gerar narração, conta, segredos do admin, laboratório) | ECDH P-256 entre o navegador e o servidor |
| `mq1r.` | Resposta da API para esse pedido | a mesma chave da sessão ECDH |

Senha e chave de API nunca trafegam em JSON aberto entre o navegador e o servidor: o corpo enviado é só `{"mq":"mq1e.…"}`. (Por baixo disso ainda há o HTTPS normal.)

## O alfabeto MQ64

```
MAQUINDEPROTSabcdefghijklmnopqrstuvwxyzBCFGHJKLVWXYZ0123456789-_
```

Ele começa com as letras de **MÁQUINA DE PROMPTS** sem repetir (M A Q U I N D E P R O T S), segue com as minúsculas, as maiúsculas que sobraram, os números, `-` e `_`. Posição 0 = `M`, 1 = `A`, …, 63 = `_`.

### Escrever (codificar)

1. Quebre os bytes em grupos de 6 bits (sextetos, valores 0–63). Se sobrar bits no fim, complete com zeros à direita.
2. Sorteie um rotor `r` (0–63) e escreva `MQ64[r]` como primeiro símbolo.
3. Para cada sexteto `v` na posição `i` (contando do 0): escreva `MQ64[(v + r + 7·i) mod 64]`.
4. Escreva o símbolo de verificação: `MQ64[(r + soma de todos os v) mod 64]`.

### Ler (decodificar)

1. `r` = posição do primeiro símbolo; `verificação` = posição do último.
2. Para cada símbolo do meio na posição `i`, com índice `c`: `v = (c − r − 7·i) mod 64` (sempre positivo).
3. Confira: `(r + soma dos v) mod 64` precisa ser igual à verificação. Se não for, o texto foi alterado ou cortado.
4. Junte os sextetos de 6 em 6 bits e leia de 8 em 8 bits; descarte os bits que sobrarem no fim.

Exemplo à mão, com rotor `r = 3` (símbolo `U`) e o byte `0x41` (letra "A"):
- `0x41` = `01000001` → sextetos `010000` (16) e `01` + `0000` = `010000` (16).
- i=0: (16 + 3 + 0) = 19 → `g`; i=1: (16 + 3 + 7) = 26 → `n`.
- verificação: (3 + 16 + 16) mod 64 = 35 → `w`.
- Resultado: `Ugnw`. Confira com `node scripts/mq.mjs decode Ugnw` → `A`.

## A camada AES-256-GCM

Depois de decodificar o MQ64, os bytes têm este formato:

**Valor do banco (`mq1.`)**
```
[ IV: 12 bytes ][ texto cifrado ][ tag: 16 bytes ]
chave = HKDF-SHA256(ikm = MQ_MASTER_KEY, salt = "mq1-at-rest", info = propósito) → 256 bits
AAD   = o propósito ("eleven", "settings", "ecdh", "lab")
```

**Pedido do navegador (`mq1e.`)**
```
[ chave pública efêmera do navegador: 65 bytes (P-256, não comprimida) ][ IV: 12 ][ cifrado ][ tag: 16 ]
segredo = ECDH(chave privada do servidor, chave efêmera do navegador)
chave   = HKDF-SHA256(ikm = segredo, salt = "mq1-envelope", info = "maquina-de-prompts")
AAD     = "req"
```

**Resposta (`mq1r.`)**: `[ IV: 12 ][ cifrado ][ tag: 16 ]`, mesma chave do pedido, AAD = `"res"`.

A chave pública do servidor fica em `GET /api/mq/key` (escrita em MQ64). A privada é gerada uma única vez e guardada no banco cifrada como `mq1.` com propósito `ecdh` (tabela `mp_settings`, chave `mq_ecdh`).

## Como descriptografar na prática

### 1. Pelo painel admin
`/admin/cripto` tem um laboratório: escrever e ler MQ64, cifrar e abrir textos `mq1.`. Por segurança, ao abrir uma chave de usuário (propósito `eleven`) ou do painel (`settings`) o resultado aparece mascarado (`sk_a••••9f3c`), e a chave privada do servidor nunca é exibida.

### 2. Pela linha de comando (texto completo)
Precisa da mesma `MQ_MASTER_KEY` do serviço no EasyPanel:

```bash
# conferir que o alfabeto e o AES estão ok
MQ_MASTER_KEY='…' node scripts/mq.mjs selftest

# abrir a chave ElevenLabs de um usuário (valor da coluna mp_users.eleven_key_enc)
MQ_MASTER_KEY='…' node scripts/mq.mjs open "mq1.XXXX…" eleven

# abrir a chave Stripe salva no painel (mp_settings, key = 'stripe', campo secret)
MQ_MASTER_KEY='…' node scripts/mq.mjs open "mq1.XXXX…" settings

# só a camada do alfabeto (útil para ver os bytes de um pedido mq1e.)
node scripts/mq.mjs decode "mq1e.XXXX…"
```

Um pedido `mq1e.` capturado na rede **não** pode ser aberto depois nem com a `MQ_MASTER_KEY` sozinha: é preciso a chave privada ECDH do servidor, e cada pedido usa uma chave efêmera nova. Para depurar, abra a chave privada (propósito `ecdh`) e faça o ECDH com os 65 primeiros bytes do pedido.

## Regras de ouro

- **Nunca troque a `MQ_MASTER_KEY`** depois que houver dados: tudo o que foi cifrado com ela fica ilegível (as pessoas teriam que reconectar as chaves ElevenLabs).
- Guarde a `MQ_MASTER_KEY` só no ambiente do serviço (EasyPanel). Nada de chave em repositório, print ou chat.
- Para trocar a chave mestra com segurança: abra cada valor com a antiga (`scripts/mq.mjs open`), cifre com a nova (`seal`) e atualize o banco, tudo num script só.

Código-fonte: `src/lib/mq/core.ts` (navegador e servidor), `src/lib/mq/server.ts`, `src/lib/mq/client.ts`, e a versão independente em `scripts/mq.mjs`.
