/**
 * ChartBar – Raw SVG bar chart using react-native-svg
 *
 * Renders a single bar for a bar chart.
 * Compose multiple ChartBar components in a Row to form a bar chart.
 */
import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {Rect, Svg} from 'react-native-svg';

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
  color = '#6C5CE7',
  barWidth = 32,
  maxHeight = 160,
}: Props) {
  const barHeight = maxValue > 0 ? (value / maxValue) * maxHeight : 0;

  return (
    <View style={styles.container}>
      <Svg width={barWidth} height={maxHeight}>
        <Rect
          x={0}
          y={maxHeight - barHeight}
          width={barWidth}
          height={barHeight}
          rx={4}
          fill={color}
        />
      </Svg>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {alignItems: 'center', marginHorizontal: 4},
  label: {fontSize: 11, color: '#666', marginTop: 4},
});
