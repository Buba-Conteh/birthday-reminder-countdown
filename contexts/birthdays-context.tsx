import createContextHook from '@nkzw/create-context-hook';
import { useEffect, useState } from 'react';
import { Birthday } from '@/types/birthday';
import { scheduleAllNotifications, cancelNotifications } from '@/utils/notifications';
import { supabase } from '@/lib/supabase';
import { useAuth } from './auth-context';
import { safeParseDate } from '@/utils/date';
import { syncWidgetData } from '@/utils/widget-data';

export const [BirthdaysProvider, useBirthdays] = createContextHook(() => {
  const [birthdays, setBirthdays] = useState<Birthday[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { isAuthenticated, user } = useAuth();

  // Fetch birthdays from Supabase
  const fetchBirthdays = async () => {
    if (!isAuthenticated || !user) {
      setBirthdays([]);
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('birthdays')
        .select('*')
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('[Birthdays] Failed to fetch:', error);
        return;
      }

      const formattedBirthdays = (data || []).map((b: any) => ({
        id: b.id,
        name: b.name,
        birthDate: b.birth_date,
        relationship: b.relationship,
        customRelationship: b.custom_relationship,
        photoUri: b.photo_uri,
        notes: b.notes,
        reminders: b.reminders || [],
        createdAt: b.created_at,
        wishedAt: b.wished_at ?? undefined,
        yearUnknown: b.year_unknown ?? false,
      }));

      setBirthdays(formattedBirthdays);
      syncWidgetData(formattedBirthdays).catch(() => {});
    } catch (error) {
      console.error('[Birthdays] Error fetching:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Initial load and reload on auth changes
  useEffect(() => {
    fetchBirthdays();
  }, [isAuthenticated, user?.id]);

  // Subscribe to realtime changes for cross-device sync
  useEffect(() => {
    if (!isAuthenticated || !user) return;

    const channel = supabase
      .channel(`birthdays-changes-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'birthdays',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          // Refetch fresh data when changes occur
          fetchBirthdays();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated, user?.id]);

  const addBirthday = async (birthday: Omit<Birthday, 'id' | 'createdAt'>) => {
    if (!user) throw new Error('Not authenticated');

    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from('birthdays')
        .insert({
          user_id: user.id,
          name: birthday.name,
          birth_date: birthday.birthDate,
          relationship: birthday.relationship,
          custom_relationship: birthday.customRelationship,
          photo_uri: birthday.photoUri,
          notes: birthday.notes,
          reminders: birthday.reminders || [],
          year_unknown: birthday.yearUnknown ?? false,
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      const newBirthday: Birthday = {
        id: data.id,
        name: data.name,
        birthDate: data.birth_date,
        relationship: data.relationship,
        customRelationship: data.custom_relationship,
        photoUri: data.photo_uri,
        notes: data.notes,
        reminders: data.reminders || [],
        createdAt: data.created_at,
        wishedAt: data.wished_at ?? undefined,
        yearUnknown: data.year_unknown ?? false,
      };

      scheduleAllNotifications(newBirthday);
      
      // Refetch all data to get fresh state
      await fetchBirthdays();
    } catch (error: any) {
      console.error('[Birthdays] Failed to create:', error);
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const updateBirthday = async (id: string, updates: Partial<Birthday>) => {
    if (!user) throw new Error('Not authenticated');

    setIsSaving(true);
    try {
      const updateData: Record<string, any> = {};
      if (updates.name !== undefined) updateData.name = updates.name;
      if (updates.birthDate !== undefined) updateData.birth_date = updates.birthDate;
      if (updates.relationship !== undefined) updateData.relationship = updates.relationship;
      if (updates.customRelationship !== undefined) updateData.custom_relationship = updates.customRelationship;
      if (updates.photoUri !== undefined) updateData.photo_uri = updates.photoUri;
      if (updates.notes !== undefined) updateData.notes = updates.notes;
      if (updates.reminders !== undefined) updateData.reminders = updates.reminders;
      if (updates.yearUnknown !== undefined) updateData.year_unknown = updates.yearUnknown;
      updateData.updated_at = new Date().toISOString();

      const { data, error } = await supabase
        .from('birthdays')
        .update(updateData)
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) {
        throw error;
      }

      const updatedBirthday: Birthday = {
        id: data.id,
        name: data.name,
        birthDate: data.birth_date,
        relationship: data.relationship,
        customRelationship: data.custom_relationship,
        photoUri: data.photo_uri,
        notes: data.notes,
        reminders: data.reminders || [],
        createdAt: data.created_at,
        wishedAt: data.wished_at ?? undefined,
        yearUnknown: data.year_unknown ?? false,
      };

      scheduleAllNotifications(updatedBirthday);
      
      // Refetch all data to get fresh state
      await fetchBirthdays();
    } catch (error: any) {
      console.error('[Birthdays] Failed to update:', error);
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const deleteBirthday = async (id: string) => {
    if (!user) throw new Error('Not authenticated');

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('birthdays')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)
        .eq('user_id', user.id)
        .is('deleted_at', null);

      if (error) {
        throw error;
      }

      cancelNotifications(id);
      
      // Refetch all data to get fresh state
      await fetchBirthdays();
    } catch (error: any) {
      console.error('[Birthdays] Failed to delete:', error);
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const markWished = async (id: string) => {
    if (!user) throw new Error('Not authenticated');

    const wishedAt = new Date().toISOString();
    const { error } = await supabase
      .from('birthdays')
      .update({ wished_at: wishedAt })
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      console.error('[Birthdays] Failed to mark wished:', error);
      throw error;
    }

    setBirthdays(prev => {
      const next = prev.map(b => (b.id === id ? { ...b, wishedAt } : b));
      syncWidgetData(next).catch(() => {});
      return next;
    });
  };

  const getSortedBirthdays = () => {
    const now = new Date();
    const currentYear = now.getFullYear();

    return [...birthdays]
      .map((birthday) => {
        const birthDate = safeParseDate(birthday.birthDate);
        
        if (!birthDate) {
          console.error('[Birthdays] Invalid date for:', birthday.name, birthday.birthDate);
          return {
            ...birthday,
            nextBirthday: now,
            daysUntil: 999,
          };
        }

        const nextBirthday = new Date(
          currentYear,
          birthDate.getMonth(),
          birthDate.getDate()
        );

        if (nextBirthday < now) {
          nextBirthday.setFullYear(currentYear + 1);
        }

        const daysUntil = Math.ceil(
          (nextBirthday.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );

        return {
          ...birthday,
          nextBirthday,
          daysUntil,
        };
      })
      .sort((a, b) => a.daysUntil - b.daysUntil);
  };

  return {
    birthdays,
    addBirthday,
    updateBirthday,
    deleteBirthday,
    markWished,
    getSortedBirthdays,
    isLoading,
    isSaving,
  };
});
