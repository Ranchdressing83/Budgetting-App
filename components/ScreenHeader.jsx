import { Text } from '@/components/AppText';
import { COLORS } from '@/constants/colors';
import { FONTS } from '@/constants/fonts';
import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function HeaderButton({ icon, label, onPress }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.button}
      onPress={onPress}>
      <Feather name={icon} size={20} color={COLORS.primary} />
    </TouchableOpacity>
  );
}

export default function ScreenHeader({ title, eyebrow, home = false, action, children }) {
  const { top } = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={[styles.header, { paddingTop: top + 12 }]}>
      <View style={styles.content}>
        <View style={styles.row}>
          {home ? (
            <Image source={require('@/assets/images/logo.png')} style={styles.logo} />
          ) : (
            <HeaderButton
              icon="arrow-left"
              label="Back to Home"
              onPress={() => router.navigate('/(tabs)/home')}
            />
          )}
          <View style={[styles.titleBlock, !home && styles.titleCentered]}>
            {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
            <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{title}</Text>
          </View>
          {action || <View style={styles.spacer} />}
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.pageBackground,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  content: { width: '100%', maxWidth: 960, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 12 },
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
  },
  spacer: { width: 44 },
  logo: { width: 42, height: 42, borderRadius: 14 },
  titleBlock: { flex: 1, minWidth: 0 },
  titleCentered: { alignItems: 'center' },
  eyebrow: { fontSize: 12, fontWeight: '500', color: COLORS.gray, marginBottom: 2 },
  title: { fontFamily: FONTS.display, fontSize: 21, letterSpacing: -0.4, color: COLORS.black },
});
