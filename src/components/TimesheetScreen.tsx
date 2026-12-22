/**
 * Main authenticated screen:
 * - Header with staff name, hourly rate (₹/hr), and Sign Out
 * - Weekly Summary card (Mon–Sun total hours + estimated pay)
 * - Option B missed-shift reminder banner when today has no entry yet
 * - Optional "Simulate Error" toggle to demo loading/error/retry states
 * - Timesheet submission form + saved entries list
 */

import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../state/AuthContext';
import { useTimesheets } from '../state/TimesheetContext';
import {
  formatCurrency,
  formatDecimalHours,
  formatDuration,
} from '../utils/time';
import { colors } from '../theme/colors';
import { EntryList } from './EntryList';
import { TimesheetForm } from './TimesheetForm';

export function TimesheetScreen() {
  const { user, signOut } = useAuth();
  const {
    entries,
    weeklySummary,
    submittedToday,
    isLoading,
    isSaving,
    error,
    simulateError,
    toggleSimulateError,
    refreshEntries,
    addEntry,
    removeEntry,
    clearError,
  } = useTimesheets();

  if (!user) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refreshEntries}
              tintColor={colors.primary}
            />
          }
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.flex}>
              <Text style={styles.greeting}>Hi, {user.name}</Text>
              <Text style={styles.subGreeting}>
                {user.role} · Rate: {formatCurrency(user.hourlyRate)}/hr
              </Text>
            </View>
            <Pressable style={styles.signOutButton} onPress={signOut}>
              <Text style={styles.signOutText}>Sign Out</Text>
            </Pressable>
          </View>

          {/* Weekly Summary Card */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryTop}>
              <Text style={styles.summaryLabel}>THIS WEEK</Text>
              <Text style={styles.summaryWeek}>{weeklySummary.weekLabel}</Text>
            </View>

            <View style={styles.summaryMetrics}>
              <View>
                <Text style={styles.summaryBigValue}>
                  {formatDuration(weeklySummary.totalMinutes)}
                </Text>
                <Text style={styles.summarySubValue}>
                  {formatDecimalHours(weeklySummary.totalMinutes)} ·{' '}
                  {weeklySummary.entryCount}{' '}
                  {weeklySummary.entryCount === 1 ? 'shift' : 'shifts'}
                </Text>
              </View>

              <View style={styles.summaryPayBlock}>
                <Text style={styles.summaryPayLabel}>Est. Weekly Pay</Text>
                <Text style={styles.summaryPayValue}>
                  {formatCurrency(weeklySummary.totalPay)}
                </Text>
              </View>
            </View>
          </View>

          {/* Option B: Missed-Shift Reminder Banner */}
          {!isLoading && !submittedToday ? (
            <View style={styles.reminderBanner}>
              <Text style={styles.reminderTitle}>Reminder: Shift not logged today</Text>
              <Text style={styles.reminderText}>
                You haven&apos;t submitted a timesheet for today yet. Add your hours below so nothing is missed.
              </Text>
            </View>
          ) : null}

          {/* Error Banner with Retry */}
          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
              <View style={styles.errorActions}>
                <Pressable style={styles.retryButton} onPress={refreshEntries}>
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
                <Pressable onPress={clearError}>
                  <Text style={styles.dismissText}>Dismiss</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* Submission Form */}
          <TimesheetForm
            hourlyRate={user.hourlyRate}
            isSaving={isSaving}
            onSubmit={addEntry}
          />

          {/* Entries List */}
          <EntryList
            entries={entries}
            isLoading={isLoading}
            isSaving={isSaving}
            onDelete={removeEntry}
          />

          {/* Demo Helper: Simulate API Error */}
          <View style={styles.demoToggleCard}>
            <View style={styles.flex}>
              <Text style={styles.demoToggleTitle}>Simulate Network Error</Text>
              <Text style={styles.demoToggleSubtitle}>
                Turn on to test error and Retry handling.
              </Text>
            </View>
            <Switch
              value={simulateError}
              onValueChange={toggleSimulateError}
              trackColor={{ false: colors.border, true: colors.dangerBorder }}
              thumbColor={simulateError ? colors.danger : colors.white}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subGreeting: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  signOutButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  signOutText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  summaryCard: {
    backgroundColor: colors.primary,
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B6D6DF',
    letterSpacing: 1,
  },
  summaryWeek: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E6F1F4',
  },
  summaryMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  summaryBigValue: {
    fontSize: 30,
    fontWeight: '700',
    color: colors.white,
  },
  summarySubValue: {
    fontSize: 12,
    color: '#CFE4EA',
    marginTop: 2,
  },
  summaryPayBlock: {
    alignItems: 'flex-end',
  },
  summaryPayLabel: {
    fontSize: 11,
    color: '#B6D6DF',
    fontWeight: '600',
    marginBottom: 2,
  },
  summaryPayValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#A7F3D0',
  },
  reminderBanner: {
    backgroundColor: colors.warningBg,
    borderColor: colors.warningBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  reminderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.warning,
    marginBottom: 2,
  },
  reminderText: {
    fontSize: 12,
    color: colors.warning,
    lineHeight: 17,
  },
  errorBanner: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.dangerBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
    marginBottom: 8,
  },
  errorActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  retryButton: {
    backgroundColor: colors.danger,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  dismissText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  demoToggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: 12,
  },
  demoToggleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  demoToggleSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
});
