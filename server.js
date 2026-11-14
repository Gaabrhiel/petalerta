// server.js
// PetAlerta — backend do MVP da AV3.
// Stack: Node.js + Express + driver nativo do MongoDB (sem Mongoose).
//
// Como rodar:
//   1. docker start petalerta-mongo   (ou docker run ...)
//   2. npm run db:init                (cria coleções, índices e dados de teste)
//   3. npm start                      (sobe a API e o frontend em http://localhost:3000)

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const { ObjectId } = require('mongodb');
const { connect, getDb } = require('./src/db');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Converte uma string em ObjectId e devolve um erro amigável se for inválida.
function oid(id) {
  if (!ObjectId.isValid(id)) {
    const err = new Error('ID inválido');
    err.status = 400;
    err.codigo = 'ID_INVALIDO';
    throw err;
  }
  return new ObjectId(id);
}

// Padrão de resposta de sucesso: { dados, meta? }
function ok(res, dados, status = 200, meta) {
  const body = { dados };
  if (meta) body.meta = meta;
  res.status(status).json(body);
}

// Padrão de resposta de erro: { erro, codigo }
function falha(res, status, codigo, mensagem) {
  res.status(status).json({ erro: mensagem, codigo });
}

// Envolve funções async para que erros caiam no middleware de erro.
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// Valida se um objeto é um GeoJSON Point com duas coordenadas numéricas.
function pontoValido(p) {
  return (
    p &&
    p.type === 'Point' &&
    Array.isArray(p.coordinates) &&
    p.coordinates.length === 2 &&
    Number.isFinite(Number(p.coordinates[0])) &&
    Number.isFinite(Number(p.coordinates[1]))
  );
}

// Cria um evento para a timeline (append-only).
function evento(tipo, autorId, texto, extra = {}) {
  return {
    tipo,
    autorId,
    texto: texto || '',
    criadoEm: new Date(),
    ...extra,
  };
}

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------

app.get(
  '/api/health',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const [tutores, animais, alertas, notificacoes] = await Promise.all([
      db.collection('tutores').countDocuments(),
      db.collection('animais').countDocuments(),
      db.collection('alertas').countDocuments(),
      db.collection('notificacoes').countDocuments(),
    ]);

    ok(res, {
      status: 'ok',
      banco: db.databaseName,
      colecoes: { tutores, animais, alertas, notificacoes },
    });
  })
);

// ---------------------------------------------------------------------------
// Tutores e login simplificado
// ---------------------------------------------------------------------------

// Lista tutores para o seletor de login do frontend.
app.get(
  '/api/tutores',
  asyncHandler(async (req, res) => {
    const tutores = await getDb()
      .collection('tutores')
      .find({}, { projection: { nome: 1, email: 1, telefone: 1 } })
      .sort({ nome: 1 })
      .toArray();
    ok(res, tutores);
  })
);

// Cadastra um tutor.
app.post(
  '/api/tutores',
  asyncHandler(async (req, res) => {
    const { nome, email, telefone } = req.body;

    if (!nome || !email) {
      return falha(res, 400, 'VALIDACAO', 'Informe nome e e-mail.');
    }

    const doc = {
      nome,
      email: String(email).toLowerCase(),
      telefone: telefone || '',
      criadoEm: new Date(),
    };

    try {
      const r = await getDb().collection('tutores').insertOne(doc);
      return ok(res, { _id: r.insertedId, ...doc }, 201);
    } catch (e) {
      if (e.code === 11000) {
        return falha(res, 409, 'EMAIL_EM_USO', 'Já existe um tutor com este e-mail.');
      }
      throw e;
    }
  })
);

// Login simplificado da PoC: apenas e-mail, sem senha.
// Em produção, isso seria substituído por JWT + bcrypt (ver documento da AV2).
app.post(
  '/api/login',
  asyncHandler(async (req, res) => {
    const { email } = req.body;
    if (!email) {
      return falha(res, 400, 'VALIDACAO', 'Informe o e-mail.');
    }

    const tutor = await getDb()
      .collection('tutores')
      .findOne({ email: String(email).toLowerCase() });

    if (!tutor) {
      return falha(res, 404, 'TUTOR_NAO_ENCONTRADO', 'Tutor não encontrado.');
    }

    ok(res, {
      tutor: {
        _id: tutor._id,
        nome: tutor.nome,
        email: tutor.email,
      },
    });
  })
);

// ---------------------------------------------------------------------------
// Animais
// ---------------------------------------------------------------------------

// Lista animais ativos (excluídos logicamente não aparecem).
app.get(
  '/api/animais',
  asyncHandler(async (req, res) => {
    const query = { excluidoEm: { $exists: false } };
    if (req.query.tutorId) query.tutorId = oid(req.query.tutorId);

    const animais = await getDb()
      .collection('animais')
      .find(query)
      .sort({ criadoEm: -1 })
      .toArray();

    ok(res, animais);
  })
);

// Cria um animal vinculado a um tutor.
app.post(
  '/api/animais',
  asyncHandler(async (req, res) => {
    const { tutorId, nome, especie, atributos, fotoUrl } = req.body;

    if (!tutorId || !nome || !especie) {
      return falha(
        res,
        400,
        'VALIDACAO',
        'Informe tutorId, nome e espécie.'
      );
    }

    const tutor = await getDb()
      .collection('tutores')
      .findOne({ _id: oid(tutorId) });
    if (!tutor) {
      return falha(res, 404, 'TUTOR_NAO_ENCONTRADO', 'Tutor não encontrado.');
    }

    const doc = {
      tutorId: oid(tutorId),
      nome,
      especie,
      atributos: atributos && typeof atributos === 'object' ? atributos : {},
      fotoUrl: fotoUrl || '',
      criadoEm: new Date(),
    };

    const r = await getDb().collection('animais').insertOne(doc);
    ok(res, { _id: r.insertedId, ...doc }, 201);
  })
);

// Detalha um animal.
app.get(
  '/api/animais/:id',
  asyncHandler(async (req, res) => {
    const animal = await getDb()
      .collection('animais')
      .findOne({ _id: oid(req.params.id), excluidoEm: { $exists: false } });

    if (!animal) {
      return falha(res, 404, 'ANIMAL_NAO_ENCONTRADO', 'Animal não encontrado.');
    }
    ok(res, animal);
  })
);

// Atualiza um animal. Bloqueia troca de espécie se houver alerta ativo.
app.put(
  '/api/animais/:id',
  asyncHandler(async (req, res) => {
    const animal = await getDb()
      .collection('animais')
      .findOne({ _id: oid(req.params.id), excluidoEm: { $exists: false } });

    if (!animal) {
      return falha(res, 404, 'ANIMAL_NAO_ENCONTRADO', 'Animal não encontrado.');
    }

    if (req.body.especie && req.body.especie !== animal.especie) {
      const ativo = await getDb().collection('alertas').findOne({
        animalId: animal._id,
        tipo: 'perdido',
        status: 'ativo',
      });
      if (ativo) {
        return falha(
          res,
          422,
          'ESPECIE_BLOQUEADA',
          'Não é possível trocar a espécie enquanto houver alerta ativo.'
        );
      }
    }

    const campos = ['nome', 'especie', 'atributos', 'fotoUrl'];
    const update = {};
    for (const campo of campos) {
      if (req.body[campo] !== undefined) update[campo] = req.body[campo];
    }
    update.atualizadoEm = new Date();

    await getDb()
      .collection('animais')
      .updateOne({ _id: animal._id }, { $set: update });

    const atualizado = await getDb()
      .collection('animais')
      .findOne({ _id: animal._id });

    ok(res, atualizado);
  })
);

// Exclusão lógica (não apaga o documento).
app.delete(
  '/api/animais/:id',
  asyncHandler(async (req, res) => {
    const r = await getDb()
      .collection('animais')
      .updateOne(
        { _id: oid(req.params.id), excluidoEm: { $exists: false } },
        { $set: { excluidoEm: new Date() } }
      );

    if (r.matchedCount === 0) {
      return falha(res, 404, 'ANIMAL_NAO_ENCONTRADO', 'Animal não encontrado.');
    }
    res.status(204).end();
  })
);

// ---------------------------------------------------------------------------
// Notificações (RN01)
// ---------------------------------------------------------------------------

// Ao registrar um encontrado, procura perdidos da mesma espécie em até 10 km
// e cria uma notificação idempotente para cada tutor.
async function criarNotificacoesPorProximidade(alertaEncontrado) {
  const db = getDb();

  const perdidos = await db
    .collection('alertas')
    .aggregate([
      {
        $geoNear: {
          near: alertaEncontrado.localizacao,
          distanceField: 'distanciaMetros',
          maxDistance: 10000,
          spherical: true,
          query: {
            tipo: 'perdido',
            // Um caso "em atendimento" ainda está em aberto e pode corresponder.
            status: { $in: ['ativo', 'em_atendimento'] },
            especie: alertaEncontrado.especie,
            tutorId: { $ne: alertaEncontrado.tutorId },
          },
        },
      },
      { $limit: 50 },
    ])
    .toArray();

  let criadas = 0;

  for (const perdido of perdidos) {
    try {
      const r = await db.collection('notificacoes').updateOne(
        {
          alertaEncontradoId: alertaEncontrado._id,
          alertaPerdidoId: perdido._id,
        },
        {
          $setOnInsert: {
            tutorDestinatarioId: perdido.tutorId,
            alertaEncontradoId: alertaEncontrado._id,
            alertaPerdidoId: perdido._id,
            especie: alertaEncontrado.especie,
            distanciaMetros: perdido.distanciaMetros,
            status: 'nao_lida',
            criadaEm: new Date(),
          },
        },
        { upsert: true }
      );

      if (r.upsertedCount === 1) criadas++;
    } catch (e) {
      // 11000 = chave duplicada. Se já existe a notificação, ignoramos.
      if (e.code !== 11000) throw e;
    }
  }

  return { perdidosEncontrados: perdidos.length, notificacoesCriadas: criadas };
}

// ---------------------------------------------------------------------------
// Alertas
// ---------------------------------------------------------------------------

// Cria alerta de perdido ou encontrado.
app.post(
  '/api/alertas',
  asyncHandler(async (req, res) => {
    const {
      tipo,
      tutorId,
      animalId,
      especie,
      descricao,
      localizacao,
      localizacaoAproximada,
      fotos,
    } = req.body;

    if (!['perdido', 'encontrado'].includes(tipo)) {
      return falha(
        res,
        400,
        'VALIDACAO',
        'O tipo deve ser "perdido" ou "encontrado".'
      );
    }

    if (!tutorId) {
      return falha(res, 400, 'VALIDACAO', 'Informe o tutorId.');
    }

    if (!pontoValido(localizacao)) {
      return falha(
        res,
        400,
        'LOCALIZACAO_OBRIGATORIA',
        'A localização é obrigatória e deve ser um GeoJSON Point.'
      );
    }

    const tutor = await getDb()
      .collection('tutores')
      .findOne({ _id: oid(tutorId) });
    if (!tutor) {
      return falha(res, 404, 'TUTOR_NAO_ENCONTRADO', 'Tutor não encontrado.');
    }

    let animal = null;
    let especieFinal = especie || null;

    if (tipo === 'perdido') {
      if (!animalId) {
        return falha(
          res,
          400,
          'VALIDACAO',
          'Alerta de perdido exige animalId.'
        );
      }

      animal = await getDb()
        .collection('animais')
        .findOne({
          _id: oid(animalId),
          tutorId: oid(tutorId),
          excluidoEm: { $exists: false },
        });

      if (!animal) {
        return falha(
          res,
          404,
          'ANIMAL_NAO_ENCONTRADO',
          'Animal não encontrado para este tutor.'
        );
      }

      // A espécie vem do animal, não do corpo da requisição.
      especieFinal = animal.especie;
    }

    const agora = new Date();
    const doc = {
      tipo,
      tutorId: oid(tutorId),
      animalId: animal ? animal._id : null,
      especie: especieFinal,
      descricao: descricao || '',
      localizacao,
      localizacaoAproximada: localizacaoAproximada || localizacao,
      status: 'ativo',
      fotos: Array.isArray(fotos) ? fotos : [],
      timeline: [evento('criacao', oid(tutorId), 'Alerta criado')],
      criadoEm: agora,
      atualizadoEm: agora,
      regiao: 'manaus',
    };

    try {
      const r = await getDb().collection('alertas').insertOne(doc);
      doc._id = r.insertedId;
    } catch (e) {
      // Índice único parcial: um perdido ativo por animal.
      if (e.code === 11000) {
        return falha(
          res,
          409,
          'ALERTA_ATIVO_DUPLICADO',
          'Este animal já possui um alerta de perdido ativo.'
        );
      }
      throw e;
    }

    let resumoNotificacoes = null;

    // RN01: só notifica encontrado com espécie informada.
    if (tipo === 'encontrado' && especieFinal) {
      resumoNotificacoes = await criarNotificacoesPorProximidade(doc);
    }

    ok(res, doc, 201, resumoNotificacoes ? { notificacoes: resumoNotificacoes } : undefined);
  })
);

// C1 — busca geoespacial por raio dinâmico.
// IMPORTANTE: esta rota precisa vir ANTES de /api/alertas/:id.
app.get(
  '/api/alertas/busca',
  asyncHandler(async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const raio = Number(req.query.raio || 5000);
    const limite = Math.min(Number(req.query.limite || 50), 200);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return falha(
        res,
        400,
        'VALIDACAO',
        'Informe lat e lng numéricos.'
      );
    }

    if (!Number.isFinite(raio) || raio <= 0) {
      return falha(res, 400, 'VALIDACAO', 'Informe um raio em metros.');
    }

    // "Em atendimento" ainda aparece no mapa; só "resolvido" e "cancelado" saem.
    const query = { status: { $in: ['ativo', 'em_atendimento'] } };
    if (req.query.tipo) query.tipo = req.query.tipo;
    if (req.query.especie) query.especie = req.query.especie;

    const inicio = Date.now();

    const resultados = await getDb()
      .collection('alertas')
      .aggregate([
        {
          $geoNear: {
            near: { type: 'Point', coordinates: [lng, lat] },
            distanceField: 'distanciaMetros',
            maxDistance: raio,
            spherical: true,
            query,
          },
        },
        { $limit: limite },
        {
          $project: {
            tipo: 1,
            especie: 1,
            descricao: 1,
            status: 1,
            distanciaMetros: 1,
            localizacaoAproximada: 1,
            criadoEm: 1,
          },
        },
      ])
      .toArray();

    ok(res, resultados, 200, {
      raioMetros: raio,
      total: resultados.length,
      tempoMs: Date.now() - inicio,
    });
  })
);

// Histórico do tutor (inclui resolvidos e cancelados).
app.get(
  '/api/alertas/historico',
  asyncHandler(async (req, res) => {
    if (!req.query.tutorId) {
      return falha(res, 400, 'VALIDACAO', 'Informe o tutorId.');
    }

    const alertas = await getDb()
      .collection('alertas')
      .find({ tutorId: oid(req.query.tutorId) })
      .sort({ criadoEm: -1 })
      .toArray();

    ok(res, alertas);
  })
);

// C2 — detalhe do alerta com timeline (append-only) do mais recente ao mais antigo.
app.get(
  '/api/alertas/:id',
  asyncHandler(async (req, res) => {
    const [alerta] = await getDb()
      .collection('alertas')
      .aggregate([
        { $match: { _id: oid(req.params.id) } },
        {
          $addFields: {
            // Pega os últimos 50 eventos e inverte a ordem.
            timeline: {
              $reverseArray: { $slice: ['$timeline', -50] },
            },
          },
        },
      ])
      .toArray();

    if (!alerta) {
      return falha(res, 404, 'ALERTA_NAO_ENCONTRADO', 'Alerta não encontrado.');
    }

    ok(res, alerta);
  })
);

// C4 — muda o status e registra o evento na timeline.
app.patch(
  '/api/alertas/:id/status',
  asyncHandler(async (req, res) => {
    const { status, tutorId, observacao } = req.body;

    const permitidos = ['ativo', 'em_atendimento', 'resolvido', 'cancelado'];
    if (!permitidos.includes(status)) {
      return falha(
        res,
        400,
        'VALIDACAO',
        'Status inválido. Use ativo, em_atendimento, resolvido ou cancelado.'
      );
    }

    const alerta = await getDb()
      .collection('alertas')
      .findOne({ _id: oid(req.params.id) });

    if (!alerta) {
      return falha(res, 404, 'ALERTA_NAO_ENCONTRADO', 'Alerta não encontrado.');
    }

    const transicoes = {
      ativo: ['em_atendimento', 'resolvido', 'cancelado'],
      em_atendimento: ['resolvido', 'cancelado'],
      resolvido: [],
      cancelado: [],
    };

    if (!transicoes[alerta.status].includes(status)) {
      return falha(
        res,
        422,
        'TRANSICAO_INVALIDA',
        `Não é possível mudar de "${alerta.status}" para "${status}".`
      );
    }

    const agora = new Date();
    const update = {
      $set: { status, atualizadoEm: agora },
      $push: {
        timeline: evento(
          'status',
          tutorId ? oid(tutorId) : null,
          observacao || `Status alterado de ${alerta.status} para ${status}`,
          { de: alerta.status, para: status }
        ),
      },
    };

    if (status === 'resolvido') {
      update.$set.resolvidoEm = agora;
      update.$set.resolvidoPor = tutorId ? oid(tutorId) : null;
    }

    await getDb()
      .collection('alertas')
      .updateOne({ _id: alerta._id }, update);

    const atualizado = await getDb()
      .collection('alertas')
      .findOne({ _id: alerta._id });

    ok(res, atualizado);
  })
);

// Adiciona comentário ou foto na timeline (append-only).
app.post(
  '/api/alertas/:id/eventos',
  asyncHandler(async (req, res) => {
    const { tipo, texto, fotoUrl, tutorId } = req.body;

    if (!['comentario', 'foto'].includes(tipo)) {
      return falha(
        res,
        400,
        'VALIDACAO',
        'O tipo do evento deve ser "comentario" ou "foto".'
      );
    }

    if (tipo === 'foto' && !fotoUrl) {
      return falha(res, 400, 'VALIDACAO', 'Evento de foto exige fotoUrl.');
    }

    const novoEvento = evento(
      tipo,
      tutorId ? oid(tutorId) : null,
      texto,
      tipo === 'foto' ? { fotoUrl } : {}
    );

    const r = await getDb()
      .collection('alertas')
      .updateOne(
        { _id: oid(req.params.id) },
        {
          $push: { timeline: novoEvento },
          $set: { atualizadoEm: new Date() },
        }
      );

    if (r.matchedCount === 0) {
      return falha(res, 404, 'ALERTA_NAO_ENCONTRADO', 'Alerta não encontrado.');
    }

    ok(res, novoEvento, 201);
  })
);

// ---------------------------------------------------------------------------
// Notificações
// ---------------------------------------------------------------------------

app.get(
  '/api/notificacoes',
  asyncHandler(async (req, res) => {
    if (!req.query.tutorId) {
      return falha(res, 400, 'VALIDACAO', 'Informe o tutorId.');
    }

    const notificacoes = await getDb()
      .collection('notificacoes')
      .find({ tutorDestinatarioId: oid(req.query.tutorId) })
      .sort({ criadaEm: -1 })
      .toArray();

    const naoLidas = notificacoes.filter((n) => n.status === 'nao_lida').length;

    ok(res, notificacoes, 200, { naoLidas });
  })
);

app.patch(
  '/api/notificacoes/:id/lida',
  asyncHandler(async (req, res) => {
    const r = await getDb()
      .collection('notificacoes')
      .updateOne(
        { _id: oid(req.params.id) },
        { $set: { status: 'lida', lidaEm: new Date() } }
      );

    if (r.matchedCount === 0) {
      return falha(
        res,
        404,
        'NOTIFICACAO_NAO_ENCONTRADA',
        'Notificação não encontrada.'
      );
    }

    ok(res, { _id: req.params.id, status: 'lida' });
  })
);

// ---------------------------------------------------------------------------
// 404 e tratamento de erros
// ---------------------------------------------------------------------------

app.use((req, res) => {
  falha(res, 404, 'ROTA_NAO_ENCONTRADA', `Rota não encontrada: ${req.method} ${req.path}`);
});

app.use((err, req, res, next) => {
  console.error('[erro]', err);

  if (err.status) {
    return falha(res, err.status, err.codigo || 'ERRO', err.message);
  }

  // Erro de JSON malformado enviado pelo cliente.
  if (err.type === 'entity.parse.failed') {
    return falha(res, 400, 'JSON_INVALIDO', 'O corpo da requisição não é um JSON válido.');
  }

  falha(res, 500, 'ERRO_INTERNO', 'Erro interno do servidor.');
});

// ---------------------------------------------------------------------------
// Inicialização
// ---------------------------------------------------------------------------

connect()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`[api] PetAlerta rodando em http://localhost:${PORT}`);
      console.log(`[api] frontend em http://localhost:${PORT}/`);
    });
  })
  .catch((err) => {
    console.error('[api] falha ao conectar no MongoDB:', err.message);
    console.error('[api] o MongoDB está rodando? Tente: docker start petalerta-mongo');
    process.exit(1);
  });
