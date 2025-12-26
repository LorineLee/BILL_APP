# InsForge 后端平台集成指南

## InsForge 概述

InsForge 是一个 Backend-as-a-Service (BaaS) 平台，为您的记账应用提供：

- **数据库**: PostgreSQL + PostgREST API（类型安全的数据库操作）
- **认证**: 邮箱/密码 + OAuth (Google, GitHub)
- **存储**: 文件上传/下载
- **AI**: 聊天完成和图像生成（OpenAI 兼容）
- **函数**: 无服务器函数部署

## 您的 InsForge 后端信息

- **API Base URL**: `https://fhz6if4j.us-east.insforge.app`
- **OAuth 提供商**: Google, GitHub（已配置）
- **数据库表**: 目前有 `users` 表
- **存储桶**: 暂无
- **AI 模型**: 
  - `google/gemini-3-pro-image-preview` (文本+图像输入，文本+图像输出)
  - `openai/gpt-4o` (文本+图像输入，文本输出)

## 集成步骤

### 1. 安装 InsForge SDK

```bash
cd my_bill_app
npm install @insforge/sdk@latest
```

### 2. 获取 Anon Key

需要从后端元数据中获取 anon key。可以使用 MCP 工具：
- `get-anon-key` - 生成匿名 JWT token

### 3. 创建 SDK 客户端

在项目中创建客户端配置文件：

```typescript
// lib/insforge.ts
import { createClient } from '@insforge/sdk';

export const insforge = createClient({
  baseUrl: 'https://fhz6if4j.us-east.insforge.app',
  anonKey: 'your-anon-key-here' // 需要从后端获取
});
```

## 数据库操作示例

### 创建表结构

首先需要在 InsForge 数据库中创建表。可以使用 MCP 工具 `run-raw-sql` 执行 SQL：

```sql
-- 创建 accounts 表
CREATE TABLE IF NOT EXISTS accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  balance REAL NOT NULL DEFAULT 0,
  icon TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建 transactions 表
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
  amount REAL NOT NULL,
  category TEXT NOT NULL,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_account_id ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
```

### 使用 SDK 进行数据库操作

#### 插入数据

```typescript
import { insforge } from '@/lib/insforge';

// 添加账户
const { data, error } = await insforge.database
  .from('accounts')
  .insert({
    name: '支付宝',
    balance: 1000,
    icon: 'wallet'
  })
  .select();

// 添加交易
const { data, error } = await insforge.database
  .from('transactions')
  .insert({
    type: 'expense',
    amount: 50,
    category: 'food',
    account_id: accountId,
    date: '2024-01-15',
    description: '午餐'
  })
  .select();
```

#### 查询数据

```typescript
// 获取所有账户
const { data, error } = await insforge.database
  .from('accounts')
  .select()
  .order('created_at', { ascending: false });

// 获取特定用户的交易
const { data, error } = await insforge.database
  .from('transactions')
  .select()
  .eq('user_id', userId)
  .order('date', { ascending: false })
  .limit(10);

// 按日期范围查询
const { data, error } = await insforge.database
  .from('transactions')
  .select()
  .gte('date', startDate)
  .lte('date', endDate);
```

#### 更新数据

```typescript
// 更新账户余额
const { data, error } = await insforge.database
  .from('accounts')
  .update({ balance: newBalance })
  .eq('id', accountId)
  .select();

// 更新交易
const { data, error } = await insforge.database
  .from('transactions')
  .update({ amount: 100, description: '更新后的描述' })
  .eq('id', transactionId)
  .select();
```

#### 删除数据

```typescript
// 删除交易
const { error } = await insforge.database
  .from('transactions')
  .delete()
  .eq('id', transactionId);

// 删除账户（级联删除相关交易）
const { error } = await insforge.database
  .from('accounts')
  .delete()
  .eq('id', accountId);
```

## 认证集成

### React Native 认证

注意：InsForge 的 React 认证组件 (`@insforge/react`) 是为 React (Vite) 设计的，可能不直接适用于 React Native。

对于 React Native，您可能需要：

1. **使用 SDK 直接进行认证**：
   ```typescript
   import { insforge } from '@/lib/insforge';
   
   // 注册
   const { data, error } = await insforge.auth.signUp({
     email: 'user@example.com',
     password: 'password123'
   });
   
   // 登录
   const { data, error } = await insforge.auth.signIn({
     email: 'user@example.com',
     password: 'password123'
   });
   
   // 登出
   await insforge.auth.signOut();
   
   // 获取当前用户
   const { data: { user } } = await insforge.auth.getUser();
   ```

2. **或者使用 OAuth**（Google, GitHub）

## 迁移建议

### 从 SQLite 迁移到 InsForge

如果您想将应用从本地 SQLite 迁移到 InsForge：

1. **保留现有的 Zustand stores**，但修改数据操作层
2. **创建新的数据库服务层**，使用 InsForge SDK 替代 SQLite
3. **更新所有数据库调用**，从 `db/sqlite/database.ts` 改为使用 InsForge SDK
4. **添加用户认证**，确保每个用户只能访问自己的数据

### 示例：更新 useAccountStore

```typescript
// store/useAccountStore.ts
import { create } from 'zustand';
import { insforge } from '@/lib/insforge';
import { useAuth } from '@insforge/react'; // 如果可用

export const useAccountStore = create((set, get) => ({
  accounts: [],
  isLoading: false,

  loadAccounts: async () => {
    const { user } = await insforge.auth.getUser();
    if (!user) return;

    set({ isLoading: true });
    try {
      const { data, error } = await insforge.database
        .from('accounts')
        .select()
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      set({ accounts: data || [], isLoading: false });
    } catch (error) {
      console.error('Failed to load accounts:', error);
      set({ isLoading: false });
    }
  },

  addAccount: async (accountData) => {
    const { user } = await insforge.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    try {
      const { data, error } = await insforge.database
        .from('accounts')
        .insert({
          ...accountData,
          user_id: user.id
        })
        .select()
        .single();
      
      if (error) throw error;
      
      set((state) => ({
        accounts: [data, ...state.accounts],
      }));
    } catch (error) {
      console.error('Failed to add account:', error);
      throw error;
    }
  },
  // ... 其他方法类似
}));
```

## 下一步行动

1. **获取 Anon Key**: 使用 MCP 工具 `get-anon-key` 获取
2. **创建数据库表**: 使用 `run-raw-sql` MCP 工具执行 SQL 创建表
3. **安装 SDK**: `npm install @insforge/sdk@latest`
4. **创建客户端**: 在 `lib/insforge.ts` 中创建客户端实例
5. **更新数据层**: 将 `db/sqlite/database.ts` 改为使用 InsForge SDK
6. **添加认证**: 集成用户认证功能

## 有用的 MCP 工具

- `get-backend-metadata` - 获取后端元数据（已执行）
- `get-anon-key` - 生成匿名 JWT token
- `run-raw-sql` - 执行 SQL 查询（创建表、插入数据等）
- `get-table-schema` - 获取表的详细结构
- `create-bucket` - 创建存储桶（用于文件上传）
- `create-function` - 创建无服务器函数

## 注意事项

1. **Row Level Security (RLS)**: InsForge 使用 PostgreSQL 的 RLS 来确保用户只能访问自己的数据
2. **数据格式**: 插入数据时需要使用数组格式：`[{...}]` 或单个对象
3. **错误处理**: 所有操作返回 `{data, error}` 结构
4. **认证**: 确保在查询时使用 `user_id` 过滤，只返回当前用户的数据

## 参考文档

- 基础设置: 已获取 `instructions` 文档
- 数据库 SDK: 已获取 `db-sdk` 文档
- 认证组件: 已获取 `auth-components-react` 文档（适用于 React，React Native 可能需要调整）





