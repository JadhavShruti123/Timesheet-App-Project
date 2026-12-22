/**
 * Timesheet submission form with automatic live hours/pay calculation
 * and clear field-by-field validation errors.
 */

import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { TimesheetFormErrors, TimesheetFormValues } from '../types/timesheet';
import {
  calculatePay,
  formatCurrency,
  formatDecimalHours,
  formatDuration,
  getTodayLocalDate,
  validateTimesheetForm,
} from '../utils/time';
import { colors } from '../theme/colors';

type Meridiem = 'AM' | 'PM';

function getSelectedPeriod(value: string): Meridiem | null {
  const match = /(?:\d|\s)(AM|PM)$/i.exec(value.trim());
  return match ? (match[1].toUpperCase() as Meridiem) : null;
}

function applyPeriodToTime(value: string, period: Meridiem): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  const withoutPeriod = trimmed.replace(/\s*(AM|PM)$/i, '').trim();
  if (!withoutPeriod) return '';
  return `${withoutPeriod} ${period}`;
}

interface TimesheetFormProps {
  hourlyRate: number;
  isSaving: boolean;
  onSubmit: (values: TimesheetFormValues) => Promise<boolean>;
}

function makeInitialValues(): TimesheetFormValues {
  return {
    date: getTodayLocalDate(),
    startTime: '09:00 AM',
    endTime: '05:00 PM',
    unpaidBreakMinutes: '30',
    note: '',
  };
}

export function TimesheetForm({ hourlyRate, isSaving, onSubmit }: TimesheetFormProps) {
  const [values, setValues] = useState<TimesheetFormValues>(makeInitialValues);
  const [errors, setErrors] = useState<TimesheetFormErrors>({});
  const [hasSubmittedOnce, setHasSubmittedOnce] = useState(false);

  const liveValidation = useMemo(() => validateTimesheetForm(values), [values]);
  const livePay = useMemo(
    () => calculatePay(liveValidation.totalMinutes, hourlyRate),
    [liveValidation.totalMinutes, hourlyRate]
  );

  const updateField = (field: keyof TimesheetFormValues, text: string) => {
    const next = { ...values, [field]: text };
    setValues(next);

    if (hasSubmittedOnce) {
      setErrors(validateTimesheetForm(next).errors);
    }
  };

  const handleSetPeriod = (field: 'startTime' | 'endTime', period: Meridiem) => {
    const updated = applyPeriodToTime(values[field], period);
    if (!updated) return;
    updateField(field, updated);
  };

  const handleSetToday = () => {
    updateField('date', getTodayLocalDate());
  };

  const startPeriod = getSelectedPeriod(values.startTime);
  const endPeriod = getSelectedPeriod(values.endTime);

  const handleSubmit = async () => {
    setHasSubmittedOnce(true);
    const result = validateTimesheetForm(values);
    setErrors(result.errors);

    if (!result.isValid) {
      return;
    }

    const ok = await onSubmit(values);
    if (ok) {
      setValues({
        date: getTodayLocalDate(),
        startTime: '',
        endTime: '',
        unpaidBreakMinutes: '0',
        note: '',
      });
      setErrors({});
      setHasSubmittedOnce(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Submit Timesheet</Text>
      <Text style={styles.sectionHint}>
        Use 12-hour times (e.g. 09:00 AM to 05:30 PM). Tap AM or PM to switch quickly.
      </Text>

      {/* Date */}
      <View style={styles.labelRow}>
        <Text style={styles.label}>Date (YYYY-MM-DD) *</Text>
        <Pressable onPress={handleSetToday} disabled={isSaving}>
          <Text style={styles.quickAction}>Use Today</Text>
        </Pressable>
      </View>
      <TextInput
        style={[styles.input, errors.date ? styles.inputError : null]}
        placeholder="2026-12-19"
        placeholderTextColor={colors.textMuted}
        value={values.date}
        editable={!isSaving}
        onChangeText={(text) => updateField('date', text)}
      />
      {errors.date ? <Text style={styles.errorText}>{errors.date}</Text> : null}

      {/* Start & End Time side by side */}
      <View style={styles.row}>
        <View style={styles.col}>
          <Text style={styles.label}>Start Time *</Text>
          <TextInput
            style={[
              styles.input,
              styles.timeInput,
              errors.startTime ? styles.inputError : null,
            ]}
            placeholder="09:00 AM"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            value={values.startTime}
            editable={!isSaving}
            onChangeText={(text) => updateField('startTime', text)}
          />
          <View style={styles.periodRow}>
            {(['AM', 'PM'] as const).map((period) => {
              const selected = startPeriod === period;
              return (
                <Pressable
                  key={`start-${period}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Start time ${period}`}
                  accessibilityState={{ selected }}
                  style={[
                    styles.periodButton,
                    selected && styles.periodButtonActive,
                    !values.startTime.trim() && styles.periodButtonDisabled,
                  ]}
                  onPress={() => handleSetPeriod('startTime', period)}
                  disabled={isSaving || !values.startTime.trim()}
                >
                  <Text
                    style={[
                      styles.periodText,
                      selected && styles.periodTextActive,
                    ]}
                  >
                    {period}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {errors.startTime ? (
            <Text style={styles.errorText}>{errors.startTime}</Text>
          ) : null}
        </View>

        <View style={styles.col}>
          <Text style={styles.label}>End Time *</Text>
          <TextInput
            style={[
              styles.input,
              styles.timeInput,
              errors.endTime ? styles.inputError : null,
            ]}
            placeholder="05:00 PM"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            value={values.endTime}
            editable={!isSaving}
            onChangeText={(text) => updateField('endTime', text)}
          />
          <View style={styles.periodRow}>
            {(['AM', 'PM'] as const).map((period) => {
              const selected = endPeriod === period;
              return (
                <Pressable
                  key={`end-${period}`}
                  accessibilityRole="button"
                  accessibilityLabel={`End time ${period}`}
                  accessibilityState={{ selected }}
                  style={[
                    styles.periodButton,
                    selected && styles.periodButtonActive,
                    !values.endTime.trim() && styles.periodButtonDisabled,
                  ]}
                  onPress={() => handleSetPeriod('endTime', period)}
                  disabled={isSaving || !values.endTime.trim()}
                >
                  <Text
                    style={[
                      styles.periodText,
                      selected && styles.periodTextActive,
                    ]}
                  >
                    {period}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {errors.endTime ? (
            <Text style={styles.errorText}>{errors.endTime}</Text>
          ) : null}
        </View>
      </View>

      {/* Unpaid Break */}
      <Text style={styles.label}>Unpaid Break (minutes) *</Text>
      <TextInput
        style={[styles.input, errors.unpaidBreakMinutes ? styles.inputError : null]}
        placeholder="0"
        placeholderTextColor={colors.textMuted}
        keyboardType="number-pad"
        value={values.unpaidBreakMinutes}
        editable={!isSaving}
        onChangeText={(text) => updateField('unpaidBreakMinutes', text)}
      />
      {errors.unpaidBreakMinutes ? (
        <Text style={styles.errorText}>{errors.unpaidBreakMinutes}</Text>
      ) : null}

      {/* Optional Note */}
      <Text style={styles.label}>Note (optional)</Text>
      <TextInput
        style={[styles.input, styles.noteInput]}
        placeholder="e.g. Morning service, stock check"
        placeholderTextColor={colors.textMuted}
        multiline
        maxLength={200}
        value={values.note}
        editable={!isSaving}
        onChangeText={(text) => updateField('note', text)}
      />

      {/* Live Preview */}
      <View
        style={[
          styles.previewBox,
          liveValidation.isValid ? styles.previewValid : styles.previewInvalid,
        ]}
      >
        <View>
          <Text style={styles.previewLabel}>Calculated Total</Text>
          <Text style={styles.previewValue}>
            {liveValidation.isValid
              ? `${formatDuration(liveValidation.totalMinutes)} (${formatDecimalHours(
                  liveValidation.totalMinutes
                )})`
              : '--'}
          </Text>
        </View>
        <View style={styles.previewRight}>
          <Text style={styles.previewLabel}>Estimated Pay</Text>
          <Text style={styles.previewPay}>
            {liveValidation.isValid ? formatCurrency(livePay) : '--'}
          </Text>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.submitButton,
          (isSaving || pressed) && styles.submitButtonPressed,
        ]}
        onPress={handleSubmit}
        disabled={isSaving}
      >
        {isSaving ? (
          <View style={styles.buttonRow}>
            <ActivityIndicator size="small" color={colors.white} />
            <Text style={styles.submitButtonText}>Submitting...</Text>
          </View>
        ) : (
          <Text style={styles.submitButtonText}>Submit Timesheet</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  sectionHint: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 14,
    lineHeight: 17,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  quickAction: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  input: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: 10,
  },
  inputError: {
    borderColor: colors.danger,
    backgroundColor: '#FEF2F2',
  },
  timeInput: {
    marginBottom: 6,
  },
  periodRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
  },
  periodButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  periodButtonDisabled: {
    opacity: 0.5,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  periodTextActive: {
    color: colors.white,
  },
  noteInput: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '500',
    marginTop: -6,
    marginBottom: 10,
  },
  previewBox: {
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 14,
    borderWidth: 1,
  },
  previewValid: {
    backgroundColor: colors.primarySoft,
    borderColor: '#B6D6DF',
  },
  previewInvalid: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.borderLight,
  },
  previewRight: {
    alignItems: 'flex-end',
  },
  previewLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  previewValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  previewPay: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.success,
  },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonPressed: {
    backgroundColor: colors.primaryPressed,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
});
