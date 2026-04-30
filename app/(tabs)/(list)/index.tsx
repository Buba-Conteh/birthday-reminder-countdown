import { useRouter } from 'expo-router';
import { Gift, Search, ChevronRight, Filter, Calendar as CalendarIcon } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { format, isSameMonth, addDays } from 'date-fns';
import React, { useState, useMemo, useCallback } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/colors';
import { useBirthdays } from '@/contexts/birthdays-context';
import { useSubscription } from '@/contexts/subscription-context';
import { safeParseDate } from '@/utils/date';
import { TodayBanner, UrgentCard, TimelineCard, StatsRow, UpgradeBanner } from '@/components/home';
import WishComposer from '@/components/birthday/WishComposer';

function calculateAge(birthDateString: string, nextBirthday: Date): number {
  const birthDate = safeParseDate(birthDateString);
  if (!birthDate) return 0;
  return nextBirthday.getFullYear() - birthDate.getFullYear();
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { birthdays, getSortedBirthdays, markWished } = useBirthdays();
  const { isPremium } = useSubscription();
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [wishComposerId, setWishComposerId] = useState<string | null>(null);

  const sortedBirthdays = useMemo(() => getSortedBirthdays(), [birthdays]);

  const filteredBirthdays = useMemo(() => {
    if (!searchQuery) return sortedBirthdays;
    const q = searchQuery.toLowerCase();
    return sortedBirthdays.filter(b => b.name.toLowerCase().includes(q));
  }, [sortedBirthdays, searchQuery]);

  const today = useMemo(() => new Date(), []);

  const todaysBirthdays = useMemo(() =>
    filteredBirthdays.filter(b => b.daysUntil === 0),
  [filteredBirthdays]);

  const urgentBirthdays = useMemo(() =>
    filteredBirthdays.filter(b => b.daysUntil > 0 && b.daysUntil <= 7),
  [filteredBirthdays]);

  const thisMonthBirthdays = useMemo(() =>
    filteredBirthdays.filter(b => isSameMonth(b.nextBirthday, today)),
  [filteredBirthdays, today]);

  const next30DaysBirthdays = useMemo(() =>
    filteredBirthdays.filter(b => b.daysUntil > 0 && b.daysUntil <= 30),
  [filteredBirthdays]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const tabBarHeight = 56 + Math.max(insets.bottom, 10);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.searchContainer}>
          <Search size={20} color={Colors.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search birthdays, names..."
            placeholderTextColor={Colors.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <Pressable style={styles.filterButton}>
            <Filter size={20} color={Colors.primary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 20 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Today's birthdays */}
        {todaysBirthdays.length > 0 && (
          <View style={styles.section}>
            <TodayBanner
              birthdays={todaysBirthdays.map(b => ({
                id: b.id,
                name: b.name,
                relationship: b.relationship,
                photoUri: b.photoUri,
                turningAge: calculateAge(b.birthDate, b.nextBirthday),
                wishedToday: b.wishedAt
                  ? isSameDay(new Date(b.wishedAt), today)
                  : false,
                yearUnknown: b.yearUnknown ?? false,
              }))}
              onSendWish={setWishComposerId}
              onMarkWished={markWished}
            />
          </View>
        )}

        {/* Upcoming this week */}
        {urgentBirthdays.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Up Next (7 Days)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
              {urgentBirthdays.map(b => (
                <UrgentCard
                  key={b.id}
                  id={b.id}
                  name={b.name}
                  relationship={b.relationship}
                  photoUri={b.photoUri}
                  daysUntil={b.daysUntil}
                  turningAge={calculateAge(b.birthDate, b.nextBirthday)}
                  yearUnknown={b.yearUnknown}
                />
              ))}
            </ScrollView>
          </View>
        )}

        {/* Premium upsell */}
        {!isPremium && birthdays.length >= 10 && (
          <View style={styles.section}>
            <UpgradeBanner used={birthdays.length} limit={10} />
          </View>
        )}

        {/* Stats */}
        <View style={styles.section}>
          <StatsRow
            total={birthdays.length}
            thisMonth={thisMonthBirthdays.length}
            daysUntilNext={sortedBirthdays[0]?.daysUntil ?? 0}
          />
        </View>

        {/* Month overview mini-calendar */}
        <View style={styles.section}>
          <View style={styles.monthHeader}>
            <View>
              <Text style={styles.sectionTitle}>{format(today, 'MMMM')} Overview</Text>
              <Text style={styles.sectionSubtitle}>{thisMonthBirthdays.length} birthdays this month</Text>
            </View>
            <CalendarIcon size={24} color={Colors.primary} />
          </View>
          <View style={styles.monthCalendar}>
            <View style={styles.calendarStrip}>
              {Array.from({ length: 14 }).map((_, i) => {
                const date = addDays(today, i);
                const day = date.getDate();
                const hasBirthday = thisMonthBirthdays.some(
                  b => b.nextBirthday.getDate() === day && b.nextBirthday.getMonth() === date.getMonth()
                );
                return (
                  <View key={i} style={[styles.calendarDay, i === 0 && styles.calendarDayToday]}>
                    <Text style={[styles.calendarDayText, i === 0 && styles.calendarDayTextToday]}>{day}</Text>
                    {hasBirthday && <View style={styles.calendarDot} />}
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* Coming up timeline */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Coming Up</Text>
            <Pressable><Text style={styles.seeAllText}>See All</Text></Pressable>
          </View>
          <View style={styles.timelineList}>
            {next30DaysBirthdays.length > 0 ? (
              next30DaysBirthdays.map(b => (
                <TimelineCard
                  key={b.id}
                  id={b.id}
                  name={b.name}
                  relationship={b.relationship}
                  nextBirthday={b.nextBirthday}
                  daysUntil={b.daysUntil}
                  turningAge={calculateAge(b.birthDate, b.nextBirthday)}
                  yearUnknown={b.yearUnknown}
                />
              ))
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No upcoming birthdays in next 30 days</Text>
              </View>
            )}
          </View>
        </View>

        {/* Gift ideas teaser */}
        <Pressable
          style={styles.giftTeaserCard}
          onPress={() => {
            const target = next30DaysBirthdays[0] ?? sortedBirthdays[0];
            if (target) {
              router.push(`/birthday-details?id=${target.id}`);
            } else {
              Alert.alert('No birthdays', 'Add a birthday to get gift suggestions!');
            }
          }}
        >
          <LinearGradient
            colors={[Colors.secondary, Colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.giftTeaserGradient}
          >
            <View style={styles.giftTeaserContent}>
              <Gift size={24} color="#FFF" />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.giftTeaserTitle}>Need Gift Ideas?</Text>
                <Text style={styles.giftTeaserSubtitle}>Find perfect gifts for upcoming birthdays</Text>
              </View>
            </View>
            <ChevronRight size={20} color="#FFF" />
          </LinearGradient>
        </Pressable>
      </ScrollView>

      <Pressable
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        onPress={() => router.push('/add-birthday')}
      >
        <Text style={styles.fabIcon}>+</Text>
      </Pressable>

      {(() => {
        const composerBirthday = wishComposerId
          ? birthdays.find(b => b.id === wishComposerId)
          : null;
        return (
          <WishComposer
            visible={!!wishComposerId}
            name={composerBirthday?.name ?? ''}
            isPremium={isPremium}
            onClose={() => setWishComposerId(null)}
            onWished={() => {
              if (wishComposerId) markWished(wishComposerId);
              setWishComposerId(null);
            }}
          />
        );
      })()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: Colors.background,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 50,
    gap: 8,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
    height: '100%',
  },
  filterButton: {
    padding: 8,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: Colors.textLight,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  seeAllText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
  },
  horizontalList: {
    paddingRight: 20,
    gap: 12,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  monthCalendar: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  calendarStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  calendarDay: {
    alignItems: 'center',
    gap: 4,
    width: 20,
  },
  calendarDayToday: {
    backgroundColor: Colors.primary + '20',
    borderRadius: 8,
    paddingBottom: 4,
    marginTop: -4,
    paddingTop: 4,
  },
  calendarDayText: {
    fontSize: 12,
    color: Colors.textLight,
    fontWeight: '600',
  },
  calendarDayTextToday: {
    color: Colors.primary,
  },
  calendarDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  timelineList: {
    gap: 12,
  },
  emptyState: {
    padding: 20,
    alignItems: 'center',
  },
  emptyStateText: {
    color: Colors.textLight,
    fontStyle: 'italic',
  },
  giftTeaserCard: {
    marginHorizontal: 20,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 20,
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  giftTeaserGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  giftTeaserContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  giftTeaserTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
  },
  giftTeaserSubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  fab: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  fabPressed: {
    transform: [{ scale: 0.92 }],
    opacity: 0.9,
  },
  fabIcon: {
    fontSize: 32,
    color: '#FFF',
    fontWeight: '300',
    lineHeight: 36,
  },
});
