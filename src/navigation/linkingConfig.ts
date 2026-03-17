import {LinkingOptions} from '@react-navigation/native';
import {RootStackParamList} from '@/types/navigation';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['splittab://'],
  config: {
    screens: {
      App: {
        screens: {
          GroupsTab: {
            screens: {
              ExpenseDetail: 'expense/:expenseId',
              Settlement: 'settlement/:settlementId',
            },
          },
        },
      },
    },
  },
};
