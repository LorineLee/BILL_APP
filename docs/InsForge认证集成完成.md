# InsForge 认证集成完成

## ✅ 已完成的工作

### 1. 修复 Gradient 错误
- ✅ 安装了 `expo-linear-gradient` 包
- 修复了 `react-native-gifted-charts` 的依赖问题

### 2. InsForge SDK 集成
- ✅ 安装了 `@insforge/sdk@latest`
- ✅ 创建了 `lib/insforge.ts` 客户端配置
- ✅ 获取了 Anon Key 并配置到客户端

### 3. 认证上下文和 Hooks
- ✅ 创建了 `contexts/AuthContext.tsx`
  - 实现了 `AuthProvider` 组件
  - 实现了 `useAuth()` hook
  - 实现了 `useUser()` hook
  - 支持邮箱/密码注册和登录
  - 支持 OAuth (Google, GitHub)

### 4. 认证页面
- ✅ 创建了 `app/(auth)/sign-in.tsx` - 登录页面
  - 邮箱/密码登录
  - OAuth 登录按钮（Google, GitHub）
  - 跳转到注册页面
- ✅ 创建了 `app/(auth)/sign-up.tsx` - 注册页面
  - 邮箱/密码注册
  - OAuth 注册按钮
  - 跳转到登录页面

### 5. 应用集成
- ✅ 在根布局 `app/_layout.tsx` 中添加了 `AuthProvider`
- ✅ 更新了首页 `app/(tabs)/index.tsx`
  - 显示用户邮箱
  - 未登录时自动跳转到登录页
- ✅ 更新了个人资料页面 `app/(tabs)/profile.tsx`
  - 显示用户信息（姓名、邮箱、头像）
  - 实现登出功能

## 📝 配置信息

### InsForge 后端
- **Base URL**: `https://fhz6if4j.us-east.insforge.app`
- **Anon Key**: 已配置在 `lib/insforge.ts` 中

### 认证功能
- ✅ 邮箱/密码注册
- ✅ 邮箱/密码登录
- ✅ Google OAuth 登录
- ✅ GitHub OAuth 登录
- ✅ 登出功能
- ✅ 用户会话管理

## 🔧 使用方法

### 在组件中使用认证

```tsx
import { useAuth, useUser } from '@/contexts/AuthContext';

function MyComponent() {
  const { user, isLoaded, isSignedIn } = useUser();
  const { signOut } = useAuth();

  if (!isLoaded) {
    return <Text>加载中...</Text>;
  }

  if (!isSignedIn) {
    return <Text>请先登录</Text>;
  }

  return (
    <View>
      <Text>欢迎, {user?.email}!</Text>
      <Button onPress={signOut} title="登出" />
    </View>
  );
}
```

### 受保护的路由

在需要登录的页面中，添加认证检查：

```tsx
import { useUser } from '@/contexts/AuthContext';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

export default function ProtectedScreen() {
  const { user, isLoaded } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && !user) {
      router.replace('/(auth)/sign-in');
    }
  }, [isLoaded, user]);

  if (!user) return null;

  return <View>受保护的内容</View>;
}
```

## 🚀 下一步

### 1. 创建数据库表
需要在 InsForge 数据库中创建表结构。可以使用 MCP 工具 `run-raw-sql`：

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

### 2. 更新数据层
将 `db/sqlite/database.ts` 改为使用 InsForge SDK：

```typescript
import { insforge } from '@/lib/insforge';

// 获取当前用户
const { data: { user } } = await insforge.auth.getUser();

// 查询数据时添加 user_id 过滤
const { data, error } = await insforge.database
  .from('accounts')
  .select()
  .eq('user_id', user.id);
```

### 3. 启用 Row Level Security (RLS)
确保数据库表启用了 RLS，这样用户只能访问自己的数据。

## ⚠️ 注意事项

1. **React Native vs React Web**: 
   - `@insforge/react` 包是为 React (Vite) Web 应用设计的
   - 我们使用的是 `@insforge/sdk` 和自定义的 React Native 认证上下文
   - 这样可以更好地适配 React Native 环境

2. **OAuth 回调**:
   - OAuth 登录需要配置回调 URL
   - 当前配置为 `mybillapp://auth/callback`
   - 可能需要在 `app.json` 中配置 deep linking

3. **用户数据**:
   - 用户信息存储在 `auth.users` 表中
   - 可以通过 `user.user_metadata` 访问自定义字段（如 name, avatar_url）

## 📚 相关文件

- `lib/insforge.ts` - InsForge SDK 客户端
- `contexts/AuthContext.tsx` - 认证上下文和 hooks
- `app/(auth)/sign-in.tsx` - 登录页面
- `app/(auth)/sign-up.tsx` - 注册页面
- `app/_layout.tsx` - 根布局（包含 AuthProvider）

## 🎉 完成状态

- ✅ Gradient 错误已修复
- ✅ InsForge SDK 已安装和配置
- ✅ 认证系统已集成
- ✅ 登录/注册页面已创建
- ✅ 用户信息显示已更新
- ⏳ 数据库迁移待完成（需要创建表结构）
- ⏳ 数据层更新待完成（从 SQLite 迁移到 InsForge）





