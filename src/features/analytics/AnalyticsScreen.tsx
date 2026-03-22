import React, {useEffect, useState} from 'react';
import {View, Text, ScrollView, StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useExpensesStore} from '@/store/expenses.store';
import {useAuthStore} from '@/store/auth.store';
import {useGroupsStore} from '@/store/groups.store';
import {expenseRepository} from '@/database/repositories/expenseRepository';
import {Expense, Category} from '@/types/models';
import {formatCurrency} from '@/utils/currency';
import ChartBar from '@/components/ChartBar';
import ChartDoughnut, {DoughnutSegment} from '@/components/ChartDoughnut';
import {subMonths, format, startOfMonth, endOfMonth} from 'date-fns';
import {getCategoryMeta} from '@/constants/categories';
import {useTheme} from '@/theme/ThemeContext';
import {exchangeRateRepository} from '@/database/repositories/exchangeRateRepository';
import {convertAmount as convertSync} from '@/utils/currencyConverter';

const CATEGORY_COLORS: Record<Category, string> = {
  Food: '#FF6B6B',
  Travel: '#4ECDC4',
  Utilities: '#45B7D1',
  Entertainment: '#F7DC6F',
  Other: '#96CEB4',
};

interface MonthData {
  label: string;
  total: number;
}

export default function AnalyticsScreen() {
  const {colors, isDark} = useTheme();
  const {user} = useAuthStore();
  const [monthlyData, setMonthlyData] = useState<MonthData[]>([]);
  const [categoryData, setCategoryData] = useState<DoughnutSegment[]>([]);
  const [topCategory, setTopCategory] = useState<Category | null>(null);
  const [totalPaid, setTotalPaid] = useState(0);
  const [ratesMap, setRatesMap] = useState<Record<string, number>>({});

  useEffect(() => {
    (async () => {
      if (!user) {return;}
      const months: MonthData[] = [];
      const catTotals: Record<Category, number> = {
        Food: 0,
        Travel: 0,
        Utilities: 0,
        Entertainment: 0,
        Other: 0,
      };

      const rates = await exchangeRateRepository.getAllLatest();
      setRatesMap(rates);
      const prefCurrency = user.preferredCurrency ?? 'INR';

      for (let i = 5; i >= 0; i--) {
        const d = subMonths(new Date(), i);
        const label = format(d, 'MMM');
        const from = startOfMonth(d).toISOString();
        const to = endOfMonth(d).toISOString();
        const expenses = await expenseRepository.getAllForDateRange(from, to);

        let monthTotal = 0;
        for (const exp of expenses) {
          const converted = convertSync(exp.amount, exp.currency as any, prefCurrency, rates);
          monthTotal += converted;
          catTotals[exp.category] += converted;
        }
        months.push({label, total: monthTotal});
      }

      setMonthlyData(months);

      const totalAllTime = Object.values(catTotals).reduce((s, v) => s + (v ?? 0), 0);
      setTotalPaid(totalAllTime);

      const segments: DoughnutSegment[] = (Object.entries(catTotals) as [Category, number][])
        .filter(([_, val]) => val > 0)
        .map(([cat, val]) => ({
          value: val,
          color: CATEGORY_COLORS[cat],
          label: cat,
        }),
      );
      setCategoryData(segments);

      const top = segments.sort((a, b) => b.value - a.value)[0];
      setTopCategory(top ? (top.label as Category) : null);
    })();
  }, [user]);

  const maxMonthly = Math.max(...monthlyData.map(m => m.total), 1);

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={[styles.heading, {color: colors.text}]}>Analytics</Text>

        {/* Bar chart */}
        <View style={[styles.card, {backgroundColor: colors.card, shadowColor: colors.shadow, shadowOpacity: isDark ? 0.3 : 0.08}]}>
          <Text style={[styles.cardTitle, {color: colors.text}]}>Monthly Spend</Text>
          <View style={styles.barChart}>
            {monthlyData.map(m => (
              <ChartBar
                key={m.label}
                value={m.total}
                maxValue={maxMonthly}
                label={m.label}
                color={colors.primary}
                barWidth={36}
                maxHeight={140}
              />
            ))}
          </View>
        </View>

        {/* Doughnut chart */}
        <View style={[styles.card, {backgroundColor: colors.card, shadowColor: colors.shadow, shadowOpacity: isDark ? 0.3 : 0.08}]}>
          <Text style={[styles.cardTitle, {color: colors.text}]}>Category Breakdown</Text>
          <View style={styles.doughnutRow}>
            <View style={styles.doughnutContainer}>
              <ChartDoughnut data={categoryData} size={160} thickness={32} centerLabel={topCategory ?? ''} />
            </View>
            <View style={styles.legend}>
              {categoryData.slice(0, 4).map(seg => {
                const meta = getCategoryMeta(seg.label as Category);
                return (
                  <View key={seg.label} style={styles.legendItem}>
                    <View style={[styles.legendDot, {backgroundColor: seg.color}]} />
                    <Text style={[styles.legendLabel, {color: colors.subText}]} numberOfLines={1}>{meta.emoji} {seg.label}</Text>
                    <Text style={[styles.legendValue, {color: colors.text}]}>
                      {formatCurrency(seg.value, user?.preferredCurrency ?? 'INR')}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* Summary */}
        <View style={[styles.card, {backgroundColor: colors.card, shadowColor: colors.shadow, shadowOpacity: isDark ? 0.3 : 0.08}]}>
          <Text style={[styles.cardTitle, {color: colors.text}]}>Key Insights</Text>
          <View style={styles.summaryRow}>
            <View style={[styles.summaryItem, {backgroundColor: colors.background}]}>
              <Text style={[styles.summaryLabel, {color: colors.subText}]}>Top Spending</Text>
              <Text style={[styles.summaryValue, {color: colors.primary}]}>
                {topCategory ? getCategoryMeta(topCategory).emoji + ' ' + topCategory : '—'}
              </Text>
            </View>
            <View style={[styles.summaryItem, {backgroundColor: colors.background}]}>
              <Text style={[styles.summaryLabel, {color: colors.subText}]}>Total Paid</Text>
              <Text style={[styles.summaryValue, {color: colors.primary}]}>
                {formatCurrency(totalPaid, user?.preferredCurrency ?? 'INR')}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  container: {padding: 16, paddingBottom: 48},
  heading: {fontSize: 32, fontWeight: '900', marginBottom: 24, letterSpacing: -0.5},
  card: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowRadius: 10,
  },
  cardTitle: {fontSize: 15, fontWeight: '800', marginBottom: 20, textTransform: 'uppercase', letterSpacing: 1},
  barChart: {flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 160},
  doughnutRow: {flexDirection: 'row', alignItems: 'center', gap: 20},
  doughnutContainer: {width: 160, height: 160, alignItems: 'center', justifyContent: 'center'},
  legend: {flex: 1, gap: 10},
  legendItem: {flexDirection: 'row', alignItems: 'center', gap: 8},
  legendDot: {width: 10, height: 10, borderRadius: 5},
  legendLabel: {flex: 1, fontSize: 13, fontWeight: '600'},
  legendValue: {fontSize: 12, fontWeight: '800'},
  summaryRow: {flexDirection: 'row', gap: 12},
  summaryItem: {flex: 1, borderRadius: 16, padding: 16},
  summaryLabel: {fontSize: 12, fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5},
  summaryValue: {fontSize: 18, fontWeight: '900'},
});
