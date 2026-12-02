// Bắt buộc đặt ở đầu entry để React Navigation + Reanimated hoạt động ổn định trên iOS/Android.
import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';

import App from './App';

registerRootComponent(App);
