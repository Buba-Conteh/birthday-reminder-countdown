import { initTRPC } from "@trpc/server";
import { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import superjson from "superjson";

export const createContext = async (opts: FetchCreateContextFnOptions) => {
  const token = opts.req.headers.get('authorization')?.replace('Bearer ', '');
  
  return {
    req: opts.req,
    token,
  };
};

export type Context = Awaited<ReturnType<typeof createContext>>;

const t = initTRPC.context<Context>().create({
  transformer: superjson,
});

export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;

const isAuthed = t.middleware(async ({ ctx, next }) => {
  if (!ctx.token) {
    throw new Error('Not authenticated');
  }

  const { getSupabase } = await import('../db');
  const supabase = getSupabase();
  
  const { data: sessions, error } = await supabase
    .from('sessions')
    .select('user_id')
    .eq('token', ctx.token)
    .gt('expires_at', new Date().toISOString())
    .limit(1);

  if (error || !sessions || sessions.length === 0) {
    throw new Error('Invalid or expired session');
  }

  const userId = String(sessions[0].user_id);

  return next({
    ctx: {
      ...ctx,
      userId,
    },
  });
});

export const protectedProcedure = t.procedure.use(isAuthed);
