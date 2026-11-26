import React, { useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Animated,
    Easing,
    Keyboard,
    Pressable,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Toast from 'react-native-toast-message';
import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    KeyRound,
    ShieldCheck,
    X,
    ArrowLeft,
    Sparkles,
} from 'lucide-react-native';
import { theme } from '../theme/theme';
import { NexoLogo } from '../components/NexoLogo';
import { GlassCard } from '../components/GlassCard';
import { apiRequest } from '../services/api';

export function LoginScreen({ onLoginSuccess }) {
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const [campoFocado, setCampoFocado] = useState(null);
    const [carregando, setCarregando] = useState(false);

    const [resetAberto, setResetAberto] = useState(false);
    const [etapaReset, setEtapaReset] = useState(1);
    const [emailReset, setEmailReset] = useState('');
    const [codigoReset, setCodigoReset] = useState('');
    const [novaSenha, setNovaSenha] = useState('');
    const [confirmarSenha, setConfirmarSenha] = useState('');
    const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
    const [carregandoReset, setCarregandoReset] = useState(false);

    const headerOpacity = useRef(new Animated.Value(0)).current;
    const headerTranslate = useRef(new Animated.Value(-22)).current;
    const cardOpacity = useRef(new Animated.Value(0)).current;
    const cardTranslate = useRef(new Animated.Value(34)).current;
    const shakeAnim = useRef(new Animated.Value(0)).current;
    const btnScale = useRef(new Animated.Value(1)).current;
    const orb1Anim = useRef(new Animated.Value(0)).current;
    const orb2Anim = useRef(new Animated.Value(0)).current;

    const sheetBackdrop = useRef(new Animated.Value(0)).current;
    const sheetTranslate = useRef(new Animated.Value(520)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(headerOpacity, {
                toValue: 1,
                duration: 550,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(headerTranslate, {
                toValue: 0,
                duration: 550,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.sequence([
                Animated.delay(140),
                Animated.parallel([
                    Animated.timing(cardOpacity, {
                        toValue: 1,
                        duration: 500,
                        easing: Easing.out(Easing.cubic),
                        useNativeDriver: true,
                    }),
                    Animated.spring(cardTranslate, {
                        toValue: 0,
                        tension: 55,
                        friction: 9,
                        useNativeDriver: true,
                    }),
                ]),
            ]),
        ]).start();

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

    function dispararShake() {
        Animated.sequence([
            Animated.timing(shakeAnim, { toValue: 10, duration: 55, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: -10, duration: 55, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 7, duration: 55, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: -7, duration: 55, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
        ]).start();
    }

    function animarBotao(valor) {
        Animated.spring(btnScale, {
            toValue: valor,
            useNativeDriver: true,
            speed: 35,
            bounciness: 6,
        }).start();
    }

    function abrirReset() {
        Keyboard.dismiss();
        setEmailReset(email.trim());
        setEtapaReset(1);
        setCodigoReset('');
        setNovaSenha('');
        setConfirmarSenha('');
        setResetAberto(true);

        Animated.parallel([
            Animated.timing(sheetBackdrop, {
                toValue: 1,
                duration: 240,
                useNativeDriver: true,
            }),
            Animated.spring(sheetTranslate, {
                toValue: 0,
                tension: 65,
                friction: 11,
                useNativeDriver: true,
            }),
        ]).start();
    }

    function fecharReset() {
        Keyboard.dismiss();
        Animated.parallel([
            Animated.timing(sheetBackdrop, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.timing(sheetTranslate, {
                toValue: 520,
                duration: 220,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: true,
            }),
        ]).start(() => {
            setResetAberto(false);
        });
    }

    async function handleLogin() {
        Keyboard.dismiss();

        if (!email.trim() || !senha) {
            dispararShake();
            Toast.show({
                type: 'info',
                text1: 'Campos obrigatórios',
                text2: 'Informe seu e-mail corporativo e sua senha para continuar.',
            });
            return;
        }

        setCarregando(true);

        try {
            const data = await apiRequest('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email: email.trim().toLowerCase(), senha }),
            });

            const conta = data.usuario || data.funcionario || data.empresa;

            if (!data.token || !conta) {
                throw new Error('Resposta de login incompleta do servidor.');
            }

            await AsyncStorage.setItem('@NexoTempo:token', data.token);
            await AsyncStorage.setItem('@NexoTempo:user', JSON.stringify(conta));

            const primeiroNome = (conta.nome || conta.razao_social || 'Usuário').split(' ')[0];
            Toast.show({
                type: 'success',
                text1: `Olá, ${primeiroNome}!`,
                text2: 'Acesso confirmado com sucesso.',
            });

            onLoginSuccess(conta);
        } catch (error) {
            dispararShake();
            Toast.show({
                type: 'error',
                text1: 'Não foi possível entrar',
                text2: error.message || 'Verifique seu e-mail e senha e tente novamente.',
            });
        } finally {
            setCarregando(false);
        }
    }

    async function handleSolicitarCodigo() {
        Keyboard.dismiss();

        if (!emailReset.trim()) {
            Toast.show({
                type: 'info',
                text1: 'Informe seu e-mail',
                text2: 'Digite o e-mail cadastrado pela sua empresa.',
            });
            return;
        }

        setCarregandoReset(true);

        try {
            const data = await apiRequest('/auth/esqueci-senha', {
                method: 'POST',
                body: JSON.stringify({ email: emailReset.trim().toLowerCase() }),
            });

            setEtapaReset(2);

            if (data.codigo_teste) {
                setCodigoReset(data.codigo_teste);
                Toast.show({
                    type: 'success',
                    text1: 'Código gerado (modo teste)',
                    text2: `Código ${data.codigo_teste} preenchido. Defina sua nova senha.`,
                    visibilityTime: 5000,
                });
            } else {
                Toast.show({
                    type: 'success',
                    text1: 'Código enviado',
                    text2: 'Verifique seu e-mail e digite o código de 6 dígitos.',
                });
            }
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Falha ao solicitar código',
                text2: error.message || 'Não foi possível localizar sua conta.',
            });
        } finally {
            setCarregandoReset(false);
        }
    }

    async function handleRedefinirSenha() {
        Keyboard.dismiss();

        if (!codigoReset.trim() || codigoReset.trim().length < 6) {
            Toast.show({
                type: 'info',
                text1: 'Código incompleto',
                text2: 'Digite os 6 dígitos do código de verificação.',
            });
            return;
        }

        if (novaSenha.length < 6) {
            Toast.show({
                type: 'info',
                text1: 'Senha muito curta',
                text2: 'Sua nova senha precisa ter no mínimo 6 caracteres.',
            });
            return;
        }

        if (novaSenha !== confirmarSenha) {
            Toast.show({
                type: 'error',
                text1: 'Senhas diferentes',
                text2: 'A confirmação precisa ser igual à nova senha.',
            });
            return;
        }

        setCarregandoReset(true);

        try {
            await apiRequest('/auth/resetar-senha', {
                method: 'POST',
                body: JSON.stringify({
                    email: emailReset.trim().toLowerCase(),
                    codigo: codigoReset.trim(),
                    nova_senha: novaSenha,
                }),
            });

            setEmail(emailReset.trim().toLowerCase());
            setSenha('');
            fecharReset();

            Toast.show({
                type: 'success',
                text1: 'Senha atualizada!',
                text2: 'Acesse sua conta utilizando a nova senha.',
            });
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Não foi possível redefinir',
                text2: error.message || 'Código inválido ou expirado.',
            });
        } finally {
            setCarregandoReset(false);
        }
    }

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

            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    bounces={false}
                >
                    <Animated.View
                        style={[
                            styles.heroContent,
                            {
                                opacity: headerOpacity,
                                transform: [{ translateY: headerTranslate }],
                            },
                        ]}
                    >
                        <View style={styles.badgeGlass}>
                            <Sparkles size={11} color="#F4B942" />
                            <Text style={styles.badgeGlassTexto}>REP-P · PORTARIA 671</Text>
                        </View>
                        <NexoLogo negativa tamanho={54} />
                        <Text style={styles.slogan}>Jornada registrada. Confiança comprovada.</Text>
                    </Animated.View>

                    <Animated.View
                        style={{
                            opacity: cardOpacity,
                            transform: [{ translateY: cardTranslate }, { translateX: shakeAnim }],
                        }}
                    >
                        <GlassCard intensity={44} borderRadius={28} contentStyle={styles.cardContent}>
                            <Text style={styles.titulo}>Acessar conta</Text>
                            <Text style={styles.subtitulo}>
                                Entre com as credenciais da sua empresa ou colaborador.
                            </Text>

                            <Text style={styles.label}>E-mail corporativo</Text>
                            <View
                                style={[
                                    styles.inputWrapper,
                                    campoFocado === 'email' && styles.inputWrapperFocado,
                                ]}
                            >
                                <Mail
                                    size={18}
                                    color={campoFocado === 'email' ? '#5EEAD4' : 'rgba(255, 255, 255, 0.55)'}
                                />
                                <TextInput
                                    style={styles.input}
                                    placeholder="nome@empresa.com.br"
                                    placeholderTextColor="rgba(255, 255, 255, 0.38)"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    value={email}
                                    onChangeText={setEmail}
                                    onFocus={() => setCampoFocado('email')}
                                    onBlur={() => setCampoFocado(null)}
                                />
                            </View>

                            <Text style={styles.label}>Senha</Text>
                            <View
                                style={[
                                    styles.inputWrapper,
                                    campoFocado === 'senha' && styles.inputWrapperFocado,
                                ]}
                            >
                                <Lock
                                    size={18}
                                    color={campoFocado === 'senha' ? '#5EEAD4' : 'rgba(255, 255, 255, 0.55)'}
                                />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Digite sua senha"
                                    placeholderTextColor="rgba(255, 255, 255, 0.38)"
                                    secureTextEntry={!mostrarSenha}
                                    value={senha}
                                    onChangeText={setSenha}
                                    onFocus={() => setCampoFocado('senha')}
                                    onBlur={() => setCampoFocado(null)}
                                    onSubmitEditing={handleLogin}
                                />
                                <TouchableOpacity
                                    onPress={() => setMostrarSenha((prev) => !prev)}
                                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                >
                                    {mostrarSenha ? (
                                        <EyeOff size={18} color="rgba(255, 255, 255, 0.65)" />
                                    ) : (
                                        <Eye size={18} color="rgba(255, 255, 255, 0.65)" />
                                    )}
                                </TouchableOpacity>
                            </View>

                            <TouchableOpacity style={styles.esqueciBtn} onPress={abrirReset}>
                                <Text style={styles.esqueciTexto}>Esqueci minha senha</Text>
                            </TouchableOpacity>

                            <Animated.View style={[styles.primaryBtnWrap, { transform: [{ scale: btnScale }] }]}>
                                <TouchableOpacity
                                    onPress={handleLogin}
                                    onPressIn={() => animarBotao(0.97)}
                                    onPressOut={() => animarBotao(1)}
                                    disabled={carregando}
                                    activeOpacity={0.9}
                                >
                                    <LinearGradient
                                        colors={['#0EA5A4', '#087F8C']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={[styles.botao, carregando && styles.botaoDesabilitado]}
                                    >
                                        {carregando ? (
                                            <ActivityIndicator color="#FFFFFF" />
                                        ) : (
                                            <View style={styles.botaoConteudo}>
                                                <Text style={styles.botaoTexto}>ENTRAR</Text>
                                                <ArrowRight size={18} color="#FFFFFF" />
                                            </View>
                                        )}
                                    </LinearGradient>
                                </TouchableOpacity>
                            </Animated.View>
                        </GlassCard>
                    </Animated.View>

                    <View style={styles.footer}>
                        <ShieldCheck size={15} color="#5EEAD4" />
                        <Text style={styles.footerTexto}>Criptografia SHA-256 · Acesso protegido</Text>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            {resetAberto && (
                <View style={styles.overlayRoot}>
                    <Animated.View style={[styles.backdrop, { opacity: sheetBackdrop }]}>
                        <Pressable style={styles.flex} onPress={fecharReset} />
                    </Animated.View>

                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={styles.sheetWrapper}
                    >
                        <Animated.View
                            style={[
                                styles.sheetOuter,
                                { transform: [{ translateY: sheetTranslate }] },
                            ]}
                        >
                            <BlurView
                                intensity={Platform.OS === 'ios' ? 68 : 85}
                                tint="dark"
                                style={styles.sheetBlur}
                            >
                                <View style={styles.sheetHandle} />

                                <View style={styles.sheetHeader}>
                                    <View style={styles.sheetBadge}>
                                        <KeyRound size={18} color="#FDE68A" />
                                    </View>
                                    <View style={styles.flex}>
                                        <Text style={styles.sheetEtapa}>ETAPA {etapaReset} DE 2</Text>
                                        <Text style={styles.sheetTitulo}>
                                            {etapaReset === 1 ? 'Recuperar senha' : 'Criar nova senha'}
                                        </Text>
                                    </View>
                                    <TouchableOpacity onPress={fecharReset} style={styles.closeBtn}>
                                        <X size={18} color="#FFFFFF" />
                                    </TouchableOpacity>
                                </View>

                                {etapaReset === 1 ? (
                                    <View>
                                        <Text style={styles.sheetDesc}>
                                            Informe seu e-mail corporativo para gerar um código de verificação de 6 dígitos.
                                        </Text>

                                        <Text style={styles.label}>E-mail corporativo</Text>
                                        <View style={styles.inputWrapper}>
                                            <Mail size={18} color="rgba(255, 255, 255, 0.55)" />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="nome@empresa.com.br"
                                                placeholderTextColor="rgba(255, 255, 255, 0.38)"
                                                keyboardType="email-address"
                                                autoCapitalize="none"
                                                autoCorrect={false}
                                                value={emailReset}
                                                onChangeText={setEmailReset}
                                            />
                                        </View>

                                        <TouchableOpacity
                                            onPress={handleSolicitarCodigo}
                                            disabled={carregandoReset}
                                            activeOpacity={0.85}
                                            style={styles.primaryBtnWrap}
                                        >
                                            <LinearGradient
                                                colors={['#0EA5A4', '#087F8C']}
                                                start={{ x: 0, y: 0 }}
                                                end={{ x: 1, y: 1 }}
                                                style={[styles.botao, carregandoReset && styles.botaoDesabilitado]}
                                            >
                                                {carregandoReset ? (
                                                    <ActivityIndicator color="#FFFFFF" />
                                                ) : (
                                                    <Text style={styles.botaoTexto}>ENVIAR CÓDIGO</Text>
                                                )}
                                            </LinearGradient>
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    <View>
                                        <Text style={styles.sheetDesc}>
                                            Digite o código enviado para {emailReset} e defina sua nova senha.
                                        </Text>

                                        <Text style={styles.label}>Código de 6 dígitos</Text>
                                        <TextInput
                                            style={styles.codigoInput}
                                            placeholder="000000"
                                            placeholderTextColor="rgba(255, 255, 255, 0.28)"
                                            keyboardType="number-pad"
                                            maxLength={6}
                                            value={codigoReset}
                                            onChangeText={setCodigoReset}
                                        />

                                        <Text style={styles.label}>Nova senha</Text>
                                        <View style={styles.inputWrapper}>
                                            <Lock size={18} color="rgba(255, 255, 255, 0.55)" />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Mínimo de 6 caracteres"
                                                placeholderTextColor="rgba(255, 255, 255, 0.38)"
                                                secureTextEntry={!mostrarNovaSenha}
                                                value={novaSenha}
                                                onChangeText={setNovaSenha}
                                            />
                                            <TouchableOpacity
                                                onPress={() => setMostrarNovaSenha((prev) => !prev)}
                                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                            >
                                                {mostrarNovaSenha ? (
                                                    <EyeOff size={18} color="rgba(255, 255, 255, 0.65)" />
                                                ) : (
                                                    <Eye size={18} color="rgba(255, 255, 255, 0.65)" />
                                                )}
                                            </TouchableOpacity>
                                        </View>

                                        <Text style={styles.label}>Confirmar nova senha</Text>
                                        <View style={styles.inputWrapper}>
                                            <Lock size={18} color="rgba(255, 255, 255, 0.55)" />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Repita a nova senha"
                                                placeholderTextColor="rgba(255, 255, 255, 0.38)"
                                                secureTextEntry={!mostrarNovaSenha}
                                                value={confirmarSenha}
                                                onChangeText={setConfirmarSenha}
                                            />
                                        </View>

                                        <TouchableOpacity
                                            onPress={handleRedefinirSenha}
                                            disabled={carregandoReset}
                                            activeOpacity={0.85}
                                            style={styles.primaryBtnWrap}
                                        >
                                            <LinearGradient
                                                colors={['#F4B942', '#D99B26']}
                                                start={{ x: 0, y: 0 }}
                                                end={{ x: 1, y: 1 }}
                                                style={[styles.botao, carregandoReset && styles.botaoDesabilitado]}
                                            >
                                                {carregandoReset ? (
                                                    <ActivityIndicator color="#132A3A" />
                                                ) : (
                                                    <Text style={[styles.botaoTexto, { color: '#132A3A' }]}>
                                                        REDEFINIR SENHA
                                                    </Text>
                                                )}
                                            </LinearGradient>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={styles.voltarBtn}
                                            onPress={() => setEtapaReset(1)}
                                        >
                                            <ArrowLeft size={15} color="#7DD3FC" />
                                            <Text style={styles.voltarTexto}>Alterar e-mail ou reenviar código</Text>
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </BlurView>
                        </Animated.View>
                    </KeyboardAvoidingView>
                </View>
            )}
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
        width: 310,
        height: 310,
        borderRadius: 155,
        backgroundColor: 'rgba(8, 127, 140, 0.44)',
        top: -80,
        right: -90,
    },
    orbAmber: {
        position: 'absolute',
        width: 240,
        height: 240,
        borderRadius: 120,
        backgroundColor: 'rgba(244, 185, 66, 0.24)',
        top: 260,
        left: -100,
    },
    orbCyan: {
        position: 'absolute',
        width: 260,
        height: 260,
        borderRadius: 130,
        backgroundColor: 'rgba(56, 189, 248, 0.16)',
        bottom: -70,
        right: -60,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 72 : 52,
        paddingBottom: 36,
    },
    heroContent: {
        alignItems: 'center',
        marginBottom: 28,
    },
    badgeGlass: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(244, 185, 66, 0.16)',
        borderWidth: 1,
        borderColor: 'rgba(244, 185, 66, 0.35)',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 999,
        marginBottom: 16,
    },
    badgeGlassTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 10,
        color: '#FDE68A',
        letterSpacing: 0.9,
    },
    slogan: {
        fontFamily: theme.fonts.regular,
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.72)',
        marginTop: 12,
        textAlign: 'center',
    },
    cardContent: {
        padding: 24,
    },
    titulo: {
        fontFamily: theme.fonts.bold,
        fontSize: 22,
        color: '#FFFFFF',
    },
    subtitulo: {
        fontFamily: theme.fonts.regular,
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.68)',
        marginTop: 4,
        marginBottom: 22,
    },
    label: {
        fontFamily: theme.fonts.semiBold,
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.8)',
        marginBottom: 7,
    },
    inputWrapper: {
        height: 52,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: 16,
        paddingHorizontal: 14,
        marginBottom: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    inputWrapperFocado: {
        borderColor: '#5EEAD4',
        backgroundColor: 'rgba(14, 165, 164, 0.14)',
    },
    input: {
        flex: 1,
        fontFamily: theme.fonts.regular,
        fontSize: 15,
        color: '#FFFFFF',
    },
    esqueciBtn: {
        alignSelf: 'flex-end',
        marginTop: -4,
        marginBottom: 22,
        paddingVertical: 4,
    },
    esqueciTexto: {
        fontFamily: theme.fonts.semiBold,
        fontSize: 13,
        color: '#7DD3FC',
    },
    primaryBtnWrap: {
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.28)',
    },
    botao: {
        height: 54,
        justifyContent: 'center',
        alignItems: 'center',
    },
    botaoDesabilitado: {
        opacity: 0.65,
    },
    botaoConteudo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    botaoTexto: {
        fontFamily: theme.fonts.bold,
        fontSize: 15,
        color: '#FFFFFF',
        letterSpacing: 0.8,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 7,
        marginTop: 26,
    },
    footerTexto: {
        fontFamily: theme.fonts.medium,
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.6)',
    },
    overlayRoot: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(4, 10, 16, 0.72)',
    },
    sheetWrapper: {
        width: '100%',
        justifyContent: 'flex-end',
    },
    sheetOuter: {
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        overflow: 'hidden',
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.24)',
        backgroundColor: 'rgba(12, 28, 40, 0.82)',
    },
    sheetBlur: {
        paddingHorizontal: 24,
        paddingTop: 12,
        paddingBottom: Platform.OS === 'ios' ? 38 : 26,
    },
    sheetHandle: {
        width: 42,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        alignSelf: 'center',
        marginBottom: 16,
    },
    sheetHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 14,
    },
    sheetBadge: {
        width: 42,
        height: 42,
        borderRadius: 14,
        backgroundColor: 'rgba(244, 185, 66, 0.18)',
        borderWidth: 1,
        borderColor: 'rgba(244, 185, 66, 0.38)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    sheetEtapa: {
        fontFamily: theme.fonts.bold,
        fontSize: 10,
        color: '#FDE68A',
        letterSpacing: 0.9,
    },
    sheetTitulo: {
        fontFamily: theme.fonts.bold,
        fontSize: 18,
        color: '#FFFFFF',
    },
    closeBtn: {
        width: 34,
        height: 34,
        borderRadius: 999,
        backgroundColor: 'rgba(255, 255, 255, 0.12)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    sheetDesc: {
        fontFamily: theme.fonts.regular,
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.68)',
        marginBottom: 18,
        lineHeight: 19,
    },
    codigoInput: {
        height: 58,
        borderWidth: 1.5,
        borderColor: '#5EEAD4',
        borderRadius: 16,
        backgroundColor: 'rgba(14, 165, 164, 0.14)',
        textAlign: 'center',
        fontFamily: theme.fonts.bold,
        fontSize: 24,
        letterSpacing: 10,
        color: '#FFFFFF',
        fontVariant: ['tabular-nums'],
        marginBottom: 16,
    },
    voltarBtn: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 6,
        marginTop: 14,
        paddingVertical: 6,
    },
    voltarTexto: {
        fontFamily: theme.fonts.semiBold,
        fontSize: 13,
        color: '#7DD3FC',
    },
});