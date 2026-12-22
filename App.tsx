/**
 * Root component for the NexBrix Timesheet app.
 * Shows a loading screen while checking saved sign-in, then switches between
 * LoginScreen and TimesheetScreen.
 */

import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoginScreen } from './src/components/LoginScreen';
import { TimesheetScreen } from './src/components/TimesheetScreen';
import { AuthProvider, useAuth } from './src/state/AuthContext';
import { TimesheetProvider } from './src/state/TimesheetContext';
import { colors } from './src/theme/colors';

function AppNavigator() {
  const { user, isRestoring } = useAuth();

  if (isRestoring) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Checking session...</Text>
      </View>
    );
  }

  return user ? <TimesheetScreen /> : <LoginScreen />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <TimesheetProvider>
          <StatusBar style="dark" />
          <AppNavigator />
        </TimesheetProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
});
