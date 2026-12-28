import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AuthProvider, useAuth } from '@/components/AuthContext';
import { BudgetProvider } from '@/components/BudgetContext';
import { IncomeScheduleProvider } from '@/components/IncomeScheduleContext';
import LoginScreen from '@/components/LoginScreen';
import { SubscriptionsProvider } from '@/components/SubscriptionsContext';
import { TransactionsProvider } from '@/components/TransactionsContext';
import { COLORS } from '@/constants/colors';
import { FONT_ASSETS } from '@/constants/fonts';

export const unstable_settings = {
  anchor: '(tabs)',
};

function AuthenticatedApp() {

  return (
    <TransactionsProvider>
      <BudgetProvider>
        <SubscriptionsProvider>
          <IncomeScheduleProvider>
            <ThemeProvider value={DefaultTheme}>
              <Stack>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
              </Stack>
              <StatusBar style="dark" />
            </ThemeProvider>
          </IncomeScheduleProvider>
        </SubscriptionsProvider>
      </BudgetProvider>
    </TransactionsProvider>
  );
}

function RootLayoutNav() {
  const { user, isLoading } = useAuth();
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);

  // If the fonts fail to load, carry on with the system font
  if (isLoading || (!fontsLoaded && !fontError)) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <StatusBar style="dark" />
      </View>
    );
  }

  if (!user) {
    return (
      <>
        <LoginScreen />
        <StatusBar style="dark" />
      </>
    );
  }

  return <AuthenticatedApp />;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.pageBackground,
  },
});
