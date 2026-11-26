require('dotenv').config();

const { MongoClient } = require('mongodb');

const {
  pontoValido,
  aproximarLocalizacao,
} = require('../src/geo');

async function migrar() {
  const client = new MongoClient(
    process.env.MONGO_URI || 'mongodb://localhost:27017'
  );

  try {
    await client.connect();

    const db = client.db(
      process.env.MONGO_DB || 'petalerta'
    );

    const alertas = db.collection('alertas');

    const registros = await alertas.find(
      {},
      {
        projection: {
          _id: 1,
          localizacao: 1,
        },
      }
    ).toArray();

    for (const alerta of registros) {
      if (!pontoValido(alerta.localizacao)) {
        throw new Error(
          `Localizacao invalida: ${alerta._id}`
        );
      }
    }

    console.log(
      `[OK] ${registros.length} alertas validados.`
    );

    if (registros.length > 0) {
      const operacoes = registros.map(alerta => ({
        updateOne: {
          filter: { _id: alerta._id },
          update: {
            $set: {
              localizacaoAproximada:
                aproximarLocalizacao(alerta.localizacao),
            },
          },
        },
      }));

      const resultado = await alertas.bulkWrite(
        operacoes
      );

      console.log(
        `[OK] Registros encontrados: ${resultado.matchedCount}`
      );

      console.log(
        `[OK] Registros atualizados: ${resultado.modifiedCount}`
      );
    }

    const indice = await alertas.createIndex(
      { localizacaoAproximada: '2dsphere' },
      { name: 'geo_aproximada_2dsphere' }
    );

    console.log(`[OK] Indice criado: ${indice}`);

    const total = await alertas.countDocuments();

    console.log(`[OK] Total de alertas: ${total}`);

    if (total !== registros.length) {
      throw new Error('Total de registros alterado.');
    }

    console.log('\nMigracao concluida.');
  } finally {
    await client.close();
  }
}

migrar().catch(erro => {
  console.error('[ERRO]', erro.message);
  process.exitCode = 1;
});
