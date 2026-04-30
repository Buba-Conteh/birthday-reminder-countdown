import AsyncStorage from '@react-native-async-storage/async-storage';

const INSTALL_AT_KEY = 'review_prompt_install_at';
const LAST_PROMPT_AT_KEY = 'review_prompt_last_prompt_at';
const HAS_REVIEWED_KEY = 'review_prompt_has_reviewed';

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const FIRST_PROMPT_DELAY_MS = 3 * DAY_IN_MS;
const REPEAT_PROMPT_DELAY_MS = 30 * DAY_IN_MS;

export interface ReviewPromptState {
  installAt: number;
  lastPromptAt: number | null;
  hasReviewed: boolean;
}

function parseTimestamp(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function getReviewPromptState(now = Date.now()): Promise<ReviewPromptState> {
  const [installAtValue, lastPromptAtValue, hasReviewedValue] = await AsyncStorage.multiGet([
    INSTALL_AT_KEY,
    LAST_PROMPT_AT_KEY,
    HAS_REVIEWED_KEY,
  ]);

  const installAt = parseTimestamp(installAtValue[1]) ?? now;
  const lastPromptAt = parseTimestamp(lastPromptAtValue[1]);
  const hasReviewed = hasReviewedValue[1] === 'true';

  if (!installAtValue[1]) {
    await AsyncStorage.setItem(INSTALL_AT_KEY, String(installAt));
  }

  return {
    installAt,
    lastPromptAt,
    hasReviewed,
  };
}

export function shouldShowAutomaticReviewPrompt(
  state: ReviewPromptState,
  now = Date.now()
): boolean {
  if (state.hasReviewed) {
    return false;
  }

  const firstPromptAt = state.installAt + FIRST_PROMPT_DELAY_MS;
  if (now < firstPromptAt) {
    return false;
  }

  if (state.lastPromptAt === null) {
    return true;
  }

  return now >= state.lastPromptAt + REPEAT_PROMPT_DELAY_MS;
}

export async function markReviewPromptShown(now = Date.now()): Promise<void> {
  await AsyncStorage.setItem(LAST_PROMPT_AT_KEY, String(now));
}

export async function markReviewSubmitted(now = Date.now()): Promise<void> {
  await AsyncStorage.multiSet([
    [HAS_REVIEWED_KEY, 'true'],
    [LAST_PROMPT_AT_KEY, String(now)],
  ]);
}

export async function resetReviewPromptState(): Promise<void> {
  await AsyncStorage.multiRemove([INSTALL_AT_KEY, LAST_PROMPT_AT_KEY, HAS_REVIEWED_KEY]);
}
