#!/usr/bin/env bash
# scripts/start-mongo.sh
# Sobe (ou reinicia) o MongoDB em um contêiner Docker.
# Usado porque esta máquina não tem o plugin "docker compose".
#
# Uso:  bash scripts/start-mongo.sh

set -euo pipefail

NOME="petalerta-mongo"
PORTA="27017"

# 1. O Docker está rodando?
if ! docker info >/dev/null 2>&1; then
  echo "[mongo] ERRO: o Docker não está rodando. Abra o Docker e tente de novo."
  exit 1
fi

# 2. O contêiner já existe? Então só inicia.
if docker ps -a --format '{{.Names}}' | grep -qx "$NOME"; then
  echo "[mongo] contêiner '$NOME' já existe. Iniciando..."
  docker start "$NOME" >/dev/null
else
  echo "[mongo] criando contêiner '$NOME' na porta $PORTA..."
  docker run -d --name "$NOME" -p "${PORTA}:27017" mongo:7.0 >/dev/null
fi

# 3. Espera o mongod aceitar conexões (até 30 s).
echo -n "[mongo] aguardando o banco ficar pronto"
for i in $(seq 1 30); do
  if docker exec "$NOME" mongosh --quiet --eval 'db.runCommand({ ping: 1 }).ok' >/dev/null 2>&1; then
    echo " ... pronto!"
    echo "[mongo] MongoDB disponível em mongodb://localhost:${PORTA}"
    exit 0
  fi
  echo -n "."
  sleep 1
done

echo ""
echo "[mongo] ERRO: o banco não respondeu em 30 s. Veja os logs:"
echo "        docker logs $NOME"
exit 1
