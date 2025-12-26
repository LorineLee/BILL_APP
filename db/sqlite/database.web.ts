/**
 * Web平台数据库实现
 * 使用InsForge云端数据库，不使用本地SQLite
 */
import { Account, Transaction } from './schema';
import { insforge } from '@/lib/insforge';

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
 * 转换云端账户数据为本地格式
 */
function cloudAccountToLocal(cloudAccount: any): Account {
  return {
    id: cloudAccount.account_id || cloudAccount.id,
    account_name: cloudAccount.account_name || '',
    balance: Number(cloudAccount.balance || 0),
    icon: cloudAccount.icon || 'wallet',
    created_at: cloudAccount.created_at
      ? new Date(cloudAccount.created_at).toISOString()
      : new Date().toISOString(),
  };
}

/**
 * 转换云端交易数据为本地格式
 */
function cloudTransactionToLocal(cloudTransaction: any): Transaction {
  return {
    id: cloudTransaction.id,
    type: cloudTransaction.type === 'income' ? 'income' : 'expense',
    amount: Number(cloudTransaction.amount || 0),
    category: cloudTransaction.category || '',
    account_id: cloudTransaction.account_id || '',
    date: cloudTransaction.date
      ? new Date(cloudTransaction.date).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
    description: cloudTransaction.description || undefined,
    created_at: cloudTransaction.created_at
      ? new Date(cloudTransaction.created_at).toISOString()
      : new Date().toISOString(),
  };
}

export async function initDatabase(): Promise<any> {
  // Web平台不使用SQLite
  return null;
}

export async function getDatabase(): Promise<any> {
  throw new Error('SQLite is not supported on web platform. Use InsForge database instead.');
}

// ==================== Accounts 操作 ====================

export async function getAllAccounts(): Promise<Account[]> {
  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      console.warn('未登录，无法获取账户数据');
      return [];
    }

    const { data, error } = await (insforge as any).database
      .from('accounts')
      .select('*')
      .eq('uid', uid)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('获取账户数据失败:', error);
      return [];
    }

    return (data || []).map(cloudAccountToLocal);
  } catch (error) {
    console.error('getAllAccounts失败:', error);
    return [];
  }
}

export async function getAccountById(id: string): Promise<Account | null> {
  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      return null;
    }

    const { data, error } = await (insforge as any).database
      .from('accounts')
      .select('*')
      .eq('uid', uid)
      .eq('account_id', id)
      .single();

    if (error || !data) {
      return null;
    }

    return cloudAccountToLocal(data);
  } catch (error) {
    console.error('getAccountById失败:', error);
    return null;
  }
}

export async function createAccount(account: Omit<Account, 'created_at'>): Promise<void> {
  try {
    const { uid, user_name, user_email } = await getCurrentUser();
    if (!uid) {
      throw new Error('未登录，无法创建账户');
    }

    const created_at = new Date().toISOString();
    const { error } = await (insforge as any).database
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
        created_at,
      });

    if (error) {
      console.error('创建账户失败:', error);
      throw error;
    }
  } catch (error) {
    console.error('createAccount失败:', error);
    throw error;
  }
}

export async function updateAccount(
  id: string,
  updates: Partial<Omit<Account, 'id' | 'created_at'>>
): Promise<void> {
  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      throw new Error('未登录，无法更新账户');
    }

    const updateData: any = {};
    if (updates.account_name !== undefined) {
      updateData.account_name = updates.account_name;
    }
    if (updates.balance !== undefined) {
      updateData.balance = updates.balance;
    }
    if (updates.icon !== undefined) {
      updateData.icon = updates.icon;
    }

    if (Object.keys(updateData).length === 0) {
      return;
    }

    const { error } = await (insforge as any).database
      .from('accounts')
      .update(updateData)
      .eq('uid', uid)
      .eq('account_id', id);

    if (error) {
      console.error('更新账户失败:', error);
      throw error;
    }
  } catch (error) {
    console.error('updateAccount失败:', error);
    throw error;
  }
}

export async function deleteAccount(id: string): Promise<void> {
  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      throw new Error('未登录，无法删除账户');
    }

    const { error } = await (insforge as any).database
      .from('accounts')
      .delete()
      .eq('uid', uid)
      .eq('account_id', id);

    if (error) {
      console.error('删除账户失败:', error);
      throw error;
    }
  } catch (error) {
    console.error('deleteAccount失败:', error);
    throw error;
  }
}

// ==================== Transactions 操作 ====================

export async function getAllTransactions(): Promise<Transaction[]> {
  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      console.warn('未登录，无法获取交易数据');
      return [];
    }

    const { data, error } = await (insforge as any).database
      .from('transactions')
      .select('*')
      .eq('uid', uid)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('获取交易数据失败:', error);
      return [];
    }

    return (data || []).map(cloudTransactionToLocal);
  } catch (error) {
    console.error('getAllTransactions失败:', error);
    return [];
  }
}

export async function getTransactionsByAccountId(accountId: string): Promise<Transaction[]> {
  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      return [];
    }

    const { data, error } = await (insforge as any).database
      .from('transactions')
      .select('*')
      .eq('uid', uid)
      .eq('account_id', accountId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('获取交易数据失败:', error);
      return [];
    }

    return (data || []).map(cloudTransactionToLocal);
  } catch (error) {
    console.error('getTransactionsByAccountId失败:', error);
    return [];
  }
}

export async function getTransactionsByDateRange(
  startDate: string,
  endDate: string
): Promise<Transaction[]> {
  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      return [];
    }

    const { data, error } = await (insforge as any).database
      .from('transactions')
      .select('*')
      .eq('uid', uid)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('获取交易数据失败:', error);
      return [];
    }

    return (data || []).map(cloudTransactionToLocal);
  } catch (error) {
    console.error('getTransactionsByDateRange失败:', error);
    return [];
  }
}

export async function getTransactionsByType(type: 'income' | 'expense'): Promise<Transaction[]> {
  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      return [];
    }

    const { data, error } = await (insforge as any).database
      .from('transactions')
      .select('*')
      .eq('uid', uid)
      .eq('type', type)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('获取交易数据失败:', error);
      return [];
    }

    return (data || []).map(cloudTransactionToLocal);
  } catch (error) {
    console.error('getTransactionsByType失败:', error);
    return [];
  }
}

export async function getTransactionById(id: string): Promise<Transaction | null> {
  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      return null;
    }

    const { data, error } = await (insforge as any).database
      .from('transactions')
      .select('*')
      .eq('uid', uid)
      .eq('id', id)
      .single();

    if (error || !data) {
      return null;
    }

    return cloudTransactionToLocal(data);
  } catch (error) {
    console.error('getTransactionById失败:', error);
    return null;
  }
}

export async function createTransaction(
  transaction: Omit<Transaction, 'created_at'>
): Promise<void> {
  try {
    const { uid, user_name, user_email } = await getCurrentUser();
    if (!uid) {
      throw new Error('未登录，无法创建交易');
    }

    // 获取账户信息
    const account = await getAccountById(transaction.account_id);
    if (!account) {
      throw new Error('账户不存在');
    }

    const created_at = new Date().toISOString();
    
    // 创建交易
    const { error: transactionError } = await (insforge as any).database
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
        account_name: account.account_name,
        date: transaction.date,
        description: transaction.description || null,
        created_at,
      });

    if (transactionError) {
      console.error('创建交易失败:', transactionError);
      throw transactionError;
    }

    // 更新账户余额
    const newBalance =
      transaction.type === 'income'
        ? account.balance + transaction.amount
        : account.balance - transaction.amount;
    
    await updateAccount(transaction.account_id, { balance: newBalance });
  } catch (error) {
    console.error('createTransaction失败:', error);
    throw error;
  }
}

export async function updateTransaction(
  id: string,
  updates: Partial<Omit<Transaction, 'id' | 'created_at'>>
): Promise<void> {
  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      throw new Error('未登录，无法更新交易');
    }

    // 获取原交易信息
    const oldTransaction = await getTransactionById(id);
    if (!oldTransaction) {
      throw new Error('交易不存在');
    }

    const updateData: any = {};
    if (updates.type !== undefined) {
      updateData.type = updates.type;
    }
    if (updates.amount !== undefined) {
      updateData.amount = updates.amount;
    }
    if (updates.category !== undefined) {
      updateData.category = updates.category;
    }
    if (updates.account_id !== undefined) {
      updateData.account_id = updates.account_id;
    }
    if (updates.date !== undefined) {
      updateData.date = updates.date;
    }
    if (updates.description !== undefined) {
      updateData.description = updates.description || null;
    }

    if (Object.keys(updateData).length === 0) {
      return;
    }

    // 更新交易
    const { error } = await (insforge as any).database
      .from('transactions')
      .update(updateData)
      .eq('uid', uid)
      .eq('id', id);

    if (error) {
      console.error('更新交易失败:', error);
      throw error;
    }

    // 如果金额或账户发生变化，需要更新账户余额
    if (updates.amount !== undefined || updates.account_id !== undefined || updates.type !== undefined) {
      // 恢复旧账户余额
      const oldAccount = await getAccountById(oldTransaction.account_id);
      if (oldAccount) {
        const oldBalanceChange =
          oldTransaction.type === 'income'
            ? oldAccount.balance - oldTransaction.amount
            : oldAccount.balance + oldTransaction.amount;
        await updateAccount(oldTransaction.account_id, { balance: oldBalanceChange });
      }

      // 更新新账户余额
      const newAccountId = updates.account_id || oldTransaction.account_id;
      const newAccount = await getAccountById(newAccountId);
      if (newAccount) {
        const newType = updates.type || oldTransaction.type;
        const newAmount = updates.amount || oldTransaction.amount;
        const newBalanceChange =
          newType === 'income'
            ? newAccount.balance + newAmount
            : newAccount.balance - newAmount;
        await updateAccount(newAccountId, { balance: newBalanceChange });
      }
    }
  } catch (error) {
    console.error('updateTransaction失败:', error);
    throw error;
  }
}

export async function deleteTransaction(id: string): Promise<void> {
  try {
    const { uid } = await getCurrentUser();
    if (!uid) {
      throw new Error('未登录，无法删除交易');
    }

    // 获取交易信息以恢复账户余额
    const transaction = await getTransactionById(id);
    if (!transaction) {
      throw new Error('交易不存在');
    }

    // 删除交易
    const { error } = await (insforge as any).database
      .from('transactions')
      .delete()
      .eq('uid', uid)
      .eq('id', id);

    if (error) {
      console.error('删除交易失败:', error);
      throw error;
    }

    // 恢复账户余额
    const account = await getAccountById(transaction.account_id);
    if (account) {
      const newBalance =
        transaction.type === 'income'
          ? account.balance - transaction.amount
          : account.balance + transaction.amount;
      await updateAccount(transaction.account_id, { balance: newBalance });
    }
  } catch (error) {
    console.error('deleteTransaction失败:', error);
    throw error;
  }
}

export async function getStatistics(
  startDate?: string,
  endDate?: string
): Promise<{
  totalIncome: number;
  totalExpense: number;
  balance: number;
  incomeCount: number;
  expenseCount: number;
}> {
  try {
    const transactions = startDate && endDate
      ? await getTransactionsByDateRange(startDate, endDate)
      : await getAllTransactions();

    const incomeTransactions = transactions.filter((t) => t.type === 'income');
    const expenseTransactions = transactions.filter((t) => t.type === 'expense');

    const totalIncome = incomeTransactions.reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = expenseTransactions.reduce((sum, t) => sum + t.amount, 0);

    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      incomeCount: incomeTransactions.length,
      expenseCount: expenseTransactions.length,
    };
  } catch (error) {
    console.error('getStatistics失败:', error);
    return {
      totalIncome: 0,
      totalExpense: 0,
      balance: 0,
      incomeCount: 0,
      expenseCount: 0,
    };
  }
}
