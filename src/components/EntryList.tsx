/**
 * List of submitted timesheet entries showing date, hours, estimated pay (₹),
 * optional note, status badge ("Submitted"), and a delete option.
 */

import React from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { TimesheetEntry } from '../types/timesheet';
import {
  formatCurrency,
  formatDecimalHours,
  formatDisplayDate,
  formatDuration,
  formatTime12Hour,
} from '../utils/time';
import { colors } from '../theme/colors';

interface EntryListProps {
  entries: TimesheetEntry[];
  isLoading: boolean;
  isSaving: boolean;
  onDelete: (entryId: string) => Promise<void>;
}

export function EntryList({ entries, isLoading, isSaving, onDelete }: EntryListProps) {
  const confirmDelete = (entry: TimesheetEntry) => {
    if (Platform.OS === 'web') {
      onDelete(entry.id);
      return;
    }

    Alert.alert(
      'Delete Entry',
      `Remove timesheet for ${formatDisplayDate(entry.date)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDelete(entry.id);
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Submitted Entries</Text>
        <Text style={styles.countText}>
          {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.stateBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.stateText}>Loading saved timesheets...</Text>
        </View>
      ) : entries.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={styles.emptyTitle}>No timesheets yet</Text>
          <Text style={styles.stateText}>
            Submit your first shift above. Entries stay saved even after closing the app.
          </Text>
        </View>
      ) : (
        entries.map((entry) => (
          <View key={entry.id} style={styles.entryCard}>
            <View style={styles.topRow}>
              <Text style={styles.dateText}>{formatDisplayDate(entry.date)}</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>{entry.status}</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              <Text style={styles.timeText}>
                {formatTime12Hour(entry.startTime)} – {formatTime12Hour(entry.endTime)}
              </Text>
              <Text style={styles.breakText}>Break: {entry.unpaidBreakMinutes}m</Text>
            </View>

            <View style={styles.metricsRow}>
              <View>
                <Text style={styles.metricLabel}>Total Hours</Text>
                <Text style={styles.hoursValue}>
                  {formatDuration(entry.totalMinutes)}{' '}
                  <Text style={styles.decimalText}>
                    ({formatDecimalHours(entry.totalMinutes)})
                  </Text>
                </Text>
              </View>
              <View style={styles.metricRight}>
                <Text style={styles.metricLabel}>Est. Pay</Text>
                <Text style={styles.payValue}>{formatCurrency(entry.estimatedPay)}</Text>
              </View>
            </View>

            {entry.note ? (
              <Text style={styles.noteText}>Note: {entry.note}</Text>
            ) : null}

            <View style={styles.footerRow}>
              <Pressable
                style={styles.deleteButton}
                onPress={() => confirmDelete(entry)}
                disabled={isSaving}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  countText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  stateBox: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  stateText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  entryCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  dateText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  statusBadge: {
    backgroundColor: colors.successBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.success,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  timeText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  breakText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  metricRight: {
    alignItems: 'flex-end',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  hoursValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  decimalText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textMuted,
  },
  payValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.success,
  },
  noteText: {
    marginTop: 10,
    fontSize: 13,
    color: colors.textSecondary,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  footerRow: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  deleteButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: colors.dangerBg,
  },
  deleteText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
});
