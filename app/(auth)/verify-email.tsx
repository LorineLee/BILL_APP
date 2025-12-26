import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator, StyleSheet } from 'react-native';
import { useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { insforge } from '@/lib/insforge';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const email = (params.email as string) || '';
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleVerify = async () => {
    if (!code || code.length < 6) {
      Alert.alert('错误', '请输入完整的验证码');
      return;
    }

    setLoading(true);
    try {
      // 使用 SDK 的 verifyEmail 方法验证邮箱，使用 otp 和 email 参数
      const verifyParams: { otp: string; email?: string } = {
        otp: code,
      };
      
      // 如果有邮箱地址，也传递邮箱参数
      if (email) {
        verifyParams.email = email;
      }
      
      const result = await insforge.auth.verifyEmail(verifyParams);

      if (result.error) {
        Alert.alert('验证失败', result.error.message || '验证码无效，请重新输入');
      } else {
        Alert.alert('验证成功', '您的邮箱已验证成功！', [
          {
            text: '确定',
            onPress: () => router.replace('/(auth)/sign-in'),
          },
        ]);
      }
    } catch (error: any) {
      Alert.alert('验证失败', error.message || '验证过程中出现错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!email) {
      Alert.alert('错误', '无法重新发送验证码，请重新注册');
      return;
    }

    setResending(true);
    try {
      await insforge.auth.sendVerificationEmail({
        email,
      });
      Alert.alert('发送成功', '验证码已重新发送到您的邮箱，请查收');
    } catch (error: any) {
      Alert.alert('发送失败', error.message || '重新发送验证码失败，请稍后重试');
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.content}>
        {/* 标题区域 */}
        <View style={styles.titleContainer}>
          <Text style={styles.title}>验证邮箱</Text>
          <Text style={styles.subtitle}>
            我们已向 {email || '您的邮箱'} 发送了验证码
          </Text>
        </View>

        {/* 表单区域 */}
        <View style={styles.formContainer}>
          {/* 验证码输入 */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>验证码</Text>
            <View style={styles.inputWrapper}>
              <Mail size={20} color="#9ca3af" />
              <TextInput
                value={code}
                onChangeText={setCode}
                placeholder="请输入6位验证码"
                placeholderTextColor="#9ca3af"
                keyboardType="number-pad"
                maxLength={6}
                style={styles.input}
              />
            </View>
          </View>

          {/* 验证按钮 */}
          <TouchableOpacity
            onPress={handleVerify}
            disabled={loading}
            style={[styles.verifyButton, loading && styles.verifyButtonDisabled]}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.verifyButtonText}>验证</Text>
            )}
          </TouchableOpacity>

          {/* 重新发送 */}
          <View style={styles.resendContainer}>
            <Text style={styles.resendText}>没有收到验证码？</Text>
            <TouchableOpacity onPress={handleResendCode} disabled={resending}>
              {resending ? (
                <ActivityIndicator size="small" color="#3b82f6" />
              ) : (
                <Text style={styles.resendLink}>重新发送</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* 返回登录 */}
          <View style={styles.backContainer}>
            <TouchableOpacity onPress={() => router.replace('/(auth)/sign-in')}>
              <Text style={styles.backLink}>返回登录</Text>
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
    lineHeight: 24,
  },
  formContainer: {
    width: '100%',
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#111827',
  },
  verifyButton: {
    backgroundColor: '#ec4899',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  verifyButtonDisabled: {
    opacity: 0.6,
  },
  verifyButtonText: {
    color: 'white',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  resendText: {
    fontSize: 14,
    color: '#6b7280',
    marginRight: 4,
  },
  resendLink: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3b82f6',
  },
  backContainer: {
    alignItems: 'center',
  },
  backLink: {
    fontSize: 15,
    fontWeight: '600',
    color: '#38bdf8',
  },
});

