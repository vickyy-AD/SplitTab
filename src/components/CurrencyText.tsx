import React from 'react';
import {Text, StyleSheet, TextStyle} from 'react-native';
import {formatCurrency} from '@/utils/currency';
import {Currency} from '@/types/models';
import {useTheme} from '@/theme/ThemeContext';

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
  positiveColor,
  negativeColor,
  showSign = false,
}: Props) {
  const {colors} = useTheme();
  
  const finalPositive = positiveColor || colors.success;
  const finalNegative = negativeColor || colors.error;
  
  const color = amount >= 0 ? finalPositive : finalNegative;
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
