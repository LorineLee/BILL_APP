import { insforge } from './insforge';
import { expenseCategories, incomeCategories, type Category } from '@/utils/categories';

/**
 * 识别结果接口
 */
export interface TransactionRecognitionResult {
  type: 'income' | 'expense';
  amount: number;
  category?: string; // 类别ID
  description?: string;
  date?: string; // ISO 8601格式日期
}

/**
 * 使用AI识别文本中的账单信息
 */
export async function recognizeTransactionFromText(text: string): Promise<TransactionRecognitionResult | null> {
  try {
    // 获取今天的日期
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD格式
    
    // 构建提示词，包含所有可用的类别
    const expenseCategoryList = expenseCategories.map(cat => `- ${cat.id}: ${cat.name}`).join('\n');
    const incomeCategoryList = incomeCategories.map(cat => `- ${cat.id}: ${cat.name}`).join('\n');

    const prompt = `请从以下文本中提取账单交易信息，并以JSON格式返回。如果没有明确信息，可以合理推测。

可用类别：
支出类别：
${expenseCategoryList}

收入类别：
${incomeCategoryList}

文本内容：
${text}

重要提示：
- 今天是 ${today}
- 如果文本中提到"今天"、"今日"、"当天"等词汇，请使用今天的日期：${today}
- 如果文本中提到"昨天"、"昨日"，请使用：${new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
- 如果文本中提到"明天"、"明日"，请使用：${new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]}

请返回JSON格式，包含以下字段：
- type: "income" 或 "expense"（收入或支出）
- amount: 数字（金额，必填）
- category: 字符串（类别ID，从上面的类别列表中选择最合适的，可选）
- description: 字符串（描述信息，可选）
- date: 字符串（日期，ISO 8601格式如"${today}"，如果文本中没有日期或提到"今天"相关词汇，则必须使用${today}，可选）

只返回JSON对象，不要包含其他文字说明。`;

    const completion = await insforge.ai.chat.completions.create({
      model: 'openai/gpt-4o',
      messages: [
        {
          role: 'system',
          content: '你是一个账单识别助手，擅长从文本中提取交易信息。你总是返回有效的JSON格式数据。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.3,
      maxTokens: 500,
    });

    const responseText = completion.choices[0]?.message?.content || '';
    
    // 尝试解析JSON响应
    let result: TransactionRecognitionResult;
    try {
      // 尝试提取JSON部分（去除可能的markdown代码块标记）
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        result = JSON.parse(responseText);
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', responseText);
      return null;
    }

    // 验证必要字段
    if (!result.type || !result.amount || result.amount <= 0) {
      return null;
    }

    // 验证类别是否存在
    if (result.category) {
      const categories = result.type === 'income' ? incomeCategories : expenseCategories;
      const categoryExists = categories.some(cat => cat.id === result.category);
      if (!categoryExists) {
        delete result.category;
      }
    }

    // 处理日期：如果文本中包含"今天"相关词汇但AI没有正确识别，则使用今天的日期
    const todayText = text.toLowerCase();
    const todayKeywords = ['今天', '今日', '当天', '今'];
    const hasTodayKeyword = todayKeywords.some(keyword => todayText.includes(keyword));
    
    if (hasTodayKeyword && (!result.date || result.date !== today)) {
      // 如果提到了"今天"但日期不正确，使用今天的日期
      result.date = today;
    } else if (!result.date) {
      // 如果没有日期，默认使用今天
      result.date = today;
    }

    return result;
  } catch (error) {
    console.error('Error recognizing transaction from text:', error);
    return null;
  }
}

/**
 * 使用AI识别图片中的账单信息
 */
export async function recognizeTransactionFromImage(imageUri: string): Promise<TransactionRecognitionResult | null> {
  try {
    // 获取今天的日期
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD格式
    
    // 在React Native中，使用expo-file-system读取图片并转换为base64
    let base64Image: string;
    
    if (imageUri.startsWith('data:')) {
      // 如果已经是base64格式，直接使用
      base64Image = imageUri.split(',')[1] || imageUri;
    } else {
      // 使用expo-file-system读取文件
      const { readAsStringAsync, EncodingType } = await import('expo-file-system');
      base64Image = await readAsStringAsync(imageUri, {
        encoding: EncodingType.Base64,
      });
    }

    // 构建提示词
    const expenseCategoryList = expenseCategories.map(cat => `- ${cat.id}: ${cat.name}`).join('\n');
    const incomeCategoryList = incomeCategories.map(cat => `- ${cat.id}: ${cat.name}`).join('\n');

    const prompt = `请识别这张图片中的账单或收据信息，并以JSON格式返回。

可用类别：
支出类别：
${expenseCategoryList}

收入类别：
${incomeCategoryList}

重要提示：
- 今天是 ${today}
- 如果图片中没有明确的日期信息，请使用今天的日期：${today}

请返回JSON格式，包含以下字段：
- type: "income" 或 "expense"（收入或支出，通常账单是支出）
- amount: 数字（金额，必填）
- category: 字符串（类别ID，从上面的类别列表中选择最合适的，可选）
- description: 字符串（描述信息，如商户名称等，可选）
- date: 字符串（日期，ISO 8601格式如"${today}"，如果图片中没有日期则使用${today}，可选）

只返回JSON对象，不要包含其他文字说明。`;

    const completion = await insforge.ai.chat.completions.create({
      model: 'google/gemini-3-pro-image-preview', // 使用支持图片的模型
      messages: [
        {
          role: 'system',
          content: '你是一个账单识别助手，擅长从图片中识别和提取交易信息。你总是返回有效的JSON格式数据。',
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`,
              },
            },
          ],
        },
      ],
      temperature: 0.3,
      maxTokens: 500,
    });

    const responseText = completion.choices[0]?.message?.content || '';
    
    // 尝试解析JSON响应
    let result: TransactionRecognitionResult;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        result = JSON.parse(responseText);
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', responseText);
      return null;
    }

    // 验证必要字段
    if (!result.type || !result.amount || result.amount <= 0) {
      return null;
    }

    // 验证类别是否存在
    if (result.category) {
      const categories = result.type === 'income' ? incomeCategories : expenseCategories;
      const categoryExists = categories.some(cat => cat.id === result.category);
      if (!categoryExists) {
        delete result.category;
      }
    }

    // 如果AI没有返回日期，使用今天的日期
    if (!result.date) {
      result.date = today;
    }

    return result;
  } catch (error) {
    console.error('Error recognizing transaction from image:', error);
    return null;
  }
}


 
