import { create } from 'zustand';
import { Account } from '@/db/sqlite/schema';
import * as db from '@/db/sqlite/database';
import { nanoid } from 'nanoid/non-secure';

interface AccountStore {
  accounts: Account[];
  isLoading: boolean;
  
  // Actions
  loadAccounts: () => Promise<void>;
  addAccount: (account: Omit<Account, 'id' | 'created_at'>) => Promise<void>;
  updateAccount: (id: string, updates: Partial<Omit<Account, 'id' | 'created_at'>>) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  
  // Computed
  getTotalBalance: () => number;
  getAccountById: (id: string) => Account | undefined;
}

export const useAccountStore = create<AccountStore>((set, get) => ({
  accounts: [],
  isLoading: false,

  loadAccounts: async () => {
    set({ isLoading: true });
    try {
      const accounts = await db.getAllAccounts();
      set({ accounts, isLoading: false });
    } catch (error) {
      console.error('Failed to load accounts:', error);
      set({ isLoading: false });
    }
  },

  addAccount: async (accountData) => {
    try {
      const id = nanoid();
      const newAccount: Omit<Account, 'created_at'> = {
        ...accountData,
        id,
      };
      await db.createAccount(newAccount);
      
      const created_at = new Date().toISOString();
      const account: Account = { ...newAccount, created_at };
      
      set((state) => ({
        accounts: [account, ...state.accounts],
      }));
    } catch (error) {
      console.error('Failed to add account:', error);
      throw error;
    }
  },

  updateAccount: async (id, updates) => {
    try {
      await db.updateAccount(id, updates);
      
      set((state) => ({
        accounts: state.accounts.map((acc) =>
          acc.id === id ? { ...acc, ...updates } : acc
        ),
      }));
    } catch (error) {
      console.error('Failed to update account:', error);
      throw error;
    }
  },

  deleteAccount: async (id) => {
    try {
      await db.deleteAccount(id);
      set((state) => ({
        accounts: state.accounts.filter((acc) => acc.id !== id),
      }));
    } catch (error) {
      console.error('Failed to delete account:', error);
      throw error;
    }
  },

  getTotalBalance: () => {
    const { accounts } = get();
    return accounts.reduce((sum, account) => sum + account.balance, 0);
  },

  getAccountById: (id) => {
    const { accounts } = get();
    return accounts.find((acc) => acc.id === id);
  },
}));





