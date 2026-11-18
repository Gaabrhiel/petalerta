# Roteiro de demonstração em vídeo (2 a 3 minutos)

Para mandar no grupo e mostrar o projeto rodando sem precisar de reunião.
Se for apresentar ao vivo para a banca (8 minutos), use o roteiro da
**seção 6 do `README.md`** — este aqui é a versão curta.

---

## 1. Antes de gravar — checklist (5 minutos)

- [ ] `npm run mongo:start` — MongoDB e Mongo Express no ar (`http://localhost:8081`)
- [ ] `npm run db:init` — **apaga e recria** as 4 coleções (é o que você quer aqui: demo limpa)
- [ ] `npm start` — app em `http://localhost:3000`
- [ ] Abrir o navegador em **tela cheia** (`F11`) e **fechar abas pessoais**
- [ ] Desativar notificações do sistema (modo Não Perturbe)
- [ ] Aumentar o zoom do navegador para **125%** (`Ctrl` + `+`) — legibilidade no celular
- [ ] Fazer um ensaio **sem gravar**, cronometrado
- [ ] Confirmar que o mapa carregou (os tiles vêm da internet; sem rede o mapa fica cinza)

> Se algo der errado no meio: pare, `npm run db:init`, grave de novo. É mais
> rápido recomeçar do que tentar consertar gravando.

---

## 2. Roteiro (com falas)

### 0:00–0:20 — O que é

**Tela:** página inicial do app.
**Fala:**
> "Este é o PetAlerta: uma rede de alertas de animais perdidos e encontrados.
> O diferencial é a busca por proximidade: quando alguém encontra um animal, o
> sistema avisa automaticamente os tutores que têm alertas ativos num raio de
> distância — usando índice geoespacial do MongoDB."

### 0:20–0:50 — Atores e dados

**Ação:** entrar como **Ana** → aba "Meus animais".
**Fala:**
> "Cada tutor tem seus animais. São quatro coleções: tutores, animais, alertas
> e notificações. O banco tem validadores de esquema e índices que garantem as
> regras de negócio."

### 0:50–1:35 — Criar alerta + a regra do 409

**Ação:** aba "Novo alerta" → tipo **Perdido** → escolher o animal → clicar no mapa → registrar.
**Depois:** tentar registrar **de novo** para o mesmo animal → aparece o erro.
**Fala:**
> "Registrei um alerta de perdido. Agora vou tentar repetir para o mesmo animal…
> o sistema recusa com **409**: já existe um alerta ativo. E isso não é uma
> checagem no código — é um **índice único parcial** no MongoDB. Mesmo com duas
> requisições simultâneas, o banco barra a segunda."

### 1:35–2:10 — O encontro e a notificação

**Ação:** sair → entrar como **Bruno** → "Novo alerta" → tipo **Encontrado** → espécie **cachorro** → clicar perto do centro → registrar.
**Depois:** voltar como **Ana** → aba "Notificações".
**Fala:**
> "O Bruno encontrou um cachorro perto. O sistema buscou os alertas de perdido
> num raio, e criou uma notificação para a Ana, com a distância em metros.
> A operação é idempotente: reprocessar o mesmo encontro não duplica o aviso."

### 2:10–2:40 — Busca por raio e o tempo

**Ação:** aba "Mapa e busca" → clique no mapa → alternar raio 1 km / 10 km → mostrar a lista ordenada por distância e o `ms` no rodapé.
**Fala:**
> "A busca usa `$geoNear` com índice `2dsphere`. A lista vem ordenada por
> distância e o tempo aparece em milissegundos."

### 2:40–3:00 — Fechamento com o número

**Ação:** mostrar o terminal com `npm run bench` (ou um print do resultado).
**Fala:**
> "Medimos com 5 mil alertas sintéticos: **p95 de ~9 ms com índice contra ~44 ms
> sem índice** — cerca de 5 vezes mais rápido. O `explain` confirma `IXSCAN` no
> índice geoespacial."

---

## 3. Como gravar

### Opção A — Kooha (recomendada, interface simples)

Já está disponível no Flathub desta máquina:

```bash
flatpak install flathub io.github.seadve.Kooha
flatpak run io.github.seadve.Kooha
```

1. Escolha **Screen** (tela toda) e ligue o **microfone**.
2. Qualidade: 1080p / 30 fps é suficiente.
3. Grave, pare e clique em **Save** — sai um `.webm`.

### Opção B — gravador no navegador (sem instalar nada)

Abra o arquivo `gravador-tela.html` (na pasta da AV3) no Firefox ou Chrome:
clique em **Iniciar gravação**, escolha a tela, e no fim clique em **Baixar**.
Gera um `.webm` na pasta de downloads.

### Opção C — OBS Studio

Mais controle (cenas, fontes, recorte). Excesso de configuração para 3 minutos.

---

## 4. Depois de gravar

- Assista **inteiro** antes de enviar. Se travar, regrave — vídeo travado
  passa impressão pior que vídeo simples.
- Se precisar converter para MP4 (alguns celulares reclamam de `.webm`):
  ```bash
  sudo apt install ffmpeg
  ffmpeg -i demo.webm -c:v libx264 -crf 23 -c:a aac demo.mp4
  ```
- Envio: **Google Drive** ou **YouTube não listado** são melhores que WhatsApp,
  que comprime e destrói a legibilidade do texto na tela.
- Legenda de uma linha na mensagem: "Demo de 3 min do PetAlerta — como rodar
  está no `docs/CONTRIBUINDO.md` do repositório."

---

## 5. Erros que estragam a gravação

| Erro | Prevenção |
|---|---|
| Notificação do sistema aparecendo | modo Não Perturbe ligado |
| Mapa cinza | conferir internet antes; tiles vêm da rede |
| Fonte ilegível no celular | zoom 125% e gravar em 1080p |
| `EADDRINUSE: 3000` | `pkill -f "node server.js"` e `npm start` |
| Banco com dados de testes antigos | `npm run db:init` antes de gravar |
| Esquecer de mostrar o número do bench | deixar o terminal já com a saída na tela |
| Vídeo de 10 minutos | siga o cronômetro; 3 minutos bastam |
