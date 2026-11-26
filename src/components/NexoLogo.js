import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Circle, Line } from 'react-native-svg';
import { theme } from '../theme/theme';

export function NexoLogo({ negativa = false, apenasIcone = false, tamanho = 40 }) {
  const corNexo = negativa ? theme.colors.white : theme.colors.navy;
  const corTempo = negativa ? theme.colors.amber : theme.colors.teal;

  return (
    <View style={styles.container}>
      <Svg width={tamanho} height={tamanho} viewBox="0 0 64 64">
        <Rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill={negativa ? theme.colors.white : theme.colors.navy}
        />
        <Path
          d="M32 14C23.7 14 17 20.7 17 29C17 39.5 32 52 32 52C32 52 47 39.5 47 29C47 20.7 40.3 14 32 14Z"
          fill={negativa ? theme.colors.navy : theme.colors.white}
        />
        <Circle
          cx="32"
          cy="29"
          r="9"
          fill={negativa ? theme.colors.white : theme.colors.navy}
        />
        <Line
          x1="32"
          y1="29"
          x2="32"
          y2="23"
          stroke={theme.colors.amber}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <Line
          x1="32"
          y1="29"
          x2="36.5"
          y2="31.5"
          stroke={theme.colors.amber}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <Circle cx="32" cy="29" r="2.6" fill={theme.colors.teal} />
      </Svg>

      {!apenasIcone && (
        <View style={styles.wordmark}>
          <Text style={[styles.nexo, { color: corNexo }]}>NEXO</Text>
          <Text style={[styles.tempo, { color: corTempo }]}>TEMPO</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordmark: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nexo: {
    fontFamily: theme.fonts.bold,
    fontSize: 22,
    letterSpacing: 0.5,
  },
  tempo: {
    fontFamily: theme.fonts.bold,
    fontSize: 22,
    letterSpacing: 0.5,
  },
});