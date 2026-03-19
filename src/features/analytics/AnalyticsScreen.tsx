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
  const {user} = useAuthStore();
  const [monthlyData, setMonthlyData] = useState<MonthData[]>([]);
  const [categoryData, setCategoryData] = useState<DoughnutSegment[]>([]);
  const [topCategory, setTopCategory] = useState<Category | null>(null);
  const [totalPaid, setTotalPaid] = useState(0);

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

      for (let i = 5; i >= 0; i--) {
        const d = subMonths(new Date(), i);
        const label = format(d, 'MMM');
        const from = startOfMonth(d).toISOString();
        const to = endOfMonth(d).toISOString();
        const expenses = await expenseRepository.getAllForDateRange(from, to);

        let monthTotal = 0;
        for (const exp of expenses) {
          monthTotal += exp.amount;
          catTotals[exp.category] += exp.amount;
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
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.heading}>Analytics</Text>

        {/* Bar chart */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Monthly Spend (Last 6 Months)</Text>
          <View style={styles.barChart}>
            {monthlyData.map(m => (
              <ChartBar
                key={m.label}
                value={m.total}
                maxValue={maxMonthly}
                label={m.label}
                color="#6C5CE7"
                barWidth={36}
                maxHeight={140}
              />
            ))}
          </View>
        </View>

        {/* Doughnut chart */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Category Breakdown</Text>
          <View style={styles.doughnutRow}>
            <ChartDoughnut data={categoryData} size={180} thickness={36} centerLabel={topCategory ?? ''} />
            <View style={styles.legend}>
              {categoryData.map(seg => {
                const meta = getCategoryMeta(seg.label as Category);
                return (
                  <View key={seg.label} style={styles.legendItem}>
                    <View style={[styles.legendDot, {backgroundColor: seg.color}]} />
                    <Text style={styles.legendLabel}>{meta.emoji} {seg.label}</Text>
                    <Text style={styles.legendValue}>
                      {formatCurrency(seg.value, user?.preferredCurrency ?? 'INR')}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* Summary */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Summary</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Top Category</Text>
              <Text style={styles.summaryValue}>
                {topCategory ? getCategoryMeta(topCategory).emoji + ' ' + topCategory : '—'}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Total Paid</Text>
              <Text style={styles.summaryValue}>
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
  safe: {flex: 1, backgroundColor: '#f8f8fc'},
  container: {padding: 16, paddingBottom: 48},
  heading: {fontSize: 28, fontWeight: '800', color: '#1a1a2e', marginBottom: 16},
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.07,
    shadowRadius: 6,
  },
  cardTitle: {fontSize: 14, fontWeight: '700', color: '#333', marginBottom: 16},
  barChart: {flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around'},
  doughnutRow: {flexDirection: 'row', alignItems: 'center', gap: 16},
  legend: {flex: 1, gap: 8},
  legendItem: {flexDirection: 'row', alignItems: 'center', gap: 6},
  legendDot: {width: 10, height: 10, borderRadius: 5},
  legendLabel: {flex: 1, fontSize: 13, color: '#555'},
  legendValue: {fontSize: 12, fontWeight: '700', color: '#333'},
  summaryRow: {flexDirection: 'row', gap: 12},
  summaryItem: {flex: 1, backgroundColor: '#f9f9ff', borderRadius: 12, padding: 14},
  summaryLabel: {fontSize: 12, color: '#999', marginBottom: 4},
  summaryValue: {fontSize: 16, fontWeight: '800', color: '#6C5CE7'},
});
