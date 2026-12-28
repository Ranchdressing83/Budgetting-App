// Expense categories - shared across the app
export const EATING_OUT_CATEGORIES = ['Eating Out(Solo)', 'Eating Out(Social)'];

export const CATEGORIES = [
  ...EATING_OUT_CATEGORIES,
  'Groceries',
  'Alcohol',
  'Transit',
  'Misc.',
  'Uber',
  'Gambling',
  'Car',
  'Home Essentials',
  'Laundry',
  'Clothing',
  'Events',
  'Travel',
  'Rent',
  'Utilities',
  'Savings',
  'Investments - Brokerage',
  'Investments - Company Stock',
];

export const INVESTMENT_CATEGORIES = [
  'Investments - Brokerage',
  'Investments - Company Stock',
];

export const WEALTH_BUILDING_CATEGORIES = [
  'Savings',
  ...INVESTMENT_CATEGORIES,
];

export const SOCIAL_CATEGORIES = ['Alcohol', 'Uber', 'Events'];

export const DEFAULT_OVERALL_CATEGORIES = [
  ...EATING_OUT_CATEGORIES,
  'Alcohol',
  'Uber',
  'Events',
  'Clothing',
  'Home Essentials',
  'Misc.',
  'Groceries',
];

export const LIFESTYLE_GROUP_CATEGORIES = [
  ...EATING_OUT_CATEGORIES,
  'Alcohol',
  'Uber',
  'Events',
  'Clothing',
  'Gambling',
  'Misc.',
  'Travel',
];

export const ESSENTIALS_GROUP_CATEGORIES = [
  'Groceries',
  'Transit',
  'Home Essentials',
  'Laundry',
  'Utilities',
  'Rent',
];

export const WEALTH_GROUP_CATEGORIES = [...WEALTH_BUILDING_CATEGORIES];

// Graph pie charts roll up these categories under a single label
export const GRAPH_CATEGORY_GROUPS = [
  { name: 'Eating Out', categories: EATING_OUT_CATEGORIES },
];

// Migrate legacy category names from older app versions
export const LEGACY_CATEGORY_MAP = {
  'Investments - Index Funds': 'Investments - Brokerage',
  'Eating Out': 'Eating Out(Solo)',
};

export function normalizeCategory(category) {
  return LEGACY_CATEGORY_MAP[category] || category;
}

export const CATEGORY_GROUPS = [
  { name: 'Lifestyle', categories: LIFESTYLE_GROUP_CATEGORIES },
  { name: 'Essentials', categories: ESSENTIALS_GROUP_CATEGORIES },
  { name: 'Wealth', categories: WEALTH_GROUP_CATEGORIES },
];

export const GROUP_COLORS = {
  Lifestyle: '#EF9278',
  Essentials: '#7C5BA8',
  Wealth: '#245D45',
  Other: '#A0AAA3',
};

export function getCategoryGroup(category) {
  const normalized = normalizeCategory(category);
  for (const group of CATEGORY_GROUPS) {
    if (group.categories.includes(normalized)) return group.name;
  }
  return 'Other';
}

export function getGraphCategoryLabel(category) {
  const normalized = normalizeCategory(category);
  for (const group of GRAPH_CATEGORY_GROUPS) {
    if (group.categories.includes(normalized)) return group.name;
  }
  return normalized;
}

// Lifestyle/discretionary categories excluded from Overall Spending budget
export const OVERALL_BUDGET_EXCLUDED_CATEGORIES = [
  'Rent',
  ...WEALTH_BUILDING_CATEGORIES,
  'Travel',
];

export function countsTowardOverallBudget(category) {
  return !OVERALL_BUDGET_EXCLUDED_CATEGORIES.includes(category);
}

export function isWealthBuildingCategory(category) {
  return WEALTH_BUILDING_CATEGORIES.includes(category);
}

// Category colors - shared by icons, progress bars and charts
export const CATEGORY_COLORS = {
  'Eating Out': '#D86F4F',
  'Eating Out(Solo)': '#D86F4F',
  'Eating Out(Social)': '#B84A62',
  'Groceries': '#789B36',
  'Alcohol': '#4B8490',
  'Uber': '#4A5560',
  'Transit': '#5FA3AD',
  'Gambling': '#D98A3D',
  'Car': '#6376B5',
  'Home Essentials': '#C86B9A',
  'Laundry': '#7F9A8A',
  'Clothing': '#3A9C92',
  'Events': '#7C5BA8',
  'Travel': '#4E6FD0',
  'Rent': '#7A5C48',
  'Utilities': '#B99424',
  'Savings': '#347656',
  'Investments - Brokerage': '#245D45',
  'Investments - Company Stock': '#5FA37F',
  'Misc.': '#8B9BA8',
};
