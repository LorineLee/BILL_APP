import Voice from '@react-native-voice/voice';
import { recognizeTransactionFromText } from './ai-recognition';
import type { TransactionRecognitionResult } from './ai-recognition';

/**
 * 使用语音识别转换为文本，然后使用AI识别账单信息
 */
export async function recognizeTransactionFromVoice(): Promise<TransactionRecognitionResult | null> {
  return new Promise((resolve, reject) => {
    let recognizedText = '';

    // 设置语音识别事件监听
    Voice.onSpeechStart = () => {
      console.log('Speech recognition started');
    };

    Voice.onSpeechRecognized = (e) => {
      console.log('Speech recognized:', e);
    };

    Voice.onSpeechEnd = async () => {
      console.log('Speech recognition ended');
      Voice.removeAllListeners();
      
      if (recognizedText.trim()) {
        try {
          const result = await recognizeTransactionFromText(recognizedText.trim());
          resolve(result);
        } catch (error) {
          console.error('Error recognizing transaction from text:', error);
          reject(error);
        }
      } else {
        resolve(null);
      }
    };

    Voice.onSpeechError = (e) => {
      console.error('Speech recognition error:', e);
      Voice.removeAllListeners();
      reject(new Error(e.error?.message || 'Speech recognition failed'));
    };

    Voice.onSpeechResults = (e) => {
      if (e.value && e.value.length > 0) {
        recognizedText = e.value[0]; // 取第一个识别结果
      }
    };

    // 开始语音识别
    Voice.start('zh-CN') // 使用中文识别
      .catch((error) => {
        console.error('Failed to start voice recognition:', error);
        Voice.removeAllListeners();
        reject(error);
      });
  });
}

/**
 * 停止语音识别
 */
export async function stopVoiceRecognition(): Promise<void> {
  try {
    await Voice.stop();
    Voice.removeAllListeners();
  } catch (error) {
    console.error('Failed to stop voice recognition:', error);
  }
}

/**
 * 取消语音识别
 */
export async function cancelVoiceRecognition(): Promise<void> {
  try {
    await Voice.cancel();
    Voice.removeAllListeners();
  } catch (error) {
    console.error('Failed to cancel voice recognition:', error);
  }
}

/**
 * 检查语音识别是否可用
 */
export async function isVoiceRecognitionAvailable(): Promise<boolean> {
  try {
    const available = await Voice.isAvailable();
    return available;
  } catch (error) {
    console.error('Failed to check voice recognition availability:', error);
    return false;
  }
}

