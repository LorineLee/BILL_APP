import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { Account } from '@/db/sqlite/schema';
import { formatCurrency } from '@/utils/format';
import { Wallet } from 'lucide-react-native';

interface AccountItemProps {
  account: Account;
  onPress?: (account: Account) => void;
  onDelete?: (account: Account) => void;
}

export function AccountItem({ account, onPress, onDelete }: AccountItemProps) {
  const renderRightActions = () => (
    <TouchableOpacity
      style={styles.deleteButton}
      activeOpacity={0.8}
      onPress={() => onDelete?.(account)}
    >
      <Text style={styles.deleteButtonText}>删除</Text>
    </TouchableOpacity>
  );

  return (
    <Swipeable renderRightActions={onDelete ? renderRightActions : undefined}>
      <TouchableOpacity
        onPress={() => onPress?.(account)}
        style={styles.container}
        activeOpacity={0.7}
      >
        <View style={styles.iconContainer}>
          <Wallet size={28} color="#ec4899" />
        </View>

        <View style={styles.content}>
          <Text style={styles.accountName}>{account.account_name}</Text>
          <Text style={styles.accountLabel}>账户余额</Text>
        </View>

        <View style={styles.balanceContainer}>
          <Text style={styles.balance}>{formatCurrency(account.balance)}</Text>
        </View>
      </TouchableOpacity>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fce7f3',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  content: {
    flex: 1,
    marginRight: 12,
  },
  accountName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  accountLabel: {
    fontSize: 13,
    color: '#6b7280',
  },
  balanceContainer: {
    alignItems: 'flex-end',
  },
  balance: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  deleteButton: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    borderRadius: 20,
    backgroundColor: '#ef4444',
    marginBottom: 16,
    marginLeft: 8,
  },
  deleteButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
