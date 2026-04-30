import { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useAuth } from '@/contexts/auth-context';
import Colors from '@/constants/colors';

const OTP_LENGTH = 7;

export default function VerifyOtpScreen() {
  const { email, name, mode } = useLocalSearchParams<{ email: string; name?: string; mode?: string }>();
  const router = useRouter();
  const { verifyOtp, isVerifyingOtp, isResendingOtp, resendOtp, otpError } = useAuth();
  // const [code, setCode] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  // const inputRefs = useRef<(TextInput | null)[]>([]);
  const [code, setCode] = useState<string>('');

  // const codeString = code.join('');
  const codeString = code;

  // const handleChange = (value: string, index: number) => {
  //   if (!/^\d*$/.test(value)) return;
  //   const newCode = [...code];
  //   if (value.length === 0) {
  //     newCode[index] = '';
  //     setCode(newCode);
  //     if (index > 0) inputRefs.current[index - 1]?.focus();
  //     return;
  //   }
  //   if (value.length === 1) {
  //     newCode[index] = value;
  //     setCode(newCode);
  //     if (index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus();
  //     return;
  //   }
  //   // Paste: fill multiple digits
  //   const digits = value.slice(0, OTP_LENGTH).split('');
  //   digits.forEach((d, i) => {
  //     if (index + i < OTP_LENGTH) newCode[index + i] = d;
  //   });
  //   setCode(newCode);
  //   const nextIndex = Math.min(index + digits.length, OTP_LENGTH - 1);
  //   inputRefs.current[nextIndex]?.focus();
  // };

  // const handleKeyPress = (e: any, index: number) => {
  //   if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
  //     inputRefs.current[index - 1]?.focus();
  //   }
  // };

  const handleChange = (value: string) => {
    // Only allow digits and limit to 6 characters
    const digitsOnly = value.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setCode(digitsOnly);
  };

  const handleVerify = async () => {
    if (!email) {
      Alert.alert('Error', 'Missing email. Please start again.');
      router.replace('/auth');
      return;
    }
    if (codeString.length !== OTP_LENGTH) {
      return;
    }

    try {
      const isPasswordReset = mode === 'reset';
      await verifyOtp(email, codeString, { passwordReset: isPasswordReset });

      if (isPasswordReset) {
        router.replace({ pathname: '/auth/reset-password', params: { email } });
      } else {
        router.replace('/');
      }
    } catch (err: any) {
      Alert.alert('Verification failed', err.message || 'Invalid or expired code.');
    }
  };

  const handleBack = () => {
    router.back();
  };

  const handleResend = async () => {
    if (!email) {
      Alert.alert('Error', 'Missing email to resend code.');
      return;
    }

    try {
      await resendOtp(email);
      Alert.alert('Success', 'Verification code resent. Please check your email.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to resend code.');
    }
  };

  if (!email) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <Text style={styles.errorText}>Missing email. Redirecting...</Text>
          <TouchableOpacity style={styles.button} onPress={() => router.replace('/auth')}>
            <Text style={styles.buttonText}>Back to Sign Up</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Mail size={48} color={Colors.primary} />
            </View>
            <Text style={styles.title}>
              {mode === 'reset' ? 'Reset your password' : 'Check your email'}
            </Text>
            <Text style={styles.subtitle}>
              {mode === 'reset'
                ? 'We sent a 7-digit OTP code to'
                : 'We sent a 7-digit verification code to'}
              {'\n'}
              <Text style={styles.emailHighlight}>{email}</Text>
            </Text>
          </View>

          {/* <View style={styles.otpRow}>
            {code.map((digit, index) => (
              <TextInput
                key={index}
                ref={(el) => { inputRefs.current[index] = el; }}
                style={[styles.otpInput, digit ? styles.otpInputFilled : null]}
                value={digit}
                onChangeText={(v) => handleChange(v, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={index === 0 ? 6 : 1}
                selectTextOnFocus
                editable={!isVerifyingOtp}
              />
            ))}
          </View> */}

          <TextInput
            style={styles.singleOtpInput}
            value={code}
            onChangeText={handleChange}
            placeholder="Enter 6-digit code"
            keyboardType="number-pad"
            maxLength={OTP_LENGTH}
            selectTextOnFocus
            editable={!isVerifyingOtp}
            textAlign="center"
          />

          {otpError && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{otpError}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.button, (isVerifyingOtp || codeString.length !== OTP_LENGTH) && styles.buttonDisabled]}
            onPress={handleVerify}
            disabled={isVerifyingOtp || codeString.length !== OTP_LENGTH}
          >
            {isVerifyingOtp ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Verify & Continue</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, isResendingOtp && styles.buttonDisabled]}
            onPress={handleResend}
            disabled={isResendingOtp}
          >
            {isResendingOtp ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Resend Code</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.backButton} onPress={handleBack} disabled={isVerifyingOtp || isResendingOtp}>
            <Text style={styles.backButtonText}>Back to Sign Up</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: `${Colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textLight,
    textAlign: 'center',
    lineHeight: 24,
  },
  emailHighlight: {
    fontWeight: '600' as const,
    color: Colors.text,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 24,
  },
  otpInput: {
    width: 48,
    height: 56,
    borderWidth: 2,
    borderColor: Colors.border,
    borderRadius: 12,
    fontSize: 24,
    fontWeight: '700' as const,
    color: Colors.text,
    backgroundColor: Colors.cardBackground,
    textAlign: 'center',
  },
  otpInputFilled: {
    borderColor: Colors.primary,
    backgroundColor: `${Colors.primary}08`,
  },
  singleOtpInput: {
    height: 56,
    borderWidth: 2,
    borderColor: Colors.border,
    borderRadius: 12,
    fontSize: 24,
    fontWeight: '700' as const,
    color: Colors.text,
    backgroundColor: Colors.cardBackground,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  errorContainer: {
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    textAlign: 'center',
  },
  button: {
    height: 52,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#FFFFFF',
  },
  backButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
});
