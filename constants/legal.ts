export const PRIVACY_POLICY_URL =
  process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL ||
  'https://example.com/privacy-policy';

export const TERMS_OF_SERVICE_URL =
  process.env.EXPO_PUBLIC_TERMS_OF_SERVICE_URL ||
  'https://example.com/terms-of-service';

const IOS_APP_ID = process.env.EXPO_PUBLIC_IOS_APP_ID || '0000000000';
const ANDROID_PACKAGE_NAME =
  process.env.EXPO_PUBLIC_ANDROID_PACKAGE_NAME || 'app.rork.birthday_reminder_countdown';

export const IOS_REVIEW_URL = `https://apps.apple.com/app/id${IOS_APP_ID}?action=write-review`;
export const ANDROID_REVIEW_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE_NAME}&reviewId=0`;
