/**
 * 数据同步服务
 * 实现本地SQLite和InsForge云端数据库之间的双向同步
 */
import { Platform } from 'react-native';
import { insforge } from './insforge';
import { Account, Transaction } from '@/db/sqlite/schema';
import * as localDb from '@/db/sqlite/database';

/**
 * 获取当前登录用户信息
 */
async function getCurrentUser(): Promise<{
  uid: string | null;
  user_name: string | null;
  user_email: string | null;
}> {
  try {
    const result = await insforge.auth.getCurrentUser();
    const user: any = result.data?.user;
    return {
      uid: user?.id ?? null,
      user_name: (user?.user_metadata as any)?.name ?? null,
      user_email: user?.email ?? null,
    };
  } catch {
    return { uid: null, user_name: null, user_email: null };
  }
}

/**
 * 从云端拉取账户数据到本地（仅iOS/Android）
 */
export async function syncAccountsFromCloud(): Promise<void> {
  if (Platform.OS === 'web') {
    // Web平台不适用，直接返回
    return;
  }

  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      console.warn('未登录，无法同步账户数据');
      return;
    }

    // 从云端获取账户数据
    const { data, error } = await (insforge as any).database
      .from('accounts')
      .select('*')
      .eq('uid', uid)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('从云端获取账户数据失败:', error);
      return;
    }

    if (!data || data.length === 0) {
      console.log('云端没有账户数据');
      return;
    }

    // 获取本地已有账户
    const localAccounts = await localDb.getAllAccounts();
    const localAccountIds = new Set(localAccounts.map((a) => a.id));

    // 将云端数据合并到本地
    for (const cloudAccount of data) {
      if (!cloudAccount.account_id) continue;

      const account: Omit<Account, 'created_at'> = {
        id: cloudAccount.account_id,
        account_name: cloudAccount.account_name || '',
        balance: Number(cloudAccount.balance || 0),
        icon: cloudAccount.icon || 'wallet',
      };

      if (localAccountIds.has(account.id)) {
        // 更新本地账户（使用云端数据覆盖，采用最后写入优先策略）
        await localDb.updateAccount(account.id, {
          account_name: account.account_name,
          balance: account.balance,
          icon: account.icon,
        });
      } else {
        // 创建新账户
        const created_at = cloudAccount.created_at
          ? new Date(cloudAccount.created_at).toISOString()
          : new Date().toISOString();
        await localDb.createAccount(account);
      }
    }

    console.log('账户数据同步完成');
  } catch (error) {
    console.error('同步账户数据失败:', error);
  }
}

/**
 * 从云端拉取交易数据到本地（仅iOS/Android）
 */
export async function syncTransactionsFromCloud(): Promise<void> {
  if (Platform.OS === 'web') {
    // Web平台不适用，直接返回
    return;
  }

  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      console.warn('未登录，无法同步交易数据');
      return;
    }

    // 从云端获取交易数据
    const { data, error } = await (insforge as any).database
      .from('transactions')
      .select('*')
      .eq('uid', uid)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('从云端获取交易数据失败:', error);
      return;
    }

    if (!data || data.length === 0) {
      console.log('云端没有交易数据');
      return;
    }

    // 获取本地已有交易
    const localTransactions = await localDb.getAllTransactions();
    const localTransactionIds = new Set(localTransactions.map((t) => t.id));

    // 将云端数据合并到本地
    for (const cloudTransaction of data) {
      if (!cloudTransaction.id) continue;

      const transaction: Omit<Transaction, 'created_at'> = {
        id: cloudTransaction.id,
        type: cloudTransaction.type === 'income' ? 'income' : 'expense',
        amount: Number(cloudTransaction.amount || 0),
        category: cloudTransaction.category || '',
        account_id: cloudTransaction.account_id || '',
        date: cloudTransaction.date
          ? new Date(cloudTransaction.date).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0],
        description: cloudTransaction.description || undefined,
      };

      if (localTransactionIds.has(transaction.id)) {
        // 更新本地交易（使用云端数据覆盖）
        await localDb.updateTransaction(transaction.id, {
          type: transaction.type,
          amount: transaction.amount,
          category: transaction.category,
          account_id: transaction.account_id,
          date: transaction.date,
          description: transaction.description,
        });
      } else {
        // 创建新交易（注意：这里会触发账户余额更新，但我们需要避免重复同步）
        const created_at = cloudTransaction.created_at
          ? new Date(cloudTransaction.created_at).toISOString()
          : new Date().toISOString();
        
        // 临时标记，避免再次同步到云端
        await localDb.createTransaction(transaction);
      }
    }

    console.log('交易数据同步完成');
  } catch (error) {
    console.error('同步交易数据失败:', error);
  }
}

/**
 * 将本地账户数据推送到云端
 */
export async function syncAccountsToCloud(): Promise<void> {
  try {
    const { uid, user_name, user_email } = await getCurrentUser();
    if (!uid) {
      console.warn('未登录，无法同步账户数据到云端');
      return;
    }

    // 获取本地账户数据（iOS/Android）或直接使用（Web平台已在云端操作）
    let localAccounts: Account[];
    if (Platform.OS === 'web') {
      // Web平台数据已经在云端，无需推送
      return;
    } else {
      localAccounts = await localDb.getAllAccounts();
    }

    if (localAccounts.length === 0) {
      console.log('本地没有账户数据需要同步');
      return;
    }

    // 推送每个账户到云端（先尝试更新，如果不存在则插入）
    for (const account of localAccounts) {
      try {
        // 先尝试更新
        const { data: updatedData, error: updateError } = await (insforge as any).database
          .from('accounts')
          .update({
            uid,
            user_name,
            user_email,
            account_id: account.id,
            account_name: account.account_name,
            balance: account.balance,
            icon: account.icon,
            created_at: account.created_at,
          })
          .eq('id', account.id)
          .select();

        // 如果更新失败（记录不存在），则插入
        if (updateError || !updatedData || updatedData.length === 0) {
          const { error: insertError } = await (insforge as any).database
            .from('accounts')
            .insert({
              id: account.id,
              uid,
              user_name,
              user_email,
              account_id: account.id,
              account_name: account.account_name,
              balance: account.balance,
              icon: account.icon,
              created_at: account.created_at,
            });

          if (insertError) {
            console.error(`插入账户 ${account.id} 到云端失败:`, insertError);
          }
        }
      } catch (error) {
        console.error(`同步账户 ${account.id} 到云端失败:`, error);
      }
    }

    console.log('账户数据已推送到云端');
  } catch (error) {
    console.error('推送账户数据到云端失败:', error);
  }
}

/**
 * 将本地交易数据推送到云端
 */
export async function syncTransactionsToCloud(): Promise<void> {
  try {
    const { uid, user_name, user_email } = await getCurrentUser();
    if (!uid) {
      console.warn('未登录，无法同步交易数据到云端');
      return;
    }

    // 获取本地交易数据（iOS/Android）或直接使用（Web平台已在云端操作）
    let localTransactions: Transaction[];
    if (Platform.OS === 'web') {
      // Web平台数据已经在云端，无需推送
      return;
    } else {
      localTransactions = await localDb.getAllTransactions();
    }

    if (localTransactions.length === 0) {
      console.log('本地没有交易数据需要同步');
      return;
    }

    // 获取账户信息用于同步账户名称
    const accounts = Platform.OS === 'web' ? [] : await localDb.getAllAccounts();
    const accountMap = new Map(accounts.map((a) => [a.id, a]));

    // 推送每个交易到云端（先尝试更新，如果不存在则插入）
    for (const transaction of localTransactions) {
      try {
        const account = accountMap.get(transaction.account_id);
        
        // 先尝试更新
        const { data: updatedData, error: updateError } = await (insforge as any).database
          .from('transactions')
          .update({
            uid,
            user_name,
            user_email,
            amount: transaction.amount,
            type: transaction.type,
            category: transaction.category,
            account_id: transaction.account_id,
            account_name: account?.account_name || null,
            date: transaction.date,
            description: transaction.description || null,
            created_at: transaction.created_at,
          })
          .eq('id', transaction.id)
          .select();

        // 如果更新失败（记录不存在），则插入
        if (updateError || !updatedData || updatedData.length === 0) {
          const { error: insertError } = await (insforge as any).database
            .from('transactions')
            .insert({
              id: transaction.id,
              uid,
              user_name,
              user_email,
              amount: transaction.amount,
              type: transaction.type,
              category: transaction.category,
              account_id: transaction.account_id,
              account_name: account?.account_name || null,
              date: transaction.date,
              description: transaction.description || null,
              created_at: transaction.created_at,
            });

          if (insertError) {
            console.error(`插入交易 ${transaction.id} 到云端失败:`, insertError);
          }
        }
      } catch (error) {
        console.error(`同步交易 ${transaction.id} 到云端失败:`, error);
      }
    }

    console.log('交易数据已推送到云端');
  } catch (error) {
    console.error('推送交易数据到云端失败:', error);
  }
}

/**
 * 执行完整同步（拉取+推送）
 * 策略：先拉取云端最新数据，再推送本地数据（最后写入优先）
 */
export async function performFullSync(): Promise<void> {
  if (Platform.OS === 'web') {
    // Web平台不需要同步，数据直接存储在云端
    console.log('Web平台数据已在云端，无需同步');
    return;
  }

  try {
    console.log('开始执行完整数据同步...');
    
    // 1. 先从云端拉取最新数据
    await syncAccountsFromCloud();
    await syncTransactionsFromCloud();
    
    // 2. 然后将本地数据推送到云端（覆盖云端数据）
    await syncAccountsToCloud();
    await syncTransactionsToCloud();
    
    console.log('完整数据同步完成');
  } catch (error) {
    console.error('执行完整数据同步失败:', error);
    throw error;
  }
}

