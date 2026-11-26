import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CheckCircle2, XCircle, AlertTriangle } from 'lucide-react-native';
import { theme } from '../theme/theme';

function BaseToast({ corDestaque, Icone, text1, text2 }) {
  return (
    <View style={[styles.container, { borderLeftColor: corDestaque }]}>
      <View style={[styles.iconBox, { backgroundColor: `${corDestaque}18` }]}>
        <Icone size={20} color={corDestaque} />
      </View>
      <View style={styles.textos}>
        {text1 ? <Text style={styles.titulo}>{text1}</Text> : null}
        {text2 ? <Text style={styles.mensagem}>{text2}</Text> : null}
      </View>
    </View>
  );
}

export const toastConfig = {
  success: ({ text1, text2 }) => (
    <BaseToast
      corDestaque={theme.colors.success}
      Icone={CheckCircle2}
      text1={text1}
      text2={text2}
    />
  ),
  error: ({ text1, text2 }) => (
    <BaseToast
      corDestaque={theme.colors.error}
      Icone={XCircle}
      text1={text1}
      text2={text2}
    />
  ),
  info: ({ text1, text2 }) => (
    <BaseToast
      corDestaque={theme.colors.warning}
      Icone={AlertTriangle}
      text1={text1}
      text2={text2}
    />
  ),
};

const styles = StyleSheet.create({
  container: {
    width: '90%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderLeftWidth: 5,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: theme.colors.navy,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 8,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textos: {
    flex: 1,
  },
  titulo: {
    fontFamily: theme.fonts.bold,
    fontSize: 14,
    color: theme.colors.navy,
  },
  mensagem: {
    fontFamily: theme.fonts.regular,
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
});