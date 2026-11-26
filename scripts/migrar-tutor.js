require('dotenv').config({ quiet: true });

const { connect, close } = require('../src/db');
const { gerarHash, senhaValida } = require('../src/auth');

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();

  if (!email) {
    throw new Error('Informe o e-mail do tutor.');
  }

  let senha = '';

  for await (const parte of process.stdin) {
    senha += parte.toString();
  }

  if (!senhaValida(senha)) {
    throw new Error(
      'A senha deve ter pelo menos 8 caracteres e no maximo 72 bytes.'
    );
  }

  const db = await connect();
  const tutores = db.collection('tutores');

  const tutor = await tutores.findOne({ email });

  if (!tutor) {
    throw new Error('Tutor nao encontrado.');
  }

  const senhaHash = await gerarHash(senha);

  const resultado = await tutores.updateOne(
    {
      _id: tutor._id,
      senhaHash: { $exists: false },
    },
    {
      $set: {
        senhaHash,
        senhaAtualizadaEm: new Date(),
      },
    }
  );

  if (resultado.modifiedCount !== 1) {
    throw new Error('Tutor ja possui senha cadastrada.');
  }

  console.log(`[OK] Tutor migrado: ${email}`);
  console.log('[OK] ID original preservado.');
}

main()
  .catch((erro) => {
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(close);
