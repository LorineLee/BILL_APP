import * as ImagePicker from 'expo-image-picker';
import { recognizeTransactionFromText, recognizeTransactionFromImage } from '@/lib/ai-recognition';
import { toast } from 'sonner-native';
import { getTodayISOString } from './format';


/**
 * 处理文本输入识别
 */
export async function handleTextInputRecognition(
  onNavigate: (params: Record<string, string>) => void,
  onShowModal: (show: boolean) => void
): Promise<void> {
  // 显示文本输入模态框
  onShowModal(true);
}

/**
 * 处理文本识别的核心逻辑
 */
export async function processTextRecognition(
  text: string,
  onNavigate: (params: Record<string, string>) => void
): Promise<void> {
  if (!text || text.trim().length === 0) {
    toast.error('请输入账单描述');
    return;
  }

  toast.loading('正在识别...', { id: 'recognize' });
  
  try {
    const result = await recognizeTransactionFromText(text.trim());
    
    if (!result) {
      toast.error('识别失败，请重试', { id: 'recognize' });
      return;
    }

    toast.success('识别成功', { id: 'recognize' });

    // 构建路由参数
    const params: Record<string, string> = {
      type: result.type,
      amount: result.amount.toString(),
    };

    if (result.category) {
      params.category = result.category;
    }
    if (result.description) {
      params.description = result.description;
    }
    if (result.date) {
      params.date = result.date;
    } else {
      params.date = getTodayISOString();
    }

    onNavigate(params);
  } catch (error) {
    console.error('Error recognizing text:', error);
    toast.error('识别失败，请重试', { id: 'recognize' });
  }
}

/**
 * 处理语音输入识别
 */
export async function handleVoiceInputRecognition(
  onNavigate: (params: Record<string, string>) => void,
  onShowVoiceModal: (show: boolean) => void
): Promise<void> {
  // 显示语音录音模态框
  onShowVoiceModal(true);
}

/**
 * 处理语音识别结果的导航
 */
export function processVoiceRecognitionResult(
  result: any,
  onNavigate: (params: Record<string, string>) => void
): void {
  // 构建路由参数
  const params: Record<string, string> = {
    type: result.type,
    amount: result.amount.toString(),
  };

  if (result.category) {
    params.category = result.category;
  }
  if (result.description) {
    params.description = result.description;
  }
  if (result.date) {
    params.date = result.date;
  } else {
    params.date = getTodayISOString();
  }

  onNavigate(params);
}

/**
 * 处理拍照识别
 */
export async function handleCameraInputRecognition(
  onNavigate: (params: Record<string, string>) => void
): Promise<void> {
  try {
    // 请求相机权限
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      toast.error('需要相机权限才能拍照');
      return;
    }

    // 打开相机
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return;
    }

    const imageUri = result.assets[0].uri;
    if (!imageUri) {
      toast.error('图片获取失败');
      return;
    }

    toast.loading('正在识别图片...', { id: 'recognize-image' });

    try {
      const recognitionResult = await recognizeTransactionFromImage(imageUri);
      
      if (!recognitionResult) {
        toast.error('识别失败，请重试', { id: 'recognize-image' });
        return;
      }

      toast.success('识别成功', { id: 'recognize-image' });

      // 构建路由参数
      const params: Record<string, string> = {
        type: recognitionResult.type,
        amount: recognitionResult.amount.toString(),
      };

      if (recognitionResult.category) {
        params.category = recognitionResult.category;
      }
      if (recognitionResult.description) {
        params.description = recognitionResult.description;
      }
      if (recognitionResult.date) {
        params.date = recognitionResult.date;
      } else {
        params.date = getTodayISOString();
      }

      onNavigate(params);
    } catch (error) {
      console.error('Error recognizing image:', error);
      toast.error('识别失败，请重试', { id: 'recognize-image' });
    }
  } catch (error) {
    console.error('Error opening camera:', error);
    toast.error('打开相机失败，请重试');
  }
}

