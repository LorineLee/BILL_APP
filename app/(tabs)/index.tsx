import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { Search, Mail, TrendingUp, TrendingDown, Wallet } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAccountStore } from '@/store/useAccountStore';
import { useTransactionStore } from '@/store/useTransactionStore';
import { TransactionItem } from '@/components/TransactionItem';
import { FloatingActionButton } from '@/components/FloatingActionButton';
import { useUser } from '@/contexts/AuthContext';
import { initDatabase } from '@/db/sqlite/database';
import { formatCurrency } from '@/utils/format';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  handleTextInputRecognition,
  handleVoiceInputRecognition,
  handleCameraInputRecognition,
  processTextRecognition,
  processVoiceRecognitionResult,
} from '@/utils/ai-input-handlers';
import TextInputModal from '../(modals)/text-input';
import VoiceRecordingModal from '../(modals)/voice-recording';

export default function HomeScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [showTextInputModal, setShowTextInputModal] = useState(false);
  const [showVoiceRecordingModal, setShowVoiceRecordingModal] = useState(false);
  const { user, isLoaded } = useUser();
  
  const { accounts, loadAccounts, getTotalBalance } = useAccountStore();
  const {
    transactions,
    loadTransactions,
    getTotalIncome,
    getTotalExpense,
    deleteTransaction,
  } = useTransactionStore();

  useEffect(() => {
    if (isLoaded && !user) {
      router.replace('/(auth)/sign-in');
    }
  }, [isLoaded, user]);

  useEffect(() => {
    const initializeData = async () => {
      const database = await initDatabase();
      
      if (database) {
        // iOS/Android平台：初始化本地数据库后，执行数据同步
        const { performFullSync } = await import('@/lib/sync');
        try {
          await performFullSync();
        } catch (error) {
          console.error('数据同步失败:', error);
        }
        loadAccounts();
        loadTransactions();
      } else {
        // Web平台：直接从云端加载数据
        loadAccounts();
        loadTransactions();
      }
    };
    
    initializeData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // 先执行数据同步
      const { performFullSync } = await import('@/lib/sync');
      await performFullSync();
      // 然后刷新数据
      await Promise.all([loadAccounts(), loadTransactions()]);
    } catch (error) {
      console.error('刷新数据失败:', error);
      // 即使同步失败，也尝试加载本地数据
      await Promise.all([loadAccounts(), loadTransactions()]);
    } finally {
      setRefreshing(false);
    }
  };

  const totalBalance = getTotalBalance();
  const totalIncome = getTotalIncome();
  const totalExpense = getTotalExpense();
  
  // 获取最近10条交易
  const recentTransactions = transactions.slice(0, 10);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 顶部栏 */}
      <LinearGradient
        colors={['#ec4899', '#f472b6', '#fbbf24']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.userInfo}>
            <View style={styles.userIcon}>
              <Mail size={18} color="#ffffff" />
            </View>
            <Text style={styles.userEmail} numberOfLines={1}>
              {user?.email || '加载中...'}
            </Text>
          </View>
          <TouchableOpacity style={styles.searchButton}>
            <Search size={22} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ec4899" />
        }
      >
        {/* 总余额卡片 */}
        <View style={styles.balanceCard}>
          <LinearGradient
            colors={['#ec4899', '#f472b6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.balanceGradient}
          >
            <Text style={styles.balanceLabel}>总余额</Text>
            <Text style={styles.balanceAmount}>{formatCurrency(totalBalance)}</Text>
            
            <View style={styles.balanceStats}>
              <View style={styles.statItem}>
                <View style={[styles.statIconContainer, { backgroundColor: 'rgba(255, 255, 255, 0.25)' }]}>
                  <TrendingUp size={18} color="#ffffff" />
                </View>
                <View style={styles.statContent}>
                  <Text style={styles.statLabel}>收入</Text>
                  <Text style={styles.statValue}>
                    {formatCurrency(totalIncome)}
                  </Text>
                </View>
              </View>
              
              <View style={styles.statDivider} />
              
              <View style={styles.statItem}>
                <View style={[styles.statIconContainer, { backgroundColor: 'rgba(255, 255, 255, 0.25)' }]}>
                  <TrendingDown size={18} color="#ffffff" />
                </View>
                <View style={styles.statContent}>
                  <Text style={styles.statLabel}>支出</Text>
                  <Text style={styles.statValue}>
                    {formatCurrency(totalExpense)}
                  </Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* 快捷操作 */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.quickActionItem}
            onPress={() => router.push('/(modals)/add-transaction')}
          >
            <LinearGradient
              colors={['#ec4899', '#f472b6']}
              style={styles.quickActionGradient}
            >
              <View style={styles.quickActionIcon}>
                <TrendingUp size={24} color="#ffffff" />
              </View>
              <Text style={styles.quickActionText}>收入</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionItem}
            onPress={() => router.push('/(modals)/add-transaction')}
          >
            <LinearGradient
              colors={['#ef4444', '#f87171']}
              style={styles.quickActionGradient}
            >
              <View style={styles.quickActionIcon}>
                <TrendingDown size={24} color="#ffffff" />
              </View>
              <Text style={styles.quickActionText}>支出</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionItem}
            onPress={() => router.push('/(tabs)/wallet')}
          >
            <LinearGradient
              colors={['#38bdf8', '#60a5fa']}
              style={styles.quickActionGradient}
            >
              <View style={styles.quickActionIcon}>
                <Wallet size={24} color="#ffffff" />
              </View>
              <Text style={styles.quickActionText}>账户</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* 最近账单 */}
        <View style={styles.recentSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>最近账单</Text>
            {recentTransactions.length > 0 && (
              <TouchableOpacity onPress={() => router.push('/(tabs)/statistics')}>
                <Text style={styles.seeAllText}>查看全部</Text>
              </TouchableOpacity>
            )}
          </View>

          {recentTransactions.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Wallet size={48} color="#d1d5db" />
              </View>
              <Text style={styles.emptyText}>暂无交易记录</Text>
              <Text style={styles.emptySubtext}>点击下方按钮添加第一笔交易</Text>
            </View>
          ) : (
              <View style={styles.transactionsList}>
                {recentTransactions.map((transaction) => (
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

      {/* 浮动操作按钮 */}
      <FloatingActionButton
        onAddTransaction={() => router.push('/(modals)/add-transaction')}
        onTextInput={() => {
          handleTextInputRecognition(
            (params) => {
              router.push({
                pathname: '/(modals)/add-transaction',
                params,
              });
            },
            setShowTextInputModal
          );
        }}
        onVoiceInput={() => {
          handleVoiceInputRecognition(
            (params) => {
              router.push({
                pathname: '/(modals)/add-transaction',
                params,
              });
            },
            setShowVoiceRecordingModal
          );
        }}
        onCameraInput={() => {
          handleCameraInputRecognition((params) => {
            router.push({
              pathname: '/(modals)/add-transaction',
              params,
            });
          });
        }}
      />

      {/* 文本输入模态框 */}
      <TextInputModal
        visible={showTextInputModal}
        onClose={() => setShowTextInputModal(false)}
        onSubmit={(text) => {
          processTextRecognition(text, (params) => {
            router.push({
              pathname: '/(modals)/add-transaction',
              params,
            });
          });
        }}
        title="文本输入识别"
        placeholder="请输入账单描述（例如：今天在星巴克买了咖啡，花了35元）"
      />

      {/* 语音录音模态框 */}
      <VoiceRecordingModal
        visible={showVoiceRecordingModal}
        onClose={() => setShowVoiceRecordingModal(false)}
        onComplete={(result) => {
          setShowVoiceRecordingModal(false);
          processVoiceRecognitionResult(result, (params) => {
            router.push({
              pathname: '/(modals)/add-transaction',
              params,
            });
          });
        }}
        onShowTextInput={() => {
          setShowVoiceRecordingModal(false);
          setShowTextInputModal(true);
        }}
      />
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
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  userIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  userEmail: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  balanceCard: {
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#ec4899',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  balanceGradient: {
    padding: 24,
  },
  balanceLabel: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  balanceAmount: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  balanceStats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  statContent: {
    flex: 1,
  },
  statLabel: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: 16,
  },
  quickActions: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 20,
    gap: 12,
  },
  quickActionItem: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  quickActionGradient: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
  },
  quickActionIcon: {
    marginBottom: 8,
  },
  quickActionText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  recentSection: {
    marginTop: 24,
    marginHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  seeAllText: {
    fontSize: 14,
    color: '#ec4899',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
  transactionsList: {
    gap: 12,
  },
});
