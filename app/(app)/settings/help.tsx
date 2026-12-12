import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import {
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Copy,
  Mail,
  ShieldCheck,
  Users,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ScreenHeader } from '@/components/ui/Headers';
import { ScreenScroll } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/ToastProvider';
import { SUPPORT_EMAIL } from '@/lib/constants';
import { spacing, useTheme } from '@/theme';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ: FaqItem[] = [
  {
    question: 'Who can see my transactions?',
    answer:
      'You and the other member of your shared space can read every transaction in that space. Only the person who created a transaction can edit or delete it. This is enforced by PostgreSQL row-level security, not just the interface.',
  },
  {
    question: 'How do I invite my partner?',
    answer:
      'Open Settings → Shared Space. As the space owner, enter your partner’s email and create an invitation. Send the one-time link to them. The invitation expires automatically and can be used only once.',
  },
  {
    question: 'Why can I not register without an invitation?',
    answer:
      'Fintrack is invitation-only. The first account bootstraps the app and creates the shared space. Every later account must match a pending invitation stored in the database.',
  },
  {
    question: 'Can I use Fintrack on more than one device?',
    answer:
      'Yes. Sign in with the same account on another Android device and your shared ledger will load from Supabase. If a device is lost, use Settings → Security → Sign out on all devices.',
  },
  {
    question: 'How do I delete a transaction?',
    answer:
      'Open the transaction from Home or Transactions, then choose Delete transaction. You will be asked to confirm before anything is removed. Entries owned by your partner are read-only for you.',
  },
  {
    question: 'Does Fintrack work offline?',
    answer:
      'Fintrack requires a network connection to read and write your shared ledger. Supabase keeps the single source of truth so both members always see the same data.',
  },
];

export default function HelpScreen() {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const [expanded, setExpanded] = useState<number | null>(0);

  const openEmail = async () => {
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Fintrack support')}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        showToast('No email app is available on this device.', 'error');
        return;
      }
      await Linking.openURL(url);
    } catch {
      showToast('The email app could not be opened.', 'error');
    }
  };

  const copyEmail = async () => {
    await Clipboard.setStringAsync(SUPPORT_EMAIL);
    showToast('Support email copied', 'info');
  };

  return (
    <ScreenScroll contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
      <ScreenHeader title="Help & Support" subtitle="Answers, guidance, and contact" />

      <View
        style={[
          styles.hero,
          { backgroundColor: colors.primarySoft, borderColor: colors.border },
        ]}
      >
        <View style={[styles.heroIcon, { backgroundColor: colors.surface }]}>
          <CircleHelp size={24} color={colors.primary} strokeWidth={1.6} />
        </View>
        <AppText variant="h2" style={{ marginTop: spacing.md }}>
          How can we help?
        </AppText>
        <AppText variant="body" color={colors.muted} style={{ marginTop: 6 }}>
          Start with the common questions below. If something still looks wrong, contact
          support and include your account email.
        </AppText>
      </View>

      <AppText variant="overline" color={colors.muted} style={styles.section}>
        Common questions
      </AppText>
      <Card padded={false}>
        {FAQ.map((item, index) => {
          const isOpen = expanded === index;
          return (
            <View key={item.question}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.question}
                accessibilityState={{ expanded: isOpen }}
                onPress={() => setExpanded(isOpen ? null : index)}
                style={({ pressed }) => [
                  styles.questionRow,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <AppText variant="bodyMedium" style={{ flex: 1 }}>
                  {item.question}
                </AppText>
                {isOpen ? (
                  <ChevronUp size={17} color={colors.muted} strokeWidth={1.7} />
                ) : (
                  <ChevronDown size={17} color={colors.muted} strokeWidth={1.7} />
                )}
              </Pressable>
              {isOpen ? (
                <View style={styles.answerWrap}>
                  <AppText variant="body" color={colors.muted}>
                    {item.answer}
                  </AppText>
                </View>
              ) : null}
              {index < FAQ.length - 1 ? (
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
              ) : null}
            </View>
          );
        })}
      </Card>

      <AppText variant="overline" color={colors.muted} style={styles.section}>
        Contact
      </AppText>
      <Card>
        <View style={styles.contactHeader}>
          <View style={[styles.contactIcon, { backgroundColor: colors.primarySoft }]}>
            <Mail size={18} color={colors.primary} strokeWidth={1.6} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyMedium">Email support</AppText>
            <AppText variant="caption" color={colors.muted}>
              {SUPPORT_EMAIL}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Copy support email"
            onPress={() => void copyEmail()}
            hitSlop={8}
            style={[styles.copyButton, { backgroundColor: colors.surfaceMuted }]}
          >
            <Copy size={14} color={colors.muted} strokeWidth={1.7} />
          </Pressable>
        </View>
        <Button
          label="Open email app"
          variant="secondary"
          onPress={() => void openEmail()}
          style={{ marginTop: spacing.md }}
          icon={<Mail size={16} color={colors.ink} strokeWidth={1.7} />}
        />
      </Card>

      <View style={styles.footer}>
        <ShieldCheck size={14} color={colors.faint} strokeWidth={1.6} />
        <AppText variant="caption" color={colors.faint} style={{ flex: 1 }}>
          Support will never ask for your password or a service_role key. Never share your
          Supabase secret keys with anyone.
        </AppText>
      </View>

      <View
        style={[
          styles.note,
          { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
        ]}
      >
        <Users size={16} color={colors.primary} strokeWidth={1.6} />
        <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
          For invitation problems, ask the space owner to revoke the old invitation and
          create a new one from Settings → Shared Space.
        </AppText>
      </View>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginTop: spacing.xl,
    marginBottom: 8,
    marginLeft: 2,
    fontSize: 9.5,
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
    paddingHorizontal: spacing.md,
    minHeight: 52,
  },
  answerWrap: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    marginTop: -2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: spacing.md,
  },
  contactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  contactIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: spacing.lg,
    paddingHorizontal: 2,
  },
  note: {
    flexDirection: 'row',
    gap: 9,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    padding: 12,
    marginTop: spacing.sm,
  },
});
