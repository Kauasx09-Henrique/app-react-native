import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from './api';

const PREFIXO_FILA = '@NexoTempo:fila_offline:';
const PREFIXO_LOCAIS = '@NexoTempo:locais_cache:';

let sincronizandoAgora = false;

export function gerarClientId() {
  const aleatorio = Math.random().toString(36).slice(2, 10);
  return `nt-${Date.now()}-${aleatorio}`;
}

export function ehErroDeRede(error) {
  if (!error) return false;
  if (error.status && error.status >= 400 && error.status < 500) {
    return error.status === 408;
  }
  const msg = String(error.message || '').toLowerCase();
  return (
    error.name === 'TypeError' ||
    error.name === 'AbortError' ||
    msg.includes('network request failed') ||
    msg.includes('failed to fetch') ||
    msg.includes('network error') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('internet') ||
    msg.includes('aborted')
  );
}

export async function obterFilaOffline(usuarioId) {
  if (!usuarioId) return [];
  try {
    const bruto = await AsyncStorage.getItem(`${PREFIXO_FILA}${usuarioId}`);
    if (!bruto) return [];
    const lista = JSON.parse(bruto);
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

async function salvarFilaOffline(usuarioId, lista) {
  if (!usuarioId) return;
  await AsyncStorage.setItem(`${PREFIXO_FILA}${usuarioId}`, JSON.stringify(lista));
}

export async function enfileirarPontoOffline(usuarioId, payload) {
  const filaAtual = await obterFilaOffline(usuarioId);
  const item = {
    ...payload,
    client_id: payload.client_id || gerarClientId(),
    data_hora_dispositivo: payload.data_hora_dispositivo || new Date().toISOString(),
    origem_offline: true,
    pendente_offline: true,
    tentativas: 0,
    ultimo_erro: null,
  };

  const novaFila = [...filaAtual, item];
  await salvarFilaOffline(usuarioId, novaFila);
  return { item, fila: novaFila };
}

export async function salvarLocaisCache(usuarioId, locais) {
  if (!usuarioId || !Array.isArray(locais)) return;
  try {
    await AsyncStorage.setItem(`${PREFIXO_LOCAIS}${usuarioId}`, JSON.stringify(locais));
  } catch {}
}

export async function obterLocaisCache(usuarioId) {
  if (!usuarioId) return [];
  try {
    const bruto = await AsyncStorage.getItem(`${PREFIXO_LOCAIS}${usuarioId}`);
    if (!bruto) return [];
    const lista = JSON.parse(bruto);
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

export async function sincronizarFilaOffline(usuarioId) {
  if (!usuarioId || sincronizandoAgora) {
    const filaAtual = await obterFilaOffline(usuarioId);
    return { sincronizados: 0, restantes: filaAtual.length, emAndamento: sincronizandoAgora };
  }

  const fila = await obterFilaOffline(usuarioId);
  if (fila.length === 0) {
    return { sincronizados: 0, restantes: 0, emAndamento: false };
  }

  const token = await AsyncStorage.getItem('@NexoTempo:token');
  if (!token) {
    return { sincronizados: 0, restantes: fila.length, emAndamento: false };
  }

  sincronizandoAgora = true;
  let sincronizados = 0;
  const pendentesRestantes = [];
  let parouPorRede = false;

  try {
    for (let i = 0; i < fila.length; i += 1) {
      const item = fila[i];

      if (parouPorRede) {
        pendentesRestantes.push(item);
        continue;
      }

      try {
        await apiRequest('/ponto/registrar', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            tipo: item.tipo,
            latitude: item.latitude,
            longitude: item.longitude,
            precisao_metros: item.precisao_metros,
            local_id: item.local_id,
            justificativa: item.justificativa,
            client_id: item.client_id,
            data_hora_dispositivo: item.data_hora_dispositivo,
            origem_offline: true,
          }),
        });
        sincronizados += 1;
      } catch (error) {
        if (ehErroDeRede(error)) {
          parouPorRede = true;
          pendentesRestantes.push({
            ...item,
            tentativas: (item.tentativas || 0) + 1,
            ultimo_erro: 'Sem conexão com o servidor',
          });
        } else {
          pendentesRestantes.push({
            ...item,
            tentativas: (item.tentativas || 0) + 1,
            ultimo_erro: error.message || 'Erro de validação no servidor',
          });
        }
      }
    }

    await salvarFilaOffline(usuarioId, pendentesRestantes);
    return {
      sincronizados,
      restantes: pendentesRestantes.length,
      emAndamento: false,
    };
  } finally {
    sincronizandoAgora = false;
  }
}