import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { 
  Cake, 
  Plus, 
  Search, 
  Gift, 
  Calendar as CalendarIcon, 
  ChevronRight, 
  Sparkles,
  MessageCircle,
  Check,
  Filter
} from 'lucide-react-native';
import React, { useState, useMemo } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { format, isSameMonth, addDays } from 'date-fns';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ConfettiCannon from 'react-native-confetti-cannon';
import Colors from '@/constants/colors';
import { useBirthdays } from '@/contexts/birthdays-context';
import { useSubscription } from '@/contexts/subscription-context';

import { safeParseDate } from '@/utils/date';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { birthdays, getSortedBirthdays } = useBirthdays();
  const { isPremium } = useSubscription();
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');

  const sortedBirthdays = getSortedBirthdays();

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    // Simulate refresh since data is local/context based
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const calculateAge = (birthDateString: string, nextBirthday: Date) => {
    const birthDate = safeParseDate(birthDateString);
    if (!birthDate) return 0;
    let age = nextBirthday.getFullYear() - birthDate.getFullYear();
    return age;
  };

  const isMilestone = (age: number) => {
    return [1, 18, 21, 30, 40, 50, 60, 70, 80, 90, 100].includes(age);
  };

  // Filtered Data
  const filteredBirthdays = useMemo(() => {
    if (!searchQuery) return sortedBirthdays;
    return sortedBirthdays.filter(b => 
      b.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [sortedBirthdays, searchQuery]);

  const todaysBirthdays = useMemo(() => 
    filteredBirthdays.filter(b => b.daysUntil === 0),
  [filteredBirthdays]);

  const urgentBirthdays = useMemo(() => 
    filteredBirthdays.filter(b => b.daysUntil > 0 && b.daysUntil <= 7),
  [filteredBirthdays]);

  const thisMonthBirthdays = useMemo(() => {
    const today = new Date();
    return filteredBirthdays.filter(b => isSameMonth(b.nextBirthday, today));
  }, [filteredBirthdays]);

  const next30DaysBirthdays = useMemo(() => 
    filteredBirthdays.filter(b => b.daysUntil > 0 && b.daysUntil <= 30),
  [filteredBirthdays]);

  // Stats
  const stats = {
    total: birthdays.length,
    thisMonth: thisMonthBirthdays.length,
    nextDays: sortedBirthdays.length > 0 ? sortedBirthdays[0].daysUntil : 0
  };

  const getRelationshipColor = (relationship: string) => {
    const colors: Record<string, string> = {
      Family: Colors.family,
      Friend: Colors.friend,
      Colleague: Colors.colleague,
      Partner: Colors.partner,
      Other: Colors.other,
    };
    return colors[relationship] || Colors.other;
  };

  const renderTodayBanner = () => {
    if (todaysBirthdays.length === 0) return null;

    return (
      <View style={styles.section}>
        <ConfettiCannon
          count={200}
          origin={{x: -10, y: 0}}
          autoStart={true}
          fadeOut={true}
        />
        {todaysBirthdays.map((birthday) => (
          <LinearGradient
            key={birthday.id}
            colors={[Colors.gradientStart, Colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.todayCard}
          >
            <View style={styles.todayHeader}>
              <View style={styles.todayBadge}>
                <Sparkles size={14} color="#FFF" />
                <Text style={styles.todayBadgeText}>TODAY</Text>
              </View>
              <Text style={styles.todayAge}>Turning {calculateAge(birthday.birthDate, birthday.nextBirthday)}</Text>
            </View>
            
            <View style={styles.todayContent}>
              {birthday.photoUri ? (
                <Image source={{ uri: birthday.photoUri }} style={styles.todayAvatar} />
              ) : (
                <View style={[styles.todayAvatarPlaceholder, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                  <Cake size={40} color="#FFF" />
                </View>
              )}
              <View style={styles.todayInfo}>
                <Text style={styles.todayName}>{birthday.name}</Text>
                <Text style={styles.todayRelation}>{birthday.relationship}</Text>
              </View>
            </View>

            <View style={styles.todayActions}>
              <Pressable style={styles.actionButtonPrimary}>
                <MessageCircle size={18} color={Colors.primary} />
                <Text style={styles.actionButtonTextPrimary}>Send Wish</Text>
              </Pressable>
              <Pressable style={styles.actionButtonSecondary}>
                <Check size={18} color="#FFF" />
                <Text style={styles.actionButtonTextSecondary}>Mark Wished</Text>
              </Pressable>
            </View>
          </LinearGradient>
        ))}
      </View>
    );
  };

  const renderUrgentReminders = () => {
    if (urgentBirthdays.length === 0) return null;

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Up Next (7 Days)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
          {urgentBirthdays.map((birthday) => (
            <Pressable 
              key={birthday.id} 
              style={styles.urgentCard}
              onPress={() => router.push(`/birthday-details?id=${birthday.id}`)}
            >
              <View style={styles.urgentHeader}>
                <View style={[styles.daysBadge, birthday.daysUntil <= 3 ? styles.daysBadgeUrgent : null]}>
                  <Text style={[styles.daysBadgeText, birthday.daysUntil <= 3 ? styles.daysBadgeTextUrgent : null]}>
                    {birthday.daysUntil === 1 ? 'Tomorrow' : `${birthday.daysUntil} days`}
                  </Text>
                </View>
              </View>
              
              <View style={styles.urgentContent}>
                 {birthday.photoUri ? (
                  <Image source={{ uri: birthday.photoUri }} style={styles.urgentAvatar} />
                ) : (
                  <View style={[styles.urgentAvatarPlaceholder, { backgroundColor: getRelationshipColor(birthday.relationship) + '20' }]}>
                    <Cake size={24} color={getRelationshipColor(birthday.relationship)} />
                  </View>
                )}
                <Text style={styles.urgentName} numberOfLines={1}>{birthday.name}</Text>
                <Text style={styles.urgentAge}>Turning {calculateAge(birthday.birthDate, birthday.nextBirthday)}</Text>
              </View>

              <Pressable style={styles.giftButtonSmall}>
                <Gift size={14} color={Colors.primary} />
                <Text style={styles.giftButtonText}>Gift</Text>
              </Pressable>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderUpgradeBanner = () => {
    if (isPremium || birthdays.length <= 10) return null;
    
    const percentage = (birthdays.length / 10) * 100;
    
    return (
    <View style={styles.section}>
      <LinearGradient
        colors={['#4B0082', '#8A2BE2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.upgradeBanner}
      >
        <View style={styles.upgradeContent}>
          <View>
            <Text style={styles.upgradeTitle}>Unlock Premium</Text>
            <Text style={styles.upgradeSubtitle}>You&apos;re using {birthdays.length}/10 free birthdays</Text>
          </View>
          <Pressable style={styles.upgradeButton} onPress={() => router.push('/paywall')}>
            <Text style={styles.upgradeButtonText}>Upgrade</Text>
          </Pressable>
        </View>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${percentage}%` }]} />
        </View>
      </LinearGradient>
    </View>
    );
  };

  const renderStats = () => (
    <View style={styles.section}>
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.thisMonth}</Text>
          <Text style={styles.statLabel}>This Month</Text>
        </View>
        <View style={styles.statCard}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            <Text style={styles.statValue}>{stats.nextDays}</Text>
            <Text style={[styles.statLabel, { marginLeft: 4, marginBottom: 4 }]}>days</Text>
          </View>
          <Text style={styles.statLabel}>Next B-day</Text>
        </View>
      </View>
    </View>
  );

  const renderMonthOverview = () => {
    const today = new Date();
    const currentMonth = format(today, 'MMMM');
    
    return (
      <View style={styles.section}>
        <View style={styles.monthHeader}>
          <View>
            <Text style={styles.sectionTitle}>{currentMonth} Overview</Text>
            <Text style={styles.sectionSubtitle}>{stats.thisMonth} birthdays this month</Text>
          </View>
          <CalendarIcon size={24} color={Colors.primary} />
        </View>
        
        <View style={styles.monthCalendar}>
          {/* Simple visualization of days with dots */}
          <View style={styles.calendarStrip}>
            {Array.from({ length: 14 }).map((_, i) => {
              const date = addDays(today, i);
              const day = date.getDate();
              const hasBirthday = thisMonthBirthdays.some(b => 
                b.nextBirthday.getDate() === day && b.nextBirthday.getMonth() === date.getMonth()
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
    );
  };

  const renderTimelineItem = (item: any) => {
    const relationshipColor = getRelationshipColor(item.relationship);
    const age = calculateAge(item.birthDate, item.nextBirthday);
    const milestone = isMilestone(age);
    
    return (
      <Pressable 
        style={styles.timelineCard}
        onPress={() => router.push(`/birthday-details?id=${item.id}`)}
      >
        <View style={styles.timelineLeft}>
          <View style={styles.timelineDateContainer}>
             <Text style={styles.timelineMonth}>{format(item.nextBirthday, 'MMM')}</Text>
             <Text style={styles.timelineDay}>{format(item.nextBirthday, 'd')}</Text>
          </View>
          
          <View style={styles.timelineContent}>
            <Text style={styles.timelineName}>{item.name}</Text>
            <View style={styles.timelineMeta}>
               <Text style={styles.timelineAge}>Turning {age}</Text>
               {milestone && (
                 <View style={styles.milestoneBadge}>
                   <Text style={styles.milestoneText}>🎉 {age}th</Text>
                 </View>
               )}
               <View style={styles.dotSeparator} />
               <View style={[styles.badgeSmall, { backgroundColor: relationshipColor + '20' }]}>
                 <Text style={[styles.badgeTextSmall, { color: relationshipColor }]}>{item.relationship}</Text>
               </View>
            </View>
          </View>
        </View>

        <View style={styles.timelineRight}>
           <Text style={styles.timelineDaysUntil}>{item.daysUntil}d</Text>
           {item.daysUntil <= 30 && (
             <Pressable style={styles.timelineGiftAction}>
                <Gift size={16} color={Colors.textLight} />
             </Pressable>
           )}
        </View>
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header with Search */}
      <View style={styles.header}>
        <View style={styles.searchContainer}>
          <Search size={20} color={Colors.textLight} style={styles.searchIcon} />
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
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderTodayBanner()}
        {renderUrgentReminders()}
        {renderUpgradeBanner()}
        {renderStats()}
        {renderMonthOverview()}
        
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
             <Text style={styles.sectionTitle}>Coming Up</Text>
             <Pressable>
               <Text style={styles.seeAllText}>See All</Text>
             </Pressable>
          </View>
          
          <View style={styles.timelineList}>
            {next30DaysBirthdays.length > 0 ? (
              next30DaysBirthdays.map(item => (
                <React.Fragment key={item.id}>
                  {renderTimelineItem(item)}
                </React.Fragment>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No upcoming birthdays in next 30 days</Text>
              </View>
            )}
          </View>
        </View>

        {/* Gift Ideas Teaser */}
        <Pressable 
          style={styles.giftTeaserCard}
          onPress={() => {
            if (next30DaysBirthdays.length > 0) {
              router.push(`/birthday-details?id=${next30DaysBirthdays[0].id}`);
            } else if (sortedBirthdays.length > 0) {
              router.push(`/birthday-details?id=${sortedBirthdays[0].id}`);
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

        <View style={{ height: 100 }} /> 
      </ScrollView>

      <Pressable
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        onPress={() => router.push('/add-birthday')}
      >
        <Plus size={28} color="#FFFFFF" strokeWidth={2.5} />
      </Pressable>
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
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 8,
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
  
  // Today Banner
  todayCard: {
    borderRadius: 24,
    padding: 20,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    marginBottom: 8,
  },
  todayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  todayBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  todayBadgeText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  todayAge: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.9,
  },
  todayContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  todayAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: '#FFF',
  },
  todayAvatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFF',
  },
  todayInfo: {
    marginLeft: 16,
  },
  todayName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 2,
  },
  todayRelation: {
    fontSize: 15,
    color: '#FFF',
    opacity: 0.9,
  },
  todayActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButtonPrimary: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionButtonTextPrimary: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  actionButtonSecondary: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  actionButtonTextSecondary: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 15,
  },

  // Upgrade Banner
  upgradeBanner: {
    borderRadius: 16,
    padding: 16,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  upgradeContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  upgradeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
    marginBottom: 4,
  },
  upgradeSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
  },
  upgradeButton: {
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  upgradeButtonText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#FFF',
    borderRadius: 3,
  },

  // Urgent Reminders
  horizontalList: {
    paddingRight: 20,
    gap: 12,
  },
  urgentCard: {
    width: 140,
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 12,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  urgentHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 8,
  },
  daysBadge: {
    backgroundColor: Colors.accent + '20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  daysBadgeUrgent: {
    backgroundColor: '#FF6B6B20',
  },
  daysBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  daysBadgeTextUrgent: {
    color: '#FF6B6B',
  },
  urgentContent: {
    alignItems: 'center',
    marginBottom: 12,
  },
  urgentAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginBottom: 8,
  },
  urgentAvatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  urgentName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 2,
  },
  urgentAge: {
    fontSize: 12,
    color: Colors.textLight,
  },
  giftButtonSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  giftButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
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
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textLight,
    fontWeight: '500',
  },

  // Month Overview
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

  // Timeline
  timelineList: {
    gap: 12,
  },
  timelineCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  timelineLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  timelineDateContainer: {
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginRight: 16,
    minWidth: 50,
  },
  timelineMonth: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  timelineDay: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  timelineContent: {
    flex: 1,
  },
  timelineName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  timelineMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timelineAge: {
    fontSize: 13,
    color: Colors.textLight,
  },
  milestoneBadge: {
    backgroundColor: Colors.accent + '30',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 8,
  },
  milestoneText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.text,
  },
  dotSeparator: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.textLight,
    marginHorizontal: 6,
  },
  badgeSmall: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeTextSmall: {
    fontSize: 10,
    fontWeight: '600',
  },
  timelineRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  timelineDaysUntil: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
  timelineGiftAction: {
    padding: 6,
    backgroundColor: Colors.background,
    borderRadius: 8,
  },
  emptyState: {
    padding: 20,
    alignItems: 'center',
  },
  emptyStateText: {
    color: Colors.textLight,
    fontStyle: 'italic',
  },

  // Gift Teaser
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

  // FAB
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
});
