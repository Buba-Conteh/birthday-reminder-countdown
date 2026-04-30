import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/auth-context';
import Colors from '@/constants/colors';

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, updateProfile, isUpdatingProfile, profileError } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (user?.name) {
      setName(user.name);
    }
  }, [user?.name]);

  const hasChanges = name.trim() !== (user?.name ?? '');

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }
    setTouched(true);
    try {
      await updateProfile(name.trim());
      router.back();
    } catch (err: any) {
      Alert.alert('Update failed', err.message || 'Could not update profile');
    }
  };

  if (!user) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Not signed in</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardView}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.section}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Your name"
            placeholderTextColor={Colors.textLight}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            editable={!isUpdatingProfile}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={[styles.input, styles.inputDisabled]}
            value={user.email}
            editable={false}
          />
          <Text style={styles.hint}>Email cannot be changed here.</Text>
        </View>

        {profileError && touched && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{profileError}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.button,
            (isUpdatingProfile || !hasChanges) && styles.buttonDisabled,
          ]}
          onPress={handleSave}
          disabled={isUpdatingProfile || !hasChanges}
        >
          {isUpdatingProfile ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Save changes</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 20,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: Colors.background,
  },
  section: {
    marginBottom: 24,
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
  inputDisabled: {
    backgroundColor: Colors.border,
    color: Colors.textLight,
  },
  hint: {
    fontSize: 13,
    color: Colors.textLight,
    marginTop: 6,
    marginLeft: 4,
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
  },
  button: {
    height: 52,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#FFFFFF',
  },
});
