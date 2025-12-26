import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { LinearGradient } from 'expo-linear-gradient';
import { TrendingUp, TrendingDown, Wallet, Calendar, FileText } from 'lucide-react-native';
import { useTransactionStore } from '@/store/useTransactionStore';
import { useAccountStore } from '@/store/useAccountStore';
import { CategoryPicker } from '@/components/CategoryPicker';
import { Category, getCategoryById } from '@/utils/categories';
import { formatDate } from '@/utils/format';
import { toast } from 'sonner-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AddTransactionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    type?: string;
    amount?: string;
    category?: string;
    description?: string;
    date?: string;
  }>();
  const { addTransaction } = useTransactionStore();
  const { accounts } = useAccountStore();

  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [accountId, setAccountId] = useState<string>(accounts[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [description, setDescription] = useState('');

  // 从路由参数预填数据
  // 从路由参数预填数据
  useEffect(() => {
    if (params.type) {
      setType(params.type as 'income' | 'expense');
    }
    if (params.amount) {
      setAmount(params.amount);
    }
    if (params.category && params.type) {
      const category = getCategoryById(params.category, params.type as 'income' | 'expense');
      if (category) {
        setSelectedCategory(category);
      }
    }
    if (params.description) {
      setDescription(params.description);
    }
    if (params.date) {
      setDate(new Date(params.date));
    }
  }, [params]);

  // 初始化账户ID
  useEffect(() => {
    if (accounts.length > 0 && !accountId) {
      setAccountId(accounts[0].id);
    }
  }, [accounts, accountId]);

  const handleSubmit = async () => {
    if (!selectedCategory) {
      toast.error('请选择类别');
      return;
    }

    if (!accountId) {
      toast.error('请选择账户');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast.error('请输入有效的金额');
      return;
    }

    try {
      await addTransaction({
        type,
        category: selectedCategory.id,
        account_id: accountId,
        amount: parseFloat(amount),
        date: formatDate(date),
        description: description || undefined,
      });

      toast.success('添加成功');
      router.back();
    } catch (error) {
      toast.error('添加失败，请重试');
      console.error(error);
    }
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
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backButtonText}>取消</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>添加交易</Text>
          <View style={styles.placeholder} />
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* 类型选择 */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>交易类型</Text>
          <View style={styles.typeSelector}>
            <TouchableOpacity
              onPress={() => {
                setType('expense');
                setSelectedCategory(null);
              }}
              style={[styles.typeButton, type === 'expense' && styles.typeButtonActive]}
              activeOpacity={0.7}
            >
              {type === 'expense' ? (
                <LinearGradient
                  colors={['#ef4444', '#f87171']}
                  style={styles.typeButtonGradient}
                >
                  <TrendingDown size={20} color="#ffffff" />
                  <Text style={styles.typeButtonTextActive}>支出</Text>
                </LinearGradient>
              ) : (
                <>
                  <TrendingDown size={20} color="#6b7280" />
                  <Text style={styles.typeButtonText}>支出</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setType('income');
                setSelectedCategory(null);
              }}
              style={[styles.typeButton, type === 'income' && styles.typeButtonActive]}
              activeOpacity={0.7}
            >
              {type === 'income' ? (
                <LinearGradient
                  colors={['#10b981', '#34d399']}
                  style={styles.typeButtonGradient}
                >
                  <TrendingUp size={20} color="#ffffff" />
                  <Text style={styles.typeButtonTextActive}>收入</Text>
                </LinearGradient>
              ) : (
                <>
                  <TrendingUp size={20} color="#6b7280" />
                  <Text style={styles.typeButtonText}>收入</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* 类别选择 */}
        <View style={styles.section}>
          <CategoryPicker
            type={type}
            selectedCategoryId={selectedCategory?.id}
            onSelect={setSelectedCategory}
          />
        </View>

        {/* 账户选择 */}
        {accounts.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>选择账户</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.accountsScroll}>
              <View style={styles.accountsContainer}>
                {accounts.map((account) => (
                  <TouchableOpacity
                    key={account.id}
                    onPress={() => setAccountId(account.id)}
                    style={[
                      styles.accountButton,
                      accountId === account.id && styles.accountButtonActive,
                    ]}
                    activeOpacity={0.7}
                  >
                    {accountId === account.id ? (
                      <LinearGradient
                        colors={['#ec4899', '#f472b6']}
                        style={styles.accountButtonGradient}
                      >
                        <Wallet size={18} color="#ffffff" />
                        <Text style={styles.accountButtonTextActive}>{account.account_name}</Text>
                      </LinearGradient>
                    ) : (
                      <>
                        <Wallet size={18} color="#6b7280" />
                        <Text style={styles.accountButtonText}>{account.account_name}</Text>
                      </>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* 金额输入 */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>金额</Text>
          <View style={styles.inputContainer}>
            <Text style={styles.currencySymbol}>¥</Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor="#9ca3af"
              keyboardType="decimal-pad"
              style={styles.amountInput}
            />
          </View>
        </View>

        {/* 日期选择 */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>日期</Text>
          <TouchableOpacity
            onPress={() => setShowDatePicker(true)}
            style={styles.inputContainer}
            activeOpacity={0.7}
          >
            <Calendar size={24} color="#9ca3af" style={styles.inputIcon} />
            <Text style={styles.dateText}>{formatDate(date)}</Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) {
                  setDate(selectedDate);
                }
              }}
            />
          )}
        </View>

        {/* 描述输入 */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>备注（可选）</Text>
          <View style={styles.descriptionContainer}>
            <FileText size={20} color="#9ca3af" style={styles.descriptionIcon} />
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="添加备注说明..."
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={4}
              style={styles.descriptionInput}
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* 提交按钮 */}
        <TouchableOpacity
          onPress={handleSubmit}
          style={styles.submitButton}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#ec4899', '#f472b6']}
            style={styles.submitButtonGradient}
          >
            <Text style={styles.submitButtonText}>保存</Text>
          </LinearGradient>
        </TouchableOpacity>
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
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  backButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  placeholder: {
    width: 60,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  typeButtonActive: {
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  typeButtonGradient: {
    flex: 1,
    height: '100%',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  typeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  typeButtonTextActive: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  accountsScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  accountsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  accountButton: {
    minWidth: 60,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  accountButtonActive: {
    overflow: 'hidden',
  },
  accountButtonGradient: {
    minWidth: 60,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  accountButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
    flexShrink: 0,
  },
  accountButtonTextActive: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    flexShrink: 0,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  inputIcon: {
    marginRight: 12,
  },
  currencySymbol: {
    marginRight: 12,
    fontSize: 22,
    fontWeight: '600',
    color: '#9ca3af',
  },
  amountInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
  },
  dateText: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  descriptionContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  descriptionIcon: {
    marginRight: 12,
    marginTop: 4,
  },
  descriptionInput: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    minHeight: 100,
  },
  submitButton: {
    borderRadius: 20,
    overflow: 'hidden',
    marginTop: 8,
    shadowColor: '#ec4899',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  submitButtonGradient: {
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
