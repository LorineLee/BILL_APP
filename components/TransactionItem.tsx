import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { Transaction } from '@/db/sqlite/schema';
import { formatCurrency, formatRelativeTime } from '@/utils/format';
import { getCategoryById } from '@/utils/categories';

interface TransactionItemProps {
  transaction: Transaction;
  onPress?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
}

export function TransactionItem({ transaction, onPress, onDelete }: TransactionItemProps) {
  const category = getCategoryById(transaction.category, transaction.type);
  const Icon = category?.icon;

  const isIncome = transaction.type === 'income';

  const renderRightActions = () => (
    <TouchableOpacity
      style={styles.deleteButton}
      activeOpacity={0.8}
      onPress={() => onDelete?.(transaction)}
    >
      <Text style={styles.deleteButtonText}>删除</Text>
    </TouchableOpacity>
  );

  return (
    <Swipeable renderRightActions={onDelete ? renderRightActions : undefined}>
      <TouchableOpacity
        onPress={() => onPress?.(transaction)}
        style={styles.container}
        activeOpacity={0.7}
      >
        {Icon && (
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: `${category.color}15` },
            ]}
          >
            <Icon size={24} color={category.color} />
          </View>
        )}

        <View style={styles.content}>
          <Text style={styles.categoryName}>
            {category?.name || transaction.category}
          </Text>
          {transaction.description && (
            <Text style={styles.description} numberOfLines={1}>
              {transaction.description}
            </Text>
          )}
          <Text style={styles.date}>
            {formatRelativeTime(transaction.date)}
          </Text>
        </View>

        <Text style={[styles.amount, isIncome ? styles.incomeAmount : styles.expenseAmount]}>
          {isIncome ? '+' : '-'}
          {formatCurrency(transaction.amount)}
        </Text>
      </TouchableOpacity>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
    marginRight: 12,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  date: {
    fontSize: 12,
    color: '#9ca3af',
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  incomeAmount: {
    color: '#10b981',
  },
  expenseAmount: {
    color: '#ef4444',
  },
  deleteButton: {
    marginHorizontal: 20,
    marginBottom: 12,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    borderRadius: 16,
    backgroundColor: '#ef4444',
  },
  deleteButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
