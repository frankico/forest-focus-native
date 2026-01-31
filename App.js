
import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import FocusView from './src/screens/FocusView';
import TasksView from './src/screens/TasksView';
import StatsView from './src/screens/StatsView';
import ShopView from './src/screens/ShopView';
import AchievementsView from './src/screens/AchievementsView';
import ForestMapScreen from './src/screens/ForestMapScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'help';

          if (route.name === '清单') {
            iconName = focused ? 'list' : 'list-outline';
          } else if (route.name === '商店') {
            iconName = focused ? 'cart' : 'cart-outline';
          } else if (route.name === '专注') {
            iconName = focused ? 'timer' : 'timer-outline';
          } else if (route.name === '成就') {
            iconName = focused ? 'trophy' : 'trophy-outline';
          } else if (route.name === '统计') {
            iconName = focused ? 'bar-chart' : 'bar-chart-outline';
          }

          // Center button (专注) is bigger
          const finalSize = route.name === '专注' ? size + 4 : size;
          return <Ionicons name={iconName} size={finalSize} color={color} />;
        },
        tabBarActiveTintColor: '#10b981',
        tabBarInactiveTintColor: '#9ca3af',
        // Hide the default header - we use custom UserProfileHeader
        headerShown: false,
        tabBarStyle: {
          paddingBottom: 8,
          paddingTop: 8,
          height: 60,
          borderTopWidth: 0,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          backgroundColor: 'white',
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        }
      })}
    >
      <Tab.Screen name="清单" component={TasksView} />
      <Tab.Screen name="商店" component={ShopView} />
      <Tab.Screen
        name="专注"
        component={FocusView}
        options={{
          tabBarItemStyle: {
            marginTop: -4,
          }
        }}
      />
      <Tab.Screen name="成就" component={AchievementsView} />
      <Tab.Screen name="统计" component={StatsView} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="auto" />
        <Stack.Navigator>
          <Stack.Screen
            name="MainTabs"
            component={MainTabs}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{
              headerTitle: '设置',
              headerTintColor: '#10b981',
              headerStyle: { backgroundColor: '#f0fdf4' },
              presentation: 'modal'
            }}
          />
          <Stack.Screen
            name="ForestMap"
            component={ForestMapScreen}
            options={{
              headerTitle: '我的森林',
              headerTintColor: '#10b981',
              headerStyle: { backgroundColor: '#f0fdf4' }
            }}
          />
          <Stack.Screen
            name="History"
            component={HistoryScreen}
            options={{
              headerTitle: '历史记录',
              headerTintColor: '#10b981',
              headerStyle: { backgroundColor: '#f0fdf4' }
            }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
