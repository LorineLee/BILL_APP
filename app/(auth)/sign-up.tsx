import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator, StyleSheet } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { Mail, Lock, User } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OAuthIcon } from '@/components/OAuthIcons';

export default function SignUpScreen() {
  const router = useRouter();
  const { signUp, signInWithOAuth } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    if (!email || !password || !confirmPassword) {
      Alert.alert('错误', '请填写所有必填项');
      return;
    }

    if (password.length < 6) {
      Alert.alert('错误', '密码至少需要6个字符');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('错误', '两次输入的密码不一致，请重新输入');
      return;
    }

    setLoading(true);
    const { error } = await signUp(email, password, name || undefined);
    setLoading(false);

    if (error) {
      const errorMessage = error.message || error.originalError || JSON.stringify(error);
      Alert.alert('注册失败', errorMessage);
    } else {
      // 跳转到验证页面
      router.push({
        pathname: '/(auth)/verify-email',
        params: { email },
      });
    }
  };

  const handleOAuthSignIn = async (provider: 'google' | 'github') => {
    await signInWithOAuth(provider);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.content}>
        {/* 标题区域 */}
        <View style={styles.titleContainer}>
          <Text style={styles.title}>创建账户</Text>
          <Text style={styles.subtitle}>开始您的记账之旅</Text>
        </View>

        {/* 表单区域 */}
        <View style={styles.formContainer}>
          {/* 姓名输入 */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>姓名（可选）</Text>
            <View style={styles.inputWrapper}>
              <User size={20} color="#9ca3af" />
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="您的姓名"
                placeholderTextColor="#9ca3af"
                style={styles.input}
              />
            </View>
          </View>

          {/* 邮箱输入 */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>邮箱</Text>
            <View style={styles.inputWrapper}>
              <Mail size={20} color="#9ca3af" />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="your@email.com"
                placeholderTextColor="#9ca3af"
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
              />
            </View>
          </View>

          {/* 密码输入 */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>密码</Text>
            <View style={styles.inputWrapper}>
              <Lock size={20} color="#9ca3af" />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="至少6个字符"
                placeholderTextColor="#9ca3af"
                secureTextEntry
                style={styles.input}
              />
            </View>
          </View>

          {/* 确认密码输入 */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>确认密码</Text>
            <View style={styles.inputWrapper}>
              <Lock size={20} color="#9ca3af" />
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="请再次输入密码"
                placeholderTextColor="#9ca3af"
                secureTextEntry
                style={styles.input}
              />
            </View>
          </View>

          {/* 注册按钮 */}
          <TouchableOpacity
            onPress={handleSignUp}
            disabled={loading}
            style={[styles.loginButton, loading && styles.loginButtonDisabled]}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.loginButtonText}>注册</Text>
            )}
          </TouchableOpacity>

          {/* OAuth 注册 */}
          <View style={styles.oauthContainer}>
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>或使用</Text>
              <View style={styles.dividerLine} />
            </View>
            <View style={styles.oauthButtons}>
              <TouchableOpacity
                onPress={() => handleOAuthSignIn('google')}
                style={[styles.oauthButton, { marginRight: 6 }]}
              >
                <OAuthIcon provider="google" size={18} color="#111827" />
                <Text style={styles.oauthButtonText}>Google</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleOAuthSignIn('github')}
                style={[styles.oauthButton, { marginLeft: 6 }]}
              >
                <OAuthIcon provider="github" size={18} color="#111827" />
                <Text style={styles.oauthButtonText}>GitHub</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 登录链接 */}
          <View style={styles.registerContainer}>
            <Text style={styles.registerText}>已有账户？</Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/sign-in')}>
              <Text style={styles.registerLink}>登录</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  titleContainer: {
    marginBottom: 48,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  formContainer: {
    width: '100%',
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 10,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#111827',
    paddingVertical: 0,
  },
  loginButton: {
    backgroundColor: '#f472b6',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 32,
    shadowColor: '#f472b6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  loginButtonDisabled: {
    opacity: 0.6,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  oauthContainer: {
    marginBottom: 32,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e5e7eb',
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    color: '#9ca3af',
    fontWeight: '500',
  },
  oauthButtons: {
    flexDirection: 'row',
  },
  oauthButton: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    gap: 8,
  },
  oauthButtonText: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '600',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  registerText: {
    fontSize: 15,
    color: '#6b7280',
  },
  registerLink: {
    fontSize: 15,
    fontWeight: '600',
    color: '#38bdf8',
    marginLeft: 4,
  },
});

