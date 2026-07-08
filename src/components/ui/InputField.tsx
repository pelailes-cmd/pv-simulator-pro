import React from 'react';
import {
  KeyboardTypeOptions,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { colors, fontSize, fontWeight, radii, spacing } from '@/theme';

interface BaseProps {
  label: string;
  hint?: string;
}

type TextFieldProps = BaseProps & {
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: KeyboardTypeOptions;
  placeholder?: string;
  multiline?: boolean;
} & Pick<TextInputProps, 'autoCapitalize' | 'autoCorrect' | 'maxLength'>;

export function TextField({
  label,
  hint,
  value,
  onChangeText,
  keyboardType,
  placeholder,
  multiline,
  autoCapitalize,
  autoCorrect,
  maxLength,
}: TextFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        multiline={multiline}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        maxLength={maxLength}
        style={[styles.input, multiline && { minHeight: 80, textAlignVertical: 'top' }]}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

interface NumberFieldProps extends BaseProps {
  value: number | undefined;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
}

export function NumberField({ label, hint, value, onChange, step = 1, min, max, unit }: NumberFieldProps) {
  const [text, setText] = React.useState(value === undefined ? '' : String(value));

  React.useEffect(() => {
    setText(value === undefined ? '' : String(value));
  }, [value]);

  const commit = (next: string) => {
    setText(next);
    const cleaned = next.replace(',', '.');
    const n = Number(cleaned);
    if (Number.isFinite(n)) {
      let v = n;
      if (min !== undefined) v = Math.max(min, v);
      if (max !== undefined) v = Math.min(max, v);
      onChange(v);
    }
  };

  const adjust = (delta: number) => {
    const current = Number(text) || 0;
    let next = current + delta;
    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);
    setText(String(next));
    onChange(next);
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {unit ? <Text style={styles.unit}> ({unit})</Text> : null}
      </Text>
      <View style={styles.numberRow}>
        <Pressable onPress={() => adjust(-step)} style={styles.stepBtn}>
          <Text style={styles.stepLabel}>−</Text>
        </Pressable>
        <TextInput
          value={text}
          onChangeText={commit}
          keyboardType="numeric"
          style={[styles.input, styles.numberInput]}
          placeholderTextColor={colors.textFaint}
        />
        <Pressable onPress={() => adjust(step)} style={styles.stepBtn}>
          <Text style={styles.stepLabel}>+</Text>
        </Pressable>
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

interface SelectFieldProps<T extends string> extends BaseProps {
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
}

export function SelectField<T extends string>({ label, hint, value, options, onChange }: SelectFieldProps<T>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chipRow}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onChange(opt.value)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

interface ToggleFieldProps extends BaseProps {
  value: boolean;
  onChange: (v: boolean) => void;
}

export function ToggleField({ label, hint, value, onChange }: ToggleFieldProps) {
  return (
    <View style={[styles.field, styles.toggleRow]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.primary, false: colors.bgSurface }}
        thumbColor={value ? colors.accent : colors.textMuted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: spacing.md,
  },
  label: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    marginBottom: 4,
  },
  unit: {
    color: colors.textFaint,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.regular,
  },
  input: {
    backgroundColor: colors.bgSubtle,
    borderRadius: radii.md,
    borderColor: colors.border,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: fontSize.md,
  },
  numberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  numberInput: {
    flex: 1,
    textAlign: 'center',
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepLabel: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.bgSubtle,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  chipLabelActive: {
    color: '#0B1722',
    fontWeight: fontWeight.semibold,
  },
  hint: {
    marginTop: 4,
    fontSize: fontSize.xs,
    color: colors.textFaint,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
