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
const {
  pontoValido,
  aproximarLocalizacao,
} = require('./src/geo');
const cors = require('cors');
const helmet = require('helmet');
const { ObjectId } = require('mongodb');
const { connect, getDb } = require('./src/db');
const { rateLimit } = require('express-rate-limit');

const {
  gerarHash,
  verificarSenha,
  senhaValida,
  gerarToken,
  autenticar,
  tutorPublico,
} = require('./src/auth');


const app = express();
const PORT = Number(process.env.PORT || 3000);

// Seguranca HTTP.
app.disable('x-powered-by');

app.use(helmet());

// Origens autorizadas a consumir a API pelo navegador.
const origensPermitidas = new Set(
  (
    process.env.CORS_ORIGINS ||
    'http://localhost:3001,http://127.0.0.1:3001'
  )
    .split(',')
    .map(origem => origem.trim())
    .filter(Boolean)
);

app.use(cors({
  origin(origem, callback) {
    if (!origem || origensPermitidas.has(origem)) {
      return callback(null, true);
    }

    const erro = new Error('Origem nao autorizada.');
    erro.status = 403;
    erro.codigo = 'ORIGEM_NAO_AUTORIZADA';

    return callback(erro);
  },

  methods: [
    'GET',
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
    'OPTIONS',
  ],

  allowedHeaders: [
    'Content-Type',
    'Authorization',
  ],

  credentials: false,
  maxAge: 600,
}));

app.use(express.json({ limit: '2mb' }));

// Evita armazenamento de respostas autenticadas em caches.
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// Conexao reutilizavel para ambiente local e serverless.
app.use('/api', async (req, res, next) => {
  try {
    await connect();
    next();
  } catch (error) {
    next(error);
  }
});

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
    await getDb().command({ ping: 1 });

    ok(res, {
      status: 'ok',
    });
  })
);

// Indicadores publicos da comunidade.
app.get(
  '/api/estatisticas',
  asyncHandler(async (req, res) => {
    const db = getDb();

    const [tutores, animais, alertas, resolvidos] =
      await Promise.all([
        db.collection('tutores').countDocuments(),
        db.collection('animais').countDocuments({
          excluidoEm: { $exists: false },
        }),
        db.collection('alertas').countDocuments(),
        db.collection('alertas').countDocuments({
          status: 'resolvido',
        }),
      ]);

    ok(res, {
      tutores,
      animais,
      alertas,
      resolvidos,
    });
  })
);

// Diagnostico disponivel somente fora da producao.
if (
  process.env.NODE_ENV !== 'production' &&
  !process.env.VERCEL
) {
app.get(
  '/api/diagnostico',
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
}


// ---------------------------------------------------------------------------
// Tutores e autenticacao segura
// ---------------------------------------------------------------------------

// Limitador de tentativas de autenticacao.
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    return falha(
      res,
      429,
      'LIMITE_TENTATIVAS',
      'Muitas tentativas. Tente novamente mais tarde.'
    );
  },
});

const limiteCadastro = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    return falha(
      res,
      429,
      'LIMITE_CADASTROS',
      'Muitas tentativas de cadastro.'
    );
  },
});

// Cadastro seguro de tutor.
app.post(
  '/api/tutores',
  limiteCadastro,
  asyncHandler(async (req, res) => {
    const { nome, email, telefone, senha } = req.body || {};

    if (
      typeof nome !== 'string' ||
      nome.trim().length < 3 ||
      nome.trim().length > 120 ||
      typeof email !== 'string' ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      !senhaValida(senha) ||
      (telefone !== undefined &&
        (typeof telefone !== 'string' || telefone.length > 30))
    ) {
      return falha(
        res,
        400,
        'VALIDACAO',
        'Informe nome, e-mail valido e senha de pelo menos 8 caracteres.'
      );
    }

    const doc = {
      nome: nome.trim(),
      email: email.trim().toLowerCase(),
      telefone: telefone?.trim() || '',
      senhaHash: await gerarHash(senha),
      senhaAtualizadaEm: new Date(),
      criadoEm: new Date(),
    };

    try {
      const r = await getDb()
        .collection('tutores')
        .insertOne(doc);

      return ok(
        res,
        tutorPublico({ _id: r.insertedId, ...doc }),
        201
      );
    } catch (e) {
      if (e.code === 11000) {
        return falha(
          res,
          409,
          'EMAIL_EM_USO',
          'Ja existe um tutor com este e-mail.'
        );
      }

      throw e;
    }
  })
);

// Login com e-mail, senha e JWT.
app.post(
  '/api/login',
  limiteLogin,
  asyncHandler(async (req, res) => {
    const { email, senha } = req.body || {};

    if (
      typeof email !== 'string' ||
      email.length > 254 ||
      !senhaValida(senha)
    ) {
      return falha(
        res,
        400,
        'VALIDACAO',
        'Informe e-mail e senha validos.'
      );
    }

    const tutor = await getDb()
      .collection('tutores')
      .findOne({
        email: email.trim().toLowerCase(),
      });

    if (
      !tutor ||
      !(await verificarSenha(senha, tutor.senhaHash))
    ) {
      return falha(
        res,
        401,
        'CREDENCIAIS_INVALIDAS',
        'E-mail ou senha incorretos.'
      );
    }

    return ok(res, {
      tutor: tutorPublico(tutor),
      token: gerarToken(tutor),
      tipoToken: 'Bearer',
      expiraEm: 7200,
    });
  })
);

// Dados do tutor autenticado.
app.get(
  '/api/tutores/me',
  autenticar,
  asyncHandler(async (req, res) => {
    const tutor = await getDb()
      .collection('tutores')
      .findOne({
        _id: oid(req.auth.tutorId),
      });

    if (!tutor) {
      return falha(
        res,
        404,
        'TUTOR_NAO_ENCONTRADO',
        'Tutor nao encontrado.'
      );
    }

    return ok(res, tutorPublico(tutor));
  })
);

// ---------------------------------------------------------------------------
// Animais
// ---------------------------------------------------------------------------

// Lista animais ativos (excluídos logicamente não aparecem).
app.get(
  '/api/animais',
  autenticar,
  asyncHandler(async (req, res) => {
    const query = {
      tutorId: oid(req.auth.tutorId),
      excluidoEm: { $exists: false },
    };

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
  autenticar,
  asyncHandler(async (req, res) => {
    const { nome, especie, atributos, fotoUrl } = req.body;
    const tutorId = req.auth.tutorId;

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
  autenticar,
  asyncHandler(async (req, res) => {
    const animal = await getDb()
      .collection('animais')
      .findOne({
          _id: oid(req.params.id),
          tutorId: oid(req.auth.tutorId),
          excluidoEm: { $exists: false },
        });

    if (!animal) {
      return falha(res, 404, 'ANIMAL_NAO_ENCONTRADO', 'Animal não encontrado.');
    }
    ok(res, animal);
  })
);

// Atualiza um animal. Bloqueia troca de espécie se houver alerta ativo.
app.put(
  '/api/animais/:id',
  autenticar,
  asyncHandler(async (req, res) => {
    const animal = await getDb()
      .collection('animais')
      .findOne({
          _id: oid(req.params.id),
          tutorId: oid(req.auth.tutorId),
          excluidoEm: { $exists: false },
        });

    if (!animal) {
      return falha(res, 404, 'ANIMAL_NAO_ENCONTRADO', 'Animal não encontrado.');
    }

    if (req.body.especie && req.body.especie !== animal.especie) {
      const ativo = await getDb().collection('alertas').findOne({
        animalId: animal._id,
        tipo: 'perdido',
        status: { $in: ['ativo', 'em_atendimento'] },
      });
      if (ativo) {
        return falha(
          res,
          422,
          'ESPECIE_BLOQUEADA',
          'Não é possível trocar a espécie enquanto houver alerta aberto.'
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
      .updateOne(
        {
          _id: animal._id,
          tutorId: oid(req.auth.tutorId),
          excluidoEm: { $exists: false },
        },
        { $set: update }
      );

    const atualizado = await getDb()
      .collection('animais')
      .findOne({ _id: animal._id });

    ok(res, atualizado);
  })
);

// Exclusão lógica (não apaga o documento).
app.delete(
  '/api/animais/:id',
  autenticar,
  asyncHandler(async (req, res) => {
    const r = await getDb()
      .collection('animais')
      .updateOne(
        {
          _id: oid(req.params.id),
          tutorId: oid(req.auth.tutorId),
          excluidoEm: { $exists: false },
        },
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
          key: 'localizacao',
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
  autenticar,
  asyncHandler(async (req, res) => {
    const {
      tipo,
      animalId,
      especie,
      descricao,
      localizacao,
      fotos,
    } = req.body;

    const tutorId = req.auth.tutorId;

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
      localizacaoAproximada: aproximarLocalizacao(localizacao),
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
          'Este animal já possui um alerta de perdido aberto.'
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

    if (
      typeof req.query.lat !== 'string' ||
      typeof req.query.lng !== 'string' ||
      !req.query.lat.trim() ||
      !req.query.lng.trim() ||
      !pontoValido({
        type: 'Point',
        coordinates: [lng, lat],
      })
    ) {
      return falha(
        res,
        400,
        'VALIDACAO',
        'Informe lat e lng numéricos.'
      );
    }

    if (
      !Number.isFinite(raio) ||
      raio <= 0 ||
      raio > 100000 ||
      !Number.isInteger(limite) ||
      limite < 1
    ) {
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
            key: 'localizacaoAproximada',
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
  autenticar,
  asyncHandler(async (req, res) => {

    const alertas = await getDb()
      .collection('alertas')
      .find({ tutorId: oid(req.auth.tutorId) })
      .sort({ criadoEm: -1 })
      .toArray();

    ok(res, alertas);
  })
);

// C2 — detalhe do alerta com timeline (append-only) do mais recente ao mais antigo.
app.get(
  '/api/alertas/:id',
  (req, res, next) => {
    if (!req.headers.authorization) {
      return next();
    }

    return autenticar(req, res, next);
  },
  asyncHandler(async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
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

    const proprietario =
      req.auth?.tutorId === String(alerta.tutorId);

    if (proprietario) {
      return ok(res, alerta);
    }

    const alertaPublico = {
      _id: alerta._id,
      tipo: alerta.tipo,
      especie: alerta.especie,
      descricao: alerta.descricao,
      localizacaoAproximada: alerta.localizacaoAproximada,
      status: alerta.status,
      fotos: alerta.fotos || [],
      criadoEm: alerta.criadoEm,
      atualizadoEm: alerta.atualizadoEm,
      resolvidoEm: alerta.resolvidoEm,
    };

    return ok(res, alertaPublico);
  })
);

// C4 — muda o status e registra o evento na timeline.
app.patch(
  '/api/alertas/:id/status',
  autenticar,
  asyncHandler(async (req, res) => {
    const { status, observacao } = req.body;
    const tutorId = req.auth.tutorId;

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
      .findOne({
        _id: oid(req.params.id),
        tutorId: oid(req.auth.tutorId),
      });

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

    const resultado = await getDb()
      .collection('alertas')
      .updateOne(
        {
          _id: alerta._id,
          tutorId: oid(req.auth.tutorId),
          status: alerta.status,
        },
        update
      );

    if (resultado.matchedCount === 0) {
      return falha(
        res,
        409,
        'STATUS_ALTERADO',
        'O alerta foi alterado. Atualize a pagina.'
      );
    }

    const atualizado = await getDb()
      .collection('alertas')
      .findOne({ _id: alerta._id });

    ok(res, atualizado);
  })
);

// Adiciona comentário ou foto na timeline (append-only).
app.post(
  '/api/alertas/:id/eventos',
  autenticar,
  asyncHandler(async (req, res) => {
    const { tipo, texto, fotoUrl } = req.body;
    const tutorId = req.auth.tutorId;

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
        {
          _id: oid(req.params.id),
          tutorId: oid(req.auth.tutorId),
        },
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
  autenticar,
  asyncHandler(async (req, res) => {

    const notificacoes = await getDb()
      .collection('notificacoes')
      .find({ tutorDestinatarioId: oid(req.auth.tutorId) })
      .sort({ criadaEm: -1 })
      .toArray();

    const naoLidas = notificacoes.filter((n) => n.status === 'nao_lida').length;

    const notificacoesPublicas = notificacoes.map((n) => {
      const distancia = n.distanciaMetros;

      let faixaDistancia = 'Distancia indisponivel';

      if (Number.isFinite(distancia) && distancia >= 0) {
        if (distancia <= 1000) {
          faixaDistancia = 'Até 1 km';
        } else if (distancia <= 3000) {
          faixaDistancia = 'Entre 1 e 3 km';
        } else if (distancia <= 5000) {
          faixaDistancia = 'Entre 3 e 5 km';
        } else if (distancia <= 10000) {
          faixaDistancia = 'Entre 5 e 10 km';
        } else {
          faixaDistancia = 'Mais de 10 km';
        }
      }

      return {
        _id: n._id,
        tutorDestinatarioId: n.tutorDestinatarioId,
        alertaEncontradoId: n.alertaEncontradoId,
        alertaPerdidoId: n.alertaPerdidoId,
        especie: n.especie,
        faixaDistancia,
        status: n.status,
        criadaEm: n.criadaEm,
        lidaEm: n.lidaEm,
      };
    });

    ok(res, notificacoesPublicas, 200, { naoLidas });
  })
);

app.patch(
  '/api/notificacoes/:id/lida',
  autenticar,
  asyncHandler(async (req, res) => {
    const r = await getDb()
      .collection('notificacoes')
      .updateOne(
        {
          _id: oid(req.params.id),
          tutorDestinatarioId: oid(req.auth.tutorId),
        },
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

// Inicializacao local.
if (require.main === module) {
  connect()
    .then(() => {
      app.listen(PORT, () => {
        console.log(
          `[api] PetAlerta rodando em http://localhost:${PORT}`
        );

        console.log(
          '[api] Frontend Next.js executado separadamente.'
        );
      });
    })
    .catch(() => {
      console.error('[api] Falha ao conectar ao MongoDB.');
      process.exit(1);
    });
}

// Exportacao para ambiente serverless.
module.exports = app;
