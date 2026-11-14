// scripts/benchmark.js
// Mede o tempo da busca geoespacial (C1) com índice 2dsphere
// e compara com a alternativa "ingênua" (buscar tudo e calcular
// a distância no código).
//
// A ideia da comparação: mostrar que o índice geoespacial + $geoNear
// não é enfeite — ele evita ler a coleção inteira.
//
// Como rodar:
//   npm run bench
//
// O script cria 5.000 alertas sintéticos marcados com { bench: true },
// mede, e apaga tudo no final. Ele NÃO mexe nos alertas reais.

require('dotenv').config();

const { MongoClient } = require('mongodb');

const uri = process.env.MONGO_URI || 'mongodb://localhost:27017';
const dbName = process.env.MONGO_DB || 'petalerta';

const TOTAL_SINTETICOS = 5000;
const REPETICOES = 100;
const RAIO_METROS = 5000;
const CENTRO = { type: 'Point', coordinates: [-60.0217, -3.119] }; // Manaus

// Distância em metros entre dois pontos [lng, lat] (fórmula de Haversine).
function distanciaMetros([lng1, lat1], [lng2, lat2]) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Percentis: p50 (mediana), p95 e p99.
// Usar percentis evita a mentira da média: uma consulta lenta
// entre 100 rápidas quase não muda a média, mas aparece no p99.
function percentis(tempos) {
  const ordenado = [...tempos].sort((a, b) => a - b);
  const p = (q) => ordenado[Math.min(ordenado.length - 1, Math.floor(q * ordenado.length))];
  return {
    p50: p(0.5),
    p95: p(0.95),
    p99: p(0.99),
    max: ordenado[ordenado.length - 1],
  };
}

const ms = (n) => `${n.toFixed(2)} ms`;

async function main() {
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);
  const alertas = db.collection('alertas');

  // -------------------------------------------------------------------------
  // 0. Limpeza de execuções anteriores
  // -------------------------------------------------------------------------
  await alertas.deleteMany({ bench: true });

  // Precisamos de um tutorId válido (o validador exige o campo).
  const tutor = await db.collection('tutores').findOne({});
  if (!tutor) {
    console.error('[bench] nenhum tutor encontrado. Rode antes: npm run db:init');
    process.exit(1);
  }

  // -------------------------------------------------------------------------
  // 1. Massa sintética (5.000 alertas de "encontrado" espalhados em Manaus)
  // -------------------------------------------------------------------------
  console.log(`[bench] inserindo ${TOTAL_SINTETICOS} alertas sintéticos...`);

  const agora = Date.now();
  let inseridos = 0;

  for (let lote = 0; lote < TOTAL_SINTETICOS / 500; lote++) {
    const docs = [];

    for (let i = 0; i < 500; i++) {
      const n = lote * 500 + i;

      // Espalha os pontos em ~±0,15 grau ao redor do centro (aprox. 16 km).
      const lng = CENTRO.coordinates[0] + (Math.random() - 0.5) * 0.3;
      const lat = CENTRO.coordinates[1] + (Math.random() - 0.5) * 0.3;

      docs.push({
        tipo: 'encontrado', // fora do índice único parcial (que só vale para "perdido")
        tutorId: tutor._id,
        animalId: null,
        especie: n % 3 === 0 ? 'gato' : 'cachorro',
        descricao: `Alerta sintético #${n}`,
        localizacao: { type: 'Point', coordinates: [lng, lat] },
        localizacaoAproximada: { type: 'Point', coordinates: [lng, lat] },
        status: 'ativo',
        fotos: [],
        timeline: [],
        criadoEm: new Date(agora - n * 1000),
        atualizadoEm: new Date(agora - n * 1000),
        regiao: 'manaus',
        bench: true, // marca para apagar no final
      });
    }

    await alertas.insertMany(docs, { ordered: false });
    inseridos += docs.length;
  }

  const totalColecao = await alertas.countDocuments();
  console.log(`[bench] ${inseridos} inseridos. Coleção agora tem ${totalColecao} alertas.`);

  // -------------------------------------------------------------------------
  // 2. Estratégia A: $geoNear com índice 2dsphere (é a estratégia da API)
  // -------------------------------------------------------------------------
  async function buscaComIndice() {
    return alertas
      .aggregate([
        {
          $geoNear: {
            near: CENTRO,
            distanceField: 'distanciaMetros',
            maxDistance: RAIO_METROS,
            spherical: true,
            query: { status: { $in: ['ativo', 'em_atendimento'] } },
          },
        },
        { $limit: 50 },
      ])
      .toArray();
  }

  // Aquecimento (primeira execução carrega páginas do disco/cache).
  await buscaComIndice();

  const temposA = [];
  let resultadosA = 0;

  for (let i = 0; i < REPETICOES; i++) {
    const t0 = performance.now();
    const r = await buscaComIndice();
    temposA.push(performance.now() - t0);
    resultadosA = r.length;
  }

  // -------------------------------------------------------------------------
  // 3. Estratégia B: buscar todos e calcular a distância no código
  // -------------------------------------------------------------------------
  async function buscaSemIndice() {
    const docs = await alertas.find({ status: { $in: ['ativo', 'em_atendimento'] } }).toArray();
    return docs
      .filter(
        (d) => distanciaMetros(CENTRO.coordinates, d.localizacao.coordinates) <= RAIO_METROS
      )
      .slice(0, 50);
  }

  await buscaSemIndice(); // aquecimento

  const temposB = [];

  for (let i = 0; i < REPETICOES; i++) {
    const t0 = performance.now();
    await buscaSemIndice();
    temposB.push(performance.now() - t0);
  }

  // -------------------------------------------------------------------------
  // 4. Plano de execução (prova de que o índice é usado)
  // -------------------------------------------------------------------------
  const plano = await alertas
    .aggregate([
      {
        $geoNear: {
          near: CENTRO,
          distanceField: 'distanciaMetros',
          maxDistance: RAIO_METROS,
          spherical: true,
          query: { status: { $in: ['ativo', 'em_atendimento'] } },
        },
      },
    ])
    .explain('executionStats');

  // Percorre o plano para achar o estágio de índice e as métricas.
  const texto = JSON.stringify(plano);
  const usaGeoIndice = texto.includes('2dsphere');

  // O explain de aggregation muda de formato entre versões do MongoDB
  // (executionStats pode estar em plano.executionStats, no $cursor do 1º
  // estágio ou dentro de $geoNearCursor). Em vez de adivinhar, procuramos
  // o primeiro objeto que tenha totalKeysExamined.
  function acharStats(obj) {
    if (!obj || typeof obj !== 'object') return null;
    if (typeof obj.totalKeysExamined === 'number') return obj;
    for (const valor of Object.values(obj)) {
      const achado = acharStats(valor);
      if (achado) return achado;
    }
    return null;
  }

  const stats = acharStats(plano);
  const chaves = stats && stats.totalKeysExamined;
  const docsLidos = stats && stats.totalDocsExamined;

  // -------------------------------------------------------------------------
  // 5. Relatório
  // -------------------------------------------------------------------------
  const a = percentis(temposA);
  const b = percentis(temposB);

  console.log('\n================ RESULTADO DO BENCHMARK ================');
  console.log(`Alertas na coleção: ${totalColecao}`);
  console.log(`Repetições por estratégia: ${REPETICOES}`);
  console.log(`Raio da busca: ${RAIO_METROS} m`);
  console.log(`Resultados retornados (A): ${resultadosA}`);
  console.log('');
  console.log('A) $geoNear + índice 2dsphere (o que a API usa)');
  console.log(`   p50=${ms(a.p50)}  p95=${ms(a.p95)}  p99=${ms(a.p99)}  máx=${ms(a.max)}`);
  console.log('');
  console.log('B) find({status}) + cálculo de distância no Node');
  console.log(`   p50=${ms(b.p50)}  p95=${ms(b.p95)}  p99=${ms(b.p99)}  máx=${ms(b.max)}`);
  console.log('');
  console.log(`Ganho no p95: ${(b.p95 / a.p95).toFixed(1)}x mais rápido`);
  console.log(`Índice geoespacial usado: ${usaGeoIndice ? 'SIM' : 'NÃO'}`);
  if (chaves !== undefined) {
    console.log(`Chaves de índice examinadas: ${chaves} | Documentos examinados: ${docsLidos}`);
  }
  console.log('========================================================\n');

  // -------------------------------------------------------------------------
  // 6. Limpeza
  // -------------------------------------------------------------------------
  const removidos = await alertas.deleteMany({ bench: true });
  console.log(`[bench] limpeza: ${removidos.deletedCount} alertas sintéticos removidos.`);

  await client.close();
}

main().catch((err) => {
  console.error('[bench] erro:', err);
  process.exit(1);
});
