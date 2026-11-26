#!/usr/bin/env bash
# scripts/start-mongo.sh
# Sobe a infraestrutura local: MongoDB + Mongo Express (interface web para ver os dados).
#
# Por que script e não "docker compose"?
#   Esta máquina não tem o plugin do Compose instalado. O docker-compose.yml
#   existe para quem tiver o plugin; este script é o caminho que funciona aqui.
#
# O que ele garante:
#   1. rede Docker "petalerta-net" (para os containers se enxergarem pelo nome)
#   2. MongoDB com volume nomeado (os dados sobrevivem à remoção do container)
#   3. Mongo Express em http://localhost:8081 (ver as coleções no navegador)
#
# Uso:  npm run mongo:start   ou   bash scripts/start-mongo.sh

set -euo pipefail

REDE="petalerta-net"
MONGO="petalerta-mongo"
GUI="petalerta-mongo-express"
VOLUME="petalerta-mongo-data"
PORTA_MONGO="27017"
PORTA_GUI="8081"

# 1. O Docker está rodando?
if ! docker info >/dev/null 2>&1; then
  echo "[infra] ERRO: o Docker não está rodando. Abra o Docker e tente de novo."
  exit 1
fi

# 2. Rede interna
docker network create "$REDE" >/dev/null 2>&1 || true

# 3. MongoDB
if docker ps -a --format '{{.Names}}' | grep -qx "$MONGO"; then
  echo "[infra] iniciando container existente: $MONGO"
  docker start "$MONGO" >/dev/null
else
  echo "[infra] criando $MONGO (porta $PORTA_MONGO, volume $VOLUME)"
  docker run -d --name "$MONGO" --network "$REDE" \
    -p "127.0.0.1:${PORTA_MONGO}:27017" \
    -v "${VOLUME}:/data/db" \
    mongo:7.0 >/dev/null
fi

# Garante que o Mongo está na rede (containers antigos podem não estar).
docker network connect "$REDE" "$MONGO" 2>/dev/null || true

# 4. Espera o banco aceitar conexões (até 30 s)
echo -n "[infra] aguardando o MongoDB"
for _ in $(seq 1 30); do
  if docker exec "$MONGO" mongosh --quiet --eval 'db.runCommand({ ping: 1 }).ok' >/dev/null 2>&1; then
    echo " ... pronto"
    break
  fi
  echo -n "."
  sleep 1
done

# 5. Mongo Express (interface web, sem instalar nada no notebook)
docker rm -f "$GUI" >/dev/null 2>&1 || true

echo "[infra] subindo interface web do MongoDB (Mongo Express)"
docker run -d --name "$GUI" --network "$REDE" \
  -p "127.0.0.1:${PORTA_GUI}:8081" \
  -e ME_CONFIG_MONGODB_URL="mongodb://${MONGO}:27017" \
  -e ME_CONFIG_BASICAUTH="false" \
  mongo-express:1.0.2-20 >/dev/null

# 6. Resumo
echo ""
echo "[infra] MongoDB ......... mongodb://localhost:${PORTA_MONGO}"
echo "[infra] Interface web ... http://localhost:${PORTA_GUI}  (banco: petalerta)"
echo "[infra] Terminal do banco: npm run mongo:shell"
echo ""
echo "[infra] Banco novo: npm run db:init"
echo "[infra] Banco existente: npm start"
