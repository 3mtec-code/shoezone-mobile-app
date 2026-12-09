import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useCart } from '@/context/CartContext';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { shadow } from '@/theme/spacing';
import { useResponsive } from '@/utils/responsive';

const TAB_MAIN_ROUTES = new Set([
  'HomeMain',
  'SearchMain',
  'CartMain',
  'WishlistMain',
  'ProfileMain',
]);

export const FloatingTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const insets = useSafeAreaInsets();
  const { count } = useCart();
  const { contentWidth, horizontalPadding } = useResponsive();

  const currentTabRoute = state.routes[state.index];
  const focusedChildName = getFocusedRouteNameFromRoute(currentTabRoute);
  if (focusedChildName && !TAB_MAIN_ROUTES.has(focusedChildName)) {
    return null;
  }

  const barWidth = Math.min(contentWidth - horizontalPadding * 2, 500);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outerContainer,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
    >
      <View style={[styles.bar, shadow.floating, { width: barWidth }]}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const { options } = descriptors[route.key];

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          if (route.name === 'CartTab') {
            return (
              <View key={route.key} style={styles.centerSlot}>
                <Pressable
                  onPress={onPress}
                  accessibilityRole="button"
                  accessibilityLabel={options.tabBarAccessibilityLabel ?? 'Cart'}
                  style={({ pressed }) => [
                    styles.centerBtn,
                    shadow.floating,
                    pressed && { transform: [{ scale: 0.94 }] },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="shoe-sneaker"
                    size={28}
                    color={colors.white}
                  />
                  {count > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {count > 99 ? '99+' : count}
                      </Text>
                    </View>
                  )}
                </Pressable>
              </View>
            );
          }

          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'HomeTab') {
            iconName = isFocused ? 'home' : 'home-outline';
          } else if (route.name === 'SearchTab') {
            iconName = isFocused ? 'search' : 'search-outline';
          } else if (route.name === 'WishlistTab') {
            iconName = isFocused ? 'heart' : 'heart-outline';
          } else if (route.name === 'ProfileTab') {
            iconName = isFocused ? 'person' : 'person-outline';
          }

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityLabel={options.tabBarAccessibilityLabel ?? route.name}
              style={styles.tabBtn}
            >
              <Ionicons
                name={iconName}
                size={24}
                color={isFocused ? colors.accent : colors.navInactive}
              />
              {isFocused && <View style={styles.activeDot} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  bar: {
    height: 66,
    borderRadius: 33,
    backgroundColor: colors.navBar,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
  },
  tabBtn: {
    flex: 1,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.accent,
    marginTop: 4,
  },
  centerSlot: {
    width: 78,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBtn: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: colors.accent,
    borderWidth: 5,
    borderColor: colors.mintBottom,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -28,
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontFamily: fontFamily.bold,
    fontSize: 10,
    color: colors.white,
  },
});
