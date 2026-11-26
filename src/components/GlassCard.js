import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

export function GlassCard({
  children,
  style,
  contentStyle,
  intensity = 38,
  tint = 'dark',
  borderRadius = 24,
}) {
  return (
    <View style={[styles.outer, { borderRadius }, style]}>
      <BlurView
        intensity={Platform.OS === 'ios' ? intensity : Math.min(intensity + 18, 80)}
        tint={tint}
        style={[styles.blur, { borderRadius }]}
      >
        <LinearGradient
          colors={[
            'rgba(255, 255, 255, 0.16)',
            'rgba(255, 255, 255, 0.05)',
            'rgba(255, 255, 255, 0.02)',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradient, { borderRadius }, contentStyle]}
        >
          {children}
        </LinearGradient>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(19, 42, 58, 0.34)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 10,
  },
  blur: {
    width: '100%',
    overflow: 'hidden',
  },
  gradient: {
    padding: 18,
  },
});