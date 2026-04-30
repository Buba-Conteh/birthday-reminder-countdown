import { Mail, MessageSquare, Send } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Colors from '@/constants/colors';

interface WishComposerProps {
  visible: boolean;
  name: string;
  aiMessage?: string;
  isPremium: boolean;
  onClose: () => void;
  onWished: () => void;
}

function buildTemplate(name: string): string {
  return `Happy Birthday, ${name}! 🎂 Wishing you a wonderful day filled with joy and celebration!`;
}

async function openUrl(url: string, fallback: string) {
  const supported = await Linking.canOpenURL(url);
  if (supported) {
    await Linking.openURL(url);
  } else {
    Alert.alert('App not found', `Please install ${fallback} to use this option.`);
  }
}

export default function WishComposer({
  visible,
  name,
  aiMessage,
  isPremium,
  onClose,
  onWished,
}: WishComposerProps) {
  const insets = useSafeAreaInsets();
  const defaultMessage = isPremium && aiMessage ? aiMessage : buildTemplate(name);
  const [message, setMessage] = useState(defaultMessage);

  // Reset message whenever the composer opens for a new person
  React.useEffect(() => {
    if (visible) {
      setMessage(isPremium && aiMessage ? aiMessage : buildTemplate(name));
    }
  }, [visible, name, aiMessage, isPremium]);

  const encoded = encodeURIComponent(message);

  const sendViaWhatsApp = () =>
    openUrl(`whatsapp://send?text=${encoded}`, 'WhatsApp');

  const sendViaSMS = () => {
    const smsUrl = Platform.OS === 'ios'
      ? `sms:&body=${encoded}`
      : `sms:?body=${encoded}`;
    openUrl(smsUrl, 'Messages');
  };

  const sendViaEmail = () =>
    openUrl(
      `mailto:?subject=${encodeURIComponent(`Happy Birthday, ${name}!`)}&body=${encoded}`,
      'Email'
    );

  const handleWished = () => {
    onWished();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />

      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.handle} />

        <Text style={styles.title}>Send Birthday Wish</Text>
        <Text style={styles.subtitle}>
          {isPremium && aiMessage
            ? 'AI-crafted message — edit freely'
            : 'Edit your message before sending'}
        </Text>

        <TextInput
          style={styles.messageInput}
          value={message}
          onChangeText={setMessage}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
          placeholder="Write your birthday message..."
          placeholderTextColor={Colors.textLight}
        />

        <Text style={styles.sendViaLabel}>Send via</Text>

        <View style={styles.channelRow}>
          <Pressable
            style={({ pressed }) => [styles.channelBtn, styles.whatsapp, pressed && styles.pressed]}
            onPress={sendViaWhatsApp}
          >
            <MessageSquare size={20} color="#FFF" />
            <Text style={styles.channelBtnText}>WhatsApp</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.channelBtn, styles.sms, pressed && styles.pressed]}
            onPress={sendViaSMS}
          >
            <Send size={20} color="#FFF" />
            <Text style={styles.channelBtnText}>SMS</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.channelBtn, styles.email, pressed && styles.pressed]}
            onPress={sendViaEmail}
          >
            <Mail size={20} color="#FFF" />
            <Text style={styles.channelBtnText}>Email</Text>
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [styles.wishedBtn, pressed && styles.pressed]}
          onPress={handleWished}
        >
          <Text style={styles.wishedBtnText}>✓ Mark as Wished</Text>
        </Pressable>

        <Pressable style={styles.cancelBtn} onPress={onClose}>
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingTop: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textLight,
    marginBottom: 16,
  },
  messageInput: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: Colors.text,
    lineHeight: 22,
    minHeight: 110,
    marginBottom: 20,
  },
  sendViaLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  channelRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  channelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 6,
  },
  whatsapp: {
    backgroundColor: '#25D366',
  },
  sms: {
    backgroundColor: Colors.primary,
  },
  email: {
    backgroundColor: Colors.accent,
  },
  channelBtnText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 13,
  },
  wishedBtn: {
    backgroundColor: Colors.primary + '15',
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  wishedBtnText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  cancelBtnText: {
    color: Colors.textLight,
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.97 }],
  },
});
