import { Stack } from 'expo-router';
import React from 'react';
import Colors from '@/constants/colors';

export default function ListStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerStyle: {
          backgroundColor: Colors.background,
        },
        headerTintColor: Colors.primary,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Birthdays',
        }}
      />
    </Stack>
  );
}
