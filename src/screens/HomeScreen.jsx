import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    ActivityIndicator,
    Modal,
    TextInput,
    RefreshControl,
    Platform,
    Alert,
    Animated,
    Easing,
    KeyboardAvoidingView,
    AppState,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Toast from 'react-native-toast-message';
import {
    LogOut,
    MapPin,
    RefreshCw,
    Clock,
    CheckCircle2,
    AlertTriangle,
    ShieldCheck,
    Fingerprint,
    Navigation,
    X,
    Sparkles,
    WifiOff,
    CloudUpload,
} from 'lucide-react-native';
import { theme } from '../theme/theme';
import { NexoLogo } from '../components/NexoLogo';
import { GlassCard } from '../components/GlassCard';
import { apiRequest } from '../services/api';
import {
    gerarClientId,
    ehErroDeRede,
    obterFilaOffline,
    enfileirarPontoOffline,
    sincronizarFilaOffline,
    salvarLocaisCache,
    obterLocaisCache,
} from '../services/offlineQueue';

const TIPOS_PONTO = [
    { id: 'ENTRADA', label: 'Entrada' },
    { id: 'SAIDA_ALMOCO', label: 'Intervalo' },
    { id: 'RETORNO_ALMOCO', label: 'Retorno' },
    { id: 'SAIDA', label: 'Saída' },
];

function calcularDistanciaMetros(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = (v) => (v * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function sugerirProximoTipo(totalRegistros) {
    const ordem = ['ENTRADA', 'SAIDA_ALMOCO', 'RETORNO_ALMOCO', 'SAIDA'];
    if (!totalRegistros || totalRegistros <= 0) return 'ENTRADA';
    const indice = Math.min(totalRegistros, ordem.length - 1);
    return ordem[indice];
}

function ehMesmoDia(dataIso) {
    if (!dataIso) return true;
    const hoje = new Date();
    const dt = new Date(dataIso);
    return (
        dt.getFullYear() === hoje.getFullYear() &&
        dt.getMonth() === hoje.getMonth() &&
        dt.getDate() === hoje.getDate()
    );
}

export function HomeScreen({ usuario, onLogout }) {
    const usuarioId = usuario?.id;

    const [agora, setAgora] = useState(new Date());
    const [carregandoDados, setCarregandoDados] = useState(true);
    const [atualizando, setAtualizando] = useState(false);
    const [registrando, setRegistrando] = useState(false);

    const [estaOnline, setEstaOnline] = useState(true);
    const [sincronizandoFila, setSincronizandoFila] = useState(false);
    const [filaOffline, setFilaOffline] = useState([]);

    const [registrosHoje, setRegistrosHoje] = useState([]);
    const [locaisPermitidos, setLocaisPermitidos] = useState([]);
    const [tipoSelecionado, setTipoSelecionado] = useState('ENTRADA');

    const [gpsCarregando, setGpsCarregando] = useState(true);
    const [posicao, setPosicao] = useState(null);
    const [statusGeo, setStatusGeo] = useState({
        dentroRaio: false,
        localMaisProximo: null,
        distanciaMetros: null,
        erroGps: null,
    });

    const [modalJustificativa, setModalJustificativa] = useState(false);
    const [justificativa, setJustificativa] = useState('');

    const estavaOfflineRef = useRef(false);
    const orb1Anim = useRef(new Animated.Value(0)).current;
    const orb2Anim = useRef(new Animated.Value(0)).current;
    const fadeEntrada = useRef(new Animated.Value(0)).current;
    const pulseBtn = useRef(new Animated.Value(1)).current;
    const scaleBtn = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        const timer = setInterval(() => setAgora(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        Animated.timing(fadeEntrada, {
            toValue: 1,
            duration: 500,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();

        Animated.loop(
            Animated.sequence([
                Animated.timing(orb1Anim, {
                    toValue: 1,
                    duration: 5200,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(orb1Anim, {
                    toValue: 0,
                    duration: 5200,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        ).start();

        Animated.loop(
            Animated.sequence([
                Animated.timing(orb2Anim, {
                    toValue: 1,
                    duration: 6400,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(orb2Anim, {
                    toValue: 0,
                    duration: 6400,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        ).start();

        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseBtn, {
                    toValue: 1.06,
                    duration: 1800,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(pulseBtn, {
                    toValue: 1,
                    duration: 1800,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }, []);

    async function requisicaoAutenticada(endpoint, options = {}) {
        const token = await AsyncStorage.getItem('@NexoTempo:token');
        return apiRequest(endpoint, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
                ...(options.headers || {}),
            },
        });
    }

    const avaliarGeofencing = useCallback((coords, listaLocais) => {
        if (!coords) return;
        if (!listaLocais || listaLocais.length === 0) {
            setStatusGeo({
                dentroRaio: false,
                localMaisProximo: null,
                distanciaMetros: null,
                erroGps: null,
            });
            return;
        }

        let maisProximo = null;
        let menorDistancia = Infinity;

        listaLocais.forEach((loc) => {
            const dist = calcularDistanciaMetros(
                coords.latitude,
                coords.longitude,
                Number(loc.latitude),
                Number(loc.longitude)
            );
            if (dist < menorDistancia) {
                menorDistancia = dist;
                maisProximo = loc;
            }
        });

        const raioPermitido = Number(maisProximo?.raio_metros || 150);
        setStatusGeo({
            dentroRaio: menorDistancia <= raioPermitido,
            localMaisProximo: maisProximo,
            distanciaMetros: Math.round(menorDistancia),
            erroGps: null,
        });
    }, []);

    const atualizarGps = useCallback(
        async (listaLocaisParam) => {
            setGpsCarregando(true);
            try {
                const { status } = await Location.requestForegroundPermissionsAsync();
                if (status !== 'granted') {
                    setStatusGeo({
                        dentroRaio: false,
                        localMaisProximo: null,
                        distanciaMetros: null,
                        erroGps: 'Permissão de localização negada.',
                    });
                    return null;
                }

                const locAtual = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.High,
                });

                if (locAtual.mocked) {
                    setStatusGeo({
                        dentroRaio: false,
                        localMaisProximo: null,
                        distanciaMetros: null,
                        erroGps: 'Localização simulada (Mock GPS) detectada.',
                    });
                    Toast.show({
                        type: 'error',
                        text1: 'GPS bloqueado',
                        text2: 'Desative aplicativos de localização falsa para bater ponto.',
                    });
                    return null;
                }

                setPosicao(locAtual.coords);
                avaliarGeofencing(locAtual.coords, listaLocaisParam || locaisPermitidos);
                return locAtual.coords;
            } catch {
                setStatusGeo({
                    dentroRaio: false,
                    localMaisProximo: null,
                    distanciaMetros: null,
                    erroGps: 'Não foi possível capturar o sinal de GPS.',
                });
                return null;
            } finally {
                setGpsCarregando(false);
            }
        },
        [avaliarGeofencing, locaisPermitidos]
    );

    const executarSincronizacao = useCallback(
        async (mostrarFeedback = false) => {
            if (!usuarioId) return 0;

            const netState = await NetInfo.fetch();
            const online = Boolean(netState.isConnected && netState.isInternetReachable !== false);
            setEstaOnline(online);

            if (!online) {
                if (mostrarFeedback) {
                    Toast.show({
                        type: 'info',
                        text1: 'Sem conexão com a internet',
                        text2: 'Os registros continuam salvos e serão enviados assim que o sinal voltar.',
                    });
                }
                return 0;
            }

            const filaAtual = await obterFilaOffline(usuarioId);
            if (filaAtual.length === 0) {
                setFilaOffline([]);
                return 0;
            }

            setSincronizandoFila(true);
            try {
                const resultado = await sincronizarFilaOffline(usuarioId);
                const filaAtualizada = await obterFilaOffline(usuarioId);
                setFilaOffline(filaAtualizada);

                if (resultado.sincronizados > 0) {
                    Toast.show({
                        type: 'success',
                        text1: 'Fila offline sincronizada',
                        text2:
                            resultado.sincronizados === 1
                                ? '1 registro pendente foi enviado ao servidor.'
                                : `${resultado.sincronizados} registros pendentes foram enviados ao servidor.`,
                    });
                } else if (mostrarFeedback && resultado.restantes > 0) {
                    Toast.show({
                        type: 'info',
                        text1: 'Servidor indisponível',
                        text2: 'Mantivemos seus registros seguros na fila offline.',
                    });
                }

                return resultado.sincronizados;
            } finally {
                setSincronizandoFila(false);
            }
        },
        [usuarioId]
    );

    const carregarTudo = useCallback(
        async (silencioso = false) => {
            if (!silencioso) setCarregandoDados(true);

            const filaLocal = await obterFilaOffline(usuarioId);
            setFilaOffline(filaLocal);

            const locaisCache = await obterLocaisCache(usuarioId);
            let locaisCarregados = locaisCache;
            let pontosCarregados = [];

            const netState = await NetInfo.fetch();
            const online = Boolean(netState.isConnected && netState.isInternetReachable !== false);
            setEstaOnline(online);

            try {
                if (online) {
                    await executarSincronizacao(false);

                    try {
                        const respHoje = await requisicaoAutenticada('/ponto/hoje');
                        pontosCarregados =
                            respHoje.registros || respHoje.pontos || (Array.isArray(respHoje) ? respHoje : []);
                        if (Array.isArray(respHoje.locais) && respHoje.locais.length > 0) {
                            locaisCarregados = respHoje.locais;
                        }
                    } catch { }

                    if (locaisCarregados.length === 0) {
                        try {
                            const respLocais = await requisicaoAutenticada('/locais');
                            const lista = respLocais.locais || (Array.isArray(respLocais) ? respLocais : []);
                            if (lista.length > 0) {
                                locaisCarregados = lista;
                            }
                        } catch { }
                    }

                    if (locaisCarregados.length > 0) {
                        await salvarLocaisCache(usuarioId, locaisCarregados);
                    }
                }

                const filaFinal = await obterFilaOffline(usuarioId);
                setFilaOffline(filaFinal);
                setRegistrosHoje(pontosCarregados);
                setLocaisPermitidos(locaisCarregados);

                const pendentesHoje = filaFinal.filter((item) => ehMesmoDia(item.data_hora_dispositivo));
                setTipoSelecionado(sugerirProximoTipo(pontosCarregados.length + pendentesHoje.length));

                await atualizarGps(locaisCarregados);
            } finally {
                setCarregandoDados(false);
                setAtualizando(false);
            }
        },
        [atualizarGps, executarSincronizacao, usuarioId]
    );

    useEffect(() => {
        carregarTudo();
    }, []);

    useEffect(() => {
        const unsubscribeNet = NetInfo.addEventListener(async (state) => {
            const online = Boolean(state.isConnected && state.isInternetReachable !== false);
            setEstaOnline(online);

            if (!online) {
                estavaOfflineRef.current = true;
                return;
            }

            if (estavaOfflineRef.current) {
                estavaOfflineRef.current = false;
                const enviados = await executarSincronizacao(false);
                if (enviados > 0) {
                    await carregarTudo(true);
                }
            }
        });

        const subAppState = AppState.addEventListener('change', async (nextState) => {
            if (nextState === 'active') {
                const enviados = await executarSincronizacao(false);
                if (enviados > 0) {
                    await carregarTudo(true);
                }
            }
        });

        return () => {
            unsubscribeNet();
            subAppState.remove();
        };
    }, [carregarTudo, executarSincronizacao]);

    function confirmarLogout() {
        const mensagem =
            filaOffline.length > 0
                ? `Você possui ${filaOffline.length} ponto(s) offline pendente(s). Eles continuarão salvos neste aparelho até você entrar novamente.`
                : 'Deseja encerrar sua sessão no NexoTempo?';

        Alert.alert('Sair da conta', mensagem, [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Sair', style: 'destructive', onPress: onLogout },
        ]);
    }

    function animarBotaoPonto(valor) {
        Animated.spring(scaleBtn, {
            toValue: valor,
            useNativeDriver: true,
            speed: 32,
            bounciness: 6,
        }).start();
    }

    async function salvarNaFilaLocal(payload) {
        const { fila } = await enfileirarPontoOffline(usuarioId, payload);
        setFilaOffline(fila);
        setModalJustificativa(false);
        setJustificativa('');

        const pendentesHoje = fila.filter((item) => ehMesmoDia(item.data_hora_dispositivo));
        setTipoSelecionado(sugerirProximoTipo(registrosHoje.length + pendentesHoje.length));

        Toast.show({
            type: 'info',
            text1: 'Ponto salvo na fila offline',
            text2: 'Horário e GPS gravados. Sincronizaremos assim que a conexão voltar.',
            visibilityTime: 4500,
        });
    }

    async function enviarRegistroPonto(textoJustificativa = '') {
        if (!posicao) {
            Toast.show({
                type: 'info',
                text1: 'Aguardando GPS',
                text2: 'Atualize sua localização antes de registrar o ponto.',
            });
            return;
        }

        const payload = {
            client_id: gerarClientId(),
            data_hora_dispositivo: new Date().toISOString(),
            tipo: tipoSelecionado,
            latitude: posicao.latitude,
            longitude: posicao.longitude,
            precisao_metros: Math.round(posicao.accuracy || 0),
            local_id: statusGeo.localMaisProximo?.id || null,
            justificativa: textoJustificativa.trim() || null,
            fora_do_raio: locaisPermitidos.length > 0 && !statusGeo.dentroRaio,
            origem_offline: false,
        };

        setRegistrando(true);
        try {
            const netState = await NetInfo.fetch();
            const online = Boolean(netState.isConnected && netState.isInternetReachable !== false);
            setEstaOnline(online);

            if (!online) {
                await salvarNaFilaLocal(payload);
                return;
            }

            const resp = await requisicaoAutenticada('/ponto/registrar', {
                method: 'POST',
                body: JSON.stringify(payload),
            });

            setModalJustificativa(false);
            setJustificativa('');

            const nsrInfo = resp.registro?.nsr || resp.nsr;
            Toast.show({
                type: 'success',
                text1: 'Ponto registrado!',
                text2: nsrInfo
                    ? `Comprovante gravado com NSR #${nsrInfo}.`
                    : 'Marcação salva com validação criptográfica.',
            });

            await carregarTudo(true);
        } catch (error) {
            if (ehErroDeRede(error)) {
                setEstaOnline(false);
                await salvarNaFilaLocal(payload);
            } else {
                Toast.show({
                    type: 'error',
                    text1: 'Falha ao registrar ponto',
                    text2: error.message || 'Não foi possível concluir a marcação.',
                });
            }
        } finally {
            setRegistrando(false);
        }
    }

    function handleToqueRegistrar() {
        if (statusGeo.erroGps) {
            Toast.show({
                type: 'error',
                text1: 'GPS indisponível',
                text2: statusGeo.erroGps,
            });
            return;
        }

        if (!posicao) {
            atualizarGps(locaisPermitidos);
            Toast.show({
                type: 'info',
                text1: 'Buscando sinal GPS',
                text2: 'Aguarde a captura das coordenadas e tente novamente.',
            });
            return;
        }

        if (locaisPermitidos.length > 0 && !statusGeo.dentroRaio) {
            setModalJustificativa(true);
            return;
        }

        enviarRegistroPonto('');
    }

    function formatarHoraRegistro(reg) {
        const bruto =
            reg.data_hora_servidor ||
            reg.data_hora_dispositivo ||
            reg.data_hora ||
            reg.criado_em ||
            reg.created_at;
        if (!bruto) return '--:--';
        return new Date(bruto).toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
        });
    }

    function rotuloTipo(tipo) {
        const encontrado = TIPOS_PONTO.find((t) => t.id === tipo);
        return encontrado ? encontrado.label : tipo || 'Ponto';
    }

    const pendentesHoje = filaOffline.filter((item) => ehMesmoDia(item.data_hora_dispositivo));
    const listaExibicaoHoje = [...pendentesHoje.slice().reverse(), ...registrosHoje];

    const horaFormatada = agora.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });

    const dataFormatada = agora.toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
    });

    const primeiroNome = (usuario?.nome || 'Colaborador').split(' ')[0];

    const orb1TranslateY = orb1Anim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 28],
    });
    const orb2TranslateX = orb2Anim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -24],
    });

    return (
        <View style={styles.root}>
            <LinearGradient
                colors={['#07131D', '#0E2434', '#091B28', '#051018']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />

            <Animated.View
                pointerEvents="none"
                style={[styles.orbTeal, { transform: [{ translateY: orb1TranslateY }] }]}
            />
            <Animated.View
                pointerEvents="none"
                style={[styles.orbAmber, { transform: [{ translateX: orb2TranslateX }] }]}
            />
            <View pointerEvents="none" style={styles.orbCyan} />

            <Animated.View style={[styles.flex, { opacity: fadeEntrada }]}>
                <View style={styles.topBar}>
                    <NexoLogo negativa tamanho={30} />
                    <View style={styles.topRightRow}>
                        {!estaOnline ? (
                            <View style={styles.offlineBadgeTop}>
                                <WifiOff size={12} color="#FDE68A" />
                                <Text style={styles.offlineBadgeTopTexto}>Offline</Text>
                            </View>
                        ) : null}
                        <TouchableOpacity
                            onPress={confirmarLogout}
                            style={styles.glassPillBtn}
                            activeOpacity={0.8}
                        >
                            <LogOut size={14} color="#FFFFFF" />
                            <Text style={styles.glassPillTexto}>Sair</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={atualizando}
                            onRefresh={() => {
                                setAtualizando(true);
                                carregarTudo(true);
                            }}
                            tintColor="#FFFFFF"
                        />
                    }
                >
                    <View style={styles.saudacaoArea}>
                        <View style={styles.badgeGlass}>
                            <Sparkles size={11} color="#F4B942" />
                            <Text style={styles.badgeGlassTexto}>REP-P · PORTARIA 671</Text>
                        </View>
                        <Text style={styles.saudacaoTitulo}>Olá, {primeiroNome}</Text>
                        <Text style={styles.saudacaoSub}>
                            {usuario?.cargo || 'Colaborador'} · {dataFormatada}
                        </Text>
                    </View>

                    {(!estaOnline || filaOffline.length > 0) && (
                        <GlassCard
                            intensity={42}
                            borderRadius={22}
                            style={styles.syncBannerCard}
                            contentStyle={styles.syncBannerContent}
                        >
                            <View style={styles.syncIconBox}>
                                {!estaOnline ? (
                                    <WifiOff size={18} color="#FDE68A" />
                                ) : (
                                    <CloudUpload size={18} color="#7DD3FC" />
                                )}
                            </View>
                            <View style={styles.flex}>
                                <Text style={styles.syncTitulo}>
                                    {!estaOnline
                                        ? 'Modo Offline Ativo'
                                        : `${filaOffline.length} ${filaOffline.length === 1 ? 'registro pendente' : 'registros pendentes'
                                        }`}
                                </Text>
                                <Text style={styles.syncSub}>
                                    {!estaOnline
                                        ? filaOffline.length > 0
                                            ? `${filaOffline.length} marcação(ões) aguardando sinal para envio automático.`
                                            : 'Você pode bater ponto normalmente. Enviaremos quando a rede voltar.'
                                        : 'Conexão restabelecida. Toque para sincronizar agora.'}
                                </Text>
                            </View>
                            {filaOffline.length > 0 ? (
                                <TouchableOpacity
                                    style={styles.syncActionBtn}
                                    onPress={async () => {
                                        const enviados = await executarSincronizacao(true);
                                        if (enviados > 0) {
                                            await carregarTudo(true);
                                        }
                                    }}
                                    disabled={sincronizandoFila}
                                    activeOpacity={0.8}
                                >
                                    {sincronizandoFila ? (
                                        <ActivityIndicator size="small" color="#132A3A" />
                                    ) : (
                                        <Text style={styles.syncActionTexto}>Enviar</Text>
                                    )}
                                </TouchableOpacity>
                            ) : null}
                        </GlassCard>
                    )}

                    <GlassCard intensity={44} borderRadius={28} style={styles.clockCard}>
                        <View style={styles.clockTopRow}>
                            <View style={[styles.livePill, !estaOnline && styles.livePillOffline]}>
                                <View style={[styles.liveDot, !estaOnline && styles.liveDotOffline]} />
                                <Text style={[styles.liveTexto, !estaOnline && styles.liveTextoOffline]}>
                                    {estaOnline ? 'HORÁRIO OFICIAL' : 'HORÁRIO LOCAL (OFFLINE)'}
                                </Text>
                            </View>
                            <ShieldCheck size={16} color="#5EEAD4" />
                        </View>

                        <Text style={styles.relogioTexto}>{horaFormatada}</Text>

                        <View style={styles.tiposRow}>
                            {TIPOS_PONTO.map((item) => {
                                const ativo = tipoSelecionado === item.id;
                                return (
                                    <TouchableOpacity
                                        key={item.id}
                                        style={[styles.tipoChip, ativo && styles.tipoChipAtivo]}
                                        onPress={() => setTipoSelecionado(item.id)}
                                        activeOpacity={0.85}
                                    >
                                        <Text style={[styles.tipoChipTexto, ativo && styles.tipoChipTextoAtivo]}>
                                            {item.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <View style={styles.pontoBtnContainer}>
                            <Animated.View
                                style={[
                                    styles.pontoHalo,
                                    {
                                        transform: [{ scale: pulseBtn }],
                                        borderColor: statusGeo.dentroRaio
                                            ? 'rgba(94, 234, 212, 0.35)'
                                            : 'rgba(244, 185, 66, 0.35)',
                                    },
                                ]}
                            />
                            <Animated.View style={[styles.pontoBtnWrap, { transform: [{ scale: scaleBtn }] }]}>
                                <TouchableOpacity
                                    onPress={handleToqueRegistrar}
                                    onPressIn={() => animarBotaoPonto(0.96)}
                                    onPressOut={() => animarBotaoPonto(1)}
                                    disabled={registrando}
                                    activeOpacity={0.9}
                                >
                                    <LinearGradient
                                        colors={
                                            statusGeo.dentroRaio || locaisPermitidos.length === 0
                                                ? ['#0EA5A4', '#087F8C']
                                                : ['#F4B942', '#D99B26']
                                        }
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={styles.pontoBtn}
                                    >
                                        {registrando ? (
                                            <ActivityIndicator
                                                size="small"
                                                color={
                                                    statusGeo.dentroRaio || locaisPermitidos.length === 0
                                                        ? '#FFFFFF'
                                                        : '#132A3A'
                                                }
                                            />
                                        ) : (
                                            <>
                                                <Fingerprint
                                                    size={22}
                                                    color={
                                                        statusGeo.dentroRaio || locaisPermitidos.length === 0
                                                            ? '#FFFFFF'
                                                            : '#132A3A'
                                                    }
                                                />
                                                <Text
                                                    style={[
                                                        styles.pontoBtnTexto,
                                                        !(statusGeo.dentroRaio || locaisPermitidos.length === 0) && {
                                                            color: '#132A3A',
                                                        },
                                                    ]}
                                                >
                                                    REGISTRAR {rotuloTipo(tipoSelecionado).toUpperCase()}
                                                </Text>
                                            </>
                                        )}
                                    </LinearGradient>
                                </TouchableOpacity>
                            </Animated.View>
                        </View>
                    </GlassCard>

                    <GlassCard intensity={40} borderRadius={24} style={styles.geoCard}>
                        <View style={styles.geoHeader}>
                            <View
                                style={[
                                    styles.geoIconBox,
                                    statusGeo.erroGps
                                        ? styles.geoIconErro
                                        : statusGeo.dentroRaio
                                            ? styles.geoIconOk
                                            : styles.geoIconWarn,
                                ]}
                            >
                                {statusGeo.erroGps ? (
                                    <AlertTriangle size={18} color="#FCA5A5" />
                                ) : statusGeo.dentroRaio ? (
                                    <CheckCircle2 size={18} color="#6EE7B7" />
                                ) : (
                                    <MapPin size={18} color="#FDE68A" />
                                )}
                            </View>

                            <View style={styles.flex}>
                                <Text style={styles.geoTitulo}>
                                    {gpsCarregando
                                        ? 'Validando localização GPS...'
                                        : statusGeo.erroGps
                                            ? 'Atenção ao GPS'
                                            : statusGeo.dentroRaio
                                                ? 'Dentro do perímetro permitido'
                                                : locaisPermitidos.length > 0
                                                    ? 'Fora da área permitida'
                                                    : 'Localização capturada'}
                                </Text>
                                <Text style={styles.geoSub}>
                                    {gpsCarregando
                                        ? 'Aguarde a leitura dos satélites'
                                        : statusGeo.erroGps
                                            ? statusGeo.erroGps
                                            : statusGeo.localMaisProximo
                                                ? `${statusGeo.localMaisProximo.nome} · ${statusGeo.distanciaMetros}m de distância`
                                                : posicao
                                                    ? `Lat ${posicao.latitude.toFixed(5)} · Lng ${posicao.longitude.toFixed(5)}`
                                                    : 'Sem coordenadas disponíveis'}
                                </Text>
                            </View>

                            <TouchableOpacity
                                style={styles.refreshGlassBtn}
                                onPress={() => atualizarGps(locaisPermitidos)}
                                disabled={gpsCarregando}
                                activeOpacity={0.8}
                            >
                                {gpsCarregando ? (
                                    <ActivityIndicator size="small" color="#7DD3FC" />
                                ) : (
                                    <RefreshCw size={16} color="#7DD3FC" />
                                )}
                            </TouchableOpacity>
                        </View>

                        {posicao ? (
                            <View style={styles.geoMetaRow}>
                                <View style={styles.geoMetaPill}>
                                    <Navigation size={11} color="#7DD3FC" />
                                    <Text style={styles.geoMetaTexto}>
                                        Precisão ~{Math.round(posicao.accuracy || 0)}m
                                    </Text>
                                </View>
                                {statusGeo.localMaisProximo ? (
                                    <View style={styles.geoMetaPill}>
                                        <MapPin size={11} color="#5EEAD4" />
                                        <Text style={styles.geoMetaTexto}>
                                            Raio {statusGeo.localMaisProximo.raio_metros}m
                                        </Text>
                                    </View>
                                ) : null}
                            </View>
                        ) : null}
                    </GlassCard>

                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Registros de hoje</Text>
                        <Text style={styles.sectionCount}>
                            {listaExibicaoHoje.length}{' '}
                            {listaExibicaoHoje.length === 1 ? 'marcação' : 'marcações'}
                        </Text>
                    </View>

                    {carregandoDados ? (
                        <GlassCard borderRadius={22} contentStyle={styles.emptyContent}>
                            <ActivityIndicator color="#5EEAD4" />
                            <Text style={styles.emptyTexto}>Carregando marcações do dia...</Text>
                        </GlassCard>
                    ) : listaExibicaoHoje.length === 0 ? (
                        <GlassCard borderRadius={22} contentStyle={styles.emptyContent}>
                            <Clock size={26} color="rgba(255, 255, 255, 0.5)" />
                            <Text style={styles.emptyTexto}>
                                Nenhuma marcação registrada hoje. Toque no botão acima para iniciar sua jornada.
                            </Text>
                        </GlassCard>
                    ) : (
                        listaExibicaoHoje.map((reg, index) => {
                            const pendente = Boolean(reg.pendente_offline);
                            const fora = reg.fora_do_raio === true || reg.dentro_raio === false;
                            const hashBruto = reg.hash_sha256 || reg.hash_registro || reg.hash;
                            return (
                                <GlassCard
                                    key={reg.client_id || reg.id || index}
                                    borderRadius={22}
                                    style={styles.regCard}
                                    contentStyle={styles.regCardContent}
                                >
                                    <View style={styles.regRow}>
                                        <View
                                            style={[
                                                styles.regHoraBadge,
                                                pendente && styles.regHoraBadgeOffline,
                                            ]}
                                        >
                                            <Text style={styles.regHoraTexto}>{formatarHoraRegistro(reg)}</Text>
                                        </View>
                                        <View style={styles.flex}>
                                            <Text style={styles.regTipoTexto}>{rotuloTipo(reg.tipo)}</Text>
                                            <Text style={styles.regMetaTexto}>
                                                {pendente
                                                    ? 'Aguardando sincronização'
                                                    : reg.nsr
                                                        ? `NSR #${reg.nsr}${hashBruto ? ` · ${hashBruto.slice(0, 10)}...` : ''}`
                                                        : 'Sincronizado'}
                                            </Text>
                                        </View>
                                        {pendente ? (
                                            <View style={[styles.statusPill, styles.pillOffline]}>
                                                <CloudUpload size={11} color="#7DD3FC" />
                                                <Text style={[styles.statusPillTexto, styles.pillTextoOffline]}>
                                                    Offline
                                                </Text>
                                            </View>
                                        ) : (
                                            <View
                                                style={[styles.statusPill, fora ? styles.pillWarn : styles.pillOk]}
                                            >
                                                {fora ? (
                                                    <AlertTriangle size={11} color="#FDE68A" />
                                                ) : (
                                                    <CheckCircle2 size={11} color="#6EE7B7" />
                                                )}
                                                <Text
                                                    style={[
                                                        styles.statusPillTexto,
                                                        fora ? styles.pillTextoWarn : styles.pillTextoOk,
                                                    ]}
                                                >
                                                    {fora ? 'Fora' : 'GPS OK'}
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                </GlassCard>
                            );
                        })
                    )}

                    <TouchableOpacity
                        style={styles.logoutFullGlass}
                        onPress={confirmarLogout}
                        activeOpacity={0.82}
                    >
                        <LogOut size={17} color="#FCA5A5" />
                        <Text style={styles.logoutFullTexto}>Sair da conta</Text>
                    </TouchableOpacity>
                </ScrollView>
            </Animated.View>

            <Modal visible={modalJustificativa} transparent animationType="slide">
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={styles.modalOverlay}
                >
                    <BlurView intensity={68} tint="dark" style={styles.modalGlass}>
                        <View style={styles.sheetHandle} />
                        <View style={styles.modalHeader}>
                            <View style={styles.modalTitleRow}>
                                <View style={styles.modalWarnBadge}>
                                    <AlertTriangle size={18} color="#FDE68A" />
                                </View>
                                <View>
                                    <Text style={styles.modalTitle}>Fora do raio permitido</Text>
                                    <Text style={styles.modalSub}>
                                        Distância atual: {statusGeo.distanciaMetros || 0}m do local autorizado
                                    </Text>
                                </View>
                            </View>
                            <TouchableOpacity
                                style={styles.modalCloseBtn}
                                onPress={() => setModalJustificativa(false)}
                            >
                                <X size={18} color="#FFFFFF" />
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.glassLabel}>Justificativa para auditoria</Text>
                        <TextInput
                            style={styles.glassTextArea}
                            placeholder="Ex.: Trabalho externo, visita a cliente ou home office..."
                            placeholderTextColor="rgba(255, 255, 255, 0.4)"
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                            value={justificativa}
                            onChangeText={setJustificativa}
                        />

                        <TouchableOpacity
                            onPress={() => {
                                if (!justificativa.trim()) {
                                    Toast.show({
                                        type: 'info',
                                        text1: 'Informe a justificativa',
                                        text2: 'Descreva o motivo do registro fora do perímetro.',
                                    });
                                    return;
                                }
                                enviarRegistroPonto(justificativa);
                            }}
                            disabled={registrando}
                            activeOpacity={0.85}
                            style={styles.modalConfirmWrap}
                        >
                            <LinearGradient
                                colors={['#F4B942', '#D99B26']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.modalConfirmBtn}
                            >
                                {registrando ? (
                                    <ActivityIndicator color="#132A3A" />
                                ) : (
                                    <Text style={styles.modalConfirmTexto}>CONFIRMAR COM JUSTIFICATIVA</Text>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>
                    </BlurView>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#07131D',
    },
    flex: {
        flex: 1,
    },
    orbTeal: {
        position: 'absolute',
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: 'rgba(8, 127, 140, 0.42)',
        top: -70,
        right: -85,
    },
    orbAmber: {
        position: 'absolute',
        width: 240,
        height: 240,
        borderRadius: 120,
        backgroundColor: 'rgba(244, 185, 66, 0.22)',
        top: 250,
        left: -95,
    },
    orbCyan: {
        position: 'absolute',
        width: 260,
        height: 260,
        borderRadius: 130,
        backgroundColor: 'rgba(56, 189, 248, 0.16)',
        bottom: -60,
        right: -60,
    },
    topBar: {
        paddingTop: Platform.OS === 'ios' ? 58 : 42,
        paddingHorizontal: 20,
        paddingBottom: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    topRightRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    offlineBadgeTop: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingVertical: 7,
        paddingHorizontal: 11,
        borderRadius: 999,
        backgroundColor: 'rgba(244, 185, 66, 0.2)',
        borderWidth: 1,
        borderColor: 'rgba(253, 230, 138, 0.4)',
    },
    offlineBadgeTopTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 11,
        color: '#FDE68A',
    },
    glassPillBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 999,
        backgroundColor: 'rgba(255, 255, 255, 0.12)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.22)',
    },
    glassPillTexto: {
        fontFamily: theme.fonts.semiBold,
        fontSize: 12,
        color: '#FFFFFF',
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 42,
    },
    saudacaoArea: {
        marginBottom: 18,
    },
    badgeGlass: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        alignSelf: 'flex-start',
        backgroundColor: 'rgba(244, 185, 66, 0.16)',
        borderWidth: 1,
        borderColor: 'rgba(244, 185, 66, 0.35)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        marginBottom: 10,
    },
    badgeGlassTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 10,
        color: '#FDE68A',
        letterSpacing: 0.8,
    },
    saudacaoTitulo: {
        fontFamily: theme.fonts.bold,
        fontSize: 26,
        color: '#FFFFFF',
    },
    saudacaoSub: {
        fontFamily: theme.fonts.regular,
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.68)',
        marginTop: 4,
        textTransform: 'capitalize',
    },
    syncBannerCard: {
        marginBottom: 16,
        borderColor: 'rgba(244, 185, 66, 0.35)',
    },
    syncBannerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
    },
    syncIconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: 'rgba(244, 185, 66, 0.18)',
        borderWidth: 1,
        borderColor: 'rgba(253, 230, 138, 0.32)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    syncTitulo: {
        fontFamily: theme.fonts.bold,
        fontSize: 13,
        color: '#FFFFFF',
    },
    syncSub: {
        fontFamily: theme.fonts.regular,
        fontSize: 11.5,
        color: 'rgba(255, 255, 255, 0.72)',
        marginTop: 2,
        lineHeight: 16,
    },
    syncActionBtn: {
        paddingHorizontal: 13,
        paddingVertical: 9,
        borderRadius: 12,
        backgroundColor: '#F4B942',
    },
    syncActionTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 12,
        color: '#132A3A',
    },
    clockCard: {
        marginBottom: 16,
    },
    clockTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    livePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(16, 185, 129, 0.16)',
        borderWidth: 1,
        borderColor: 'rgba(110, 231, 183, 0.3)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
    },
    livePillOffline: {
        backgroundColor: 'rgba(244, 185, 66, 0.18)',
        borderColor: 'rgba(253, 230, 138, 0.35)',
    },
    liveDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: '#34D399',
    },
    liveDotOffline: {
        backgroundColor: '#F4B942',
    },
    liveTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 10,
        color: '#6EE7B7',
        letterSpacing: 0.8,
    },
    liveTextoOffline: {
        color: '#FDE68A',
    },
    relogioTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 44,
        color: '#FFFFFF',
        textAlign: 'center',
        letterSpacing: 1.5,
        fontVariant: ['tabular-nums'],
        marginVertical: 10,
    },
    tiposRow: {
        flexDirection: 'row',
        gap: 6,
        marginTop: 6,
        marginBottom: 18,
    },
    tipoChip: {
        flex: 1,
        paddingVertical: 9,
        borderRadius: 999,
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.14)',
    },
    tipoChipAtivo: {
        backgroundColor: 'rgba(255, 255, 255, 0.22)',
        borderColor: 'rgba(255, 255, 255, 0.42)',
    },
    tipoChipTexto: {
        fontFamily: theme.fonts.semiBold,
        fontSize: 11,
        color: 'rgba(255, 255, 255, 0.65)',
    },
    tipoChipTextoAtivo: {
        color: '#FFFFFF',
    },
    pontoBtnContainer: {
        position: 'relative',
        justifyContent: 'center',
    },
    pontoHalo: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 18,
        borderWidth: 1.5,
    },
    pontoBtnWrap: {
        borderRadius: 18,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    pontoBtn: {
        height: 58,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
    },
    pontoBtnTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 15,
        color: '#FFFFFF',
        letterSpacing: 0.7,
    },
    geoCard: {
        marginBottom: 22,
    },
    geoHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    geoIconBox: {
        width: 42,
        height: 42,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
    },
    geoIconOk: {
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
        borderColor: 'rgba(110, 231, 183, 0.35)',
    },
    geoIconWarn: {
        backgroundColor: 'rgba(244, 185, 66, 0.2)',
        borderColor: 'rgba(253, 230, 138, 0.35)',
    },
    geoIconErro: {
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
        borderColor: 'rgba(252, 165, 165, 0.35)',
    },
    geoTitulo: {
        fontFamily: theme.fonts.bold,
        fontSize: 14,
        color: '#FFFFFF',
    },
    geoSub: {
        fontFamily: theme.fonts.regular,
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.68)',
        marginTop: 2,
    },
    refreshGlassBtn: {
        width: 38,
        height: 38,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    geoMetaRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 14,
    },
    geoMetaPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.14)',
    },
    geoMetaTexto: {
        fontFamily: theme.fonts.medium,
        fontSize: 11,
        color: 'rgba(255, 255, 255, 0.82)',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        fontFamily: theme.fonts.bold,
        fontSize: 16,
        color: '#FFFFFF',
    },
    sectionCount: {
        fontFamily: theme.fonts.medium,
        fontSize: 12,
        color: '#7DD3FC',
    },
    emptyContent: {
        alignItems: 'center',
        paddingVertical: 26,
        gap: 10,
    },
    emptyTexto: {
        fontFamily: theme.fonts.regular,
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.65)',
        textAlign: 'center',
        lineHeight: 19,
    },
    regCard: {
        marginBottom: 10,
    },
    regCardContent: {
        padding: 14,
    },
    regRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    regHoraBadge: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: 'rgba(14, 165, 164, 0.24)',
        borderWidth: 1,
        borderColor: 'rgba(94, 234, 212, 0.35)',
    },
    regHoraBadgeOffline: {
        backgroundColor: 'rgba(56, 189, 248, 0.2)',
        borderColor: 'rgba(125, 211, 252, 0.4)',
    },
    regHoraTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 15,
        color: '#FFFFFF',
        fontVariant: ['tabular-nums'],
    },
    regTipoTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 14,
        color: '#FFFFFF',
    },
    regMetaTexto: {
        fontFamily: theme.fonts.regular,
        fontSize: 11,
        color: 'rgba(255, 255, 255, 0.6)',
        marginTop: 2,
    },
    statusPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 9,
        paddingVertical: 5,
        borderRadius: 999,
        borderWidth: 1,
    },
    pillOk: {
        backgroundColor: 'rgba(16, 185, 129, 0.18)',
        borderColor: 'rgba(110, 231, 183, 0.35)',
    },
    pillWarn: {
        backgroundColor: 'rgba(244, 185, 66, 0.2)',
        borderColor: 'rgba(253, 230, 138, 0.35)',
    },
    pillOffline: {
        backgroundColor: 'rgba(56, 189, 248, 0.18)',
        borderColor: 'rgba(125, 211, 252, 0.4)',
    },
    statusPillTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 10,
    },
    pillTextoOk: {
        color: '#6EE7B7',
    },
    pillTextoWarn: {
        color: '#FDE68A',
    },
    pillTextoOffline: {
        color: '#7DD3FC',
    },
    logoutFullGlass: {
        marginTop: 22,
        height: 52,
        borderRadius: 18,
        backgroundColor: 'rgba(239, 68, 68, 0.14)',
        borderWidth: 1,
        borderColor: 'rgba(252, 165, 165, 0.32)',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
    },
    logoutFullTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 14,
        color: '#FCA5A5',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(4, 10, 16, 0.72)',
        justifyContent: 'flex-end',
    },
    modalGlass: {
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        padding: 22,
        paddingBottom: Platform.OS === 'ios' ? 36 : 24,
        overflow: 'hidden',
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.24)',
        backgroundColor: 'rgba(12, 28, 40, 0.82)',
    },
    sheetHandle: {
        width: 42,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        alignSelf: 'center',
        marginBottom: 16,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 18,
    },
    modalTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flex: 1,
    },
    modalWarnBadge: {
        width: 40,
        height: 40,
        borderRadius: 14,
        backgroundColor: 'rgba(244, 185, 66, 0.2)',
        borderWidth: 1,
        borderColor: 'rgba(253, 230, 138, 0.35)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalTitle: {
        fontFamily: theme.fonts.bold,
        fontSize: 17,
        color: '#FFFFFF',
    },
    modalSub: {
        fontFamily: theme.fonts.regular,
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.65)',
        marginTop: 2,
    },
    modalCloseBtn: {
        width: 34,
        height: 34,
        borderRadius: 999,
        backgroundColor: 'rgba(255, 255, 255, 0.12)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    glassLabel: {
        fontFamily: theme.fonts.semiBold,
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.78)',
        marginBottom: 8,
    },
    glassTextArea: {
        minHeight: 96,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: 16,
        padding: 14,
        marginBottom: 18,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        fontFamily: theme.fonts.regular,
        fontSize: 15,
        color: '#FFFFFF',
    },
    modalConfirmWrap: {
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.28)',
    },
    modalConfirmBtn: {
        height: 52,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalConfirmTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 14,
        color: '#132A3A',
        letterSpacing: 0.6,
    },
});