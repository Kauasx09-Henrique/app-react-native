export function calcularDistanciaMetros(lat1, lon1, lat2, lon2) {
  const raioTerra = 6371000;
  const toRad = (valor) => (valor * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return raioTerra * c;
}

export function encontrarLocalMaisProximo(latitude, longitude, locais) {
  if (!locais || locais.length === 0) return null;

  let maisProximo = null;
  let menorDistancia = Infinity;

  for (const local of locais) {
    const distancia = calcularDistanciaMetros(
      latitude,
      longitude,
      Number(local.latitude),
      Number(local.longitude)
    );
    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      maisProximo = {
        ...local,
        distanciaMetros: Math.round(distancia),
        dentroDoRaio: distancia <= Number(local.raio_metros),
      };
    }
  }

  return maisProximo;
}