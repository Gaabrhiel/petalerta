# Histórico de construção — PetAlerta

Registro de **como** o projeto foi produzido, em ordem cronológica. Serve para
três coisas: memória da equipe, resposta pronta se o professor perguntar "como
vocês chegaram nisso?" e matéria-prima dos slides.

> **Fonte de verdade:** `git log`. Este documento resume o que está nos commits;
> se houver divergência, o commit ganha. Nada aqui é estimativa disfarçada de
> fato — os números da seção 4 foram medidos nesta máquina.

---

## 1. Ficha do projeto

| Item | Valor |
|---|---|
| Projeto | **PetAlerta** — rede de alertas de animais perdidos/encontrados |
| Disciplina | Sistemas de Banco de Dados II — AV3 |
| Objetivo da AV3 | demonstrar integração de aplicação com banco NoSQL (MongoDB) |
| Stack | Node.js 24 + Express 5 + **driver nativo `mongodb`** (sem Mongoose) + MongoDB 7.0 |
| Frontend | HTML/CSS/JS puro + Leaflet (servido localmente) |
| Infra | MongoDB e Mongo Express em containers Docker |
| Repositório | https://github.com/KaicFTavares/petalerta (privado) |
| Período de construção | 14/11/2026 a 18/11/2026 |
| Apresentação | 02/12/2026 |
| Equipe | *(preencher com os nomes e usernames do GitHub)* |

---

## 2. Linha do tempo (o que aconteceu, nesta ordem)

### Fase 0 — modelagem e escopo (antes de 14/11)

A modelagem das coleções e as decisões de escopo vieram da etapa anterior da
disciplina: quatro coleções (`tutores`, `animais`, `alertas`, `notificacoes`),
regras de negócio RN01–RN05 e a decisão consciente de **não** usar replica set
nem sharding na apresentação (exigiriam 3 nós; inviável na máquina usada).

### 14/11/2026, 01:09 — commit `da7baa5`: a espinha do sistema

Primeiro commit, 18 arquivos e ~4.962 linhas. Entregou de uma vez:

- `database/init.js` — cria as 4 coleções **com validadores JSON Schema**,
  todos os índices e o seed de dados de teste;
- `server.js` — API REST cobrindo C1–C5, com os códigos de erro 409 e 422;
- `src/db.js` — conexão única reaproveitada (não abre conexão por requisição);
- `public/` — interface com mapa Leaflet, login simplificado, abas de alertas,
  busca por raio e notificações;
- `scripts/benchmark.js` — medição de desempenho com e sem índice.

**Decisão que define o projeto:** usar o **driver nativo**, não Mongoose.
Motivo: o objetivo da disciplina é mostrar que o grupo entende o que o ODM
esconde — `createIndex`, `$geoNear`, `$push`, `updateOne` com `upsert`,
validadores no banco. Com Mongoose, tudo isso viraria configuração de framework.

### 14/11/2026, 01:10 — commit `75c9103`: diário de bordo

`DIARIO.md` criado antes de continuar o código, para registrar o que foi
**aprendido** (não só o que foi feito). É a matéria-prima dos slides.

### 14/11/2026, 15:40 — commit `59cc9a4`: infraestrutura e guia da equipe

O projeto rodava, mas só na máquina de quem escreveu. Este commit resolveu isso:

- `scripts/start-mongo.sh` — sobe MongoDB com **volume nomeado** e o Mongo
  Express, sem exigir plugin do Docker Compose (que não existia nesta máquina);
- `docker-compose.yml` — caminho alternativo para quem tem o plugin;
- `docs/CONTRIBUINDO.md` — guia de 5 minutos para qualquer membro subir o projeto;
- scripts `npm run` (`mongo:start`, `db:init`, `mongo:shell`, `bench`).

**Por que importa:** transformou "funciona aqui" em "funciona em qualquer
notebook com Docker". Sem isso, a equipe não conseguiria colaborar.

### 15 a 17/11 — validação ponta a ponta (sem commit de código)

O código **não mudou** nesses dias: o trabalho foi provar que ele funciona.

- Ambiente subiu do zero: `petalerta-mongo` e `petalerta-mongo-express` ativos.
- Um alerta foi criado pela interface: "Animal encontrado — espécie não
  informada", `gato preto`, coordenadas `-3.10812, -60.02792`.
- Conferido no Mongo Express: o documento existe, com o evento `CRIACAO`
  gravado na `timeline` pelo servidor (não pelo navegador).
- Conferido na aba Rede do navegador: `POST /login 200`, `POST /animais 201`,
  `GET /alertas/:id 200`.
- Contagens do seed no `/api/health`: **2 tutores, 3 animais, 6 alertas,
  2 notificações**.

Essa etapa é a mais importante da defesa: é onde se prova que o sistema não é
"tela bonita", e sim um fluxo completo navegador → API → MongoDB.

### 18/11 — entrega para a equipe e para o portfólio

- Auditoria de segurança: confirmado que `.env` **nunca** entrou em nenhum
  commit (`git log --all -- .env` vazio); `.gitignore` cobre `node_modules/`,
  `.env` e logs.
- Repositório privado criado no GitHub; `master` renomeada para `main`.
- Autenticação por **chave SSH ed25519** (o GitHub não aceita mais senha).
- Push dos commits e **validação por clone independente**: clone limpo em outra
  pasta, `npm ci` exit 0, 21 arquivos, `.env` ausente.
- Dois ajustes de documentação: título do guia ("2 comandos" → "5 minutos",
  porque eram 4) e aviso de que **`npm run db:init` é destrutivo** (faz `drop()`
  nas 4 coleções). O guia não avisava.

---

## 3. Decisões técnicas e o porquê

| Decisão | Alternativa descartada | Motivo |
|---|---|---|
| Driver nativo `mongodb` | Mongoose | a disciplina cobra o domínio do banco, não do ODM |
| Regras no banco (índices únicos, validadores) | Validar só no `server.js` | um bug na aplicação não fura a regra se o banco garante |
| Índice único **parcial** em `alertas` | Checar duplicidade com `find` antes de inserir | elimina a condição de corrida: duas requisições simultâneas não passam |
| `$geoNear` com índice `2dsphere` | Buscar todos e calcular distância no Node | 5× mais rápido no p95, medido (seção 4) |
| Notificação idempotente (`upsert` + índice único) | `insert` cego | reprocessar o mesmo alerta não duplica notificação |
| MongoDB em Docker com volume nomeado | Instalar MongoDB nativo | ambiente reproduzível e descartável; dados sobrevivem ao container |
| `npm run mongo:start` (script) | `docker compose up` | esta máquina não tem o plugin Compose |
| Login só por e-mail | Senha + JWT | foco da AV3 é integração NoSQL; simplificação declarada |
| Exclusão lógica (`excluidoEm`) | `deleteOne` | preserva histórico e integridade dos alertas antigos |
| Timeline append-only (`$push`) | Editar array de eventos | auditoria: evento registrado não é reescrito |

---

## 4. Números medidos (não estimados)

`npm run bench` insere 5.000 alertas sintéticos, roda **100 buscas por
estratégia** e limpa tudo no fim. MongoDB 7.0.48 em Docker, 5.009 documentos:

| Estratégia | p50 | p95 | p99 |
|---|---|---|---|
| `$geoNear` + índice `2dsphere` (**usado pela API**) | ~5 ms | ~9 ms | ~9 ms |
| `find({status})` + distância calculada no Node | ~31 ms | ~44 ms | ~70 ms |

- **≈5× mais rápido no p95.**
- `explain` mostra `IXSCAN` no índice `geo_2dsphere`, examinando ~683 chaves em
  vez dos 5.009 documentos da coleção (~14%).
- Por que percentil e não média: a média esconde a cauda, e é a cauda (p95/p99)
  que o usuário sente.

> Números variam com máquina, cache e versão. Rode `npm run bench` antes de
> apresentar e cite os valores da sua execução.

---

## 5. Erros cometidos e o que cada um ensinou

| Erro | Causa | Correção / lição |
|---|---|---|
| `npm run mongo: start` | espaço depois dos dois-pontos | nome do script é `mongo:start`, sem espaço |
| `npm run db: init` | mesmo erro | idem |
| `node.js` / `node serve.js` | nome do arquivo errado | é `node server.js` (ou `npm start`) |
| `npm eun` | digitação | `npm run` |
| `npm install` em `~` | fora da pasta do projeto | sempre `cd` no projeto antes |
| `docker compose` não existe | plugin Compose ausente | criado `scripts/start-mongo.sh` |
| `npm run db:init` apagou dados de teste | script faz `drop()` | documentado como destrutivo |
| Push rejeitado (evitado) | repo criado com README no GitHub | criar repositório **vazio** |

Nenhum desses erros foi escondido: o valor está em saber reconhecer a mensagem
de erro e não repetir.

---

## 6. O que ficou de fora — e a justificativa

Simplificar é diferente de não saber. Cada item abaixo foi decidido e está
registrado no `README.md` (seção 8):

| Fora do escopo | Por quê | Como seria na versão completa |
|---|---|---|
| Senha com hash + JWT | foco é o banco | `bcrypt` + JWT com expiração e refresh |
| Replica set / sharding | exigem múltiplos nós | 3 nós + `changeStreams` |
| Upload de fotos | exigiria armazenamento | GridFS ou S3, com validação de mime |
| WebSocket | polling resolve a PoC | `changeStreams` em replica set |
| App mobile / PWA | tempo | PWA com push |
| Testes automatizados | prazo da AV3 | Vitest + `mongodb-memory-server` (planejado para depois) |

---

## 7. Pendências até 02/12

- [ ] Fechar o Dia 1 da trilha: explicar `/api/health`, `timeline` e `especie`.
- [ ] Preencher o `DIARIO.md` (dias 1 e 2 estão abertos e vazios).
- [ ] Corrigir as datas dos dias 1 e 2 no diário (estão como 14/11 e 15/11).
- [ ] Rodar `npm run bench` nesta máquina e registrar os números obtidos.
- [ ] Congelar escopo em **26/11** — nenhuma feature nova depois disso.
- [ ] Ensaio completo em **01/12**, com plano B testado.
- [ ] Convidar a equipe no GitHub e confirmar que cada um clonou e rodou.

---

## 8. Se o professor perguntar...

**"Por que não usaram Mongoose?"**
Porque o objetivo é demonstrar domínio do MongoDB. Com o driver nativo,
índices, validadores, `$geoNear`, `$push` e `upsert` ficam explícitos no código.
O Mongoose esconderia justamente o que precisa ser avaliado.

**"Como vocês garantem que um animal não tenha dois alertas de perdido ativos?"**
Com um **índice único parcial** em `{ animalId, tipo }`, válido só quando
`tipo = "perdido"` e `status = "ativo"`. A garantia é do banco: mesmo com duas
requisições simultâneas ou um bug no `server.js`, a segunda inserção falha e a
API devolve **409 `ALERTA_ATIVO_DUPLICADO`**.

**"Por que 409 e não 400?"**
Porque a requisição está sintaticamente correta — o conflito é com o estado
atual do recurso. `400` seria erro de formato; `409 Conflict` é a resposta certa
para violação de unicidade. `422` é usado para transição de status inválida.

**"Por que a notificação não duplica se o alerta for reprocessado?"**
`updateOne` com `upsert: true` sobre o par `(alertaEncontradoId,
alertaPerdidoId)`, que tem índice **único**. A operação é idempotente por
construção, não por checagem prévia.

**"Por que índice geoespacial?"**
Porque a busca é "alertas num raio de X metros". Sem índice, o banco varre a
coleção e calcula distância para cada documento. Com `2dsphere`, o MongoDB usa
`IXSCAN` e examina só a região. Medimos: **~9 ms vs ~44 ms no p95**.

**"Por que percentil e não média?"**
Porque a média mistura as requisições rápidas com as lentas e esconde a cauda.
p95 = "95% das requisições foram mais rápidas que isso", que é o que o usuário
percebe.

**"Por que Docker?"**
Para que o ambiente seja reproduzível: qualquer membro sobe o mesmo MongoDB 7
com um comando, e os dados ficam num volume que sobrevive ao container.

**"O que é excluir logicamente?"**
Marcar `excluidoEm` em vez de apagar o documento. Preserva o histórico de
alertas e notificações que referenciam aquele animal.

**"Isso é um produto?"**
Não. É um MVP acadêmico com escopo declarado. Falta autenticação real, LGPD,
upload de fotos, moderação, deploy e testes — todos listados na seção 6.

---

## 9. Como o histórico foi preservado

```bash
git log --oneline --decorate    # a linha do tempo
git show <hash>                 # o que exatamente mudou em cada passo
git log --all -- .env           # prova que segredo nunca foi commitado
```

Commits pequenos e com mensagem no imperativo (`docs:`, `infra:`) são o que
permite reconstruir a história. Um único commit "projeto pronto" apagaria toda
essa informação — e é a primeira coisa que um avaliador técnico nota.
