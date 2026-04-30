import { Image } from 'expo-image';
import { Cake } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

interface AvatarProps {
  uri?: string;
  size?: number;
  fallbackColor?: string;
}

export default function Avatar({ uri, size = 56, fallbackColor = 'rgba(138,43,226,0.12)' }: AvatarProps) {
  const radius = size / 2;
  const iconSize = size * 0.43;

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: radius }}
      />
    );
  }

  return (
    <View style={[styles.placeholder, { width: size, height: size, borderRadius: radius, backgroundColor: fallbackColor }]}>
      <Cake size={iconSize} color="rgba(138,43,226,0.6)" />
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
