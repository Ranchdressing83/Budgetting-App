import { COLORS } from '@/constants/colors';
import { useRouter } from 'expo-router';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ScreenHeader({ title, home = false, action, children }) {
  const { top } = useSafeAreaInsets();
  const router = useRouter();
  const logo = <Image source={require('@/assets/images/logo.png')} style={styles.logo} />;

  return (
    <View style={[styles.header, { paddingTop: top + 10 }]}>
      <View style={styles.content}>
        <View style={styles.row}>
          {home ? logo : (
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go to Home"
              style={styles.homeButton} onPress={() => router.navigate('/(tabs)/home')}>
              {logo}
            </TouchableOpacity>
          )}
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          {action}
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.lightGray,
  },
  content: { width: '100%', maxWidth: 968, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 12 },
  homeButton: { minWidth: 44, minHeight: 44, justifyContent: 'center' },
  logo: { width: 36, height: 36, borderRadius: 8 },
  title: { flex: 1, fontSize: 25, fontWeight: '700', letterSpacing: -0.5, color: COLORS.primaryDark },
});
