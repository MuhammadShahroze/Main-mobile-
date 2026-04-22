import { Tabs } from 'expo-router';
import React from 'react';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/context/AuthContext';
import { ThemedText } from '@/components/themed-text';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { user } = useAuth();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: true,
        headerStyle: {
          backgroundColor: Colors.light.tint,
        },
        headerTintColor: '#111827',
        headerTitleStyle: {
          color: '#111827',
        },
        tabBarStyle: {
          borderTopColor: '#e5e7eb',
        },
        tabBarButton: HapticTab,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: user ? `Welcome, ${user.name.split(' ')[0]}` : 'Welcome',
          tabBarLabel: ({ focused }) => (
            <ThemedText
              style={{
                fontSize: 11,
                color: '#111827',
                fontWeight: focused ? '600' as const : '400' as const,
              }}>
              Home
            </ThemedText>
          ),
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="house.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarLabel: ({ focused }) => (
            <ThemedText
              style={{
                fontSize: 11,
                color: '#111827',
                fontWeight: focused ? '600' as const : '400' as const,
              }}>
              Explore
            </ThemedText>
          ),
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="paperplane.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="applications"
        options={{
          title: 'Applications',
          tabBarLabel: ({ focused }) => (
            <ThemedText
              style={{
                fontSize: 11,
                color: '#111827',
                fontWeight: focused ? '600' as const : '400' as const,
              }}>
              Applications
            </ThemedText>
          ),
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="doc.richtext" color={color} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarLabel: ({ focused }) => (
            <ThemedText
              style={{
                fontSize: 11,
                color: '#111827',
                fontWeight: focused ? '600' as const : '400' as const,
              }}>
              Alerts
            </ThemedText>
          ),
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="bell.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarLabel: ({ focused }) => (
            <ThemedText
              style={{
                fontSize: 11,
                color: '#111827',
                fontWeight: focused ? '600' as const : '400' as const,
              }}>
              Profile
            </ThemedText>
          ),
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="person.crop.circle" color={color} />,
        }}
      />
    </Tabs>
  );
}
