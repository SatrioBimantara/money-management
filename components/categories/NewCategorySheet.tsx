import { Check } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { CategoryIcon, categoryIconNames } from '@/components/ui/CategoryIcon';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/ToastProvider';
import { CATEGORY_COLORS } from '@/lib/constants';
import { toUserMessage } from '@/lib/errors';
import { categorySchema, zodFieldErrors, type FieldErrors } from '@/lib/validation';
import { useCreateCategory } from '@/hooks/useMutations';
import { spacing, useTheme } from '@/theme';
import type { Category, TransactionType } from '@/types/database';

export function NewCategorySheet({
  visible,
  onClose,
  spaceId,
  type,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  spaceId: string;
  type: TransactionType;
  onCreated: (category: Category) => void;
}) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const mutation = useCreateCategory(spaceId);
  const icons = useMemo(() => categoryIconNames(), []);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(type === 'income' ? 'wallet' : 'circle-ellipsis');
  const [color, setColor] = useState<string>(CATEGORY_COLORS[0]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const reset = () => {
    setName('');
    setIcon(type === 'income' ? 'wallet' : 'circle-ellipsis');
    setColor(CATEGORY_COLORS[0]);
    setErrors({});
    setFormError(null);
  };

  const close = () => {
    reset();
    onClose();
  };

  const submit = () => {
    setFormError(null);
    const parsed = categorySchema.safeParse({ name, type });
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    mutation.mutate(
      { name: parsed.data.name, type, icon, color },
      {
        onSuccess: (category) => {
          showToast(`${category.name} added`);
          onCreated(category);
          reset();
          onClose();
        },
        onError: (caught) => setFormError(toUserMessage(caught)),
      },
    );
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={close}
      title="New category"
      subtitle={`Create a ${type} category for your shared space.`}
      scrollable
    >
      {formError ? (
        <View style={[styles.error, { backgroundColor: colors.dangerSoft }]}>
          <AppText variant="caption" color={colors.danger}>
            {formError}
          </AppText>
        </View>
      ) : null}
      <Input
        label="Category name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Coffee, Rent, Bonus"
        error={errors.name}
        maxLength={40}
        autoFocus
      />

      <AppText variant="label" color={colors.muted} style={styles.label}>
        Icon
      </AppText>
      <View style={styles.iconGrid}>
        {icons.map((option) => {
          const selected = option === icon;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityLabel={`Choose ${option} icon`}
              accessibilityState={{ selected }}
              onPress={() => setIcon(option)}
              style={[
                styles.iconOption,
                {
                  backgroundColor: selected ? `${color}22` : colors.surface,
                  borderColor: selected ? color : colors.border,
                },
              ]}
            >
              <CategoryIcon name={option} color={color} size={18} containerSize={30} backgroundColor="transparent" />
            </Pressable>
          );
        })}
      </View>

      <AppText variant="label" color={colors.muted} style={styles.label}>
        Colour
      </AppText>
      <View style={styles.colors}>
        {CATEGORY_COLORS.map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={`Choose colour ${option}`}
            accessibilityState={{ selected: color === option }}
            onPress={() => setColor(option)}
            style={[
              styles.color,
              { backgroundColor: option },
              color === option ? { borderColor: colors.ink } : null,
            ]}
          >
            {color === option ? (
              <Check size={13} color="#FFFFFF" strokeWidth={2.4} />
            ) : null}
          </Pressable>
        ))}
      </View>

      <Button
        label="Create category"
        onPress={submit}
        loading={mutation.isPending}
        style={{ marginTop: spacing.xl }}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  error: {
    borderRadius: 10,
    padding: 11,
    marginBottom: spacing.sm,
  },
  label: {
    marginTop: spacing.lg,
    marginBottom: 8,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  iconOption: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colors: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  color: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
});
