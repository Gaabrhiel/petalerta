require('dotenv').config();

const { MongoClient } = require('mongodb');
const { randomUUID } = require('node:crypto');
const assert = require('node:assert/strict');

const URI = 'mongodb://127.0.0.1:27017';

const TOTAL = 5000;
const REPETICOES = 100;
const AQUECIMENTO = 10;
const RAIO = 5000;
const LIMITE = 50;
const SEMENTE = 2026;

const CENTRO = {
  type: 'Point',
  coordinates: [-60.0217, -3.119],
};

// Gerador pseudoaleatorio reproduzivel.
let estado = SEMENTE;

function aleatorio() {
  estado = (
    Math.imul(1664525, estado) + 1013904223
  ) >>> 0;

  return estado / 4294967296;
}

// Distancia geoespacial pela formula de Haversine.
function distanciaMetros([lng1, lat1], [lng2, lat2]) {
  const R = 6371000;
  const rad = n => n * Math.PI / 180;

  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) *
    Math.cos(rad(lat2)) *
    Math.sin(dLng / 2) ** 2;

  return 2 * R * Math.asin(Math.sqrt(a));
}

function estatisticas(tempos) {
  const ordenados = [...tempos].sort((a, b) => a - b);

  const percentil = q =>
    ordenados[Math.ceil(q * ordenados.length) - 1];

  const meio = Math.floor(ordenados.length / 2);

  return {
    media: tempos.reduce((a, b) => a + b, 0) / tempos.length,
    p50: ordenados.length % 2
      ? ordenados[meio]
      : (ordenados[meio - 1] + ordenados[meio]) / 2,
    p95: percentil(0.95),
    p99: percentil(0.99),
    minimo: ordenados[0],
    maximo: ordenados[ordenados.length - 1],
  };
}

function localizarStats(obj) {
  if (!obj || typeof obj !== 'object') return null;

  if (
    typeof obj.totalDocsExamined === 'number' &&
    typeof obj.totalKeysExamined === 'number'
  ) {
    return obj;
  }

  for (const valor of Object.values(obj)) {
    const resultado = localizarStats(valor);

    if (resultado) return resultado;
  }

  return null;
}

function localizarIndiceGeo(obj) {
  if (!obj || typeof obj !== 'object') return false;

  if (
    obj.indexName === 'geo_2dsphere' ||
    obj.stage === 'GEO_NEAR_2DSPHERE'
  ) {
    return true;
  }

  return Object.values(obj).some(localizarIndiceGeo);
}

async function medir(funcao, tempos) {
  const inicio = performance.now();
  const resultado = await funcao();

  tempos.push(performance.now() - inicio);

  return resultado;
}

async function main() {
  const client = new MongoClient(URI);

  const nomeBanco =
    'petalerta_benchmark_' +
    randomUUID().replace(/-/g, '');

  let db;
  let criado = false;

  try {
    await client.connect();

    db = client.db(nomeBanco);

    console.log('[bench] Banco isolado:', nomeBanco);

    await db.createCollection('alertas');
    criado = true;

    const alertas = db.collection('alertas');

    await alertas.createIndex(
      { localizacao: '2dsphere' },
      { name: 'geo_2dsphere' }
    );

    const documentos = [];

    for (let i = 0; i < TOTAL; i++) {
      const lng =
        CENTRO.coordinates[0] +
        (aleatorio() - 0.5) * 0.3;

      const lat =
        CENTRO.coordinates[1] +
        (aleatorio() - 0.5) * 0.3;

      documentos.push({
        _id: i + 1,
        tipo: 'encontrado',
        especie: i % 3 === 0 ? 'gato' : 'cachorro',
        descricao: `Alerta sintetico ${i + 1}`,
        status: 'ativo',
        localizacao: {
          type: 'Point',
          coordinates: [lng, lat],
        },
      });
    }

    await alertas.insertMany(documentos);

    console.log('[OK] Alertas sinteticos:', TOTAL);
    console.log('[OK] Semente fixa:', SEMENTE);

    const filtro = {
      status: { $in: ['ativo', 'em_atendimento'] },
    };

    const pipeline = [
      {
        $geoNear: {
          key: 'localizacao',
          near: CENTRO,
          distanceField: 'distanciaMetros',
          maxDistance: RAIO,
          spherical: true,
          query: filtro,
        },
      },
      { $limit: LIMITE },
    ];

    // Estrategia A: busca geoespacial indexada.
    async function buscaComIndice() {
      return alertas.aggregate(pipeline).toArray();
    }

    // Estrategia B: varredura e calculo no Node.js.
    async function buscaConvencional() {
      const docs = await alertas
        .find(filtro)
        .hint({ $natural: 1 })
        .toArray();

      return docs
        .map(doc => ({
          ...doc,
          distanciaMetros: distanciaMetros(
            CENTRO.coordinates,
            doc.localizacao.coordinates
          ),
        }))
        .filter(doc => doc.distanciaMetros <= RAIO)
        .sort((a, b) =>
          a.distanciaMetros - b.distanciaMetros
        )
        .slice(0, LIMITE);
    }

    // Aquecimento das duas estrategias.
    for (let i = 0; i < AQUECIMENTO; i++) {
      await buscaComIndice();
      await buscaConvencional();
    }

    console.log('[OK] Aquecimento concluido.');

    const temposA = [];
    const temposB = [];

    let resultadoA;
    let resultadoB;

    // Alterna a ordem para reduzir vies de execucao.
    for (let i = 0; i < REPETICOES; i++) {
      if (i % 2 === 0) {
        resultadoA = await medir(buscaComIndice, temposA);
        resultadoB = await medir(buscaConvencional, temposB);
      } else {
        resultadoB = await medir(buscaConvencional, temposB);
        resultadoA = await medir(buscaComIndice, temposA);
      }

      assert.deepEqual(
        resultadoA.map(doc => doc._id),
        resultadoB.map(doc => doc._id),
        `Resultados diferentes na repeticao ${i + 1}`
      );
    }

    console.log('[OK] Resultados equivalentes nas 100 repeticoes.');

    const planoA = await alertas
      .aggregate(pipeline)
      .explain('executionStats');

    const planoB = await alertas
      .find(filtro)
      .hint({ $natural: 1 })
      .explain('executionStats');

    const statsA = localizarStats(planoA);
    const statsB = localizarStats(planoB);

    const indiceUsado = localizarIndiceGeo(planoA);

    assert.equal(indiceUsado, true);

    const a = estatisticas(temposA);
    const b = estatisticas(temposB);

    const arredondar = obj =>
      Object.fromEntries(
        Object.entries(obj).map(([k, v]) => [
          k,
          Number(v.toFixed(3)),
        ])
      );

    console.log('\n===== RESULTADO DO BENCHMARK =====');

    console.log('Documentos:', TOTAL);
    console.log('Repeticoes:', REPETICOES);
    console.log('Raio em metros:', RAIO);
    console.log('Resultados A:', resultadoA.length);
    console.log('Resultados B:', resultadoB.length);

    console.log('\nTempos em milissegundos:');

    console.table({
      'A - 2dsphere': arredondar(a),
      'B - Node.js': arredondar(b),
    });

    console.log(
      'Razao B/A no p95:',
      (b.p95 / a.p95).toFixed(2) + 'x'
    );

    console.log(
      'Indice geoespacial utilizado:',
      indiceUsado ? 'SIM' : 'NAO'
    );

    console.log('\n===== PLANO DE EXECUCAO =====');

    console.table({
      'A - 2dsphere': {
        documentosExaminados:
          statsA?.totalDocsExamined ?? 'N/D',
        chavesExaminadas:
          statsA?.totalKeysExamined ?? 'N/D',
      },
      'B - Node.js': {
        documentosExaminados:
          statsB?.totalDocsExamined ?? 'N/D',
        chavesExaminadas:
          statsB?.totalKeysExamined ?? 'N/D',
      },
    });

    console.log('\n[OK] Benchmark concluido.');

  } finally {
    try {
      if (criado && db.databaseName === nomeBanco) {
        await db.dropDatabase();

        console.log('[OK] Banco temporario removido.');
      }
    } finally {
      await client.close();
    }
  }
}

main().catch(erro => {
  console.error('[ERRO]', erro.message);
  process.exitCode = 1;
});
