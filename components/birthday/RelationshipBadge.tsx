import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getRelationshipColor } from '@/utils/relationship';

interface RelationshipBadgeProps {
  relationship: string;
}

export default function RelationshipBadge({ relationship }: RelationshipBadgeProps) {
  const color = getRelationshipColor(relationship);
  return (
    <View style={[styles.badge, { backgroundColor: color + '20' }]}>
      <Text style={[styles.text, { color }]}>{relationship}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
