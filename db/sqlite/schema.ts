/**
 * 数据库表结构定义
 */

export interface Account {
  id: string;
  account_name: string;
  balance: number;
  icon: string;
  created_at: string;
}

export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  account_id: string;
  date: string; // ISO 8601 格式
  description?: string;
  created_at: string;
}

/**
 * 创建账户表的 SQL
 */
export const CREATE_ACCOUNTS_TABLE = `
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY NOT NULL,
    account_name TEXT NOT NULL,
    balance REAL NOT NULL DEFAULT 0,
    icon TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`;

/**
 * 创建交易表的 SQL
 */
export const CREATE_TRANSACTIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    amount REAL NOT NULL,
    category TEXT NOT NULL,
    account_id TEXT NOT NULL,
    date TEXT NOT NULL,
    description TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
  );
`;

/**
 * 创建索引以优化查询性能
 */
export const CREATE_INDEXES = [
  `CREATE INDEX IF NOT EXISTS idx_transactions_account_id ON transactions(account_id);`,
  `CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);`,
  `CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);`,
];


