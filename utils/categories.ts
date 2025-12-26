import {
  UtensilsCrossed,
  Car,
  ShoppingBag,
  Film,
  Home,
  Heart,
  GraduationCap,
  Briefcase,
  Plane,
  Gamepad2,
  Shirt,
  Stethoscope,
  Gift,
  Coffee,
  Wifi,
  type LucideIcon,
} from 'lucide-react-native';

export interface Category {
  id: string;
  name: string;
  icon: LucideIcon;
  color: string;
}

/**
 * 支出类别
 */
export const expenseCategories: Category[] = [
  {
    id: 'food',
    name: '餐饮',
    icon: UtensilsCrossed,
    color: '#f87171', // red-400
  },
  {
    id: 'transport',
    name: '交通',
    icon: Car,
    color: '#60a5fa', // blue-400
  },
  {
    id: 'shopping',
    name: '购物',
    icon: ShoppingBag,
    color: '#fbbf24', // amber-400
  },
  {
    id: 'entertainment',
    name: '娱乐',
    icon: Film,
    color: '#a78bfa', // violet-400
  },
  {
    id: 'housing',
    name: '居住',
    icon: Home,
    color: '#34d399', // emerald-400
  },
  {
    id: 'healthcare',
    name: '医疗',
    icon: Stethoscope,
    color: '#f472b6', // pink-400
  },
  {
    id: 'education',
    name: '教育',
    icon: GraduationCap,
    color: '#38bdf8', // sky-400
  },
  {
    id: 'travel',
    name: '旅行',
    icon: Plane,
    color: '#fb7185', // rose-400
  },
  {
    id: 'games',
    name: '游戏',
    icon: Gamepad2,
    color: '#818cf8', // indigo-400
  },
  {
    id: 'clothing',
    name: '服饰',
    icon: Shirt,
    color: '#fda4af', // rose-300
  },
  {
    id: 'gifts',
    name: '礼物',
    icon: Gift,
    color: '#fbbf24', // amber-400
  },
  {
    id: 'coffee',
    name: '咖啡',
    icon: Coffee,
    color: '#7c3aed', // violet-600
  },
  {
    id: 'utilities',
    name: '水电',
    icon: Wifi,
    color: '#10b981', // emerald-500
  },
  {
    id: 'love',
    name: '恋爱',
    icon: Heart,
    color: '#ec4899', // pink-500
  },
  {
    id: 'other',
    name: '其他',
    icon: ShoppingBag,
    color: '#9ca3af', // gray-400
  },
];

/**
 * 收入类别
 */
export const incomeCategories: Category[] = [
  {
    id: 'salary',
    name: '工资',
    icon: Briefcase,
    color: '#10b981', // emerald-500
  },
  {
    id: 'bonus',
    name: '奖金',
    icon: Gift,
    color: '#fbbf24', // amber-400
  },
  {
    id: 'investment',
    name: '投资',
    icon: Briefcase,
    color: '#3b82f6', // blue-500
  },
  {
    id: 'part-time',
    name: '兼职',
    icon: Briefcase,
    color: '#8b5cf6', // violet-500
  },
  {
    id: 'other',
    name: '其他',
    icon: Gift,
    color: '#9ca3af', // gray-400
  },
];

/**
 * 根据 ID 获取支出类别
 */
export function getExpenseCategoryById(id: string): Category | undefined {
  return expenseCategories.find((cat) => cat.id === id);
}

/**
 * 根据 ID 获取收入类别
 */
export function getIncomeCategoryById(id: string): Category | undefined {
  return incomeCategories.find((cat) => cat.id === id);
}

/**
 * 根据 ID 和类型获取类别
 */
export function getCategoryById(id: string, type: 'income' | 'expense'): Category | undefined {
  return type === 'income' ? getIncomeCategoryById(id) : getExpenseCategoryById(id);
}

/**
 * 获取所有类别（用于选择器）
 */
export function getCategoriesByType(type: 'income' | 'expense'): Category[] {
  return type === 'income' ? incomeCategories : expenseCategories;
}





