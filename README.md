# PetAlerta — MVP da AV3 (MongoDB + Node.js)

Rede de animais perdidos e encontrados. Este projeto é a **prova de conceito
funcional** da AV3 de Sistemas de Banco de Dados II: API REST em Node.js usando
o **driver nativo do MongoDB** (sem Mongoose), banco em Docker, interface web
com mapa e uma demonstração de desempenho medida com percentis.

> **Em uma frase:** o tutor cadastra o animal, registra um alerta de perdido
> (ou encontrado) marcando o ponto no mapa; quem procura faz uma **busca por
> raio** usando índice geoespacial; o sistema **notifica tutores próximos**
> quando alguém registra um animal encontrado da mesma espécie; cada mudança
> fica registrada numa **timeline** que nunca é reescrita.

---

## 1. Como rodar (a partir do zero)

Pré-requisitos: **Node.js 18+** e **Docker** funcionando.

```bash
# 1. entrar na pasta do projeto
cd petalerta

# 2. instalar as dependências (só na primeira vez)
npm install

# 3. subir a infraestrutura (MongoDB + interface web do banco)
npm run mongo:start

# 4. criar coleções, validadores, índices e dados de teste
npm run db:init

# 5. subir a API + interface
npm start
```

Abra **http://localhost:3000** no navegador.
Login de teste: escolha **Ana Souza** ou **Bruno Lima** (não há senha nesta PoC).

**Para ver o banco sem instalar nada:** **http://localhost:8081** (Mongo Express).
Escolha o banco `petalerta` e navegue pelas coleções.
Pelo terminal: `npm run mongo:shell`.

Para parar: `Ctrl+C` no terminal da API. O MongoDB continua rodando
(`docker stop petalerta-mongo` para desligar).

> **Recomeçar a demonstração do zero:** rode `npm run db:init` de novo.
> Ele apaga e recria as coleções — não rode isso com dados que você quer manter.

---

## 2. O que cada arquivo faz

```
petalerta/
├── server.js                 ← API REST (todas as rotas e regras de negócio)
├── src/db.js                 ← conexão única com o MongoDB (reutilizada)
├── database/init.js          ← cria coleções + validadores + índices + seed
├── scripts/start-mongo.sh    ← sobe MongoDB + Mongo Express (interface web)
├── scripts/benchmark.js      ← mede a busca geoespacial (com e sem índice)
├── public/
│   ├── index.html            ← estrutura da tela (uma página só)
│   ├── style.css             ← aparência
│   ├── app.js                ← lógica do navegador (fetch + Leaflet)
│   └── vendor/               ← Leaflet baixado localmente (funciona sem internet)
├── docs/CONTRIBUINDO.md      ← guia da equipe: rodar, convenções, Git, o que não fazer
├── docs/HISTORICO.md         ← como o projeto foi construído, decisão por decisão
├── docs/ROTEIRO-DEMO.md      ← roteiro do vídeo de demonstração (3 min)
├── docker-compose.yml        ← infra via Compose (alternativa ao script)
├── DIARIO.md                 ← registro diário do que foi aprendido
├── .env.example              ← modelo de configuração (copie para .env; o .env não vai no Git)
└── package.json              ← dependências e comandos npm
```

Leia nesta ordem para entender o projeto:

1. `database/init.js` — mostra **como o banco foi modelado** (coleções,
   validações e índices). É o arquivo mais importante para a defesa.
2. `src/db.js` — **uma** conexão com o banco, reaproveitada. Abrir conexão a
   cada requisição é um erro clássico de quem está começando.
3. `server.js` — as rotas. Cada bloco tem um comentário dizendo qual requisito
   (C1…C5, RN01) ele atende.
4. `public/app.js` — como o navegador conversa com a API.

---

## 3. Modelo de dados

Banco `petalerta`, quatro coleções. Referências por `ObjectId` onde a
consistência importa; dados que são lidos juntos ficam **embutidos** (por
exemplo, a `timeline` dentro do alerta).

### `tutores`
| Campo | Tipo | Observação |
|---|---|---|
| `_id` | ObjectId | chave |
| `nome` | string | obrigatório |
| `email` | string | obrigatório, **único** |
| `telefone` | string | opcional |
| `criadoEm` | date | obrigatório |

### `animais`
| Campo | Tipo | Observação |
|---|---|---|
| `tutorId` | ObjectId | referência a `tutores` |
| `nome`, `especie` | string | obrigatórios |
| `atributos` | objeto | flexível: `porte`, `cor`, `coleira`… (por que NoSQL ajuda) |
| `excluidoEm` | date | **exclusão lógica**: não apagamos o documento |

### `alertas`
| Campo | Tipo | Observação |
|---|---|---|
| `tipo` | enum | `perdido` \| `encontrado` |
| `tutorId` | ObjectId | quem registrou |
| `animalId` | ObjectId \| null | obrigatório só em alerta de perdido |
| `especie` | string \| null | vem do animal quando é perdido |
| `localizacao` | GeoJSON Point | `[longitude, latitude]` — **ordem importa!** |
| `localizacaoAproximada` | GeoJSON Point | o que a interface pode exibir |
| `status` | enum | `ativo` \| `em_atendimento` \| `resolvido` \| `cancelado` |
| `timeline` | array | eventos **append-only** (só cresce, nunca é reescrito) |
| `criadoEm`, `atualizadoEm`, `resolvidoEm` | date | auditoria |

### `notificacoes`
| Campo | Tipo | Observação |
|---|---|---|
| `tutorDestinatarioId` | ObjectId | quem recebe |
| `alertaEncontradoId` | ObjectId | quem gerou |
| `alertaPerdidoId` | ObjectId | possível correspondência |
| `distanciaMetros` | número | calculada pelo `$geoNear` |
| `status` | enum | `nao_lida` \| `lida` |

### Índices criados (`database/init.js`)

| Coleção | Índice | Para quê |
|---|---|---|
| tutores | `{ email: 1 }` único | impede e-mail duplicado |
| animais | `{ tutorId: 1 }` | listar animais do tutor |
| alertas | `{ localizacao: "2dsphere" }` | **busca por raio (C1)** |
| alertas | `{ tipo, status, especie, criadoEm }` | filtros da busca |
| alertas | `{ tutorId, status, criadoEm }` | histórico do tutor |
| alertas | `{ animalId, tipo }` único parcial | **um perdido ativo por animal** |
| notificacoes | `{ alertaEncontradoId, alertaPerdidoId }` único | **notificação idempotente** |
| notificacoes | `{ tutorDestinatarioId, status, criadaEm }` | caixa de entrada |

> O índice único **parcial** de alertas só vale quando
> `tipo = "perdido"` **e** `status = "ativo"`. Ou seja: o mesmo animal não pode
> ter dois perdidos ativos, mas pode ter um histórico de perdidos resolvidos.

---

## 4. Endpoints da API

Toda resposta de sucesso é `{ "dados": ..., "meta": ... }`.
Todo erro é `{ "erro": "mensagem", "codigo": "CODIGO" }`.

| Método | Rota | O que faz | Requisito |
|---|---|---|---|
| GET | `/api/health` | status + contagem por coleção | — |
| GET | `/api/tutores` | lista tutores (seletor de login) | — |
| POST | `/api/tutores` | cadastra tutor | RF01 |
| POST | `/api/login` | login simplificado por e-mail | RF01 |
| GET | `/api/animais?tutorId=` | lista animais do tutor | RF02 |
| POST | `/api/animais` | cadastra animal | RF02 |
| PUT | `/api/animais/:id` | atualiza (bloqueia troca de espécie com alerta ativo) | RN04 |
| DELETE | `/api/animais/:id` | exclusão lógica | RN05 |
| POST | `/api/alertas` | cria alerta perdido/encontrado | RF03 |
| GET | `/api/alertas/busca?lat&lng&raio&tipo&especie` | **busca por raio** | **C1** |
| GET | `/api/alertas/:id` | detalhe + timeline (mais recente primeiro) | **C2** |
| GET | `/api/alertas/historico?tutorId=` | todos os alertas do tutor | **C3** |
| PATCH | `/api/alertas/:id/status` | muda status com transição válida | **C4** |
| POST | `/api/alertas/:id/eventos` | comentário/foto na timeline | C2 |
| GET | `/api/notificacoes?tutorId=` | caixa de entrada + não lidas | **C5** |
| PATCH | `/api/notificacoes/:id/lida` | marca como lida | **C5** |

### Erros que a API devolve (e por quê)

| HTTP | Código | Quando |
|---|---|---|
| 400 | `VALIDACAO` | campo obrigatório ausente ou inválido |
| 400 | `LOCALIZACAO_OBRIGATORIA` | alerta sem GeoJSON Point |
| 400 | `ID_INVALIDO` | ObjectId malformado na URL |
| 404 | `ALERTA_NAO_ENCONTRADO` | id não existe |
| 409 | `ALERTA_ATIVO_DUPLICADO` | índice único parcial barrou o 2º perdido ativo |
| 409 | `EMAIL_EM_USO` | e-mail repetido |
| 422 | `TRANSICAO_INVALIDA` | ex.: `resolvido → ativo` |
| 422 | `ESPECIE_BLOQUEADA` | trocar espécie com alerta ativo |

---

## 5. Regras de negócio implementadas

**RN01 — notificação por proximidade.**
Ao registrar um alerta de **encontrado** com espécie, o sistema procura com
`$geoNear` alertas de **perdido** da mesma espécie num raio de **10 km**,
excluindo o próprio tutor, e cria uma notificação para cada tutor.

**Idempotência (C5).** A notificação é criada com `updateOne(..., { upsert: true })`
sobre o par `(alertaEncontradoId, alertaPerdidoId)`, que tem índice **único**.
Se o mesmo encontrado for salvo duas vezes, o banco recusa a duplicata e o
código ignora o erro `11000`. Resultado: **nunca** duas notificações do mesmo
par, mesmo com cliques repetidos.

**RN02 — um perdido ativo por animal.** Garantido pelo banco, não pelo código:
índice único parcial. Um bug na aplicação não consegue furar essa regra.

**RN03 — timeline append-only.** Só usamos `$push`; nenhum evento é editado ou
removido. A ordenação "mais recente primeiro" é feita na leitura com
`$reverseArray` + `$slice`.

**RN04 — transições de status válidas.**

```
ativo ──► em_atendimento ──► resolvido
  │              │
  └──────────────┴────────► cancelado
```

`resolvido` e `cancelado` são finais. Tentar voltar de `resolvido` para `ativo`
devolve **422**.

**RN05 — exclusão lógica.** Animal "excluído" recebe `excluidoEm` e some das
listagens, mas o histórico continua íntegro.

---

## 6. Como demonstrar (roteiro de 8 minutos)

1. `npm run db:init` e `npm start` (banco já populado).
2. Abrir `http://localhost:3000` e explicar a arquitetura em 20 segundos
   (navegador → API → MongoDB).
3. **Login como Ana** → mostrar "Meus animais" (2 animais) e as notificações
   já existentes (badge).
4. **Aba "Novo alerta"** → tipo *Perdido*, escolher um animal, clicar no mapa,
   descrição, registrar. Ao tentar repetir para o **mesmo animal**, mostrar o
   erro **409 — alerta ativo duplicado** (regra garantida pelo índice).
5. **Login como Bruno** → *Novo alerta* → tipo *Encontrado*, espécie
   *cachorro*, clicar no mapa **perto do centro**, registrar.
   A mensagem mostra **quantas notificações foram geradas**.
6. Voltar para **Ana** → aba *Notificações*: a nova notificação aparece, com a
   distância em metros. Marcar como lida (badge diminui).
7. Aba **Mapa e busca** → clicar no mapa, mudar o raio de 1 km para 10 km e
   mostrar a lista **ordenada por distância** e o tempo de resposta em `ms`.
8. Abrir um alerta → mostrar a **timeline** (mais recente primeiro), comentar e
   mudar o status para *Em atendimento*.
9. Fechar com `npm run bench`: **busca com índice × sem índice**, com p50/p95/p99.

### Plano B (se algo falhar na hora)
* Servidor caiu? `npm start` de novo. Banco caiu? `npm run mongo:start`.
* Sem internet? O Leaflet é local, mas os **tiles do mapa** vêm da internet.
  Se não houver rede, a busca e as listas continuam funcionando — só o mapa
  fica cinza. Tenha **os prints** da seção 7 prontos.
* Dados sujos de testes? `npm run db:init` (30 segundos) e recomece.

---

## 7. Desempenho medido (não estimado)

`npm run bench` insere 5.000 alertas sintéticos, roda **100 buscas** por cada
estratégia e apaga tudo no final. Resultado nesta máquina (MongoDB 7 em Docker,
5.009 alertas na coleção):

| Estratégia | p50 | p95 | p99 |
|---|---|---|---|
| `$geoNear` + índice `2dsphere` (**o que a API usa**) | ~5 ms | ~9 ms | ~9 ms |
| `find({status})` + distância calculada no Node | ~31 ms | ~44 ms | ~70 ms |

**Leitura dos números:** no p95 a busca com índice é cerca de **5× mais rápida**
e o `explain` mostra `IXSCAN` no índice `geo_2dsphere` com ~683 chaves
examinadas em vez dos 5.009 documentos da coleção (~14%).
Por que percentil e não média: a média esconde a cauda. O que o usuário sente
é o p95/p99, não a média.

> Números variam a cada execução (máquina, cache, versão do MongoDB).
> Rode na sua máquina antes de apresentar e cite os seus próprios valores.

---

## 8. O que foi simplificado (e como defender isso)

| Simplificação | Por quê | Como seria na versão completa |
|---|---|---|
| Login sem senha (só e-mail) | o foco da AV3 é a integração NoSQL, não autenticação | senha com `bcrypt` + JWT com expiração e refresh |
| Sem Docker Compose | o plugin não existe nesta máquina | `docker-compose.yml` incluído; nesta máquina o caminho é `npm run mongo:start` |
| Replica set e sharding não rodam | exigem 3 nós; inviável na máquina da apresentação | scripts e decisão documentados na AV2 |
| Fotos por URL | upload exigiria armazenamento de arquivos | GridFS ou S3, com validação de mime e tamanho |
| Sem WebSocket | polling na troca de aba é suficiente para a PoC | notificações em tempo real com `changeStreams` (que exigem replica set) |
| `regiao: "manaus"` fixa | uma cidade só | partição por região/cidade, pensando em sharding |

**Como dizer isso na defesa:** "são decisões de escopo conscientes, registradas;
os riscos e o caminho de evolução estão aqui". Simplificar é diferente de não
saber — e você sabe explicar o que ficou de fora.

---

## 9. Problemas comuns

| Sintoma | Causa | Solução |
|---|---|---|
| `[api] falha ao conectar no MongoDB` | container parado | `npm run mongo:start` |
| Tela vazia, sem tutores | banco sem dados | `npm run db:init` |
| `EADDRINUSE: 3000` | já existe API rodando | `pkill -f "node server.js"` e `npm start` |
| Mapa cinza | sem internet (tiles) | normal; listas e busca continuam |
| `Cannot use $geoNear` | falta índice `2dsphere` | `npm run db:init` |
| Alerta 409 sem motivo aparente | já existe perdido ativo do animal | resolva/cancele o anterior |
| `docker: unknown command: compose` | plugin ausente | use `npm run mongo:start` (ou instale `docker-compose-v2`) |
| Mongo Express em branco | container da interface caiu | `bash scripts/start-mongo.sh` |

---

## 10. Próximos passos (se o projeto continuar)

1. Autenticação real: `bcrypt` + JWT, com `tutorId` vindo do token (hoje vem do
   corpo da requisição — **é a principal limitação de segurança**).
2. Upload de fotos (GridFS) com limite de tamanho.
3. Replica set de 3 nós + `changeStreams` para notificação em tempo real.
4. Testes automatizados (Vitest + `mongodb-memory-server`) cobrindo C1–C5.
5. Paginação e projeção nas listagens, para não devolver `timeline` inteira.
6. Métricas de produção: contadores de busca no p95, taxa de erro e tempo de
   escrita por coleção.
