import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Wallet } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccountStore } from '@/store/useAccountStore';
import { toast } from 'sonner-native';

export default function AddAccountScreen() {
  const router = useRouter();
  const { addAccount } = useAccountStore();

  const [accountName, setAccountName] = useState('');
  const [initialBalance, setInitialBalance] = useState('');
  const [icon, setIcon] = useState('wallet'); // 简化处理，后续可以扩展为图标选择器

  const handleSubmit = async () => {
    if (!accountName.trim()) {
      toast.error('请输入账户名称');
      return;
    }

    if (!initialBalance || parseFloat(initialBalance) < 0) {
      toast.error('请输入有效的初始余额');
      return;
    }

    try {
      await addAccount({
        account_name: accountName.trim(),
        balance: parseFloat(initialBalance) || 0,
        icon,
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
          <Text style={styles.headerTitle}>添加账户</Text>
          <View style={styles.placeholder} />
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* 图标显示（简化版） */}
        <View style={styles.iconSection}>
          <View style={styles.iconCircle}>
            <Wallet size={40} color="#f472b6" />
          </View>
          <Text style={styles.iconLabel}>账户图标</Text>
        </View>

        {/* 账户名称 */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>账户名称</Text>
          <View style={styles.inputContainer}>
            <TextInput
              value={accountName}
              onChangeText={setAccountName}
              placeholder="例如：支付宝、微信、银行卡"
              placeholderTextColor="#9ca3af"
              style={styles.input}
            />
          </View>
        </View>

        {/* 初始余额 */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>初始余额</Text>
          <View style={styles.inputContainer}>
            <Text style={styles.currencySymbol}>¥</Text>
            <TextInput
              value={initialBalance}
              onChangeText={setInitialBalance}
              placeholder="0.00"
              placeholderTextColor="#9ca3af"
              keyboardType="decimal-pad"
              style={styles.input}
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
  iconSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fce7f3',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  iconLabel: {
    fontSize: 13,
    color: '#6b7280',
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
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  currencySymbol: {
    marginRight: 8,
    fontSize: 18,
    fontWeight: '600',
    color: '#9ca3af',
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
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


