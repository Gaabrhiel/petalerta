// Gerenciamento de conexoes com o MongoDB.
// Reutiliza a conexao no ambiente local e serverless.

const { MongoClient } = require('mongodb');

const uri = process.env.MONGO_URI ||
  'mongodb://localhost:27017';

const dbName = process.env.MONGO_DB || 'petalerta';

let client = null;
let db = null;
let connectionPromise = null;

async function connect() {
  if (db) return db;

  if (!connectionPromise) {
    connectionPromise = (async () => {
      client = new MongoClient(uri, {
        maxPoolSize: 10,
        minPoolSize: 0,
        serverSelectionTimeoutMS: 10000,
      });

      try {
        await client.connect();

        db = client.db(dbName);

        console.log('[mongo] Conexao estabelecida.');

        return db;
      } catch (error) {
        await client.close().catch(() => {});

        client = null;
        db = null;
        connectionPromise = null;

        throw error;
      }
    })();
  }

  return connectionPromise;
}

function getDb() {
  if (!db) {
    throw new Error('MongoDB ainda nao conectado.');
  }

  return db;
}

async function close() {
  if (connectionPromise) {
    await connectionPromise.catch(() => {});
  }

  if (client) {
    await client.close();
  }

  client = null;
  db = null;
  connectionPromise = null;
}

module.exports = { connect, getDb, close };
