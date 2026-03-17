/**
 * SplitTab entry point
 *
 * IMPORTANT: registerBackgroundNotificationHandler() MUST be called
 * before AppRegistry.registerComponent so Notifee can handle deep-links
 * when the app is terminated/backgrounded.
 */

import 'react-native-gesture-handler';
import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';
import {registerBackgroundNotificationHandler} from './src/utils/notifications';

// Register Notifee background handler first
registerBackgroundNotificationHandler();

AppRegistry.registerComponent(appName, () => App);
