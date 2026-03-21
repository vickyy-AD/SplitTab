import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {Rect, Svg} from 'react-native-svg';
import {useTheme} from '@/theme/ThemeContext';

interface Props {
  value: number;
  maxValue: number;
  label: string;
  color?: string;
  barWidth?: number;
  maxHeight?: number;
}

export default function ChartBar({
  value,
  maxValue,
  label,
  color,
  barWidth = 32,
  maxHeight = 160,
}: Props) {
  const {colors} = useTheme();
  const barHeight = maxValue > 0 ? (value / maxValue) * maxHeight : 0;
  const finalColor = color || colors.primary;

  return (
    <View style={styles.container}>
      <Svg width={barWidth} height={maxHeight}>
        <Rect
          x={0}
          y={maxHeight - barHeight}
          width={barWidth}
          height={barHeight}
          rx={6}
          fill={finalColor}
        />
      </Svg>
      <Text style={[styles.label, {color: colors.subText}]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {alignItems: 'center', marginHorizontal: 4},
  label: {fontSize: 11, fontWeight: '700', marginTop: 8},
});
