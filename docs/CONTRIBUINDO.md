# Como contribuir — PetAlerta (AV3)

Documento para a equipe. Se você só tem 5 minutos, leia a seção 1 e a 6.

---

## 1. Subir o projeto em 5 minutos

```bash
cd petalerta
npm install          # só na primeira vez
npm run mongo:start  # MongoDB + interface web
npm run db:init      # cria coleções, índices e dados de teste
npm start            # API + interface em http://localhost:3000
```

> Se você tem o plugin do Docker Compose: `docker compose up -d` faz o papel do
> `npm run mongo:start`. Para instalar: `sudo apt install docker-compose-v2`.

> ⚠️ **`npm run db:init` é destrutivo.** Ele faz `drop()` nas quatro coleções e
> recria do zero com o seed. Use na primeira subida ou quando quiser voltar a um
> estado conhecido — mas saiba que qualquer alerta criado por você será perdido.

### Onde olhar

| Endereço | O que é |
|---|---|
| http://localhost:3000 | a aplicação (interface web) |
| http://localhost:8081 | **Mongo Express** — ver as coleções e documentos no navegador |
| `npm run mongo:shell` | terminal do MongoDB (`mongosh`) |
| http://localhost:3000/api/health | status + quantidade por coleção |

**Não é preciso instalar MongoDB no notebook.** Ele roda em um container Docker.
O Mongo Express é a "tela" do banco.

---

## 2. O que é o sistema (versão curta)

Um tutor cadastra seus animais e registra alertas de **perdido** ou
**encontrado**, com um ponto no mapa. Qualquer pessoa busca alertas num raio de
distância; quando alguém registra um animal **encontrado**, os tutores de
animais **perdidos** da mesma espécie num raio de 10 km recebem notificação.
Cada alerta tem uma linha do tempo que só cresce.

Stack: Node.js + Express + driver nativo do MongoDB (sem Mongoose) + Leaflet.

---

## 3. Estrutura de pastas

```
petalerta/
├── server.js              ← rotas da API (regras de negócio)
├── src/db.js              ← conexão única com o MongoDB
├── database/init.js       ← coleções, validadores, índices e seed
├── scripts/               ← infra (mongo) e benchmark
├── public/                ← frontend: HTML, CSS, JS e Leaflet local
├── docs/                  ← documentação para a equipe
├── docker-compose.yml     ← infra via Docker Compose
├── DIARIO.md              ← registro diário de aprendizado
└── README.md              ← visão geral, decisões e limitações
```

### Onde mexer, por tarefa

| Tarefa | Arquivo |
|---|---|
| Nova rota / regra de negócio | `server.js` |
| Nova coleção, índice ou validador | `database/init.js` |
| Tela, estilo ou interação | `public/index.html`, `style.css`, `app.js` |
| Massa de teste | `database/init.js` (seção 4) |
| Desempenho | `scripts/benchmark.js` |

---

## 4. Convenções (seguir, não inventar)

**Resposta de sucesso:** `{ "dados": ..., "meta": ... }`
**Resposta de erro:** `{ "erro": "mensagem legível", "codigo": "CODIGO_EM_MAIUSCULA" }`

**Nomes:** coleções no plural (`tutores`, `animais`, `alertas`, `notificacoes`);
campos em `camelCase`; datas com sufixo `Em` (`criadoEm`, `resolvidoEm`).

**GeoJSON:** `{ type: "Point", coordinates: [longitude, latitude] }` — nessa ordem.
Trocar a ordem quebra a busca e o mapa sem dar erro.

**Dinheiro, medidas e distâncias:** sempre em unidade base (metros), com o nome
do campo dizendo a unidade (`distanciaMetros`, `raioMetros`).

**Datas:** sempre `Date` do próprio banco, nunca string.

**Não apagar documentos:** exclusão lógica com `excluidoEm`.

---

## 5. Como adicionar um endpoint novo

1. **Defina o contrato** antes de codar: método, rota, entrada, saída, erros.
2. Escreva a rota em `server.js` dentro do bloco do domínio (tutores, animais,
   alertas, notificações).
3. Valide a entrada e devolva erro com `codigo` — nunca deixe estourar 500.
4. Use `asyncHandler` para que erros caiam no middleware.
5. Rode `npm run db:init` se mudou algo de banco.
6. Teste com `curl` **e** na interface.
7. Atualize `Contrato de API.md` e o `README.md` se o contrato mudou.

Exemplo de teste rápido:

```bash
curl -s "http://localhost:3000/api/alertas/busca?lat=-3.119&lng=-60.0217&raio=5000" | jq
```

---

## 6. Fluxo de trabalho com Git

```bash
git checkout -b feat/nome-da-tarefa   # 1. criar branch
# ... trabalhar ...
git add -A
git commit -m "feat: descreve o que mudou"   # 2. commit descritivo
git checkout main && git merge feat/nome-da-tarefa   # 3. juntar
```

**Prefixos de commit:** `feat:` (nova funcionalidade), `fix:` (correção),
`docs:` (documentação), `test:` (teste), `refactor:` (organização sem mudar
comportamento).

**Regra de ouro:** se quebrou, `git checkout -- .` volta ao último commit.
Commitar com frequência é o que permite ousar.

---

## 7. O que NÃO fazer

- ❌ Editar documento direto no Mongo Express e esperar que persista na
  apresentação — `npm run db:init` apaga tudo. Mudança de dado de teste é no seed.
- ❌ Commitar `.env` (já está no `.gitignore`).
- ❌ Mudar nome de campo ou formato de resposta sem avisar a equipe: quebra o
  frontend de quem está trabalhando em paralelo.
- ❌ Rodar `db:init` com dados que você quer manter (ele recria as coleções).
- ❌ Adicionar dependência sem justificar (`package.json` é contrato do time).
- ❌ Feature nova depois de **26/11** — escopo congelado para a apresentação.

---

## 8. Divisão de frentes

| Frente | Responsável | Entrega |
|---|---|---|
| Backend + MongoDB + infra | Kaic | API, índices, seed, testes, benchmark |
| Frontend | equipe | telas, usabilidade, responsividade |
| Documentação e slides | equipe | README, diagramas, roteiro |
| Qualidade / revisão | equipe | revisar PRs, testar o roteiro da demo |

**Contrato entre as frentes:** `Contrato de API.md` (na pasta da AV3). Se o
frontend precisar de um campo novo, abre-se uma conversa antes de codar.

---

## 9. Checklist antes de commitar

- [ ] `npm start` sobe sem erro no terminal.
- [ ] A tela abre sem erro no console do navegador (F12).
- [ ] O endpoint testado com `curl` devolve o esperado **e** um erro esperado.
- [ ] Não commitei `.env` nem `node_modules`.
- [ ] Atualizei a documentação, se o contrato mudou.
- [ ] O commit tem mensagem que explica o **porquê**, não só o "o quê".

---

## 10. Problemas comuns

| Sintoma | Solução |
|---|---|
| `[api] falha ao conectar no MongoDB` | `npm run mongo:start` |
| Interface sem tutores | `npm run db:init` |
| `EADDRINUSE: 3000` | `pkill -f "node server.js"` e `npm start` |
| Mapa cinza | sem internet para os tiles do OpenStreetMap; listas continuam |
| Mongo Express em branco | `bash scripts/start-mongo.sh` de novo |
| `Cannot use $geoNear` | falta índice `2dsphere`: `npm run db:init` |
