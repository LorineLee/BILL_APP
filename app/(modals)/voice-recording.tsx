import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, ActivityIndicator, Platform, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';
import { Mic, Square } from 'lucide-react-native';
import { recognizeTransactionFromText } from '@/lib/ai-recognition';
import type { TransactionRecognitionResult } from '@/lib/ai-recognition';
import { toast } from 'sonner-native';

interface VoiceRecordingModalProps {
  visible: boolean;
  onClose: () => void;
  onComplete: (result: TransactionRecognitionResult) => void;
  onShowTextInput?: () => void; // 可选的文本输入回调
}

export default function VoiceRecordingModal({
  visible,
  onClose,
  onComplete,
  onShowTextInput,
}: VoiceRecordingModalProps) {
  const [recordingStatus, setRecordingStatus] = useState<'idle' | 'recording' | 'processing'>('idle');
  const [recordingDuration, setRecordingDuration] = useState(0);
  const recordingRef = useRef<Audio.Recording | null>(null);

  useEffect(() => {
    if (!visible) {
      // 关闭时清理状态
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync().catch(console.error);
        recordingRef.current = null;
      }
      setRecordingStatus('idle');
      setRecordingDuration(0);
    }
  }, [visible]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (recordingStatus === 'recording') {
      interval = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [recordingStatus]);

  const startRecording = async () => {
    try {
      // Web平台使用Web Speech API，不需要录音
      if (Platform.OS === 'web') {
        setRecordingStatus('recording');
        setRecordingDuration(0);
        
        try {
          toast.loading('正在识别语音...', { id: 'voice-to-text' });
          const { recognizeSpeechToText } = await import('@/lib/voice-to-text');
          const text = await recognizeSpeechToText();
          
          toast.dismiss('voice-to-text');
          toast.loading('正在使用AI识别账单信息...', { id: 'voice-recognition' });
          
          // 使用 InsForge AI 识别账单信息
          const result = await recognizeTransactionFromText(text);
          
          if (result) {
            toast.success('识别成功', { id: 'voice-recognition' });
            setRecordingStatus('idle');
            onComplete(result);
          } else {
            toast.error('识别失败，请重试', { id: 'voice-recognition' });
            setRecordingStatus('idle');
          }
        } catch (error: any) {
          console.error('Voice recognition error:', error);
          toast.dismiss('voice-to-text');
          toast.dismiss('voice-recognition');
          toast.error(error?.message || '语音识别失败，请重试');
          setRecordingStatus('idle');
        }
        return;
      }

      // 原生平台使用录音功能
      // 请求录音权限
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('权限不足', '需要麦克风权限才能使用语音识别功能');
        return;
      }

      // 配置音频模式
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // 开始录音
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      recordingRef.current = recording;
      setRecordingStatus('recording');
      setRecordingDuration(0);
    } catch (error: any) {
      console.error('Failed to start recording:', error);
      toast.error(error?.message || '启动录音失败，请重试');
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;

    try {
      setRecordingStatus('processing');
      
      // 停止录音
      await recordingRef.current.stopAndUnloadAsync();
      recordingRef.current = null;

      // 原生平台的录音功能暂时不支持语音转文字
      // 提示用户使用文本输入功能
      Alert.alert(
        '语音识别',
        '完整的语音转文字功能需要开发构建（Development Build）或使用 Web 平台。\n\n请使用文本输入功能。',
        [
          {
            text: '取消',
            style: 'cancel',
            onPress: () => {
              setRecordingStatus('idle');
              onClose();
            },
          },
          {
            text: '使用文本输入',
            onPress: () => {
              setRecordingStatus('idle');
              onClose();
              if (onShowTextInput) {
                onShowTextInput();
              }
            },
          },
        ]
      );
      
    } catch (error) {
      console.error('Failed to stop recording:', error);
      toast.error('停止录音失败');
      setRecordingStatus('idle');
    }
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <SafeAreaView style={styles.modalContent} edges={['top']}>
          <LinearGradient
            colors={['#ec4899', '#f472b6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.header}
          >
            <View style={styles.headerContent}>
              <TouchableOpacity onPress={onClose} style={styles.backButton}>
                <Text style={styles.backButtonText}>取消</Text>
              </TouchableOpacity>
              <Text style={styles.headerTitle}>语音输入</Text>
              <View style={styles.placeholder} />
            </View>
          </LinearGradient>

          <View style={styles.content}>
            {recordingStatus === 'idle' && (
              <View style={styles.idleState}>
                <Text style={styles.instructionText}>点击下方按钮开始录音</Text>
                <Text style={styles.hintText}>说出您的账单信息，例如：</Text>
                <Text style={styles.exampleText}>"今天在星巴克买了咖啡，花了35元"</Text>
                
                <TouchableOpacity
                  onPress={startRecording}
                  style={styles.recordButton}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#ec4899', '#f472b6']}
                    style={styles.recordButtonGradient}
                  >
                    <Mic size={48} color="#ffffff" />
                    <Text style={styles.recordButtonText}>开始录音</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

            {recordingStatus === 'recording' && Platform.OS !== 'web' && (
              <View style={styles.recordingState}>
                <View style={styles.recordingIndicator}>
                  <View style={styles.recordingDot} />
                  <Text style={styles.recordingText}>正在录音...</Text>
                </View>
                <Text style={styles.durationText}>{formatDuration(recordingDuration)}</Text>
                
                <TouchableOpacity
                  onPress={stopRecording}
                  style={styles.stopButton}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#ef4444', '#f87171']}
                    style={styles.stopButtonGradient}
                  >
                    <Square size={32} color="#ffffff" />
                    <Text style={styles.stopButtonText}>停止录音</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

            {recordingStatus === 'recording' && Platform.OS === 'web' && (
              <View style={styles.recordingState}>
                <ActivityIndicator size="large" color="#ec4899" />
                <Text style={styles.recordingText}>正在识别语音...</Text>
                <Text style={styles.hintText}>请说话，系统会自动识别</Text>
              </View>
            )}

            {recordingStatus === 'processing' && (
              <View style={styles.processingState}>
                <ActivityIndicator size="large" color="#ec4899" />
                <Text style={styles.processingText}>正在处理音频...</Text>
              </View>
            )}
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    paddingTop: 16,
    paddingBottom: 16,
    paddingHorizontal: 20,
    marginTop: 8,
    minHeight: 60,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  backButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    minWidth: 60,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  backButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  placeholder: {
    width: 60,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  idleState: {
    alignItems: 'center',
    width: '100%',
  },
  instructionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 24,
  },
  hintText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  exampleText: {
    fontSize: 14,
    color: '#9ca3af',
    fontStyle: 'italic',
    marginBottom: 48,
    textAlign: 'center',
  },
  recordButton: {
    borderRadius: 80,
    overflow: 'hidden',
    shadowColor: '#ec4899',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  recordButtonGradient: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  recordButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  recordingState: {
    alignItems: 'center',
    width: '100%',
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 12,
  },
  recordingDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ef4444',
  },
  recordingText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  durationText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#ec4899',
    marginBottom: 48,
  },
  stopButton: {
    borderRadius: 60,
    overflow: 'hidden',
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  stopButtonGradient: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  stopButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  processingState: {
    alignItems: 'center',
    gap: 24,
  },
  processingText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '500',
  },
});

