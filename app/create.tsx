/**
 * Criar-Menu: o fundo desfoca, a tab bar continua embaixo com o "+" virado
 * em "×", e dois cartões de vidro: Avaliar um lugar / Criar uma lista.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, glass, tabBar } from '@/theme';
import { Glass, Icon, TabBar, tabBarBottom, type IconName } from '@/ui';
import { styled } from '@/design-system';

const TABS = [
  { key: 'index', label: 'Início', icon: 'home' as IconName, path: '/(tabs)' as const },
  { key: 'explore', label: 'Explorar', icon: 'compass' as IconName, path: '/(tabs)/explore' as const },
  { key: 'saved', label: 'Salvos', icon: 'bookmark' as IconName, path: '/(tabs)/saved' as const },
  { key: 'profile', label: 'Perfil', icon: 'user' as IconName, path: '/(tabs)/profile' as const },
];

const OPTIONS: { key: string; title: string; text: string; icon: IconName; tint: boolean; href: Parameters<typeof router.push>[0] }[] = [
  {
    key: 'review',
    title: 'Avaliar um lugar',
    text: 'Dê sua nota, conte como foi e marque quem estava com você.',
    icon: 'star',
    tint: true,
    href: { pathname: '/review/search', params: { mode: 'review' } },
  },
  {
    key: 'list',
    title: 'Criar uma lista',
    text: 'Junte lugares por tema, ranqueados ou não.',
    icon: 'listRanked',
    tint: false,
    href: '/list/new',
  },
];

export default function CreateMenu() {
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [anim]);

  const go = (href: Parameters<typeof router.push>[0]) => {
    router.back();
    setTimeout(() => router.push(href), 160);
  };

  const bottom = tabBarBottom(insets.bottom);
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: anim }]}>
        <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, styles.veil]} />
        <Pressable style={StyleSheet.absoluteFill} onPress={() => router.back()} accessibilityLabel="Fechar" />
      </Animated.View>

      <Animated.View
        style={[styles.content, { bottom: bottom + tabBar.height + 16, opacity: anim, transform: [{ translateY }] }]}
      >
        <Text style={styles.title} accessibilityRole="header">
          O que vamos fazer?
        </Text>
        {OPTIONS.map((o) => (
          <Pressable key={o.key} onPress={() => go(o.href)} accessibilityRole="button" accessibilityLabel={`${o.title}. ${o.text}`}>
            {({ pressed }) => (
              <Glass variant="light" radius={28} style={[styles.card, pressed && styles.pressed]}>
                <View style={[styles.iconBox, !o.tint && styles.iconBoxSoft]}>
                  {o.tint ? (
                    <LinearGradient colors={glass.tint.gradient} style={[StyleSheet.absoluteFill, styles.iconRadius]} />
                  ) : null}
                  <Icon
                    name={o.icon}
                    size={24}
                    color={o.tint ? colors.onFill : colors.brand}
                    fill={o.tint ? colors.onFill : 'none'}
                  />
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.cardTitle}>{o.title}</Text>
                  <Text style={styles.cardText}>{o.text}</Text>
                </View>
                <Icon name="chevronRight" size={18} color={colors.inkMuted} />
              </Glass>
            )}
          </Pressable>
        ))}
      </Animated.View>

      {/* A barra continua; o "+" vira "×" e fecha. */}
      <TabBar
        fabIcon="close"
        onCreate={() => router.back()}
        items={TABS.map((t) => ({
          ...t,
          focused: false,
          onPress: () => {
            router.back();
            router.navigate(t.path);
          },
        }))}
      />
    </View>
  );
}

const styles = styled(() => ({
  root: { flex: 1 },
  flex1: { flex: 1 },
  veil: { backgroundColor: colors.scrim },
  content: { position: 'absolute', left: 14, right: 14, gap: 12 },
  title: { marginLeft: 6, marginBottom: 4, fontFamily: fonts.heading, fontSize: 26, color: colors.white },
  card: { minHeight: 96, paddingHorizontal: 18, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', gap: 16 },
  pressed: { opacity: 0.85 },
  iconBox: { width: 56, height: 56, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  iconBoxSoft: { backgroundColor: colors.brandWash },
  iconRadius: { borderRadius: 16 },
  cardTitle: { fontFamily: fonts.heading, fontSize: 21, color: colors.ink },
  cardText: { marginTop: 3, fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
}));
