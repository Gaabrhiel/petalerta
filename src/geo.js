function pontoValido(ponto) {
  if (
    !ponto ||
    ponto.type !== 'Point' ||
    !Array.isArray(ponto.coordinates) ||
    ponto.coordinates.length !== 2
  ) {
    return false;
  }

  const [lng, lat] = ponto.coordinates;

  return (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= -180 &&
    lng <= 180 &&
    lat >= -90 &&
    lat <= 90
  );
}

function aproximarLocalizacao(ponto) {
  if (!pontoValido(ponto)) {
    throw new Error('Localizacao GeoJSON invalida.');
  }

  return {
    type: 'Point',
    coordinates: ponto.coordinates.map(
      valor => Number(valor.toFixed(2))
    ),
  };
}

module.exports = {
  pontoValido,
  aproximarLocalizacao,
};
