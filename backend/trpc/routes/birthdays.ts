import * as z from 'zod';
import { createTRPCRouter, protectedProcedure } from '../create-context';
import { getSupabase } from '../../db';

const birthdaySchema = z.object({
  name: z.string().min(1).max(100),
  birthDate: z.string().max(20),
  relationship: z.string().max(50),
  customRelationship: z.string().max(50).optional(),
  photoUri: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
  reminders: z.array(z.string().max(100)).max(10),
});

export const birthdaysRouter = createTRPCRouter({
  getAll: protectedProcedure.query(async ({ ctx }) => {
    const supabase = getSupabase();

    const { data: birthdays, error } = await supabase
      .from('birthdays')
      .select('*')
      .eq('user_id', ctx.userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[Birthdays] Failed to fetch:', error);
      return [];
    }

    return (birthdays || []).map((b) => ({
      id: b.id,
      name: b.name,
      birthDate: b.birth_date,
      relationship: b.relationship,
      customRelationship: b.custom_relationship,
      photoUri: b.photo_uri,
      notes: b.notes,
      reminders: b.reminders,
      createdAt: b.created_at,
    }));
  }),

  create: protectedProcedure
    .input(birthdaySchema)
    .mutation(async ({ ctx, input }) => {
      const supabase = getSupabase();

      const { data: birthday, error } = await supabase
        .from('birthdays')
        .insert({
          user_id: ctx.userId,
          name: input.name,
          birth_date: input.birthDate,
          relationship: input.relationship,
          custom_relationship: input.customRelationship,
          photo_uri: input.photoUri,
          notes: input.notes,
          reminders: input.reminders,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error || !birthday) {
        console.error('[Birthdays] Failed to create:', error);
        throw new Error('Failed to create birthday');
      }

      return {
        id: birthday.id,
        name: birthday.name,
        birthDate: birthday.birth_date,
        relationship: birthday.relationship,
        customRelationship: birthday.custom_relationship,
        photoUri: birthday.photo_uri,
        notes: birthday.notes,
        reminders: birthday.reminders,
        createdAt: birthday.created_at,
      };
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        data: birthdaySchema.partial(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const supabase = getSupabase();

      const { data: existing, error: fetchError } = await supabase
        .from('birthdays')
        .select('user_id')
        .eq('id', input.id)
        .limit(1);

      if (fetchError || !existing || existing.length === 0) {
        throw new Error('Birthday not found');
      }

      if (existing[0].user_id !== ctx.userId) {
        throw new Error('Unauthorized');
      }

      const updateData: Record<string, any> = {};
      if (input.data.name !== undefined) updateData.name = input.data.name;
      if (input.data.birthDate !== undefined) updateData.birth_date = input.data.birthDate;
      if (input.data.relationship !== undefined) updateData.relationship = input.data.relationship;
      if (input.data.customRelationship !== undefined) updateData.custom_relationship = input.data.customRelationship;
      if (input.data.photoUri !== undefined) updateData.photo_uri = input.data.photoUri;
      if (input.data.notes !== undefined) updateData.notes = input.data.notes;
      if (input.data.reminders !== undefined) updateData.reminders = input.data.reminders;

      const { data: updated, error: updateError } = await supabase
        .from('birthdays')
        .update(updateData)
        .eq('id', input.id)
        .select()
        .single();

      if (updateError || !updated) {
        console.error('[Birthdays] Failed to update:', updateError);
        throw new Error('Failed to update birthday');
      }

      return {
        id: updated.id,
        name: updated.name,
        birthDate: updated.birth_date,
        relationship: updated.relationship,
        customRelationship: updated.custom_relationship,
        photoUri: updated.photo_uri,
        notes: updated.notes,
        reminders: updated.reminders,
        createdAt: updated.created_at,
      };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const supabase = getSupabase();

      const { data: existing, error: fetchError } = await supabase
        .from('birthdays')
        .select('user_id')
        .eq('id', input.id)
        .limit(1);

      if (fetchError || !existing || existing.length === 0) {
        throw new Error('Birthday not found');
      }

      if (existing[0].user_id !== ctx.userId) {
        throw new Error('Unauthorized');
      }

      const { error: deleteError } = await supabase
        .from('birthdays')
        .delete()
        .eq('id', input.id);

      if (deleteError) {
        console.error('[Birthdays] Failed to delete:', deleteError);
        throw new Error('Failed to delete birthday');
      }

      return { success: true };
    }),
});
