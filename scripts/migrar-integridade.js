require('dotenv').config();

const assert = require('node:assert/strict');
const { MongoClient } = require('mongodb');

async function migrar() {
  const client = new MongoClient(
    process.env.MONGO_URI || 'mongodb://localhost:27017'
  );

  try {
    await client.connect();

    const db = client.db(
      process.env.MONGO_DB || 'petalerta'
    );

    const tutores = db.collection('tutores');
    const alertas = db.collection('alertas');

    const filtroAbertos = {
      tipo: 'perdido',
      status: {
        $in: ['ativo', 'em_atendimento'],
      },
    };

    // Verifica duplicidades antes de alterar o banco.
    const duplicados = await alertas.aggregate([
      { $match: filtroAbertos },
      {
        $group: {
          _id: '$animalId',
          total: { $sum: 1 },
        },
      },
      {
        $match: {
          total: { $gt: 1 },
        },
      },
    ]).toArray();

    assert.equal(
      duplicados.length,
      0,
      'Existem alertas abertos duplicados.'
    );

    console.log('[OK] Nenhum alerta aberto duplicado.');

    // Recupera os validadores existentes.
    const infoTutor = (
      await db.listCollections({ name: 'tutores' })
        .toArray()
    )[0];

    const infoAlerta = (
      await db.listCollections({ name: 'alertas' })
        .toArray()
    )[0];

    const validadorTutor = infoTutor.options.validator;
    const validadorAlerta = infoAlerta.options.validator;

    const schemaTutor = validadorTutor.$jsonSchema;
    const schemaAlerta = validadorAlerta.$jsonSchema;

    schemaTutor.required = [
      ...new Set([
        ...schemaTutor.required,
        'senhaHash',
      ]),
    ];

    schemaTutor.properties.senhaHash = {
      bsonType: 'string',
      pattern: '^\\$2[aby]\\$[0-9]{2}\\$[./A-Za-z0-9]{53}$',
    };

    schemaTutor.properties.senhaAtualizadaEm = {
      bsonType: 'date',
    };

    schemaAlerta.required = [
      ...new Set([
        ...schemaAlerta.required,
        'localizacaoAproximada',
      ]),
    ];

    for (const campo of [
      'localizacao',
      'localizacaoAproximada',
    ]) {
      schemaAlerta.properties[campo]
        .properties.coordinates.items = {
          bsonType: [
            'double',
            'int',
            'long',
            'decimal',
          ],
        };
    }

    // Confere os documentos antes de aplicar.
    assert.equal(
      await tutores.countDocuments({
        $nor: [validadorTutor],
      }),
      0,
      'Existem tutores incompatíveis.'
    );

    assert.equal(
      await alertas.countDocuments({
        $nor: [validadorAlerta],
      }),
      0,
      'Existem alertas incompatíveis.'
    );

    console.log('[OK] Documentos existentes validados.');

    // Cria a nova restricao antes de remover a antiga.
    const indice = await alertas.createIndex(
      { animalId: 1, tipo: 1 },
      {
        name: 'um_perdido_aberto_por_animal',
        unique: true,
        partialFilterExpression: filtroAbertos,
      }
    );

    console.log('[OK] Novo indice: ' + indice);

    await db.command({
      collMod: 'tutores',
      validator: validadorTutor,
      validationLevel: 'strict',
      validationAction: 'error',
    });

    console.log('[OK] Validador de tutores atualizado.');

    await db.command({
      collMod: 'alertas',
      validator: validadorAlerta,
      validationLevel: 'strict',
      validationAction: 'error',
    });

    console.log('[OK] Validador de alertas atualizado.');

    const indices = await alertas.indexes();

    if (indices.some(
      i => i.name === 'um_perdido_ativo_por_animal'
    )) {
      await alertas.dropIndex(
        'um_perdido_ativo_por_animal'
      );
    }

    console.log('[OK] Indice antigo substituido.');

    console.log('\n===== DOCUMENTOS PRESERVADOS =====');

    for (const nome of [
      'tutores',
      'animais',
      'alertas',
      'notificacoes',
    ]) {
      const total = await db.collection(nome)
        .countDocuments();

      console.log(`${nome}: ${total}`);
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
