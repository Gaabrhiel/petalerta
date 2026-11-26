// database/init.js
// Cria as coleções com validadores, os índices e a massa de teste.
//
// Inicializa apenas bancos sem colecoes do PetAlerta.
// Use apenas em desenvolvimento/demonstração.
//
// Como rodar:
//   npm run db:init

require('dotenv').config();
const bcrypt = require('bcryptjs');
const {
  aproximarLocalizacao,
} = require('../src/geo');

const { MongoClient, ObjectId } = require('mongodb');

const uri = process.env.MONGO_URI || 'mongodb://localhost:27017';
const dbName = process.env.MONGO_DB || 'petalerta';

// Distância aproximada entre dois pontos GeoJSON [longitude, latitude].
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

async function main() {
  const senhaAna = process.env.SEED_SENHA_ANA;
  const senhaBruno = process.env.SEED_SENHA_BRUNO;

  function senhaValida(senha) {
    return typeof senha === 'string' &&
      senha.length >= 8 &&
      Buffer.byteLength(senha, 'utf8') <= 72;
  }

  if (!senhaValida(senhaAna) || !senhaValida(senhaBruno)) {
    throw new Error(
      'Defina SEED_SENHA_ANA e SEED_SENHA_BRUNO com senhas validas.'
    );
  }

  if (senhaAna === senhaBruno) {
    throw new Error('As senhas iniciais devem ser diferentes.');
  }

  const senhaHashAna = await bcrypt.hash(senhaAna, 12);
  const senhaHashBruno = await bcrypt.hash(senhaBruno, 12);

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);

  console.log(`[init] conectado ao banco "${dbName}"`);

  // -------------------------------------------------------------------------
  // 1. Verificar se o banco pode ser inicializado
  // -------------------------------------------------------------------------
  const colecoes = ['tutores', 'animais', 'alertas', 'notificacoes'];

  const todasColecoes = await db.listCollections(
    {},
    { nameOnly: true }
  ).toArray();

  const existentes = todasColecoes.filter(
    colecao => colecoes.includes(colecao.name)
  );

  if (existentes.length > 0) {
    await client.close();

    throw new Error(
      'Inicializacao bloqueada: o banco ja possui colecoes do PetAlerta.'
    );
  }

  console.log('[init] Banco disponivel para inicializacao.');

  // -------------------------------------------------------------------------
  // 2. Criar coleções com validadores de esquema
  // -------------------------------------------------------------------------

  await db.createCollection('tutores', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['nome', 'email', 'criadoEm', 'senhaHash'],
        properties: {
          nome: { bsonType: 'string' },
          email: { bsonType: 'string' },
          telefone: { bsonType: 'string' },
          senhaHash: {
            bsonType: 'string',
            pattern: '^\\$2[aby]\\$[0-9]{2}\\$[./A-Za-z0-9]{53}$',
          },
          senhaAtualizadaEm: { bsonType: 'date' },
          criadoEm: { bsonType: 'date' },
        },
      },
    },
    validationLevel: 'strict',
    validationAction: 'error',
  });

  await db.createCollection('animais', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['tutorId', 'nome', 'especie', 'criadoEm'],
        properties: {
          tutorId: { bsonType: 'objectId' },
          nome: { bsonType: 'string' },
          especie: { bsonType: 'string' },
          atributos: { bsonType: 'object' },
          fotoUrl: { bsonType: 'string' },
          criadoEm: { bsonType: 'date' },
          excluidoEm: { bsonType: 'date' },
        },
      },
    },
    validationLevel: 'strict',
    validationAction: 'error',
  });

  await db.createCollection('alertas', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: [
          'tipo',
          'tutorId',
          'localizacao',
          'localizacaoAproximada',
          'status',
          'criadoEm',
        ],
        properties: {
          tipo: { enum: ['perdido', 'encontrado'] },
          tutorId: { bsonType: 'objectId' },
          animalId: { bsonType: ['objectId', 'null'] },
          especie: { bsonType: ['string', 'null'] },
          descricao: { bsonType: 'string' },
          localizacao: {
            bsonType: 'object',
            required: ['type', 'coordinates'],
            properties: {
              type: { enum: ['Point'] },
              coordinates: {
                bsonType: 'array',
                minItems: 2,
                maxItems: 2,
                items: {
                  bsonType: ['double', 'int', 'long', 'decimal'],
                },
              },
            },
          },
          localizacaoAproximada: {
            bsonType: 'object',
            required: ['type', 'coordinates'],
            properties: {
              type: { enum: ['Point'] },
              coordinates: {
                bsonType: 'array',
                minItems: 2,
                maxItems: 2,
                items: {
                  bsonType: ['double', 'int', 'long', 'decimal'],
                },
              },
            },
          },
          status: { enum: ['ativo', 'em_atendimento', 'resolvido', 'cancelado'] },
          fotos: { bsonType: 'array' },
          timeline: { bsonType: 'array' },
          criadoEm: { bsonType: 'date' },
          atualizadoEm: { bsonType: 'date' },
          resolvidoEm: { bsonType: 'date' },
          resolvidoPor: { bsonType: ['objectId', 'null'] },
          regiao: { bsonType: 'string' },
        },
      },
    },
    validationLevel: 'strict',
    validationAction: 'error',
  });

  await db.createCollection('notificacoes', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: [
          'tutorDestinatarioId',
          'alertaEncontradoId',
          'alertaPerdidoId',
          'status',
          'criadaEm',
        ],
        properties: {
          tutorDestinatarioId: { bsonType: 'objectId' },
          alertaEncontradoId: { bsonType: 'objectId' },
          alertaPerdidoId: { bsonType: 'objectId' },
          especie: { bsonType: 'string' },
          distanciaMetros: { bsonType: ['double', 'int'] },
          status: { enum: ['nao_lida', 'lida'] },
          criadaEm: { bsonType: 'date' },
          lidaEm: { bsonType: 'date' },
        },
      },
    },
    validationLevel: 'strict',
    validationAction: 'error',
  });

  console.log('[init] coleções criadas com validadores');

  // -------------------------------------------------------------------------
  // 3. Criar índices
  // -------------------------------------------------------------------------

  await db.collection('tutores').createIndex(
    { email: 1 },
    { unique: true, name: 'email_unico' }
  );

  await db.collection('animais').createIndex(
    { tutorId: 1 },
    { name: 'animais_por_tutor' }
  );
  await db.collection('animais').createIndex(
    { especie: 1, criadoEm: -1 },
    { name: 'animais_por_especie' }
  );

  await db.collection('alertas').createIndex(
    { localizacao: '2dsphere' },
    { name: 'geo_2dsphere' }
  );

  await db.collection('alertas').createIndex(
    { localizacaoAproximada: '2dsphere' },
    { name: 'geo_aproximada_2dsphere' }
  );
  await db.collection('alertas').createIndex(
    { tipo: 1, status: 1, especie: 1, criadoEm: -1 },
    { name: 'busca_alertas' }
  );
  await db.collection('alertas').createIndex(
    { tutorId: 1, status: 1, criadoEm: -1 },
    { name: 'historico_tutor' }
  );
  await db.collection('alertas').createIndex(
    { animalId: 1, tipo: 1 },
    {
      unique: true,
      partialFilterExpression: {
        tipo: 'perdido',
        status: { $in: ['ativo', 'em_atendimento'] },
      },
      name: 'um_perdido_aberto_por_animal',
    }
  );
  await db.collection('alertas').createIndex(
    { regiao: 1, status: 1 },
    { name: 'por_regiao_status' }
  );

  await db.collection('notificacoes').createIndex(
    { tutorDestinatarioId: 1, status: 1, criadaEm: -1 },
    { name: 'notificacoes_por_tutor' }
  );
  await db.collection('notificacoes').createIndex(
    { alertaEncontradoId: 1, alertaPerdidoId: 1 },
    { unique: true, name: 'um_par_por_notificacao' }
  );

  console.log('[init] índices criados');

  // -------------------------------------------------------------------------
  // 4. Massa de teste (Manaus)
  // -------------------------------------------------------------------------

  const agora = new Date();
  const diasAtras = (n) => new Date(agora.getTime() - n * 24 * 60 * 60 * 1000);

  // Tutores
  const tutoresResult = await db.collection('tutores').insertMany([
    {
      nome: 'Ana Souza',
      email: 'ana@exemplo.com',
      senhaHash: senhaHashAna,
      senhaAtualizadaEm: agora,
      telefone: '(92) 99999-0001',
      criadoEm: diasAtras(10),
    },
    {
      nome: 'Bruno Lima',
      email: 'bruno@exemplo.com',
      senhaHash: senhaHashBruno,
      senhaAtualizadaEm: agora,
      telefone: '(92) 99999-0002',
      criadoEm: diasAtras(9),
    },
  ]);

  const anaId = tutoresResult.insertedIds[0];
  const brunoId = tutoresResult.insertedIds[1];

  // Animais
  const animaisResult = await db.collection('animais').insertMany([
    {
      tutorId: anaId,
      nome: 'Rex',
      especie: 'cachorro',
      atributos: { porte: 'medio', cor: 'caramelo', coleira: 'azul' },
      fotoUrl: 'https://placehold.co/600x400?text=Rex',
      criadoEm: diasAtras(8),
    },
    {
      tutorId: anaId,
      nome: 'Mel',
      especie: 'gato',
      atributos: { pelagem: 'curta', cor: 'preto' },
      fotoUrl: 'https://placehold.co/600x400?text=Mel',
      criadoEm: diasAtras(7),
    },
    {
      tutorId: brunoId,
      nome: 'Thor',
      especie: 'cachorro',
      atributos: { porte: 'grande', cor: 'preto' },
      fotoUrl: 'https://placehold.co/600x400?text=Thor',
      criadoEm: diasAtras(6),
    },
  ]);

  const rexId = animaisResult.insertedIds[0];
  const melId = animaisResult.insertedIds[1];
  const thorId = animaisResult.insertedIds[2];

  // Coordenadas de Manaus (GeoJSON: [longitude, latitude])
  const centro = [-60.0217, -3.119];
  const perto1km = [-60.015, -3.125];
  const perto3km = [-59.9947, -3.119];
  const perto3kmGato = [-59.99, -3.12];
  const perto5km = [-60.0217, -3.164];
  const longe12km = [-60.0217, -3.0059];

  // Alertas
  const alertasResult = await db.collection('alertas').insertMany([
    {
      // A1: Rex perdido, ativo, no centro.
      tipo: 'perdido',
      tutorId: anaId,
      animalId: rexId,
      especie: 'cachorro',
      descricao: 'Rex fugiu perto da praça do centro.',
      localizacao: { type: 'Point', coordinates: centro },
      localizacaoAproximada: aproximarLocalizacao({ type: 'Point', coordinates: centro }),
      status: 'ativo',
      fotos: ['https://placehold.co/600x400?text=Rex+perdido'],
      timeline: [
        {
          tipo: 'criacao',
          autorId: anaId,
          texto: 'Alerta criado',
          criadoEm: diasAtras(2),
        },
      ],
      criadoEm: diasAtras(2),
      atualizadoEm: diasAtras(2),
      regiao: 'manaus',
    },
    {
      // A2: cachorro encontrado pelo Bruno, a ~1 km do Rex.
      tipo: 'encontrado',
      tutorId: brunoId,
      animalId: null,
      especie: 'cachorro',
      descricao: 'Cão caramelo encontrado na avenida, muito dócil.',
      localizacao: { type: 'Point', coordinates: perto1km },
      localizacaoAproximada: aproximarLocalizacao({ type: 'Point', coordinates: perto1km }),
      status: 'ativo',
      fotos: ['https://placehold.co/600x400?text=Cao+encontrado'],
      timeline: [
        {
          tipo: 'criacao',
          autorId: brunoId,
          texto: 'Alerta criado',
          criadoEm: diasAtras(1),
        },
      ],
      criadoEm: diasAtras(1),
      atualizadoEm: diasAtras(1),
      regiao: 'manaus',
    },
    {
      // A3: Mel perdida, ativa, a ~3 km.
      tipo: 'perdido',
      tutorId: anaId,
      animalId: melId,
      especie: 'gato',
      descricao: 'Mel saiu pelo portão e não voltou.',
      localizacao: { type: 'Point', coordinates: perto3km },
      localizacaoAproximada: aproximarLocalizacao({ type: 'Point', coordinates: perto3km }),
      status: 'ativo',
      fotos: ['https://placehold.co/600x400?text=Mel+perdida'],
      timeline: [
        {
          tipo: 'criacao',
          autorId: anaId,
          texto: 'Alerta criado',
          criadoEm: diasAtras(1),
        },
      ],
      criadoEm: diasAtras(1),
      atualizadoEm: diasAtras(1),
      regiao: 'manaus',
    },
    {
      // A4: Thor perdido, ativo, a ~5 km.
      tipo: 'perdido',
      tutorId: brunoId,
      animalId: thorId,
      especie: 'cachorro',
      descricao: 'Thor fugiu durante o passeio.',
      localizacao: { type: 'Point', coordinates: perto5km },
      localizacaoAproximada: aproximarLocalizacao({ type: 'Point', coordinates: perto5km }),
      status: 'ativo',
      fotos: [],
      timeline: [
        {
          tipo: 'criacao',
          autorId: brunoId,
          texto: 'Alerta criado',
          criadoEm: diasAtras(1),
        },
      ],
      criadoEm: diasAtras(1),
      atualizadoEm: diasAtras(1),
      regiao: 'manaus',
    },
    {
      // A5: alerta antigo da Ana, já resolvido (histórico).
      tipo: 'perdido',
      tutorId: anaId,
      animalId: null,
      especie: 'cachorro',
      descricao: 'Alerta antigo já resolvido, mantido no histórico.',
      localizacao: { type: 'Point', coordinates: longe12km },
      localizacaoAproximada: aproximarLocalizacao({ type: 'Point', coordinates: longe12km }),
      status: 'resolvido',
      fotos: [],
      timeline: [
        {
          tipo: 'criacao',
          autorId: anaId,
          texto: 'Alerta criado',
          criadoEm: diasAtras(5),
        },
        {
          tipo: 'status',
          autorId: anaId,
          texto: 'Animal devolvido ao tutor.',
          de: 'ativo',
          para: 'resolvido',
          criadoEm: diasAtras(3),
        },
      ],
      criadoEm: diasAtras(5),
      atualizadoEm: diasAtras(3),
      resolvidoEm: diasAtras(3),
      resolvidoPor: anaId,
      regiao: 'manaus',
    },
    {
      // A6: gato encontrado pelo Bruno, perto da Mel.
      tipo: 'encontrado',
      tutorId: brunoId,
      animalId: null,
      especie: 'gato',
      descricao: 'Gato preto encontrado miando perto do mercado.',
      localizacao: { type: 'Point', coordinates: perto3kmGato },
      localizacaoAproximada: aproximarLocalizacao({ type: 'Point', coordinates: perto3kmGato }),
      status: 'ativo',
      fotos: [],
      timeline: [
        {
          tipo: 'criacao',
          autorId: brunoId,
          texto: 'Alerta criado',
          criadoEm: diasAtras(1),
        },
      ],
      criadoEm: diasAtras(1),
      atualizadoEm: diasAtras(1),
      regiao: 'manaus',
    },
  ]);

  const a1 = alertasResult.insertedIds[0];
  const a2 = alertasResult.insertedIds[1];
  const a3 = alertasResult.insertedIds[2];
  const a6 = alertasResult.insertedIds[5];

  // Notificações pré-existentes (para a demo já ter algo na caixa).
  await db.collection('notificacoes').insertMany([
    {
      tutorDestinatarioId: anaId,
      alertaEncontradoId: a2,
      alertaPerdidoId: a1,
      especie: 'cachorro',
      distanciaMetros: distanciaMetros(centro, perto1km),
      status: 'nao_lida',
      criadaEm: diasAtras(1),
    },
    {
      tutorDestinatarioId: anaId,
      alertaEncontradoId: a6,
      alertaPerdidoId: a3,
      especie: 'gato',
      distanciaMetros: distanciaMetros(perto3km, perto3kmGato),
      status: 'nao_lida',
      criadaEm: diasAtras(1),
    },
  ]);

  // -------------------------------------------------------------------------
  // 5. Resumo
  // -------------------------------------------------------------------------

  const resumo = {
    tutores: await db.collection('tutores').countDocuments(),
    animais: await db.collection('animais').countDocuments(),
    alertas: await db.collection('alertas').countDocuments(),
    notificacoes: await db.collection('notificacoes').countDocuments(),
  };

  console.log('[init] massa de teste carregada:', resumo);
  console.log('[init] login de teste: ana@exemplo.com | bruno@exemplo.com');
  console.log('[init] pronto. Agora rode: npm start');

  await client.close();
}

main().catch((err) => {
  console.error('[init] erro:', err);
  process.exit(1);
});
