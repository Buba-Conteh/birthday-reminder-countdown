import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { Cake, Edit2, Filter, Plus, Search, Trash2, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Colors from '@/constants/colors';
import { useBirthdays } from '@/contexts/birthdays-context';
import { RelationshipType } from '@/types/birthday';

import { formatDateSafe } from '@/utils/date';

const SWIPE_THRESHOLD = 60;
const ACTION_WIDTH = 80;

export default function ContactsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { birthdays, deleteBirthday } = useBirthdays();
  const tabBarHeight = 56 + Math.max(insets.bottom, 10);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFilters, setSelectedFilters] = useState<RelationshipType[]>([]);
  const [showFilters, setShowFilters] = useState<boolean>(false);

  const relationshipTypes: RelationshipType[] = ['Family', 'Friend', 'Colleague', 'Partner', 'Other'];

  const toggleFilter = (filter: RelationshipType) => {
    setSelectedFilters((prev) =>
      prev.includes(filter) ? prev.filter((f) => f !== filter) : [...prev, filter]
    );
  };

  const filteredBirthdays = useMemo(() => {
    let filtered = birthdays;

    if (searchQuery) {
      filtered = filtered.filter((b) =>
        b.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedFilters.length > 0) {
      filtered = filtered.filter((b) => selectedFilters.includes(b.relationship));
    }

    return filtered;
  }, [birthdays, searchQuery, selectedFilters]);

  const sectionedBirthdays = useMemo(() => {
    const sorted = [...filteredBirthdays].sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    const sections: { [key: string]: typeof filteredBirthdays } = {};

    sorted.forEach((birthday) => {
      const firstLetter = birthday.name[0].toUpperCase();
      if (!sections[firstLetter]) {
        sections[firstLetter] = [];
      }
      sections[firstLetter].push(birthday);
    });

    return Object.keys(sections)
      .sort()
      .map((letter) => ({
        title: letter,
        data: sections[letter],
      }));
  }, [filteredBirthdays]);

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      'Delete Contact',
      `Are you sure you want to delete ${name}'s birthday?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteBirthday(id),
        },
      ]
    );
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

  const formatDate = (dateString: string) => {
    return formatDateSafe(dateString, 'MMM d, yyyy');
  };

  const SwipeableRow = ({ item }: { item: typeof birthdays[0] }) => {
    const [translateX] = useState(new Animated.Value(0));
    const relationshipColor = getRelationshipColor(item.relationship);

    const panResponder = PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 10;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dx < 0) {
          translateX.setValue(Math.max(gestureState.dx, -ACTION_WIDTH * 2));
        } else if (gestureState.dx > 0) {
          translateX.setValue(Math.min(gestureState.dx, ACTION_WIDTH));
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx < -SWIPE_THRESHOLD) {
          Animated.spring(translateX, {
            toValue: -ACTION_WIDTH * 2,
            useNativeDriver: true,
            tension: 100,
            friction: 10,
          }).start();
        } else if (gestureState.dx > SWIPE_THRESHOLD) {
          Animated.spring(translateX, {
            toValue: ACTION_WIDTH,
            useNativeDriver: true,
            tension: 100,
            friction: 10,
          }).start();
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            tension: 100,
            friction: 10,
          }).start();
        }
      },
    });

    const handleEditPress = () => {
      Animated.spring(translateX, {
        toValue: 0,
        useNativeDriver: true,
      }).start(() => {
        router.push(`/edit-birthday?id=${item.id}`);
      });
    };

    const handleDeletePress = () => {
      Animated.spring(translateX, {
        toValue: 0,
        useNativeDriver: true,
      }).start(() => {
        handleDelete(item.id, item.name);
      });
    };

    return (
      <View style={styles.swipeContainer}>
        <View style={styles.actionsContainer}>
          <Pressable style={styles.editAction} onPress={handleEditPress}>
            <Edit2 size={20} color="#FFFFFF" />
            <Text style={styles.actionText}>Edit</Text>
          </Pressable>
          <Pressable style={styles.deleteAction} onPress={handleDeletePress}>
            <Trash2 size={20} color="#FFFFFF" />
            <Text style={styles.actionText}>Delete</Text>
          </Pressable>
        </View>

        <Animated.View
          style={[
            styles.rowContent,
            { transform: [{ translateX }] },
          ]}
          {...panResponder.panHandlers}
        >
          <Pressable
            style={styles.contactCard}
            onPress={() => router.push(`/edit-birthday?id=${item.id}`)}
          >
            {item.photoUri ? (
              <Image source={{ uri: item.photoUri }} style={styles.avatar} />
            ) : (
              <View
                style={[
                  styles.avatarPlaceholder,
                  { backgroundColor: relationshipColor + '20' },
                ]}
              >
                <Text style={[styles.avatarText, { color: relationshipColor }]}>
                  {item.name[0].toUpperCase()}
                </Text>
              </View>
            )}

            <View style={styles.contactInfo}>
              <Text style={styles.contactName}>{item.name}</Text>
              <Text style={styles.contactDate}>{formatDate(item.birthDate)}</Text>
            </View>

            <View
              style={[
                styles.relationshipPill,
                { backgroundColor: relationshipColor + '20' },
              ]}
            >
              <Text style={[styles.relationshipLabel, { color: relationshipColor }]}>
                {item.relationship}
              </Text>
            </View>
          </Pressable>
        </Animated.View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Contacts',
          headerStyle: {
            backgroundColor: Colors.background,
          },
          headerTitleStyle: {
            fontSize: 28,
            fontWeight: '700' as const,
            color: Colors.text,
          },
          headerShadowVisible: false,
          headerRight: () => (
            <Pressable
              onPress={() => setShowFilters(!showFilters)}
              style={styles.filterButton}
            >
              {selectedFilters.length > 0 && (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>{selectedFilters.length}</Text>
                </View>
              )}
              <Filter size={24} color={Colors.primary} />
            </Pressable>
          ),
        }}
      />

      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Search size={20} color={Colors.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search contacts..."
            placeholderTextColor={Colors.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')}>
              <X size={20} color={Colors.textLight} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {showFilters && (
        <View style={styles.filtersContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersScroll}
          >
            {relationshipTypes.map((type) => {
              const isSelected = selectedFilters.includes(type);
              const color = getRelationshipColor(type);

              return (
                <Pressable
                  key={type}
                  style={[
                    styles.filterChip,
                    isSelected && { backgroundColor: color + '30', borderColor: color },
                  ]}
                  onPress={() => toggleFilter(type)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isSelected && { color, fontWeight: '700' as const },
                    ]}
                  >
                    {type}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      <SectionList
        sections={sectionedBirthdays}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <SwipeableRow item={item} />}
        renderSectionHeader={({ section: { title } }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>{title}</Text>
          </View>
        )}
        contentContainerStyle={[styles.listContent, { paddingBottom: tabBarHeight + 20 }]}
        stickySectionHeadersEnabled
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Cake size={64} color={Colors.textLight} />
            </View>
            <Text style={styles.emptyTitle}>No contacts found</Text>
            <Text style={styles.emptyText}>
              {searchQuery || selectedFilters.length > 0
                ? 'Try adjusting your search or filters'
                : 'Add your first contact to get started!'}
            </Text>
          </View>
        }
      />

      <Pressable
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        onPress={() => router.push('/add-birthday')}
      >
        <Plus size={28} color="#FFFFFF" strokeWidth={2.5} />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: Colors.background,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
  },
  filterButton: {
    padding: 8,
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  filterBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700' as const,
  },
  filtersContainer: {
    backgroundColor: Colors.background,
    paddingBottom: 12,
  },
  filtersScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  filterChipText: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '600' as const,
  },
  listContent: {
    paddingBottom: 100,
  },
  sectionHeader: {
    backgroundColor: Colors.background,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  sectionHeaderText: {
    fontSize: 20,
    fontWeight: '800' as const,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  swipeContainer: {
    marginBottom: 1,
    overflow: 'hidden',
  },
  actionsContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    left: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  editAction: {
    width: ACTION_WIDTH,
    backgroundColor: Colors.colleague,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  deleteAction: {
    width: ACTION_WIDTH,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600' as const,
  },
  rowContent: {
    backgroundColor: Colors.background,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 16,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.border,
  },
  avatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '700' as const,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 4,
  },
  contactDate: {
    fontSize: 14,
    color: Colors.textLight,
  },
  relationshipPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  relationshipLabel: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.textLight,
    textAlign: 'center',
    lineHeight: 24,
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
