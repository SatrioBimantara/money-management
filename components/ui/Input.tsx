import { Eye, EyeOff } from 'lucide-react-native';
import React, { forwardRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { fonts, radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  right?: React.ReactNode;
  secure?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  inverted?: boolean;
}

export const Input = forwardRef<React.ComponentRef<typeof TextInput>, InputProps>(function Input(
  {
    label,
    error,
    hint,
    leftIcon,
    right,
    secure = false,
    containerStyle,
    inputStyle,
    inverted = false,
    onFocus,
    onBlur,
    ...rest
  },
  ref,
) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secure);

  const palette = inverted
    ? {
        background: '#1B2018',
        border: focused ? '#A9B9A0' : '#343A2F',
        text: '#F3F0E6',
        placeholder: '#7C8274',
        label: '#C7CABB',
        hint: '#8D9385',
        icon: '#A9B9A0',
      }
    : {
        background: colors.surface,
        border: error
          ? colors.danger
          : focused
            ? colors.primary
            : colors.border,
        text: colors.ink,
        placeholder: colors.faint,
        label: colors.muted,
        hint: colors.muted,
        icon: colors.muted,
      };

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText
          variant="label"
          style={{ color: palette.label, marginBottom: 7, fontSize: 12 }}
        >
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.container,
          {
            backgroundColor: palette.background,
            borderColor: palette.border,
          },
        ]}
      >
        {leftIcon ? <View style={styles.left}>{leftIcon}</View> : null}
        <TextInput
          ref={ref}
          {...rest}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          secureTextEntry={hidden}
          placeholderTextColor={palette.placeholder}
          selectionColor={inverted ? '#A9B9A0' : colors.primary}
          style={[
            styles.input,
            {
              color: palette.text,
              paddingLeft: leftIcon ? 0 : spacing.md,
            },
            rest.multiline ? styles.multiline : null,
            inputStyle,
          ]}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={8}
            onPress={() => setHidden((current) => !current)}
            style={styles.right}
          >
            {hidden ? (
              <Eye size={18} color={palette.icon} strokeWidth={1.6} />
            ) : (
              <EyeOff size={18} color={palette.icon} strokeWidth={1.6} />
            )}
          </Pressable>
        ) : right ? (
          <View style={styles.right}>{right}</View>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger} style={{ marginTop: 6 }}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" style={{ color: palette.hint, marginTop: 6 }}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    minHeight: 50,
  },
  input: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 14.5,
    paddingVertical: 13,
    paddingRight: spacing.md,
  },
  multiline: {
    minHeight: 92,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  left: { paddingLeft: spacing.md, paddingRight: 10 },
  right: { paddingHorizontal: 14 },
});
