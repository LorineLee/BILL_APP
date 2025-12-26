import { View, Text } from 'react-native';
import { formatCurrency } from '@/utils/format';

interface BalanceCardProps {
  totalBalance: number;
  totalIncome: number;
  totalExpense: number;
}

export function BalanceCard({ totalBalance, totalIncome, totalExpense }: BalanceCardProps) {
  return (
    <View className="bg-white dark:bg-gray-800 rounded-2xl p-6 mx-4 mb-4 shadow-sm">
      <Text className="text-gray-500 dark:text-gray-400 text-sm mb-2">总余额</Text>
      <Text className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
        {formatCurrency(totalBalance)}
      </Text>

      <View className="flex-row justify-between">
        <View className="flex-1">
          <Text className="text-gray-500 dark:text-gray-400 text-xs mb-1">收入</Text>
          <Text className="text-lg font-semibold text-green-600 dark:text-green-400">
            {formatCurrency(totalIncome)}
          </Text>
        </View>

        <View className="flex-1 items-end">
          <Text className="text-gray-500 dark:text-gray-400 text-xs mb-1">支出</Text>
          <Text className="text-lg font-semibold text-red-600 dark:text-red-400">
            {formatCurrency(totalExpense)}
          </Text>
        </View>
      </View>
    </View>
  );
}





