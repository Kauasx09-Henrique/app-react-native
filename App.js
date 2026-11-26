import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StatusBar, TouchableOpacity, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { theme } from './src/theme/theme';
import { toastConfig } from './src/components/toastConfig';
import { LoginScreen } from './src/screens/LoginScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { AdminScreen } from './src/screens/AdminScreen';

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [modoPontoAdmin, setModoPontoAdmin] = useState(false);
  const [verificandoSessao, setVerificandoSessao] = useState(true);

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    async function carregarSessao() {
      try {
        const userSalvo = await AsyncStorage.getItem('@NexoTempo:user');
        const tokenSalvo = await AsyncStorage.getItem('@NexoTempo:token');
        if (userSalvo && tokenSalvo) {
          setUsuario(JSON.parse(userSalvo));
        }
      } finally {
        setVerificandoSessao(false);
      }
    }
    carregarSessao();
  }, []);

  async function handleLogout() {
    await AsyncStorage.multiRemove(['@NexoTempo:token', '@NexoTempo:user']);
    setModoPontoAdmin(false);
    setUsuario(null);
    Toast.show({
      type: 'info',
      text1: 'Sessão encerrada',
      text2: 'Você saiu da sua conta com segurança.',
    });
  }

  if (!fontsLoaded || verificandoSessao) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.colors.navy,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <ActivityIndicator size="large" color={theme.colors.amber} />
      </View>
    );
  }

  const ehAdmin =
    usuario &&
    (usuario.tipo === 'EMPRESA' ||
      usuario.perfil === 'ADMIN' ||
      usuario.perfil === 'RH');

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.navy} />
      {!usuario ? (
        <LoginScreen
          onLoginSuccess={(conta) => {
            setModoPontoAdmin(false);
            setUsuario(conta);
          }}
        />
      ) : ehAdmin && !modoPontoAdmin ? (
        <AdminScreen
          usuario={usuario}
          onLogout={handleLogout}
          onIrParaPonto={() => setModoPontoAdmin(true)}
        />
      ) : (
        <View style={{ flex: 1 }}>
      {ehAdmin ? (
            <TouchableOpacity
              onPress={() => setModoPontoAdmin(false)}
              activeOpacity={0.85}
              style={{
                backgroundColor: '#0B1D2B',
                borderBottomWidth: 1,
                borderBottomColor: 'rgba(244, 185, 66, 0.35)',
                paddingTop: 50,
                paddingBottom: 12,
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontFamily: theme.fonts.bold,
                  fontSize: 13,
                  color: '#FDE68A',
                }}
              >
                ← Voltar para o Painel Administrativo
              </Text>
            </TouchableOpacity>
          ) : null}
          <HomeScreen usuario={usuario} onLogout={handleLogout} />
        </View>
      )}
      <Toast config={toastConfig} topOffset={54} />
    </>
  );
}