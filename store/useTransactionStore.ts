import { create } from 'zustand';
import { Transaction } from '@/db/sqlite/schema';
import * as db from '@/db/sqlite/database';
import { nanoid } from 'nanoid/non-secure';

interface TransactionStore {
  transactions: Transaction[];
  isLoading: boolean;
  
  // Actions
  loadTransactions: () => Promise<void>;
  loadTransactionsByDateRange: (startDate: string, endDate: string) => Promise<void>;
  addTransaction: (transaction: Omit<Transaction, 'id' | 'created_at'>) => Promise<void>;
  updateTransaction: (id: string, updates: Partial<Omit<Transaction, 'id' | 'created_at'>>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  
  // Computed
  getTotalIncome: () => number;
  getTotalExpense: () => number;
  getTransactionsByAccountId: (accountId: string) => Transaction[];
  getTransactionById: (id: string) => Transaction | undefined;
}

export const useTransactionStore = create<TransactionStore>((set, get) => ({
  transactions: [],
  isLoading: false,

  loadTransactions: async () => {
    set({ isLoading: true });
    try {
      const transactions = await db.getAllTransactions();
      set({ transactions, isLoading: false });
    } catch (error) {
      console.error('Failed to load transactions:', error);
      set({ isLoading: false });
    }
  },

  loadTransactionsByDateRange: async (startDate, endDate) => {
    set({ isLoading: true });
    try {
      const transactions = await db.getTransactionsByDateRange(startDate, endDate);
      set({ transactions, isLoading: false });
    } catch (error) {
      console.error('Failed to load transactions by date range:', error);
      set({ isLoading: false });
    }
  },

  addTransaction: async (transactionData) => {
    try {
      const id = nanoid();
      const newTransaction: Omit<Transaction, 'created_at'> = {
        ...transactionData,
        id,
      };
      await db.createTransaction(newTransaction);
      
      const created_at = new Date().toISOString();
      const transaction: Transaction = { ...newTransaction, created_at };
      
      set((state) => ({
        transactions: [transaction, ...state.transactions],
      }));
      
      // 更新账户余额 (通过数据库操作已完成，但需要刷新账户列表)
      const { useAccountStore } = await import('./useAccountStore');
      await useAccountStore.getState().loadAccounts();
    } catch (error) {
      console.error('Failed to add transaction:', error);
      throw error;
    }
  },

  updateTransaction: async (id, updates) => {
    try {
      await db.updateTransaction(id, updates);
      
      set((state) => ({
        transactions: state.transactions.map((t) =>
          t.id === id ? { ...t, ...updates } : t
        ),
      }));
      
      // 更新账户余额
      const { useAccountStore } = await import('./useAccountStore');
      await useAccountStore.getState().loadAccounts();
    } catch (error) {
      console.error('Failed to update transaction:', error);
      throw error;
    }
  },

  deleteTransaction: async (id) => {
    try {
      await db.deleteTransaction(id);
      set((state) => ({
        transactions: state.transactions.filter((t) => t.id !== id),
      }));
      
      // 更新账户余额
      const { useAccountStore } = await import('./useAccountStore');
      await useAccountStore.getState().loadAccounts();
    } catch (error) {
      console.error('Failed to delete transaction:', error);
      throw error;
    }
  },

  getTotalIncome: () => {
    const { transactions } = get();
    return transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
  },

  getTotalExpense: () => {
    const { transactions } = get();
    return transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
  },

  getTransactionsByAccountId: (accountId) => {
    const { transactions } = get();
    return transactions.filter((t) => t.account_id === accountId);
  },

  getTransactionById: (id) => {
    const { transactions } = get();
    return transactions.find((t) => t.id === id);
  },
}));





