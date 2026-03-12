import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { S } from '@/constants/theme';

interface ProgressRingProps {
  progress: number;   // 0–1
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  activeColor?: string;
  label?: string;
  labelColor?: string;
}

export function ProgressRing({
  progress,
  size = 80,
  strokeWidth = 4,
  trackColor = S.borderDark,
  activeColor = S.greenBright,
  label,
  labelColor = S.textOnDark,
}: ProgressRingProps) {
  const r = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const clampedProgress = Math.min(Math.max(progress, 0), 1);
  const strokeDashoffset = circumference * (1 - clampedProgress);
  const displayLabel = label ?? `${Math.round(clampedProgress * 100)}%`;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg
        width={size}
        height={size}
        style={StyleSheet.absoluteFill}
      >
        {/* Track */}
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        {/* Progress arc — rotated so start = 12 o'clock */}
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={activeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${cx}, ${cy}`}
        />
      </Svg>

      {/* Center label */}
      <Text style={[styles.label, { color: labelColor, fontSize: size * 0.155 }]}>
        {displayLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '700',
    letterSpacing: -0.3,
  },
});
