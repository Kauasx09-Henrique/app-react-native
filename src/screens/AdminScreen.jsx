import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    RefreshControl,
    ActivityIndicator,
    Modal,
    TextInput,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Animated,
    Easing,
    Linking,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Toast from 'react-native-toast-message';
import {
    Users,
    MapPin,
    Clock,
    AlertTriangle,
    LogOut,
    UserPlus,
    Plus,
    Building2,
    X,
    Navigation,
    Power,
    CheckCircle2,
    Fingerprint,
    FileText,
    Download,
    Calendar,
    Sparkles,
} from 'lucide-react-native';
import { theme } from '../theme/theme';
import { NexoLogo } from '../components/NexoLogo';
import { GlassCard } from '../components/GlassCard';
import { apiRequest, API_URL } from '../services/api';

function formatarDataIso(date) {
    const ano = date.getFullYear();
    const mes = String(date.getMonth() + 1).padStart(2, '0');
    const dia = String(date.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
}

export function AdminScreen({ usuario, onLogout, onIrParaPonto }) {
    const [abaAtiva, setAbaAtiva] = useState('resumo');
    const [carregando, setCarregando] = useState(true);
    const [atualizando, setAtualizando] = useState(false);

    const [empresa, setEmpresa] = useState(null);
    const [resumo, setResumo] = useState({
        total_colaboradores: 0,
        total_locais: 0,
        pontos_hoje: 0,
        alertas_fora_raio: 0,
    });
    const [funcionarios, setFuncionarios] = useState([]);
    const [locais, setLocais] = useState([]);
    const [registros, setRegistros] = useState([]);

    const [modalFunc, setModalFunc] = useState(false);
    const [salvandoFunc, setSalvandoFunc] = useState(false);
    const [novoNome, setNovoNome] = useState('');
    const [novoCpf, setNovoCpf] = useState('');
    const [novoEmail, setNovoEmail] = useState('');
    const [novoCargo, setNovoCargo] = useState('');
    const [novaSenha, setNovaSenha] = useState('');
    const [novoPerfil, setNovoPerfil] = useState('COLABORADOR');

    const [modalLocal, setModalLocal] = useState(false);
    const [salvandoLocal, setSalvandoLocal] = useState(false);
    const [capturandoGps, setCapturandoGps] = useState(false);
    const [localNome, setLocalNome] = useState('');
    const [localEndereco, setLocalEndereco] = useState('');
    const [localLat, setLocalLat] = useState('');
    const [localLng, setLocalLng] = useState('');
    const [localRaio, setLocalRaio] = useState('150');

    const hoje = new Date();
    const inicioMesAtual = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const [funcPdfId, setFuncPdfId] = useState(null);
    const [dataInicioPdf, setDataInicioPdf] = useState(formatarDataIso(inicioMesAtual));
    const [dataFimPdf, setDataFimPdf] = useState(formatarDataIso(hoje));
    const [gerandoPdf, setGerandoPdf] = useState(false);

    const orb1Anim = useRef(new Animated.Value(0)).current;
    const orb2Anim = useRef(new Animated.Value(0)).current;
    const fadeEntrada = useRef(new Animated.Value(0)).current;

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

    const carregarPainel = useCallback(async (silencioso = false) => {
        if (!silencioso) setCarregando(true);
        try {
            const data = await requisicaoAutenticada('/admin/dashboard');
            setEmpresa(data.empresa);
            setResumo(data.resumo);
            const listaFuncs = data.funcionarios || [];
            setFuncionarios(listaFuncs);
            setLocais(data.locais || []);
            setRegistros(data.registros || []);
            if (listaFuncs.length > 0) {
                setFuncPdfId((atual) => atual || listaFuncs[0].id);
            }
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Erro ao carregar painel',
                text2: error.message || 'Verifique a conexão com o servidor.',
            });
        } finally {
            setCarregando(false);
            setAtualizando(false);
        }
    }, []);

    useEffect(() => {
        carregarPainel();
    }, [carregarPainel]);

    function confirmarLogout() {
        Alert.alert('Sair da conta', 'Deseja encerrar sua sessão administrativa?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Sair', style: 'destructive', onPress: onLogout },
        ]);
    }

    function aplicarPeriodoRapido(tipo) {
        const agora = new Date();
        if (tipo === 'mes_atual') {
            setDataInicioPdf(formatarDataIso(new Date(agora.getFullYear(), agora.getMonth(), 1)));
            setDataFimPdf(formatarDataIso(agora));
        } else if (tipo === 'mes_anterior') {
            const inicioAnt = new Date(agora.getFullYear(), agora.getMonth() - 1, 1);
            const fimAnt = new Date(agora.getFullYear(), agora.getMonth(), 0);
            setDataInicioPdf(formatarDataIso(inicioAnt));
            setDataFimPdf(formatarDataIso(fimAnt));
        } else if (tipo === '7_dias') {
            const seteDias = new Date();
            seteDias.setDate(agora.getDate() - 7);
            setDataInicioPdf(formatarDataIso(seteDias));
            setDataFimPdf(formatarDataIso(agora));
        }
    }

    async function handleExportarPdf(idAlvo = funcPdfId) {
        if (!idAlvo) {
            Toast.show({
                type: 'info',
                text1: 'Selecione um colaborador',
                text2: 'Escolha quem terá o espelho de ponto exportado.',
            });
            return;
        }

        setGerandoPdf(true);
        try {
            const token = await AsyncStorage.getItem('@NexoTempo:token');
            const params = new URLSearchParams({
                funcionario_id: String(idAlvo),
                data_inicio: dataInicioPdf.trim(),
                data_fim: dataFimPdf.trim(),
                token: token || '',
            });
            const url = `${API_URL}/admin/espelho-pdf?${params.toString()}`;
            await Linking.openURL(url);

            Toast.show({
                type: 'success',
                text1: 'Espelho PDF gerado',
                text2: 'Abrindo documento oficial da Portaria 671.',
            });
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Erro ao abrir PDF',
                text2: 'Não foi possível abrir o espelho no navegador.',
            });
        } finally {
            setGerandoPdf(false);
        }
    }

    async function handleCadastrarFuncionario() {
        if (!novoNome.trim() || !novoCpf.trim() || !novoEmail.trim() || novaSenha.length < 6) {
            Toast.show({
                type: 'info',
                text1: 'Dados incompletos',
                text2: 'Preencha nome, CPF, e-mail e senha (mín. 6 caracteres).',
            });
            return;
        }

        setSalvandoFunc(true);
        try {
            await requisicaoAutenticada('/admin/funcionarios', {
                method: 'POST',
                body: JSON.stringify({
                    nome: novoNome.trim(),
                    cpf: novoCpf.trim(),
                    email: novoEmail.trim().toLowerCase(),
                    cargo: novoCargo.trim() || 'Colaborador',
                    senha: novaSenha,
                    perfil: novoPerfil,
                }),
            });

            setModalFunc(false);
            setNovoNome('');
            setNovoCpf('');
            setNovoEmail('');
            setNovoCargo('');
            setNovaSenha('');
            setNovoPerfil('COLABORADOR');

            Toast.show({
                type: 'success',
                text1: 'Colaborador cadastrado',
                text2: 'Acesso liberado e vinculado aos locais da empresa.',
            });

            carregarPainel(true);
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Erro ao cadastrar',
                text2: error.message || 'Não foi possível salvar o colaborador.',
            });
        } finally {
            setSalvandoFunc(false);
        }
    }

    async function handleAlternarStatus(func) {
        try {
            await requisicaoAutenticada(`/admin/funcionarios/${func.id}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ ativo: !func.ativo }),
            });

            Toast.show({
                type: 'success',
                text1: func.ativo ? 'Colaborador desativado' : 'Colaborador reativado',
                text2: func.nome,
            });

            carregarPainel(true);
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Falha ao atualizar',
                text2: error.message || 'Tente novamente.',
            });
        }
    }

    async function handleCapturarGps() {
        setCapturandoGps(true);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Toast.show({
                    type: 'error',
                    text1: 'GPS sem permissão',
                    text2: 'Autorize o acesso à localização nas configurações.',
                });
                return;
            }

            const pos = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.High,
            });

            setLocalLat(pos.coords.latitude.toFixed(6));
            setLocalLng(pos.coords.longitude.toFixed(6));

            Toast.show({
                type: 'success',
                text1: 'Coordenadas capturadas',
                text2: `Precisão aproximada de ${Math.round(pos.coords.accuracy || 0)}m.`,
            });
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Erro no GPS',
                text2: 'Não foi possível obter a localização atual.',
            });
        } finally {
            setCapturandoGps(false);
        }
    }

    async function handleCadastrarLocal() {
        const latNum = parseFloat(localLat.replace(',', '.'));
        const lngNum = parseFloat(localLng.replace(',', '.'));

        if (!localNome.trim() || Number.isNaN(latNum) || Number.isNaN(lngNum)) {
            Toast.show({
                type: 'info',
                text1: 'Campos obrigatórios',
                text2: 'Informe o nome e capture ou digite latitude e longitude.',
            });
            return;
        }

        setSalvandoLocal(true);
        try {
            await requisicaoAutenticada('/admin/locais', {
                method: 'POST',
                body: JSON.stringify({
                    nome: localNome.trim(),
                    endereco: localEndereco.trim(),
                    latitude: latNum,
                    longitude: lngNum,
                    raio_metros: parseInt(localRaio, 10) || 150,
                }),
            });

            setModalLocal(false);
            setLocalNome('');
            setLocalEndereco('');
            setLocalLat('');
            setLocalLng('');
            setLocalRaio('150');

            Toast.show({
                type: 'success',
                text1: 'Local salvo',
                text2: 'Área de geofencing liberada para os colaboradores.',
            });

            carregarPainel(true);
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Erro ao salvar local',
                text2: error.message || 'Verifique os dados informados.',
            });
        } finally {
            setSalvandoLocal(false);
        }
    }

    function formatarHorario(registro) {
        const raw =
            registro.data_hora_servidor ||
            registro.data_hora ||
            registro.criado_em ||
            registro.created_at;
        if (!raw) return '--:--';
        const d = new Date(raw);
        return `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    }

    const orb1TranslateY = orb1Anim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 26],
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
                style={[
                    styles.orbTeal,
                    { transform: [{ translateY: orb1TranslateY }] },
                ]}
            />
            <Animated.View
                pointerEvents="none"
                style={[
                    styles.orbAmber,
                    { transform: [{ translateX: orb2TranslateX }] },
                ]}
            />
            <View pointerEvents="none" style={styles.orbCyan} />

            <Animated.View style={[styles.flex, { opacity: fadeEntrada }]}>
                <View style={styles.headerArea}>
                    <View style={styles.topRow}>
                        <NexoLogo negativa tamanho={30} />
                        <View style={styles.headerActions}>
                            {usuario?.tipo === 'FUNCIONARIO' && onIrParaPonto ? (
                                <TouchableOpacity
                                    style={styles.glassPillAmber}
                                    onPress={onIrParaPonto}
                                    activeOpacity={0.8}
                                >
                                    <Fingerprint size={14} color="#FDE68A" />
                                    <Text style={styles.glassPillAmberTexto}>Meu Ponto</Text>
                                </TouchableOpacity>
                            ) : null}

                            <TouchableOpacity
                                style={styles.glassPillBtn}
                                onPress={confirmarLogout}
                                activeOpacity={0.8}
                            >
                                <LogOut size={14} color="#FFFFFF" />
                                <Text style={styles.glassPillTexto}>Sair</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <GlassCard intensity={42} borderRadius={26} style={styles.heroGlassCard}>
                        <View style={styles.badgeGlass}>
                            <Sparkles size={11} color="#F4B942" />
                            <Text style={styles.badgeGlassTexto}>LIQUID ADMIN · PORTARIA 671</Text>
                        </View>
                        <Text style={styles.empresaNome}>
                            {empresa?.razao_social || usuario?.nome || 'Gestão NexoTempo'}
                        </Text>
                        <Text style={styles.adminSubtitulo}>
                            {usuario?.nome} · {usuario?.email}
                        </Text>
                    </GlassCard>

                    <GlassCard
                        intensity={46}
                        borderRadius={999}
                        style={styles.tabsGlass}
                        contentStyle={styles.tabsGlassContent}
                    >
                        {[
                            { id: 'resumo', label: 'Geral' },
                            { id: 'equipe', label: `Equipe (${funcionarios.length})` },
                            { id: 'locais', label: `Locais (${locais.length})` },
                            { id: 'pdf', label: 'PDF' },
                        ].map((aba) => {
                            const ativa = abaAtiva === aba.id;
                            return (
                                <TouchableOpacity
                                    key={aba.id}
                                    style={[styles.tabItem, ativa && styles.tabItemAtiva]}
                                    onPress={() => setAbaAtiva(aba.id)}
                                    activeOpacity={0.85}
                                >
                                    <Text style={[styles.tabTexto, ativa && styles.tabTextoAtivo]}>
                                        {aba.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </GlassCard>
                </View>

                {carregando ? (
                    <View style={styles.loadingBox}>
                        <ActivityIndicator size="large" color="#38BDF8" />
                        <Text style={styles.loadingTexto}>Sincronizando painel...</Text>
                    </View>
                ) : (
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                        refreshControl={
                            <RefreshControl
                                refreshing={atualizando}
                                onRefresh={() => {
                                    setAtualizando(true);
                                    carregarPainel(true);
                                }}
                                tintColor="#FFFFFF"
                            />
                        }
                    >
                        {abaAtiva === 'resumo' && (
                            <View>
                                <View style={styles.kpiGrid}>
                                    <GlassCard style={styles.kpiCard} contentStyle={styles.kpiContent} borderRadius={22}>
                                        <View style={[styles.kpiIcon, { backgroundColor: 'rgba(56, 189, 248, 0.2)' }]}>
                                            <Users size={18} color="#7DD3FC" />
                                        </View>
                                        <Text style={styles.kpiValor}>{resumo.total_colaboradores}</Text>
                                        <Text style={styles.kpiLabel}>Colaboradores</Text>
                                    </GlassCard>

                                    <GlassCard style={styles.kpiCard} contentStyle={styles.kpiContent} borderRadius={22}>
                                        <View style={[styles.kpiIcon, { backgroundColor: 'rgba(16, 185, 129, 0.2)' }]}>
                                            <Clock size={18} color="#6EE7B7" />
                                        </View>
                                        <Text style={styles.kpiValor}>{resumo.pontos_hoje}</Text>
                                        <Text style={styles.kpiLabel}>Pontos hoje</Text>
                                    </GlassCard>

                                    <GlassCard style={styles.kpiCard} contentStyle={styles.kpiContent} borderRadius={22}>
                                        <View style={[styles.kpiIcon, { backgroundColor: 'rgba(244, 185, 66, 0.22)' }]}>
                                            <AlertTriangle size={18} color="#FDE68A" />
                                        </View>
                                        <Text style={styles.kpiValor}>{resumo.alertas_fora_raio}</Text>
                                        <Text style={styles.kpiLabel}>Fora do raio</Text>
                                    </GlassCard>

                                    <GlassCard style={styles.kpiCard} contentStyle={styles.kpiContent} borderRadius={22}>
                                        <View style={[styles.kpiIcon, { backgroundColor: 'rgba(8, 127, 140, 0.34)' }]}>
                                            <MapPin size={18} color="#5EEAD4" />
                                        </View>
                                        <Text style={styles.kpiValor}>{resumo.total_locais}</Text>
                                        <Text style={styles.kpiLabel}>Locais ativos</Text>
                                    </GlassCard>
                                </View>

                                <View style={styles.sectionHeader}>
                                    <Text style={styles.sectionTitle}>Atividade em tempo real</Text>
                                    <TouchableOpacity onPress={() => setAbaAtiva('pdf')}>
                                        <Text style={styles.sectionLink}>Exportar PDF</Text>
                                    </TouchableOpacity>
                                </View>

                                {registros.length === 0 ? (
                                    <GlassCard borderRadius={22} contentStyle={styles.emptyContent}>
                                        <Clock size={28} color="rgba(255,255,255,0.5)" />
                                        <Text style={styles.emptyTexto}>
                                            Nenhum registro de ponto encontrado ainda.
                                        </Text>
                                    </GlassCard>
                                ) : (
                                    registros.map((reg, index) => {
                                        const foraRaio = reg.fora_do_raio === true || reg.dentro_raio === false;
                                        return (
                                            <GlassCard
                                                key={reg.id || index}
                                                borderRadius={22}
                                                style={styles.listGap}
                                                contentStyle={styles.listCardContent}
                                            >
                                                <View style={styles.itemRow}>
                                                    <View style={styles.flex}>
                                                        <Text style={styles.itemTitulo}>
                                                            {reg.funcionario_nome || 'Colaborador'}
                                                        </Text>
                                                        <Text style={styles.itemSub}>
                                                            {reg.tipo || 'PONTO'} · {formatarHorario(reg)}
                                                        </Text>
                                                    </View>
                                                    <View
                                                        style={[
                                                            styles.statusPill,
                                                            foraRaio ? styles.pillWarn : styles.pillOk,
                                                        ]}
                                                    >
                                                        {foraRaio ? (
                                                            <AlertTriangle size={12} color="#FDE68A" />
                                                        ) : (
                                                            <CheckCircle2 size={12} color="#6EE7B7" />
                                                        )}
                                                        <Text
                                                            style={[
                                                                styles.statusPillTexto,
                                                                foraRaio ? styles.pillTextoWarn : styles.pillTextoOk,
                                                            ]}
                                                        >
                                                            {foraRaio ? 'Fora do raio' : 'Validado'}
                                                        </Text>
                                                    </View>
                                                </View>
                                                {reg.nsr ? <Text style={styles.nsrTexto}>NSR #{reg.nsr}</Text> : null}
                                            </GlassCard>
                                        );
                                    })
                                )}
                            </View>
                        )}

                        {abaAtiva === 'equipe' && (
                            <View>
                                <TouchableOpacity
                                    onPress={() => setModalFunc(true)}
                                    activeOpacity={0.85}
                                    style={styles.primaryBtnWrap}
                                >
                                    <LinearGradient
                                        colors={['#0EA5A4', '#087F8C']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={styles.primaryBtn}
                                    >
                                        <UserPlus size={18} color="#FFFFFF" />
                                        <Text style={styles.primaryBtnTexto}>NOVO COLABORADOR</Text>
                                    </LinearGradient>
                                </TouchableOpacity>

                                {funcionarios.map((func) => (
                                    <GlassCard
                                        key={func.id}
                                        borderRadius={22}
                                        style={[styles.listGap, !func.ativo && styles.itemInativo]}
                                        contentStyle={styles.listCardContent}
                                    >
                                        <View style={styles.itemRow}>
                                            <View style={styles.flex}>
                                                <View style={styles.nomePerfilRow}>
                                                    <Text style={styles.itemTitulo}>{func.nome}</Text>
                                                    <View
                                                        style={[
                                                            styles.perfilTag,
                                                            func.perfil === 'ADMIN' && styles.perfilTagAdmin,
                                                        ]}
                                                    >
                                                        <Text
                                                            style={[
                                                                styles.perfilTagTexto,
                                                                func.perfil === 'ADMIN' && styles.perfilTagTextoAdmin,
                                                            ]}
                                                        >
                                                            {func.perfil}
                                                        </Text>
                                                    </View>
                                                </View>
                                                <Text style={styles.itemSub}>{func.cargo || 'Colaborador'}</Text>
                                                <Text style={styles.itemMeta}>{func.email}</Text>
                                            </View>

                                            <View style={styles.rowActions}>
                                                <TouchableOpacity
                                                    style={styles.iconGlassBtn}
                                                    onPress={() => handleExportarPdf(func.id)}
                                                >
                                                    <FileText size={16} color="#7DD3FC" />
                                                </TouchableOpacity>

                                                <TouchableOpacity
                                                    style={[
                                                        styles.iconGlassBtn,
                                                        func.ativo ? styles.powerBtnOn : styles.powerBtnOff,
                                                    ]}
                                                    onPress={() => handleAlternarStatus(func)}
                                                >
                                                    <Power
                                                        size={16}
                                                        color={func.ativo ? '#6EE7B7' : '#FCA5A5'}
                                                    />
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    </GlassCard>
                                ))}
                            </View>
                        )}

                        {abaAtiva === 'locais' && (
                            <View>
                                <TouchableOpacity
                                    onPress={() => setModalLocal(true)}
                                    activeOpacity={0.85}
                                    style={styles.primaryBtnWrap}
                                >
                                    <LinearGradient
                                        colors={['#0EA5A4', '#087F8C']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={styles.primaryBtn}
                                    >
                                        <Plus size={18} color="#FFFFFF" />
                                        <Text style={styles.primaryBtnTexto}>NOVO LOCAL PERMITIDO</Text>
                                    </LinearGradient>
                                </TouchableOpacity>

                                {locais.map((local) => (
                                    <GlassCard
                                        key={local.id}
                                        borderRadius={22}
                                        style={styles.listGap}
                                        contentStyle={styles.listCardContent}
                                    >
                                        <View style={styles.itemRow}>
                                            <View style={styles.localIconBox}>
                                                <MapPin size={18} color="#5EEAD4" />
                                            </View>
                                            <View style={styles.flex}>
                                                <Text style={styles.itemTitulo}>{local.nome}</Text>
                                                {local.endereco ? (
                                                    <Text style={styles.itemSub}>{local.endereco}</Text>
                                                ) : null}
                                                <Text style={styles.itemMeta}>
                                                    Raio {local.raio_metros}m · {Number(local.latitude).toFixed(5)},{' '}
                                                    {Number(local.longitude).toFixed(5)}
                                                </Text>
                                            </View>
                                        </View>
                                    </GlassCard>
                                ))}
                            </View>
                        )}

                        {abaAtiva === 'pdf' && (
                            <GlassCard borderRadius={26} contentStyle={styles.pdfCardContent}>
                                <View style={styles.pdfHeaderRow}>
                                    <View style={styles.pdfBadgeIcon}>
                                        <FileText size={20} color="#FDE68A" />
                                    </View>
                                    <View style={styles.flex}>
                                        <Text style={styles.pdfTitle}>Espelho de Ponto PDF</Text>
                                        <Text style={styles.pdfSub}>
                                            Documento auditável com NSR e Hash SHA-256 (Portaria 671).
                                        </Text>
                                    </View>
                                </View>

                                <Text style={styles.glassLabel}>Colaborador</Text>
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    style={styles.chipsScroll}
                                >
                                    {funcionarios.map((f) => {
                                        const selecionado = funcPdfId === f.id;
                                        return (
                                            <TouchableOpacity
                                                key={f.id}
                                                style={[styles.funcChip, selecionado && styles.funcChipAtivo]}
                                                onPress={() => setFuncPdfId(f.id)}
                                            >
                                                <Text
                                                    style={[
                                                        styles.funcChipTexto,
                                                        selecionado && styles.funcChipTextoAtivo,
                                                    ]}
                                                >
                                                    {f.nome}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </ScrollView>

                                <Text style={styles.glassLabel}>Atalho de período</Text>
                                <View style={styles.presetRow}>
                                    {[
                                        { id: 'mes_atual', label: 'Mês Atual' },
                                        { id: 'mes_anterior', label: 'Mês Anterior' },
                                        { id: '7_dias', label: '7 Dias' },
                                    ].map((p) => (
                                        <TouchableOpacity
                                            key={p.id}
                                            style={styles.presetChip}
                                            onPress={() => aplicarPeriodoRapido(p.id)}
                                        >
                                            <Calendar size={12} color="#7DD3FC" />
                                            <Text style={styles.presetChipTexto}>{p.label}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <View style={styles.coordRow}>
                                    <View style={styles.flex}>
                                        <Text style={styles.glassLabel}>Data inicial</Text>
                                        <TextInput
                                            style={styles.glassInput}
                                            placeholder="AAAA-MM-DD"
                                            placeholderTextColor="rgba(255,255,255,0.4)"
                                            value={dataInicioPdf}
                                            onChangeText={setDataInicioPdf}
                                        />
                                    </View>
                                    <View style={styles.flex}>
                                        <Text style={styles.glassLabel}>Data final</Text>
                                        <TextInput
                                            style={styles.glassInput}
                                            placeholder="AAAA-MM-DD"
                                            placeholderTextColor="rgba(255,255,255,0.4)"
                                            value={dataFimPdf}
                                            onChangeText={setDataFimPdf}
                                        />
                                    </View>
                                </View>

                                <TouchableOpacity
                                    onPress={() => handleExportarPdf()}
                                    disabled={gerandoPdf}
                                    activeOpacity={0.85}
                                    style={styles.primaryBtnWrap}
                                >
                                    <LinearGradient
                                        colors={['#F4B942', '#D99B26']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={styles.primaryBtn}
                                    >
                                        {gerandoPdf ? (
                                            <ActivityIndicator color="#132A3A" />
                                        ) : (
                                            <>
                                                <Download size={18} color="#132A3A" />
                                                <Text style={[styles.primaryBtnTexto, { color: '#132A3A' }]}>
                                                    GERAR E BAIXAR PDF
                                                </Text>
                                            </>
                                        )}
                                    </LinearGradient>
                                </TouchableOpacity>
                            </GlassCard>
                        )}
                    </ScrollView>
                )}
            </Animated.View>

            <Modal visible={modalFunc} transparent animationType="slide">
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={styles.modalOverlay}
                >
                    <BlurView intensity={65} tint="dark" style={styles.modalGlass}>
                        <View style={styles.sheetHandle} />
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Novo Colaborador</Text>
                            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setModalFunc(false)}>
                                <X size={18} color="#FFFFFF" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                            <Text style={styles.glassLabel}>Nome completo</Text>
                            <TextInput
                                style={styles.glassInput}
                                placeholder="Ex.: Maria Oliveira"
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                value={novoNome}
                                onChangeText={setNovoNome}
                            />

                            <Text style={styles.glassLabel}>CPF (apenas números)</Text>
                            <TextInput
                                style={styles.glassInput}
                                placeholder="00000000000"
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                keyboardType="number-pad"
                                maxLength={11}
                                value={novoCpf}
                                onChangeText={setNovoCpf}
                            />

                            <Text style={styles.glassLabel}>E-mail corporativo</Text>
                            <TextInput
                                style={styles.glassInput}
                                placeholder="maria@empresa.com.br"
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                value={novoEmail}
                                onChangeText={setNovoEmail}
                            />

                            <Text style={styles.glassLabel}>Cargo</Text>
                            <TextInput
                                style={styles.glassInput}
                                placeholder="Ex.: Analista"
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                value={novoCargo}
                                onChangeText={setNovoCargo}
                            />

                            <Text style={styles.glassLabel}>Senha inicial</Text>
                            <TextInput
                                style={styles.glassInput}
                                placeholder="Mínimo 6 caracteres"
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                secureTextEntry
                                value={novaSenha}
                                onChangeText={setNovaSenha}
                            />

                            <Text style={styles.glassLabel}>Perfil de acesso</Text>
                            <View style={styles.perfilRow}>
                                {['COLABORADOR', 'ADMIN'].map((p) => (
                                    <TouchableOpacity
                                        key={p}
                                        style={[
                                            styles.perfilOption,
                                            novoPerfil === p && styles.perfilOptionAtivo,
                                        ]}
                                        onPress={() => setNovoPerfil(p)}
                                    >
                                        <Text
                                            style={[
                                                styles.perfilOptionTexto,
                                                novoPerfil === p && styles.perfilOptionTextoAtivo,
                                            ]}
                                        >
                                            {p}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            <TouchableOpacity
                                onPress={handleCadastrarFuncionario}
                                disabled={salvandoFunc}
                                activeOpacity={0.85}
                                style={styles.primaryBtnWrap}
                            >
                                <LinearGradient
                                    colors={['#0EA5A4', '#087F8C']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={styles.primaryBtn}
                                >
                                    {salvandoFunc ? (
                                        <ActivityIndicator color="#FFFFFF" />
                                    ) : (
                                        <Text style={styles.primaryBtnTexto}>CADASTRAR COLABORADOR</Text>
                                    )}
                                </LinearGradient>
                            </TouchableOpacity>
                        </ScrollView>
                    </BlurView>
                </KeyboardAvoidingView>
            </Modal>

            <Modal visible={modalLocal} transparent animationType="slide">
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={styles.modalOverlay}
                >
                    <BlurView intensity={65} tint="dark" style={styles.modalGlass}>
                        <View style={styles.sheetHandle} />
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Novo Local Permitido</Text>
                            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setModalLocal(false)}>
                                <X size={18} color="#FFFFFF" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                            <Text style={styles.glassLabel}>Nome do local</Text>
                            <TextInput
                                style={styles.glassInput}
                                placeholder="Ex.: Filial Centro"
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                value={localNome}
                                onChangeText={setLocalNome}
                            />

                            <Text style={styles.glassLabel}>Endereço</Text>
                            <TextInput
                                style={styles.glassInput}
                                placeholder="Rua, quadra, número"
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                value={localEndereco}
                                onChangeText={setLocalEndereco}
                            />

                            <TouchableOpacity
                                style={styles.gpsBtn}
                                onPress={handleCapturarGps}
                                disabled={capturandoGps}
                            >
                                {capturandoGps ? (
                                    <ActivityIndicator size="small" color="#5EEAD4" />
                                ) : (
                                    <>
                                        <Navigation size={16} color="#5EEAD4" />
                                        <Text style={styles.gpsBtnTexto}>Usar minha localização GPS atual</Text>
                                    </>
                                )}
                            </TouchableOpacity>

                            <View style={styles.coordRow}>
                                <View style={styles.flex}>
                                    <Text style={styles.glassLabel}>Latitude</Text>
                                    <TextInput
                                        style={styles.glassInput}
                                        placeholder="-15.81579"
                                        placeholderTextColor="rgba(255,255,255,0.4)"
                                        keyboardType="numbers-and-punctuation"
                                        value={localLat}
                                        onChangeText={setLocalLat}
                                    />
                                </View>
                                <View style={styles.flex}>
                                    <Text style={styles.glassLabel}>Longitude</Text>
                                    <TextInput
                                        style={styles.glassInput}
                                        placeholder="-48.12612"
                                        placeholderTextColor="rgba(255,255,255,0.4)"
                                        keyboardType="numbers-and-punctuation"
                                        value={localLng}
                                        onChangeText={setLocalLng}
                                    />
                                </View>
                            </View>

                            <Text style={styles.glassLabel}>Raio permitido (metros)</Text>
                            <TextInput
                                style={styles.glassInput}
                                placeholder="150"
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                keyboardType="number-pad"
                                value={localRaio}
                                onChangeText={setLocalRaio}
                            />

                            <TouchableOpacity
                                onPress={handleCadastrarLocal}
                                disabled={salvandoLocal}
                                activeOpacity={0.85}
                                style={styles.primaryBtnWrap}
                            >
                                <LinearGradient
                                    colors={['#0EA5A4', '#087F8C']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={styles.primaryBtn}
                                >
                                    {salvandoLocal ? (
                                        <ActivityIndicator color="#FFFFFF" />
                                    ) : (
                                        <Text style={styles.primaryBtnTexto}>SALVAR LOCAL</Text>
                                    )}
                                </LinearGradient>
                            </TouchableOpacity>
                        </ScrollView>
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
        top: 230,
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
    headerArea: {
        paddingTop: Platform.OS === 'ios' ? 58 : 42,
        paddingHorizontal: 18,
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    glassPillBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 13,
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
    glassPillAmber: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 13,
        borderRadius: 999,
        backgroundColor: 'rgba(244, 185, 66, 0.2)',
        borderWidth: 1,
        borderColor: 'rgba(244, 185, 66, 0.45)',
    },
    glassPillAmberTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 12,
        color: '#FDE68A',
    },
    heroGlassCard: {
        marginBottom: 14,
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
    empresaNome: {
        fontFamily: theme.fonts.bold,
        fontSize: 22,
        color: '#FFFFFF',
    },
    adminSubtitulo: {
        fontFamily: theme.fonts.regular,
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.68)',
        marginTop: 4,
    },
    tabsGlass: {
        marginBottom: 6,
    },
    tabsGlassContent: {
        flexDirection: 'row',
        padding: 5,
        gap: 4,
    },
    tabItem: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 999,
        alignItems: 'center',
    },
    tabItemAtiva: {
        backgroundColor: 'rgba(255, 255, 255, 0.22)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.35)',
    },
    tabTexto: {
        fontFamily: theme.fonts.semiBold,
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.65)',
    },
    tabTextoAtivo: {
        color: '#FFFFFF',
    },
    loadingBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
    },
    loadingTexto: {
        fontFamily: theme.fonts.medium,
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.7)',
    },
    scrollContent: {
        padding: 18,
        paddingBottom: 42,
    },
    kpiGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 22,
    },
    kpiCard: {
        width: '48%',
    },
    kpiContent: {
        padding: 16,
    },
    kpiIcon: {
        width: 38,
        height: 38,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.14)',
    },
    kpiValor: {
        fontFamily: theme.fonts.bold,
        fontSize: 28,
        color: '#FFFFFF',
    },
    kpiLabel: {
        fontFamily: theme.fonts.medium,
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.65)',
        marginTop: 2,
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
    sectionLink: {
        fontFamily: theme.fonts.semiBold,
        fontSize: 13,
        color: '#7DD3FC',
    },
    emptyContent: {
        alignItems: 'center',
        paddingVertical: 28,
        gap: 10,
    },
    emptyTexto: {
        fontFamily: theme.fonts.regular,
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.65)',
        textAlign: 'center',
    },
    listGap: {
        marginBottom: 12,
    },
    listCardContent: {
        padding: 16,
    },
    itemInativo: {
        opacity: 0.5,
    },
    itemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    itemTitulo: {
        fontFamily: theme.fonts.bold,
        fontSize: 15,
        color: '#FFFFFF',
    },
    itemSub: {
        fontFamily: theme.fonts.regular,
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.68)',
        marginTop: 2,
    },
    itemMeta: {
        fontFamily: theme.fonts.medium,
        fontSize: 12,
        color: '#7DD3FC',
        marginTop: 4,
    },
    nsrTexto: {
        fontFamily: theme.fonts.medium,
        fontSize: 11,
        color: 'rgba(255, 255, 255, 0.5)',
        marginTop: 8,
    },
    statusPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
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
    statusPillTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 11,
    },
    pillTextoOk: {
        color: '#6EE7B7',
    },
    pillTextoWarn: {
        color: '#FDE68A',
    },
    primaryBtnWrap: {
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.28)',
    },
    primaryBtn: {
        height: 52,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
    },
    primaryBtnTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 14,
        color: '#FFFFFF',
        letterSpacing: 0.6,
    },
    nomePerfilRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        flexWrap: 'wrap',
    },
    perfilTag: {
        backgroundColor: 'rgba(255, 255, 255, 0.12)',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 999,
    },
    perfilTagAdmin: {
        backgroundColor: 'rgba(244, 185, 66, 0.22)',
    },
    perfilTagTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 10,
        color: 'rgba(255, 255, 255, 0.8)',
    },
    perfilTagTextoAdmin: {
        color: '#FDE68A',
    },
    rowActions: {
        flexDirection: 'row',
        gap: 8,
    },
    iconGlassBtn: {
        width: 38,
        height: 38,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.18)',
    },
    powerBtnOn: {
        backgroundColor: 'rgba(16, 185, 129, 0.18)',
        borderColor: 'rgba(110, 231, 183, 0.3)',
    },
    powerBtnOff: {
        backgroundColor: 'rgba(239, 68, 68, 0.18)',
        borderColor: 'rgba(252, 165, 165, 0.3)',
    },
    localIconBox: {
        width: 42,
        height: 42,
        borderRadius: 14,
        backgroundColor: 'rgba(8, 127, 140, 0.34)',
        borderWidth: 1,
        borderColor: 'rgba(94, 234, 212, 0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    pdfCardContent: {
        padding: 20,
    },
    pdfHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 20,
    },
    pdfBadgeIcon: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: 'rgba(244, 185, 66, 0.18)',
        borderWidth: 1,
        borderColor: 'rgba(244, 185, 66, 0.38)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    pdfTitle: {
        fontFamily: theme.fonts.bold,
        fontSize: 17,
        color: '#FFFFFF',
    },
    pdfSub: {
        fontFamily: theme.fonts.regular,
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.65)',
        marginTop: 2,
    },
    chipsScroll: {
        marginBottom: 16,
    },
    funcChip: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 999,
        marginRight: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.16)',
    },
    funcChipAtivo: {
        backgroundColor: 'rgba(14, 165, 164, 0.35)',
        borderColor: '#5EEAD4',
    },
    funcChipTexto: {
        fontFamily: theme.fonts.medium,
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.72)',
    },
    funcChipTextoAtivo: {
        fontFamily: theme.fonts.bold,
        color: '#FFFFFF',
    },
    presetRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 16,
    },
    presetChip: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.09)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.16)',
    },
    presetChipTexto: {
        fontFamily: theme.fonts.semiBold,
        fontSize: 12,
        color: '#E0F2FE',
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
        maxHeight: '88%',
        overflow: 'hidden',
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.24)',
        backgroundColor: 'rgba(12, 28, 40, 0.78)',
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
    modalTitle: {
        fontFamily: theme.fonts.bold,
        fontSize: 18,
        color: '#FFFFFF',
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
        marginBottom: 6,
    },
    glassInput: {
        height: 48,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: 14,
        paddingHorizontal: 14,
        marginBottom: 14,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        fontFamily: theme.fonts.regular,
        fontSize: 15,
        color: '#FFFFFF',
    },
    perfilRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 18,
    },
    perfilOption: {
        flex: 1,
        height: 44,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.18)',
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    perfilOptionAtivo: {
        backgroundColor: 'rgba(14, 165, 164, 0.35)',
        borderColor: '#5EEAD4',
    },
    perfilOptionTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.65)',
    },
    perfilOptionTextoAtivo: {
        color: '#FFFFFF',
    },
    gpsBtn: {
        height: 46,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(94, 234, 212, 0.4)',
        backgroundColor: 'rgba(8, 127, 140, 0.24)',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        marginBottom: 14,
    },
    gpsBtnTexto: {
        fontFamily: theme.fonts.semiBold,
        fontSize: 13,
        color: '#5EEAD4',
    },
    coordRow: {
        flexDirection: 'row',
        gap: 10,
    },
});