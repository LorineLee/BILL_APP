import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useState, useEffect } from 'react';
import { useTransactionStore } from '@/store/useTransactionStore';
import { TransactionItem } from '@/components/TransactionItem';
import { BarChart } from 'react-native-gifted-charts';
import { formatCurrency, getDateRange } from '@/utils/format';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function StatisticsScreen() {
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month');
  const { transactions, loadTransactionsByDateRange, isLoading, deleteTransaction } =
    useTransactionStore();

  useEffect(() => {
    const { start, end } = getDateRange(period);
    loadTransactionsByDateRange(start, end);
  }, [period]);

  // 准备图表数据
  const chartData = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => {
      const date = t.date.substring(0, 10);
      acc[date] = (acc[date] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

  const chartBarData = Object.entries(chartData)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7) // 只显示最近7天
    .map(([label, value]) => ({
      value,
      label: label.substring(5), // 显示 MM-DD
      frontColor: '#ec4899',
    }));

  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const periodLabels = {
    week: '每周',
    month: '每月',
    year: '每年',
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 顶部栏 */}
      <LinearGradient
        colors={['#ec4899', '#f472b6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>统计</Text>
        
        {/* 时间周期切换 */}
        <View style={styles.periodSelector}>
          {(['week', 'month', 'year'] as const).map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => setPeriod(p)}
              style={[
                styles.periodButton,
                period === p && styles.periodButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.periodButtonText,
                  period === p && styles.periodButtonTextActive,
                ]}
              >
                {periodLabels[p]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* 统计数据卡片 */}
        <View style={styles.statsCards}>
          <View style={styles.statCard}>
            <LinearGradient
              colors={['#10b981', '#34d399']}
              style={styles.statCardGradient}
            >
              <Text style={styles.statCardLabel}>总收入</Text>
              <Text style={styles.statCardValue}>{formatCurrency(totalIncome)}</Text>
            </LinearGradient>
          </View>

          <View style={styles.statCard}>
            <LinearGradient
              colors={['#ef4444', '#f87171']}
              style={styles.statCardGradient}
            >
              <Text style={styles.statCardLabel}>总支出</Text>
              <Text style={styles.statCardValue}>{formatCurrency(totalExpense)}</Text>
            </LinearGradient>
          </View>
        </View>

        {/* 图表区域 */}
        {chartBarData.length > 0 ? (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>支出趋势</Text>
            <View style={styles.chartContainer}>
              <BarChart
                data={chartBarData}
                width={300}
                height={220}
                barWidth={24}
                spacing={14}
                roundedTop
                roundedBottom
                hideRules
                xAxisThickness={0}
                yAxisThickness={0}
                yAxisTextStyle={{ color: '#6b7280', fontSize: 11 }}
                labelWidth={35}
                xAxisLabelTextStyle={{ color: '#6b7280', fontSize: 11 }}
                noOfSections={4}
              />
            </View>
          </View>
        ) : (
          <View style={styles.emptyChart}>
            <Text style={styles.emptyChartText}>暂无图表数据</Text>
          </View>
        )}

        {/* 账单列表 */}
        <View style={styles.transactionsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>账单列表</Text>
            <Text style={styles.sectionSubtitle}>
              共 {transactions.length} 笔交易
            </Text>
          </View>

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>加载中...</Text>
            </View>
          ) : transactions.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>暂无数据</Text>
            </View>
          ) : (
            <View style={styles.transactionsList}>
              {transactions.map((transaction) => (
                <TransactionItem
                  key={transaction.id}
                  transaction={transaction}
                  onDelete={async (t) => {
                    await deleteTransaction(t.id);
                  }}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    paddingTop: 12,
    paddingBottom: 24,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 20,
  },
  periodSelector: {
    flexDirection: 'row',
    gap: 12,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodButtonActive: {
    backgroundColor: '#ffffff',
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  periodButtonTextActive: {
    color: '#ec4899',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingBottom: 20,
  },
  statsCards: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
    gap: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  statCardGradient: {
    padding: 20,
    alignItems: 'center',
  },
  statCardLabel: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 8,
  },
  statCardValue: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  chartCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 20,
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyChart: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 40,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  emptyChartText: {
    fontSize: 14,
    color: '#6b7280',
  },
  transactionsSection: {
    marginHorizontal: 20,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
  },
  transactionsList: {
    gap: 12,
  },
});
