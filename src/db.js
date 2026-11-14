// src/db.js
// Responsabilidade: abrir UMA conexão com o MongoDB e reutilizá-la em toda a aplicação.
// Isso evita abrir e fechar conexão a cada requisição.

const { MongoClient } = require('mongodb');

const uri = process.env.MONGO_URI || 'mongodb://localhost:27017';
const dbName = process.env.MONGO_DB || 'petalerta';

let client = null;
let db = null;

async function connect() {
  if (db) return db; // já conectado

  client = new MongoClient(uri);
  await client.connect();
  db = client.db(dbName);
  console.log(`[mongo] conectado em ${uri} / banco "${dbName}"`);
  return db;
}

function getDb() {
  if (!db) {
    throw new Error('MongoDB ainda não conectado. Chame connect() antes.');
  }
  return db;
}

async function close() {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

module.exports = { connect, getDb, close };
