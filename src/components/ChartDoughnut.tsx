/**
 * ChartDoughnut – Raw SVG doughnut chart using react-native-svg.
 *
 * Renders a segmented doughnut ring from a list of {value, color} data points.
 */
import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {Svg, Path, G} from 'react-native-svg';

export interface DoughnutSegment {
  value: number;
  color: string;
  label: string;
}

interface Props {
  data: DoughnutSegment[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad)};
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
): string {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

export default function ChartDoughnut({
  data,
  size = 200,
  thickness = 36,
  centerLabel,
}: Props) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = (size - thickness) / 2;
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) {return null;}

  let currentAngle = 0;
  const paths = data.map((seg, i) => {
    const sweep = (seg.value / total) * 360;
    const start = currentAngle;
    const end = currentAngle + sweep - 1; // -1 gap for visual separation
    currentAngle += sweep;
    const d = describeArc(cx, cy, radius, start, end);
    return <Path key={i} d={d} stroke={seg.color} strokeWidth={thickness} fill="none" />;
  });

  return (
    <View style={styles.wrapper}>
      <Svg width={size} height={size}>
        <G>{paths}</G>
      </Svg>
      {centerLabel ? (
        <View style={[styles.center, {width: size, height: size}]}>
          <Text style={styles.centerText}>{centerLabel}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {position: 'relative', alignItems: 'center'},
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {fontSize: 14, fontWeight: '700', color: '#333'},
});
