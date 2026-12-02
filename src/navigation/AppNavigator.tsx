import React from 'react';
import { StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import BottomTabBar from './BottomTabBar';
import Step1_HomeScreen from '../screens/Step1_HomeScreen';
import Step2_CameraScanScreen from '../screens/Step2_CameraScanScreen';
import Step3_AIGenerateScreen from '../screens/Step3_AIGenerateScreen';
import Step4_TemplateScreen from '../screens/Step4_TemplateScreen';
import Step5_LayoutScreen from '../screens/Step5_LayoutScreen';
import Step6_FurnitureScreen from '../screens/Step6_FurnitureScreen';
import Step7_PositionScreen from '../screens/Step7_PositionScreen';
import Step8_ProductInfoScreen from '../screens/Step8_ProductInfoScreen';
import Step9_LightingScreen from '../screens/Step9_LightingScreen';
import Step10_PublishScreen from '../screens/Step10_PublishScreen';
import ShowroomPreviewScreen from '../screens/ShowroomPreviewScreen';
import ProductLibraryScreen from '../screens/ProductLibraryScreen';
import ProductScanScreen from '../screens/ProductScanScreen';
import ShowroomPlannerScreen from '../screens/ShowroomPlannerScreen';
import MyShowroomListScreen from '../screens/MyShowroomListScreen';
import AIScanCenterScreen from '../screens/AIScanCenterScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';
import BusinessProfileScreen from '../screens/BusinessProfileScreen';
import ARQuickLookScreen from '../screens/ARQuickLookScreen';
import ImageFullscreenViewerScreen from '../screens/ImageFullscreenViewerScreen';
import ShareSheetScreen from '../screens/ShareSheetScreen';
import ReceptionistBuilderScreen from '../screens/ReceptionistBuilderScreen';
import BookingCalendarScreen from '../screens/BookingCalendarScreen';
import { COLORS } from '../theme';
import type { MainTabParamList, RootStackParamList } from '../types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

/** Business Dashboard — 4 tab + AI Scan trung tâm. KHÔNG có Orders/booking. */
const MainTabs = () => (
  <Tab.Navigator
    initialRouteName="Showroom"
    screenOptions={{
      headerShown: false,
      tabBarHideOnKeyboard: true,
      sceneStyle: styles.scene,
    }}
    tabBar={(props) => <BottomTabBar {...props} />}
  >
    <Tab.Screen name="Showroom" component={Step1_HomeScreen} options={{ title: 'Trang Chủ' }} />
    <Tab.Screen name="MyShowroomList" component={MyShowroomListScreen} options={{ title: 'Showroom' }} />
    <Tab.Screen name="AIScanCenter" component={AIScanCenterScreen} options={{ title: 'AI Scan' }} />
    <Tab.Screen name="Analytics" component={AnalyticsScreen} options={{ title: 'Thống Kê' }} />
    <Tab.Screen name="BusinessProfile" component={BusinessProfileScreen} options={{ title: 'Hồ Sơ DN' }} />
  </Tab.Navigator>
);

const AppNavigator = () => (
  <Stack.Navigator
    initialRouteName="MainTabs"
    screenOptions={{
      headerShown: false,
      animation: 'slide_from_right',
      contentStyle: styles.scene,
    }}
  >
    <Stack.Screen name="MainTabs" component={MainTabs} options={{ animation: 'fade' }} />
    <Stack.Screen name="Step2_CameraScan360" component={Step2_CameraScanScreen} />
    <Stack.Screen name="Step3_AIGenerate3D" component={Step3_AIGenerateScreen} />
    <Stack.Screen name="Step4_ChooseShowroomTemplate" component={Step4_TemplateScreen} />
    <Stack.Screen name="Step5_AISmartLayout" component={Step5_LayoutScreen} />
    <Stack.Screen name="Step6_AddFurnitureDecor" component={Step6_FurnitureScreen} />
    <Stack.Screen name="Step7_AdjustPositionScale" component={Step7_PositionScreen} />
    <Stack.Screen name="Step8_ProductInfoForm" component={Step8_ProductInfoScreen} />
    <Stack.Screen name="Step9_LightingMaterials" component={Step9_LightingScreen} />
    <Stack.Screen name="Step10_PublishQRAR" component={Step10_PublishScreen} />
    <Stack.Screen
      name="ShowroomPreview"
      component={ShowroomPreviewScreen}
      options={{
        presentation: 'fullScreenModal',
        animation: 'fade',
        contentStyle: styles.scene,
      }}
    />
    <Stack.Screen name="ProductLibrary" component={ProductLibraryScreen} />
    <Stack.Screen
      name="ProductScan"
      component={ProductScanScreen}
      options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
    />
    <Stack.Screen
      name="ShowroomPlanner"
      component={ShowroomPlannerScreen}
      options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
    />
    <Stack.Screen
      name="ARQuickLook"
      component={ARQuickLookScreen}
      options={{
        presentation: 'fullScreenModal',
        animation: 'fade',
        contentStyle: styles.transparent,
      }}
    />
    <Stack.Screen
      name="ImageFullscreenViewer"
      component={ImageFullscreenViewerScreen}
      options={{
        presentation: 'fullScreenModal',
        animation: 'fade',
        contentStyle: styles.transparent,
      }}
    />
    <Stack.Screen
      name="ShareSheet"
      component={ShareSheetScreen}
      options={{
        presentation: 'transparentModal',
        animation: 'slide_from_bottom',
        contentStyle: styles.transparent,
      }}
    />
    <Stack.Screen
      name="ReceptionistBuilder"
      component={ReceptionistBuilderScreen}
      options={{ animation: 'slide_from_bottom' }}
    />
    <Stack.Screen name="BookingCalendar" component={BookingCalendarScreen} />
  </Stack.Navigator>
);

const styles = StyleSheet.create({
  scene: { backgroundColor: COLORS.background },
  transparent: { backgroundColor: 'transparent' },
});

export default AppNavigator;
