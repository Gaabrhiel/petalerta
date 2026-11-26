# Diário de Desenvolvimento — PetAlerta V2

## 25/11/2026 — Configuração e implementação inicial

### Objetivo

Evoluir o MVP do PetAlerta, preservando as funcionalidades
originais e desenvolvendo uma interface moderna, responsiva
e preparada para publicação na nuvem.

### Atividades realizadas

- Configuração e execução do sistema original.
- Inicialização do MongoDB utilizando Docker.
- Validação da comunicação entre backend e banco de dados.
- Criação da branch feat/petalerta-v2.
- Criação do frontend utilizando Next.js e TypeScript.
- Instalação do Bootstrap e Bootstrap Icons.
- Instalação do React Hook Form, Leaflet e React Leaflet.
- Organização da estrutura de componentes.
- Definição da identidade visual.
- Implementação da página inicial.
- Criação dos componentes Navbar e Footer.
- Configuração inicial de estilos responsivos.

### Validações realizadas

- Sistema original disponível na porta 3000.
- Novo frontend disponível na porta 3001.
- Mongo Express disponível na porta 8081.
- Verificação do TypeScript sem erros.
- Verificação do ESLint sem erros.
- Validação visual da página inicial no desktop.

### Próximas atividades

- Aprimoramento da identidade visual.
- Criação da logomarca.
- Inclusão de imagens de animais.
- Testes de responsividade.
- Implementação das páginas internas.
- Integração com a API existente.
- Testes automatizados.
- Revisão de segurança.
- Publicação na nuvem.

### Observação

O backend e a estrutura original do banco de dados foram
preservados durante esta etapa. O novo frontend ainda
não está integrado à API.

## 25/11/2026 — Implementação e validação do PetAlerta V2

### Frontend

- Implementação das páginas internas do sistema.
- Integração com a API REST.
- Cadastro e autenticação de tutores.
- Painel individual do usuário.
- Gerenciamento de animais.
- Registro de alertas de perdido e encontrado.
- Busca geoespacial com Leaflet e OpenStreetMap.
- Histórico e timeline de alertas.
- Central de notificações.
- Perfil do tutor.
- Indicadores públicos da comunidade.
- Padronização responsiva do rodapé.

### Segurança e privacidade

- Autenticação JWT.
- Proteção de senhas com bcrypt.
- Expiração de sessão.
- Controle de acesso por proprietário.
- Proteção das rotas privadas.
- Helmet, CORS e Rate Limit.
- Localizações públicas aproximadas.
- Distâncias de notificações apresentadas em faixas.
- Separação entre informações públicas e privadas.
- Restrição do diagnóstico em produção.

### Banco de dados NoSQL

O MongoDB permanece como banco de dados principal,
utilizando o modelo orientado a documentos.

Recursos utilizados:

- Documentos BSON.
- Coleções e atributos flexíveis.
- Documentos incorporados (Embedding).
- Referências por ObjectId (Referencing).
- Operações CRUD.
- Aggregation Pipeline.
- GeoJSON e consultas geoespaciais.
- Índices 2dsphere.
- Índices compostos, únicos e parciais.
- Validadores JSON Schema.
- Exclusão lógica de documentos.
- Atualizações atômicas de status.
- Notificações por proximidade.

### Integridade e persistência

- Auditoria das referências entre documentos.
- Auditoria de consistência semântica.
- Migração das senhas existentes.
- Migração das localizações aproximadas.
- Atualização dos validadores e índices.
- Proteção contra reinicialização destrutiva.
- Backup do banco de dados.
- Persistência por volume Docker.
- Restrição das portas do MongoDB ao localhost.

Estado do banco durante a validação:

| Coleção | Documentos | Índices |
|---|---:|---:|
| tutores | 4 | 2 |
| animais | 5 | 3 |
| alertas | 8 | 7 |
| notificacoes | 4 | 3 |
| Total | 21 | 15 |

### Benchmark geoespacial

Experimento com 5.000 documentos sintéticos,
100 repetições e 10 aquecimentos por estratégia.

| Métrica | MongoDB indexado | Busca convencional |
|---|---:|---:|
| Média | 4,722 ms | 25,515 ms |
| Mediana | 4,481 ms | 24,166 ms |
| p95 | 7,572 ms | 37,809 ms |
| p99 | 9,693 ms | 43,676 ms |
| Documentos examinados | 861 | 5.000 |

- Redução de 81,5% no tempo médio.
- Redução de 82,78% nos documentos examinados.
- Equivalência dos resultados em 100/100 repetições.
- Utilização do índice geoespacial confirmada.

Evidência: evidencias/benchmark-v2.txt

### Testes funcionais

- Cadastro e login de usuários.
- Controle de acesso entre tutores.
- Gerenciamento de animais.
- Cadastro e acompanhamento de alertas.
- Busca pública de alertas de diferentes tutores.
- Notificações por proximidade.
- Validação da privacidade dos alertas.
- Testes de integridade do MongoDB.
- Testes de segurança HTTP.
- Verificação TypeScript e ESLint.
- Build de produção do frontend.

### Preparação para publicação

- Exportação da aplicação Express.
- Preservação da execução local.
- Reutilização de conexões MongoDB.
- Teste de dez chamadas simultâneas de conexão.
- Arquivos de exemplo das variáveis de ambiente.
- Separação das rotas de monitoramento.

Rotas:

- /api/health: disponibilidade do sistema.
- /api/estatisticas: indicadores públicos.
- /api/diagnostico: diagnóstico local.

### Limitações e melhorias futuras

- Benchmark realizado localmente com dados sintéticos.
- Backup ainda não submetido a teste integral de restauração.
- Localização aproximada não garante anonimato.
- Rate Limit ainda não distribuído entre instâncias.
- Cruzamento bidirecional de alertas como melhoria futura.
- Replica Set próprio e sharding não implementados.
- Publicação na nuvem ainda pendente.

### Próximas etapas

- Publicação da branch feat/petalerta-v2.
- Configuração do MongoDB Atlas.
- Deploy do backend e frontend na Vercel.
- Validação do acesso externo.
- Geração do QR Code para apresentação da AV3.
