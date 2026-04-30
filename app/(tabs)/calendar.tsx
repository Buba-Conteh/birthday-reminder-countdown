import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Cake, Calendar, ChevronLeft, ChevronRight, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Calendar as RNCalendar, DateData } from 'react-native-calendars';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Colors from '@/constants/colors';
import { useBirthdays } from '@/contexts/birthdays-context';
import { Birthday } from '@/types/birthday';

import { safeParseDate } from '@/utils/date';

export default function CalendarScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { birthdays } = useBirthdays();
  const [selectedDate, setSelectedDate] = useState<string>('');
  const tabBarHeight = 56 + Math.max(insets.bottom, 10);

  const markedDates = useMemo(() => {
    const marked: Record<string, any> = {};
    const today = new Date().toISOString().split('T')[0];

    marked[today] = {
      customStyles: {
        container: {
          backgroundColor: Colors.primary + '20',
          borderWidth: 2,
          borderColor: Colors.primary,
        },
        text: {
          color: Colors.primary,
          fontWeight: '700' as const,
        },
      },
    };

    birthdays.forEach((birthday) => {
      const birthDate = safeParseDate(birthday.birthDate);
      if (!birthDate) return;

      const thisYear = new Date().getFullYear();
      
      for (let year = thisYear - 1; year <= thisYear + 1; year++) {
        const dateKey = `${year}-${String(birthDate.getMonth() + 1).padStart(2, '0')}-${String(birthDate.getDate()).padStart(2, '0')}`;
        
        if (!marked[dateKey]) {
          marked[dateKey] = {
            marked: true,
            dotColor: Colors.accent,
          };
        }
      }
    });

    if (selectedDate && marked[selectedDate]) {
      marked[selectedDate] = {
        ...marked[selectedDate],
        selected: true,
        selectedColor: Colors.primary,
      };
    } else if (selectedDate) {
      marked[selectedDate] = {
        selected: true,
        selectedColor: Colors.primary + '40',
      };
    }

    return marked;
  }, [birthdays, selectedDate]);

  const getBirthdaysForDate = (date: string): Birthday[] => {
    const [, month, day] = date.split('-').map(Number);
    
    return birthdays.filter((birthday) => {
      const birthDate = safeParseDate(birthday.birthDate);
      if (!birthDate) return false;
      
      return (
        birthDate.getMonth() + 1 === month &&
        birthDate.getDate() === day
      );
    });
  };

  const selectedDateBirthdays = selectedDate ? getBirthdaysForDate(selectedDate) : [];

  const handleDayPress = (day: DateData) => {
    setSelectedDate(day.dateString);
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

  const calculateAge = (birthDateString: string, forDate: string) => {
    const birthDate = safeParseDate(birthDateString);
    if (!birthDate) return 0;
    
    const targetDate = new Date(forDate);
    let age = targetDate.getFullYear() - birthDate.getFullYear();
    const monthDiff = targetDate.getMonth() - birthDate.getMonth();
    
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && targetDate.getDate() < birthDate.getDate())
    ) {
      age--;
    }
    
    // Return the age they will be turning on that date
    return age + 1;
  };

  const formatSelectedDate = (date: string) => {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Calendar</Text>
      </View>

      <RNCalendar
        markedDates={markedDates}
        onDayPress={handleDayPress}
        theme={{
          calendarBackground: Colors.background,
          textSectionTitleColor: Colors.textLight,
          selectedDayBackgroundColor: Colors.primary,
          selectedDayTextColor: Colors.background,
          todayTextColor: Colors.primary,
          dayTextColor: Colors.text,
          textDisabledColor: Colors.textLight + '40',
          dotColor: Colors.accent,
          selectedDotColor: Colors.background,
          arrowColor: Colors.primary,
          monthTextColor: Colors.text,
          indicatorColor: Colors.primary,
          textDayFontWeight: '500' as const,
          textMonthFontWeight: '700' as const,
          textDayHeaderFontWeight: '600' as const,
          textDayFontSize: 16,
          textMonthFontSize: 18,
          textDayHeaderFontSize: 14,
        }}
        style={styles.calendar}
        renderArrow={(direction) =>
          direction === 'left' ? (
            <ChevronLeft size={24} color={Colors.primary} />
          ) : (
            <ChevronRight size={24} color={Colors.primary} />
          )
        }
        enableSwipeMonths={true}
      />

      <View style={styles.divider} />

      <ScrollView 
        style={styles.detailsContainer} 
        contentContainerStyle={{ paddingBottom: tabBarHeight + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {selectedDate ? (
          <>
            <Text style={styles.selectedDateText}>
              {formatSelectedDate(selectedDate)}
            </Text>

            {selectedDateBirthdays.length > 0 ? (
              <View style={styles.birthdaysList}>
                {selectedDateBirthdays.map((birthday) => {
                  const relationshipColor = getRelationshipColor(birthday.relationship);
                  
                  return (
                    <Pressable
                      key={birthday.id}
                      style={({ pressed }) => [
                        styles.birthdayCard,
                        pressed && styles.birthdayCardPressed,
                      ]}
                      onPress={() => router.push(`/birthday-details?id=${birthday.id}`)}
                    >
                      {birthday.photoUri ? (
                        <Image
                          source={{ uri: birthday.photoUri }}
                          style={styles.birthdayAvatar}
                        />
                      ) : (
                        <View
                          style={[
                            styles.avatarPlaceholder,
                            { backgroundColor: relationshipColor + '20' },
                          ]}
                        >
                          <Cake size={24} color={relationshipColor} />
                        </View>
                      )}

                      <View style={styles.birthdayInfo}>
                        <Text style={styles.birthdayName}>{birthday.name}</Text>
                        <Text style={styles.birthdayAge}>
                          Turning {calculateAge(birthday.birthDate, selectedDate)}
                        </Text>
                        <View
                          style={[
                            styles.relationshipBadge,
                            { backgroundColor: relationshipColor + '20' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.relationshipText,
                              { color: relationshipColor },
                            ]}
                          >
                            {birthday.relationship}
                          </Text>
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={styles.noBirthdaysContainer}>
                <Cake size={48} color={Colors.textLight} />
                <Text style={styles.noBirthdaysText}>
                  No birthdays on this date
                </Text>
              </View>
            )}
          </>
        ) : (
          <View style={styles.selectDateContainer}>
            <Calendar size={64} color={Colors.textLight} />
            <Text style={styles.selectDateText}>
              Select a date to see birthdays
            </Text>
          </View>
        )}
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
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: Colors.background,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  calendar: {
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginHorizontal: 20,
    marginVertical: 16,
  },
  detailsContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  selectedDateText: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 16,
  },
  birthdaysList: {
    gap: 12,
  },
  birthdayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 2,
  },
  birthdayCardPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  birthdayAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.border,
  },
  avatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  birthdayInfo: {
    marginLeft: 16,
    flex: 1,
  },
  birthdayName: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 4,
  },
  birthdayAge: {
    fontSize: 14,
    color: Colors.textLight,
    marginBottom: 6,
  },
  relationshipBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  relationshipText: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
  noBirthdaysContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  noBirthdaysText: {
    marginTop: 16,
    fontSize: 16,
    color: Colors.textLight,
    textAlign: 'center',
  },
  selectDateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  selectDateText: {
    marginTop: 16,
    fontSize: 16,
    color: Colors.textLight,
    textAlign: 'center',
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
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  fabPressed: {
    transform: [{ scale: 0.92 }],
    opacity: 0.9,
  },
});
