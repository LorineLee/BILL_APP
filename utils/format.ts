import { format, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';

/**
 * 格式化货币
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * 格式化日期
 */
export function formatDate(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'yyyy-MM-dd', { locale: zhCN });
}

/**
 * 格式化日期时间
 */
export function formatDateTime(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'yyyy-MM-dd HH:mm', { locale: zhCN });
}

/**
 * 格式化相对时间（如：今天、昨天、3天前）
 */
export function formatRelativeTime(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  const now = new Date();
  const diffInDays = Math.floor((now.getTime() - dateObj.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffInDays === 0) {
    return '今天';
  } else if (diffInDays === 1) {
    return '昨天';
  } else if (diffInDays < 7) {
    return `${diffInDays}天前`;
  } else {
    return formatDate(dateObj);
  }
}

/**
 * 获取日期范围（周、月、年）
 */
export function getDateRange(period: 'week' | 'month' | 'year'): { start: string; end: string } {
  const now = new Date();
  const end = format(now, 'yyyy-MM-dd');
  let start: string;

  switch (period) {
    case 'week':
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 7);
      start = format(weekAgo, 'yyyy-MM-dd');
      break;
    case 'month':
      const monthAgo = new Date(now);
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      start = format(monthAgo, 'yyyy-MM-dd');
      break;
    case 'year':
      const yearAgo = new Date(now);
      yearAgo.setFullYear(yearAgo.getFullYear() - 1);
      start = format(yearAgo, 'yyyy-MM-dd');
      break;
    default:
      start = end;
  }

  return { start, end };
}

/**
 * 获取今天的日期字符串 (ISO 8601)
 */
export function getTodayISOString(): string {
  return format(new Date(), 'yyyy-MM-dd');
}





