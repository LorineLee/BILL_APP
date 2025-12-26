import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { getCategoriesByType, Category } from '@/utils/categories';

interface CategoryPickerProps {
  type: 'income' | 'expense';
  selectedCategoryId?: string;
  onSelect: (category: Category) => void;
}

export function CategoryPicker({ type, selectedCategoryId, onSelect }: CategoryPickerProps) {
  const categories = getCategoriesByType(type);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>选择类别</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.grid}>
          {categories.map((category) => {
            const Icon = category.icon;
            const isSelected = category.id === selectedCategoryId;

            return (
              <TouchableOpacity
                key={category.id}
                onPress={() => onSelect(category)}
                style={[
                  styles.item,
                  isSelected && styles.itemSelected,
                ]}
                activeOpacity={0.7}
              >
                <View style={styles.iconContainer}>
                  <Icon
                    size={22}
                    color={category.color}
                  />
                </View>
                <Text
                  style={[
                    styles.itemText,
                    isSelected && styles.itemTextSelected,
                  ]}
                  numberOfLines={1}
                >
                  {category.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  scrollContent: {
    paddingHorizontal: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 4,
  },
  item: {
    width: 90,
    height: 80,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  itemSelected: {
    backgroundColor: '#fee2e2',
    borderWidth: 1.5,
    borderColor: '#ec4899',
  },
  iconContainer: {
    marginBottom: 6,
  },
  itemText: {
    fontSize: 12,
    color: '#374151',
  },
  itemTextSelected: {
    color: '#ec4899',
    fontWeight: '600',
  },
});


