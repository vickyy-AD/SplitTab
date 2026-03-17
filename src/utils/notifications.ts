/**
 * Local Notification Utilities
 *
 * Uses @notifee/react-native for:
 *  - Requesting notification permissions
 *  - Triggering expense / settlement notifications
 *  - Background event handler that enables deep-link on notification tap
 */

import notifee, {
  AndroidImportance,
  EventType,
  AndroidChannel,
} from '@notifee/react-native';

const CHANNEL_ID = 'splittab_default';

async function ensureChannel(): Promise<void> {
  const channel: AndroidChannel = {
    id: CHANNEL_ID,
    name: 'SplitTab Notifications',
    importance: AndroidImportance.HIGH,
    vibration: true,
  };
  await notifee.createChannel(channel);
}

export async function requestNotificationPermissions(): Promise<void> {
  await notifee.requestPermission();
  await ensureChannel();
}

/**
 * Displays a local notification for a new expense.
 * @param expenseId  Used for deep-link payload
 */
export async function triggerExpenseNotification(
  expenseId: string,
  groupName: string,
  description: string,
  amount: string,
): Promise<void> {
  await ensureChannel();
  await notifee.displayNotification({
    title: `New Expense in ${groupName}`,
    body: `${description} – ${amount}`,
    android: {channelId: CHANNEL_ID, pressAction: {id: 'default'}},
    ios: {foregroundPresentationOptions: {alert: true, badge: true, sound: true}},
    data: {type: 'expense', expenseId},
  });
}

/**
 * Displays a local notification for a new settlement.
 * @param settlementId  Used for deep-link payload
 */
export async function triggerSettlementNotification(
  settlementId: string,
  fromName: string,
  toName: string,
  amount: string,
): Promise<void> {
  await ensureChannel();
  await notifee.displayNotification({
    title: 'Settlement Recorded',
    body: `${fromName} paid ${toName} ${amount}`,
    android: {channelId: CHANNEL_ID, pressAction: {id: 'default'}},
    ios: {foregroundPresentationOptions: {alert: true, badge: true, sound: true}},
    data: {type: 'settlement', settlementId},
  });
}

/**
 * Register the background event handler.
 * Must be called BEFORE AppRegistry.registerComponent in index.js.
 *
 * Tapping a notification deep-links the user into the relevant screen
 * via the splittab:// URL scheme handled by React Navigation.
 */
export function registerBackgroundNotificationHandler(): void {
  notifee.onBackgroundEvent(async ({type, detail}) => {
    if (type === EventType.PRESS) {
      const data = detail.notification?.data as Record<string, string> | undefined;
      if (!data) {return;}

      const {Linking} = require('react-native');

      if (data.type === 'expense' && data.expenseId) {
        await Linking.openURL(`splittab://expense/${data.expenseId}`);
      } else if (data.type === 'settlement' && data.settlementId) {
        await Linking.openURL(`splittab://settlement/${data.settlementId}`);
      }
    }
  });
}
