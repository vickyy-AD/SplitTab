import {Category} from '@/types/models';

export interface CategoryMeta {
  key: Category;
  label: string;
  emoji: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {key: 'Food', label: 'Food & Drinks', emoji: '🍔'},
  {key: 'Travel', label: 'Travel', emoji: '✈️'},
  {key: 'Utilities', label: 'Utilities', emoji: '💡'},
  {key: 'Entertainment', label: 'Entertainment', emoji: '🎬'},
  {key: 'Other', label: 'Other', emoji: '📦'},
];

export const getCategoryMeta = (key: Category): CategoryMeta =>
  CATEGORIES.find(c => c.key === key) ?? CATEGORIES[4];
