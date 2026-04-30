import * as z from 'zod';
import bcrypt from 'bcryptjs';
import { createTRPCRouter, publicProcedure, protectedProcedure } from '../create-context';
import { getSupabase } from '../../db';

export const authRouter = createTRPCRouter({
  register: publicProcedure
    .input(
      z.object({
        email: z.string().email().max(254),
        password: z.string().min(6).max(128),
        name: z.string().min(1).max(100),
      })
    )
    .mutation(async ({ input }) => {
      const supabase = getSupabase();

      const { data: existingUsers, error: checkError } = await supabase
        .from('users')
        .select('id')
        .eq('email', input.email)
        .limit(1);

      if (checkError) {
        console.error('[Auth] Error checking existing user:', checkError);
        throw new Error('Database error during registration');
      }

      if (existingUsers && existingUsers.length > 0) {
        throw new Error('Email already registered');
      }

      const hashedPassword = await bcrypt.hash(input.password, 10);

      const { data: users, error: createError } = await supabase
        .from('users')
        .insert({
          email: input.email,
          password: hashedPassword,
          name: input.name,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (createError || !users) {
        throw new Error('Failed to create user');
      }

      const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      await supabase.from('sessions').insert({
        user_id: users.id,
        token,
        created_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
      });

      return {
        token,
        user: {
          id: users.id,
          email: users.email,
          name: users.name,
        },
      };
    }),

  login: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const supabase = getSupabase();

      const { data: users, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', input.email)
        .limit(1);

      if (error || !users || users.length === 0) {
        throw new Error('Invalid email or password');
      }

      const user = users[0];

      const isValid = await bcrypt.compare(input.password, user.password);

      if (!isValid) {
        throw new Error('Invalid email or password');
      }

      const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      await supabase.from('sessions').insert({
        user_id: user.id,
        token,
        created_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
      });

      return {
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      };
    }),

  logout: protectedProcedure.mutation(async ({ ctx }) => {
    const supabase = getSupabase();

    await supabase
      .from('sessions')
      .delete()
      .eq('token', ctx.token);

    return { success: true };
  }),

  getUser: protectedProcedure.query(async ({ ctx }) => {
    const supabase = getSupabase();

    const { data: users, error } = await supabase
      .from('users')
      .select('id, email, name')
      .eq('id', ctx.userId)
      .limit(1);

    if (error || !users || users.length === 0) {
      throw new Error('User not found');
    }

    const user = users[0];
    return {
      id: user.id,
      email: user.email,
      name: user.name,
    };
  }),
});
