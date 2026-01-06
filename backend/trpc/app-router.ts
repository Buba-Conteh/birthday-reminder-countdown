import { createTRPCRouter } from "./create-context";
import { exampleRouter } from "./routes/example";
import { authRouter } from "./routes/auth";
import { birthdaysRouter } from "./routes/birthdays";

export const appRouter = createTRPCRouter({
  example: exampleRouter,
  auth: authRouter,
  birthdays: birthdaysRouter,
});

export type AppRouter = typeof appRouter;
