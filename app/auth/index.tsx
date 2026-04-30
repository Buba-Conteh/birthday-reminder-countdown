import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Alert,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LogIn, UserPlus, Eye, EyeOff } from 'lucide-react-native';
import { useAuth } from '@/contexts/auth-context';
import Colors from '@/constants/colors';
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '@/constants/legal';
import { Button, FormField, ScreenContainer } from '@/components/ui';

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const router = useRouter();
  const {
    login,
    signUpWithOtp,
    resendOtp,
    signInWithOAuth,
    isLoggingIn,
    isRegistering,
    isOtpSending,
    isOAuthLoading,
    loginError,
    registerError,
    oauthError,
  } = useAuth();

  const handleSubmit = async () => {
    try {
      if (isLogin) {
        await login(email, password);
        router.replace('/');
      } else {
        if (!name.trim()) {
          Alert.alert('Error', 'Please enter your name');
          return;
        }
        if (!email.trim()) {
          Alert.alert('Error', 'Please enter your email');
          return;
        }
        if (password.length < 6) {
          Alert.alert('Error', 'Password must be at least 6 characters');
          return;
        }
        if (!acceptedPolicy) {
          Alert.alert('Consent required', 'Please accept the Privacy Policy and Terms of Service to continue.');
          return;
        }
        await signUpWithOtp(email.trim(), name.trim(), password, acceptedPolicy);
        router.push({
          pathname: '/auth/verify-otp',
          params: { email: email.trim(), name: name.trim() },
        });
      }
    } catch (error: any) {
      const code = (error as any)?.code;
      const message = error?.message || 'Something went wrong';

      const lowerMessage = (message || '').toLowerCase();
      const isUnverified = code === 'email_not_confirmed'
      

      if (isLogin && isUnverified) {
        try {
          await resendOtp(email.trim());
        } catch (resendError: any) {
          console.warn('[Auth] Resend OTP failed:', resendError);
        }

        router.push({
          pathname: '/auth/verify-otp',
          params: { email: email.trim() },
        });
        return;
      }

      Alert.alert('Error', message);
    }
  };

  const handleOAuthLogin = async (provider: 'google' | 'facebook') => {
    try {
      await signInWithOAuth(provider);
    } catch (error: any) {
      Alert.alert('Error', error.message || `Failed to sign in with ${provider}`);
    }
  };

  const isLoading = isLoggingIn || isRegistering || isOtpSending || isOAuthLoading;
  const error = isLogin ? loginError : registerError || oauthError;

  return (
    <ScreenContainer contentStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          {isLogin ? (
            <LogIn size={48} color={Colors.primary} />
          ) : (
            <UserPlus size={48} color={Colors.primary} />
          )}
        </View>
        <Text style={styles.title}>
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </Text>
        <Text style={styles.subtitle}>
          {isLogin
            ? 'Sign in to continue'
            : 'Sign up to start tracking birthdays'}
        </Text>
      </View>

      <View style={styles.form}>
        {!isLogin && (
          <FormField label="Name">
            <TextInput
              style={styles.input}
              placeholder="Enter your name"
              placeholderTextColor={Colors.textLight}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              editable={!isLoading}
            />
          </FormField>
        )}

        <FormField label="Email">
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            placeholderTextColor={Colors.textLight}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!isLoading}
          />
        </FormField>

        <FormField label="Password">
          <View style={styles.passwordRow}>
            <TextInput
              style={styles.passwordInput}
              placeholder={isLogin ? 'Enter your password' : 'Choose a password (min 6 characters)'}
              placeholderTextColor={Colors.textLight}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete={isLogin ? 'password' : 'new-password'}
              editable={!isLoading}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowPassword((v) => !v)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              {showPassword ? (
                <EyeOff size={22} color={Colors.textLight} />
              ) : (
                <Eye size={22} color={Colors.textLight} />
              )}
            </TouchableOpacity>
          </View>
          {isLogin && (
            <TouchableOpacity
              onPress={() => router.push('/auth/forgot-password')}
              disabled={isLoading}
            >
              <Text style={styles.forgotPasswordText}>Forgot password?</Text>
            </TouchableOpacity>
          )}
        </FormField>

        {!isLogin && (
          <TouchableOpacity
            style={styles.policyCheckboxRow}
            onPress={() => setAcceptedPolicy((prev) => !prev)}
            activeOpacity={0.8}
            disabled={isLoading}
          >
            <View style={[styles.checkbox, acceptedPolicy && styles.checkboxChecked]}>
              {acceptedPolicy && <Text style={styles.checkboxIcon}>✓</Text>}
            </View>
            <Text style={styles.policyCheckboxText}>
              I agree to the{' '}
              <Text style={styles.policyLink} onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
                Privacy Policy
              </Text>
              {' '}and{' '}
              <Text style={styles.policyLink} onPress={() => Linking.openURL(TERMS_OF_SERVICE_URL)}>
                Terms of Service
              </Text>
            </Text>
          </TouchableOpacity>
        )}

        {!isLogin && (
          <Text style={styles.hint}>
            We'll send a 6-digit verification code to your email.
          </Text>
        )}

        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button
          title={isLoading ? 'Please wait...' : isLogin ? 'Sign In' : 'Send verification code'}
          onPress={handleSubmit}
          disabled={isLoading}
          style={styles.authButton}
        />

        <View style={styles.switchContainer}>
          <Text style={styles.switchText}>
            {isLogin ? "Don't have an account?" : 'Already have an account?'}
          </Text>
          <TouchableOpacity
            onPress={() => {
              setIsLogin(!isLogin);
              setEmail('');
              setPassword('');
              setName('');
              setAcceptedPolicy(false);
              setShowPassword(false);
            }}
            disabled={isLoading}
          >
            <Text style={styles.switchLink}>
              {isLogin ? 'Sign Up' : 'Sign In'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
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
    fontSize: 32,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textLight,
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 8,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: Colors.text,
    backgroundColor: Colors.cardBackground,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: Colors.cardBackground,
  },
  passwordInput: {
    flex: 1,
    height: 52,
    paddingHorizontal: 16,
    fontSize: 16,
    color: Colors.text,
    paddingRight: 48,
  },
  eyeButton: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hint: {
    fontSize: 13,
    color: Colors.textLight,
    marginBottom: 16,
    lineHeight: 18,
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
  authButton: {
    marginBottom: 20,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  switchText: {
    fontSize: 14,
    color: Colors.textLight,
  },
  switchLink: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
  forgotPasswordText: {
    color: Colors.primary,
    marginTop: 8,
    fontWeight: '600' as const,
    textAlign: 'right',
  },
  policyCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingVertical: 8,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkboxIcon: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700' as const,
  },
  policyCheckboxText: {
    flex: 1,
    color: Colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  policyLink: {
    color: Colors.primary,
    textDecorationLine: 'underline',
  },
});
