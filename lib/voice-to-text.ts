import { Platform } from 'react-native';

/**
 * 使用 Web Speech API 进行语音转文字（Web 平台）
 */
async function recognizeSpeechWeb(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      reject(new Error('Web Speech API is only available on web platform'));
      return;
    }

    // 检查浏览器是否支持 Web Speech API
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      reject(new Error('浏览器不支持语音识别功能，请使用 Chrome 或 Edge 浏览器'));
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.lang = 'zh-CN'; // 中文识别
    recognition.continuous = false; // 不连续识别
    recognition.interimResults = false; // 不返回中间结果
    recognition.maxAlternatives = 1; // 只返回最佳结果

    let finalTranscript = '';

    recognition.onstart = () => {
      console.log('语音识别已开始');
    };

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join('');
      finalTranscript = transcript;
      console.log('识别结果:', transcript);
    };

    recognition.onerror = (event: any) => {
      console.error('语音识别错误:', event.error);
      let errorMessage = '语音识别错误';
      if (event.error === 'no-speech') {
        errorMessage = '未检测到语音，请重试';
      } else if (event.error === 'audio-capture') {
        errorMessage = '无法访问麦克风，请检查权限';
      } else if (event.error === 'not-allowed') {
        errorMessage = '麦克风权限被拒绝，请在浏览器设置中允许麦克风访问';
      } else if (event.error) {
        errorMessage = `语音识别错误: ${event.error}`;
      }
      reject(new Error(errorMessage));
    };

    recognition.onend = () => {
      console.log('语音识别已结束');
      if (finalTranscript) {
        resolve(finalTranscript);
      } else {
        reject(new Error('未识别到语音内容，请重试'));
      }
    };

    try {
      recognition.start();
    } catch (error: any) {
      reject(new Error(`启动语音识别失败: ${error?.message || '未知错误'}`));
    }
  });
}

/**
 * 使用原生语音识别（iOS/Android 平台）
 * 注意：这需要开发构建，Expo Go 不支持
 */
async function recognizeSpeechNative(): Promise<string> {
  // 在原生平台，可以使用 @react-native-voice/voice
  // 但需要开发构建
  // 这里暂时返回错误，提示用户使用文本输入
  throw new Error('原生语音识别需要开发构建，请在 Expo Go 中使用文本输入功能');
}

/**
 * 语音转文字
 */
export async function recognizeSpeechToText(): Promise<string> {
  if (Platform.OS === 'web') {
    return await recognizeSpeechWeb();
  } else {
    return await recognizeSpeechNative();
  }
}

