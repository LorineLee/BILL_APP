import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { insforge } from '@/lib/insforge';

interface User {
  id: string;
  email: string;
  name?: string;
  avatarUrl?: string;
}

interface AuthContextType {
  user: User | null;
  isSignedIn: boolean;
  isLoaded: boolean;
  signUp: (email: string, password: string, name?: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  signInWithOAuth: (provider: 'google' | 'github') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // 检查当前用户会话
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      // 使用 SDK 内置的 getCurrentUser 方法
      const result = await insforge.auth.getCurrentUser();

      if (result.data?.user) {
        setUser({
          id: result.data.user.id,
          email: result.data.user.email || '',
          name: result.data.user.user_metadata?.name,
          avatarUrl: result.data.user.user_metadata?.avatar_url,
        });
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('Error checking user:', error);
      setUser(null);
    } finally {
      setIsLoaded(true);
    }
  };

  const signUp = async (email: string, password: string, name?: string) => {
    try {
      // 使用 SDK 内置的 signUp 方法
      const result = await insforge.auth.signUp({
        email,
        password,
        data: {
          name: name || email.split('@')[0],
        },
      });

      if (result.error) {
        return { 
          error: { 
            message: result.error.message || result.error || '注册失败',
          } 
        };
      }

      // 注册成功后，发送验证码邮件
      if (result.data?.user) {
        try {
          await insforge.auth.sendVerificationEmail({
            email,
          });
        } catch (emailError) {
          // 即使发送验证邮件失败，也继续注册流程
          console.error('Failed to send verification email:', emailError);
        }

        // 注册成功后不立即设置用户，需要先验证邮箱
      }

      return { error: null };
    } catch (error: any) {
      return { 
        error: { 
          message: error.message || '注册失败，请检查网络连接',
          originalError: error 
        } 
      };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      // 使用 SDK 内置的 signInWithPassword 方法
      const result = await insforge.auth.signInWithPassword({
        email,
        password,
      });

      if (result.error) {
        return { 
          error: { 
            message: result.error.message || result.error || '登录失败',
          } 
        };
      }

      // 获取用户信息
      if (result.data?.user) {
        setUser({
          id: result.data.user.id,
          email: result.data.user.email || '',
          name: result.data.user.user_metadata?.name,
          avatarUrl: result.data.user.user_metadata?.avatar_url,
        });
      }

      return { error: null };
    } catch (error: any) {
      return { 
        error: { 
          message: error.message || '登录失败，请检查网络连接',
          originalError: error 
        } 
      };
    }
  };

  const signOut = async () => {
    try {
      // 清除 token 和用户状态
      if (insforge.auth.tokenManager?.storage?.removeItem) {
        await insforge.auth.tokenManager.storage.removeItem('access_token');
      }
      setUser(null);
    } catch (error) {
      console.error('Error signing out:', error);
      setUser(null);
    }
  };

  const signInWithOAuth = async (provider: 'google' | 'github') => {
    try {
      // OAuth 需要打开浏览器，在 React Native 中需要使用 Linking
      const { Linking } = require('react-native');
      const baseUrl = insforge.auth.http.baseUrl || 'https://fhz6if4j.us-east.insforge.app';
      const authUrl = `${baseUrl}/auth/v1/authorize?provider=${provider}&redirect_to=mybillapp://auth/callback`;
      await Linking.openURL(authUrl);
    } catch (error) {
      console.error('OAuth error:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isSignedIn: !!user,
        isLoaded,
        signUp,
        signIn,
        signOut,
        signInWithOAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function useUser() {
  const { user, isLoaded, isSignedIn } = useAuth();
  return { user, isLoaded, isSignedIn };
}

