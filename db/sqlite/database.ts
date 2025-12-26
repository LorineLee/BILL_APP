import { Platform } from 'react-native';
import {
  Account,
  Transaction,
  CREATE_ACCOUNTS_TABLE,
  CREATE_TRANSACTIONS_TABLE,
  CREATE_INDEXES,
} from './schema';
import { insforge } from '@/lib/insforge';

/**
 * 数据库实例
 */
let db: any = null;

/**
 * 初始化数据库（仅在原生平台）
 */
export async function initDatabase(): Promise<any> {
  // Web平台不支持expo-sqlite
  if (Platform.OS === 'web') {
    console.warn('SQLite is not supported on web platform');
    return null;
  }

  // 动态导入 expo-sqlite，避免 web 平台打包错误
  // 注意：在 web 平台，应该使用 database.web.ts 文件
  let SQLite: any;
  try {
    SQLite = require('expo-sqlite');
  } catch (error) {
    console.warn('SQLite module not available:', error);
    return null;
  }

  if (db) {
    return db;
  }

  db = await SQLite.openDatabaseAsync('bill_app.db');

  // 创建表
  await db.execAsync(CREATE_ACCOUNTS_TABLE);
  await db.execAsync(CREATE_TRANSACTIONS_TABLE);

  // 创建索引
  for (const indexSql of CREATE_INDEXES) {
    await db.execAsync(indexSql);
  }

  return db;
}

/**
 * 获取当前登录用户，用于同步到 InsForge（uid / user_name / user_email）
 */
async function getCurrentUserForSync(): Promise<{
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
 * 辅助函数：向 InsForge 数据库执行写操作（失败时只记录日志，不影响本地操作）
 */
async function syncToInsforge(
  table: string,
  action: (qb: any) => Promise<any> | any
): Promise<void> {
  try {
    const qb = (insforge as any).database.from(table);
    const result = await action(qb);
    const error = result?.error;
    if (error) console.warn(`InsForge 同步到表 ${table} 失败（忽略，仅记录日志）：`, error);
  } catch (error) {
    console.warn(`InsForge 同步到表 ${table} 失败（忽略，仅记录日志）：`, error);
  }
}

/**
 * 获取数据库实例
 */
export async function getDatabase(): Promise<any> {
  if (Platform.OS === 'web') {
    throw new Error('SQLite is not supported on web platform');
  }
  
  // 动态导入 expo-sqlite，避免 web 平台打包错误
  // 注意：在 web 平台，应该使用 database.web.ts 文件
  let SQLite: any;
  try {
    SQLite = require('expo-sqlite');
  } catch (error) {
    throw new Error('SQLite module not available');
  }

  if (!db) {
    const database = await initDatabase();
    if (!database) {
      throw new Error('Failed to initialize database');
    }
    return database;
  }
  return db;
}

// ==================== Accounts 操作 ====================

/**
 * 获取所有账户
 */
export async function getAllAccounts(): Promise<Account[]> {
  const database = await getDatabase();
  const result = await database.getAllAsync<Account>(
    'SELECT * FROM accounts ORDER BY created_at DESC'
  );
  return result;
}

/**
 * 根据 ID 获取账户
 */
export async function getAccountById(id: string): Promise<Account | null> {
  const database = await getDatabase();
  const result = await database.getFirstAsync<Account>(
    'SELECT * FROM accounts WHERE id = ?',
    [id]
  );
  return result || null;
}

/**
 * 创建账户
 */
export async function createAccount(account: Omit<Account, 'created_at'>): Promise<void> {
  const database = await getDatabase();
  const created_at = new Date().toISOString();
  await database.runAsync(
    'INSERT INTO accounts (id, account_name, balance, icon, created_at) VALUES (?, ?, ?, ?, ?)',
    [account.id, account.account_name, account.balance, account.icon, created_at]
  );

  // 获取当前用户信息，用于远程表中的 uid / user_name / user_email
  const { uid, user_name, user_email } = await getCurrentUserForSync();

  // 云端同步（Best-effort，不影响本地）
  await syncToInsforge('accounts', async (qb) => {
    // 先尝试更新
    const updateResult = await qb
      .update({
        uid,
        user_name,
        user_email,
        account_id: account.id,
        account_name: account.account_name,
        balance: account.balance,
        icon: account.icon,
        created_at,
      })
      .eq('id', account.id)
      .select();
    
    // 如果更新失败（记录不存在），则插入
    if (updateResult?.error || !updateResult?.data || updateResult.data.length === 0) {
      return await qb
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
        })
        .select();
    }
    
    return updateResult;
  });
}

/**
 * 更新账户
 */
export async function updateAccount(
  id: string,
  updates: Partial<Omit<Account, 'id' | 'created_at'>>
): Promise<void> {
  const database = await getDatabase();
  const fields: string[] = [];
  const values: any[] = [];

  if (updates.account_name !== undefined) {
    fields.push('account_name = ?');
    values.push(updates.account_name);
  }
  if (updates.balance !== undefined) {
    fields.push('balance = ?');
    values.push(updates.balance);
  }
  if (updates.icon !== undefined) {
    fields.push('icon = ?');
    values.push(updates.icon);
  }

  if (fields.length === 0) {
    return;
  }

  values.push(id);
  await database.runAsync(
    `UPDATE accounts SET ${fields.join(', ')} WHERE id = ?`,
    values
  );

  // 云端同步更新
  const remoteUpdates: any = {};
  if (updates.account_name !== undefined) {
    remoteUpdates.account_name = updates.account_name;
  }
  if (updates.balance !== undefined) {
    remoteUpdates.balance = updates.balance;
  }
  if (updates.icon !== undefined) {
    remoteUpdates.icon = updates.icon;
  }

  if (Object.keys(remoteUpdates).length > 0) {
    await syncToInsforge('accounts', (qb) =>
      qb.update(remoteUpdates).eq('id', id).select()
    );
  }
}

/**
 * 删除账户
 */
export async function deleteAccount(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM accounts WHERE id = ?', [id]);

  // 云端同步删除
  await syncToInsforge('accounts', (qb) => qb.delete().eq('id', id));
}

// ==================== Transactions 操作 ====================

/**
 * 获取所有交易
 */
export async function getAllTransactions(): Promise<Transaction[]> {
  const database = await getDatabase();
  const result = await database.getAllAsync<Transaction>(
    'SELECT * FROM transactions ORDER BY date DESC, created_at DESC'
  );
  return result;
}

/**
 * 根据账户 ID 获取交易
 */
export async function getTransactionsByAccountId(accountId: string): Promise<Transaction[]> {
  const database = await getDatabase();
  const result = await database.getAllAsync<Transaction>(
    'SELECT * FROM transactions WHERE account_id = ? ORDER BY date DESC, created_at DESC',
    [accountId]
  );
  return result;
}

/**
 * 根据日期范围获取交易
 */
export async function getTransactionsByDateRange(
  startDate: string,
  endDate: string
): Promise<Transaction[]> {
  const database = await getDatabase();
  const result = await database.getAllAsync<Transaction>(
    'SELECT * FROM transactions WHERE date >= ? AND date <= ? ORDER BY date DESC, created_at DESC',
    [startDate, endDate]
  );
  return result;
}

/**
 * 根据类型获取交易
 */
export async function getTransactionsByType(type: 'income' | 'expense'): Promise<Transaction[]> {
  const database = await getDatabase();
  const result = await database.getAllAsync<Transaction>(
    'SELECT * FROM transactions WHERE type = ? ORDER BY date DESC, created_at DESC',
    [type]
  );
  return result;
}

/**
 * 根据 ID 获取交易
 */
export async function getTransactionById(id: string): Promise<Transaction | null> {
  const database = await getDatabase();
  const result = await database.getFirstAsync<Transaction>(
    'SELECT * FROM transactions WHERE id = ?',
    [id]
  );
  return result || null;
}

/**
 * 创建交易
 */
export async function createTransaction(
  transaction: Omit<Transaction, 'created_at'>
): Promise<void> {
  const database = await getDatabase();
  const created_at = new Date().toISOString();
  await database.runAsync(
    'INSERT INTO transactions (id, type, amount, category, account_id, date, description, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      transaction.id,
      transaction.type,
      transaction.amount,
      transaction.category,
      transaction.account_id,
      transaction.date,
      transaction.description || null,
      created_at,
    ]
  );

  // 更新账户余额
  const account = await getAccountById(transaction.account_id);
  if (account) {
    const newBalance =
      transaction.type === 'income'
        ? account.balance + transaction.amount
        : account.balance - transaction.amount;
    await updateAccount(transaction.account_id, { balance: newBalance });
  }

  // 获取当前用户信息（uid / user_name / user_email），以及账户名称用于远程表
  const { uid, user_name, user_email } = await getCurrentUserForSync();
  const accountNameForRemote = account?.account_name ?? null;

  // 云端同步创建交易
  await syncToInsforge('transactions', (qb) =>
    qb
      .insert([
        {
          // 按 plan.md 设计的字段
          uid,
          user_name,
          user_email,
          amount: transaction.amount,
          category: transaction.category,
          account_id: transaction.account_id,
          account_name: accountNameForRemote,
          date: transaction.date,
          description: transaction.description ?? null,
          created_at,
          // 保留一份原有结构（含 id / type），方便以后查询/兼容
          id: transaction.id,
          type: transaction.type,
        },
      ])
      .select()
  );
}

/**
 * 更新交易
 */
export async function updateTransaction(
  id: string,
  updates: Partial<Omit<Transaction, 'id' | 'created_at'>>
): Promise<void> {
  const database = await getDatabase();
  
  // 如果更新了金额或类型，需要重新计算账户余额
  const oldTransaction = await getTransactionById(id);
  if (oldTransaction && (updates.amount !== undefined || updates.type !== undefined)) {
    // 先恢复旧余额
    const account = await getAccountById(oldTransaction.account_id);
    if (account) {
      const restoredBalance =
        oldTransaction.type === 'income'
          ? account.balance - oldTransaction.amount
          : account.balance + oldTransaction.amount;
      await updateAccount(oldTransaction.account_id, { balance: restoredBalance });
    }
  }

  const fields: string[] = [];
  const values: any[] = [];

  if (updates.type !== undefined) {
    fields.push('type = ?');
    values.push(updates.type);
  }
  if (updates.amount !== undefined) {
    fields.push('amount = ?');
    values.push(updates.amount);
  }
  if (updates.category !== undefined) {
    fields.push('category = ?');
    values.push(updates.category);
  }
  if (updates.account_id !== undefined) {
    fields.push('account_id = ?');
    values.push(updates.account_id);
  }
  if (updates.date !== undefined) {
    fields.push('date = ?');
    values.push(updates.date);
  }
  if (updates.description !== undefined) {
    fields.push('description = ?');
    values.push(updates.description);
  }

  if (fields.length === 0) {
    return;
  }

  values.push(id);
  await database.runAsync(
    `UPDATE transactions SET ${fields.join(', ')} WHERE id = ?`,
    values
  );

  // 应用新余额
  const newTransaction = { ...oldTransaction!, ...updates };
  const account = await getAccountById(newTransaction.account_id);
  if (account) {
    const newBalance =
      newTransaction.type === 'income'
        ? account.balance + newTransaction.amount
        : account.balance - newTransaction.amount;
    await updateAccount(newTransaction.account_id, { balance: newBalance });
  }

  // 云端同步更新
  await syncToInsforge('transactions', (qb) =>
    qb.update(updates).eq('id', id).select()
  );
}

/**
 * 删除交易
 */
export async function deleteTransaction(id: string): Promise<void> {
  const database = await getDatabase();
  
  // 先获取交易信息以恢复账户余额
  const transaction = await getTransactionById(id);
  if (transaction) {
    const account = await getAccountById(transaction.account_id);
    if (account) {
      const newBalance =
        transaction.type === 'income'
          ? account.balance - transaction.amount
          : account.balance + transaction.amount;
      await updateAccount(transaction.account_id, { balance: newBalance });
    }
  }

  await database.runAsync('DELETE FROM transactions WHERE id = ?', [id]);

  // 云端同步删除
  await syncToInsforge('transactions', (qb) => qb.delete().eq('id', id));
}

/**
 * 获取统计信息
 */
export async function getStatistics(startDate?: string, endDate?: string): Promise<{
  totalIncome: number;
  totalExpense: number;
  transactions: Transaction[];
}> {
  const database = await getDatabase();
  
  let query = 'SELECT * FROM transactions';
  const params: any[] = [];

  if (startDate && endDate) {
    query += ' WHERE date >= ? AND date <= ?';
    params.push(startDate, endDate);
  }

  query += ' ORDER BY date DESC';

  const transactions = await database.getAllAsync<Transaction>(query, params);
  
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  
  const totalExpense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  return {
    totalIncome,
    totalExpense,
    transactions,
  };
}


