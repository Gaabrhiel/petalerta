const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_ISSUER = 'petalerta';
const JWT_AUDIENCE = 'petalerta-api';

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET ausente ou inseguro.');
}

async function gerarHash(senha) {
  return bcrypt.hash(senha, 12);
}

async function verificarSenha(senha, hash) {
  if (typeof senha !== 'string' || !hash) {
    return false;
  }

  return bcrypt.compare(senha, hash);
}

function senhaValida(senha) {
  return (
    typeof senha === 'string' &&
    senha.length >= 8 &&
    Buffer.byteLength(senha, 'utf8') <= 72
  );
}

function gerarToken(tutor) {
  return jwt.sign(
    {},
    JWT_SECRET,
    {
      subject: String(tutor._id),
      expiresIn: '2h',
      algorithm: 'HS256',
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }
  );
}

function autenticar(req, res, next) {
  const authorization = req.headers.authorization;

  const partes = authorization?.trim().split(/\s+/);

  if (
    !partes ||
    partes.length !== 2 ||
    partes[0].toLowerCase() !== 'bearer'
  ) {
    return res.status(401).json({
      erro: 'Autenticacao obrigatoria.',
      codigo: 'NAO_AUTENTICADO',
    });
  }

  try {
    const payload = jwt.verify(partes[1], JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (
      typeof payload.sub !== 'string' ||
      !ObjectId.isValid(payload.sub)
    ) {
      throw new Error('Identidade invalida.');
    }

    req.auth = {
      tutorId: payload.sub,
    };

    return next();
  } catch {
    return res.status(401).json({
      erro: 'Sessao invalida ou expirada.',
      codigo: 'TOKEN_INVALIDO',
    });
  }
}

function tutorPublico(tutor) {
  return {
    _id: tutor._id,
    nome: tutor.nome,
    email: tutor.email,
    telefone: tutor.telefone || '',
    criadoEm: tutor.criadoEm,
  };
}

module.exports = {
  gerarHash,
  verificarSenha,
  senhaValida,
  gerarToken,
  autenticar,
  tutorPublico,
};
