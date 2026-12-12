import { X, Plus, CalendarDays } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { NewCategorySheet } from '@/components/categories/NewCategorySheet';
import { AppText } from '@/components/ui/AppText';
import { Button, IconButton } from '@/components/ui/Button';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { DateField } from '@/components/ui/DateField';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/contexts/AuthProvider';
import { useCategories } from '@/hooks/useData';
import { useCreateTransaction, useUpdateTransaction } from '@/hooks/useMutations';
import { todayISO } from '@/lib/date';
import { toUserMessage } from '@/lib/errors';
import { formatNumber, parseAmountInput } from '@/lib/format';
import {
  transactionSchema,
  zodFieldErrors,
  type FieldErrors,
} from '@/lib/validation';
import { fonts, radius, spacing, useTheme } from '@/theme';
import type { Transaction, TransactionType } from '@/types/database';

export function TransactionForm({
  title,
  mode,
  spaceId,
  initial,
  onClose,
  onSaved,
}: {
  title: string;
  mode: 'create' | 'edit';
  spaceId: string;
  initial?: Transaction;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { showToast } = useToast();
  const categoriesQuery = useCategories(spaceId);
  const createMutation = useCreateTransaction(spaceId);
  const updateMutation = useUpdateTransaction(user?.id ?? '');
  const mutation = mode === 'create' ? createMutation : updateMutation;

  const [type, setType] = useState<TransactionType>(initial?.type ?? 'expense');
  const [amountDigits, setAmountDigits] = useState(
    initial ? String(Math.round(initial.amount)) : '',
  );
  const [description, setDescription] = useState(initial?.description ?? '');
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [date, setDate] = useState(initial?.date ?? todayISO());
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [categorySheet, setCategorySheet] = useState(false);

  const categories = useMemo(
    () => (categoriesQuery.data ?? []).filter((category) => category.type === type),
    [categoriesQuery.data, type],
  );

  useEffect(() => {
    if (categories.length === 0) return;
    if (!categories.some((category) => category.id === categoryId)) {
      setCategoryId(categories[0]?.id ?? '');
    }
  }, [categories, categoryId]);

  const dirty =
    Boolean(description.trim()) ||
    Boolean(amountDigits) ||
    Boolean(notes.trim()) ||
    type !== (initial?.type ?? 'expense') ||
    date !== (initial?.date ?? todayISO()) ||
    (mode === 'edit' && categoryId !== initial?.categoryId);

  const requestClose = () => {
    if (!dirty) {
      onClose();
      return;
    }
    Alert.alert(
      mode === 'create' ? 'Discard this transaction?' : 'Discard your changes?',
      'Nothing has been saved yet.',
      [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: onClose },
      ],
    );
  };

  const save = () => {
    setFormError(null);
    const parsed = transactionSchema.safeParse({
      type,
      description,
      amount: parseAmountInput(amountDigits),
      categoryId,
      date,
      notes: notes.trim() || undefined,
    });
    if (!parsed.success) {
      const nextErrors = zodFieldErrors(parsed.error);
      setErrors(nextErrors);
      if (nextErrors.categoryId) setFormError(nextErrors.categoryId);
      return;
    }
    setErrors({});
    const payload = {
      type: parsed.data.type,
      description: parsed.data.description,
      amount: parsed.data.amount,
      categoryId: parsed.data.categoryId,
      date: parsed.data.date,
      notes: parsed.data.notes ?? null,
    };

    const onSuccess = () => {
      showToast(mode === 'create' ? 'Transaction added' : 'Transaction updated');
      onSaved();
    };
    const onError = (caught: unknown) => setFormError(toUserMessage(caught));

    if (mode === 'edit' && initial) {
      updateMutation.mutate(
        { id: initial.id, input: payload },
        { onSuccess, onError },
      );
    } else {
      createMutation.mutate(payload, { onSuccess, onError });
    }
  };

  const switchType = (next: TransactionType) => {
    setType(next);
    const first = (categoriesQuery.data ?? []).find((category) => category.type === next);
    setCategoryId(first?.id ?? '');
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <IconButton
          accessibilityLabel="Close"
          onPress={requestClose}
          icon={<X size={18} color={colors.ink} strokeWidth={1.8} />}
          variant="plain"
          size={38}
        />
        <AppText variant="h3" style={{ flex: 1 }}>
          {title}
        </AppText>
        <View style={{ width: 38 }} />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <SegmentedControl
          options={[
            { value: 'income', label: 'Income' },
            { value: 'expense', label: 'Expense' },
          ]}
          value={type}
          onChange={switchType}
          variant="filled"
        />

        <View
          style={[
            styles.amountCard,
            {
              backgroundColor: colors.surface,
              borderColor: errors.amount ? colors.danger : colors.border,
            },
          ]}
        >
          <AppText variant="overline" color={colors.muted}>
            Amount
          </AppText>
          <View style={styles.amountRow}>
            <AppText
              style={{
                fontFamily: fonts.sansMedium,
                fontSize: 20,
                color: colors.muted,
                marginBottom: 5,
              }}
            >
              Rp
            </AppText>
            <TextInput
              value={amountDigits ? formatNumber(parseAmountInput(amountDigits)) : ''}
              onChangeText={(text) =>
                setAmountDigits(text.replace(/[^\d]/g, '').slice(0, 12))
              }
              placeholder="0"
              placeholderTextColor={colors.faint}
              keyboardType="number-pad"
              selectionColor={colors.primary}
              style={[styles.amountInput, { color: colors.ink }]}
              maxLength={17}
              accessibilityLabel="Transaction amount"
            />
          </View>
          {errors.amount ? (
            <AppText variant="caption" color={colors.danger}>
              {errors.amount}
            </AppText>
          ) : null}
        </View>

        {formError ? (
          <View style={[styles.errorBanner, { backgroundColor: colors.dangerSoft }]}>
            <AppText variant="caption" color={colors.danger}>
              {formError}
            </AppText>
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <AppText variant="label" color={colors.muted}>
            CATEGORY
          </AppText>
          {categories.length > 0 ? (
            <AppText variant="caption" color={colors.faint}>
              {categories.length} available
            </AppText>
          ) : null}
        </View>
        <View style={styles.categoryGrid}>
          {categories.map((category) => {
            const selected = category.id === categoryId;
            return (
              <Pressable
                key={category.id}
                accessibilityRole="button"
                accessibilityLabel={category.name}
                accessibilityState={{ selected }}
                onPress={() => setCategoryId(category.id)}
                style={({ pressed }) => [
                  styles.categoryCard,
                  {
                    backgroundColor: selected ? colors.primarySoft : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <CategoryIcon
                  name={category.icon}
                  color={selected ? colors.primary : category.color}
                  size={18}
                  containerSize={34}
                  backgroundColor={selected ? colors.surface : undefined}
                />
                <AppText
                  variant="caption"
                  numberOfLines={1}
                  style={{
                    fontSize: 10.5,
                    color: selected ? colors.primary : colors.inkSoft,
                  }}
                >
                  {category.name}
                </AppText>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create a new category"
            onPress={() => setCategorySheet(true)}
            style={({ pressed }) => [
              styles.categoryCard,
              styles.addCategory,
              {
                borderColor: colors.borderStrong,
                backgroundColor: 'transparent',
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <View style={[styles.addIcon, { backgroundColor: colors.surfaceMuted }]}>
              <Plus size={16} color={colors.primary} strokeWidth={1.8} />
            </View>
            <AppText variant="caption" color={colors.primary} style={{ fontSize: 10.5 }}>
              New category
            </AppText>
          </Pressable>
        </View>

        <Input
          label="Description"
          value={description}
          onChangeText={setDescription}
          placeholder="e.g. Dinner at the market"
          error={errors.description}
          containerStyle={{ marginTop: spacing.lg }}
          maxLength={120}
          returnKeyType="next"
        />

        <View style={{ marginTop: spacing.md }}>
          <DateField value={date} onChange={setDate} error={errors.date} />
        </View>

        <Input
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Add context for your shared ledger"
          multiline
          maxLength={500}
          error={errors.notes}
          containerStyle={{ marginTop: spacing.md }}
        />

        <Button
          label={
            mutation.isPending
              ? 'Saving'
              : mode === 'create'
                ? 'Save transaction'
                : 'Save changes'
          }
          onPress={save}
          loading={mutation.isPending}
          size="lg"
          style={{ marginTop: spacing.xl }}
          disabled={categories.length === 0}
        />
        <View style={styles.safeNote}>
          <CalendarDays size={13} color={colors.faint} strokeWidth={1.6} />
          <AppText variant="caption" color={colors.faint} style={{ fontSize: 10.5 }}>
            {mode === 'create'
              ? 'Saved in your name. Only you can edit or delete it.'
              : 'Ownership stays with you. Shared members can still view this entry.'}
          </AppText>
        </View>
      </ScrollView>

      <NewCategorySheet
        visible={categorySheet}
        onClose={() => setCategorySheet(false)}
        spaceId={spaceId}
        type={type}
        onCreated={(category) => {
          setCategoryId(category.id);
          setCategorySheet(false);
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
    minHeight: 52,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  amountCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 7,
    marginTop: 2,
  },
  amountInput: {
    flex: 1,
    fontFamily: fonts.sansSemiBold,
    fontSize: 34,
    lineHeight: 42,
    letterSpacing: -1.2,
    padding: 0,
    fontVariant: ['tabular-nums'],
  },
  errorBanner: {
    borderRadius: 10,
    padding: 11,
    marginTop: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    marginBottom: 8,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryCard: {
    width: '31.5%',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 5,
    minHeight: 72,
    justifyContent: 'center',
  },
  addCategory: {
    borderStyle: 'dashed',
  },
  addIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: spacing.md,
  },
});
