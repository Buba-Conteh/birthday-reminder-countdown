import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Colors from '@/constants/colors';

interface StatsRowProps {
  total: number;
  thisMonth: number;
  daysUntilNext: number;
}

export default function StatsRow({ total, thisMonth, daysUntilNext }: StatsRowProps) {
  return (
    <View style={styles.row}>
      <StatCard value={total} label="Total" />
      <StatCard value={thisMonth} label="This Month" />
      <View style={styles.card}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <Text style={styles.value}>{daysUntilNext}</Text>
          <Text style={[styles.label, { marginLeft: 4, marginBottom: 4 }]}>days</Text>
        </View>
        <Text style={styles.label}>Next B-day</Text>
      </View>
    </View>
  );
}

function StatCard({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  card: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  value: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    color: Colors.textLight,
    fontWeight: '500',
  },
});
