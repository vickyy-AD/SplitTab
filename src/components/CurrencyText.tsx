import React from 'react';
import {Text, StyleSheet, TextStyle} from 'react-native';
import {formatCurrency} from '@/utils/currency';
import {Currency} from '@/types/models';

interface Props {
  amount: number;
  currency: Currency;
  style?: TextStyle;
  positiveColor?: string;
  negativeColor?: string;
  showSign?: boolean;
}

/**
 * Renders a formatted currency amount with color coding for positive/negative values.
 */
export default function CurrencyText({
  amount,
  currency,
  style,
  positiveColor = '#27ae60',
  negativeColor = '#e74c3c',
  showSign = false,
}: Props) {
  const color = amount >= 0 ? positiveColor : negativeColor;
  const sign = showSign && amount > 0 ? '+' : '';
  return (
    <Text style={[styles.text, {color}, style]}>
      {sign}{formatCurrency(amount, currency)}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontWeight: '600',
    fontSize: 15,
  },
});
