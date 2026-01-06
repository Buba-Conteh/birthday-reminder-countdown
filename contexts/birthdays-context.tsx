import createContextHook from '@nkzw/create-context-hook';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Birthday } from '@/types/birthday';
import { scheduleAllNotifications, cancelNotifications } from '@/utils/notifications';
import { trpc } from '@/lib/trpc';
import { useAuth } from './auth-context';

export const [BirthdaysProvider, useBirthdays] = createContextHook(() => {
  const [birthdays, setBirthdays] = useState<Birthday[]>([]);
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();

  const birthdaysQuery = trpc.birthdays.getAll.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });

  const createMutation = trpc.birthdays.create.useMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [['birthdays', 'getAll']] });
    },
  });

  const updateMutation = trpc.birthdays.update.useMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [['birthdays', 'getAll']] });
    },
  });

  const deleteMutation = trpc.birthdays.delete.useMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [['birthdays', 'getAll']] });
    },
  });

  useEffect(() => {
    if (birthdaysQuery.data) {
      setBirthdays(birthdaysQuery.data as Birthday[]);
    }
  }, [birthdaysQuery.data]);

  const addBirthday = async (birthday: Omit<Birthday, 'id' | 'createdAt'>) => {
    const newBirthday = await createMutation.mutateAsync(birthday);
    scheduleAllNotifications(newBirthday as Birthday);
  };

  const updateBirthday = async (id: string, updates: Partial<Birthday>) => {
    const updatedBirthday = await updateMutation.mutateAsync({ id, data: updates });
    scheduleAllNotifications(updatedBirthday as Birthday);
  };

  const deleteBirthday = async (id: string) => {
    await deleteMutation.mutateAsync({ id });
    cancelNotifications(id);
  };

  const getSortedBirthdays = () => {
    const now = new Date();
    const currentYear = now.getFullYear();

    return [...birthdays]
      .map((birthday) => {
        if (!birthday.birthDate) {
          return {
            ...birthday,
            nextBirthday: now,
            daysUntil: 999,
          };
        }
        const birthDate = new Date(birthday.birthDate);
        if (isNaN(birthDate.getTime())) {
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
    getSortedBirthdays,
    isLoading: birthdaysQuery.isLoading,
    isSaving: createMutation.isPending || updateMutation.isPending || deleteMutation.isPending,
  };
});
