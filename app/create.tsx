import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { themed, colors, radius, spacing, typography } from '@/theme';
import { ChevronRightIcon } from '@/components/icons/Icons';

/**
 * As duas ações do botão "+", cada uma com a sua foto.
 *
 * O mesmo tratamento dos cards de categoria — banho bordô sobre a imagem e
 * rótulo em branco — para que a folha pareça parte do app, e não um menu.
 */
const OPTIONS = [
  {
    key: 'review',
    title: 'Avaliar lugar',
    description: 'Compartilhe sua experiência num bar ou restaurante',
    image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800',
    href: { pathname: '/review/search', params: { mode: 'review' } },
  },
  {
    key: 'list',
    title: 'Criar lista',
    description: 'Reúna seus lugares favoritos numa lista',
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800',
    href: '/list/new',
  },
] as const;

export default function CreateModal() {
  const close = () => router.back();

  const go = (href: Parameters<typeof router.push>[0]) => {
    router.back();
    setTimeout(() => router.push(href), 180);
  };

  return (
    <Pressable style={styles.backdrop} onPress={close}>
      <SafeAreaView edges={['bottom']} style={styles.sheetWrap}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />

          {OPTIONS.map((option) => (
            <Pressable
              key={option.key}
              onPress={() => go(option.href as Parameters<typeof router.push>[0])}
              style={({ pressed }) => [styles.option, { opacity: pressed ? 0.9 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel={option.title}
            >
              <Image source={{ uri: option.image }} style={styles.optionImage} />
              <View style={styles.optionTint} pointerEvents="none" />
              <LinearGradient
                colors={['transparent', 'rgba(61,10,24,0.88)']}
                locations={[0.3, 1]}
                style={styles.optionOverlay}
                pointerEvents="none"
              />
              <View style={styles.optionBody}>
                <View style={styles.optionText}>
                  <Text style={styles.optionTitle}>{option.title}</Text>
                  <Text style={styles.optionDesc} numberOfLines={2}>
                    {option.description}
                  </Text>
                </View>
                <ChevronRightIcon size={18} color="#FFFFFF" />
              </View>
            </Pressable>
          ))}
        </Pressable>
      </SafeAreaView>
    </Pressable>
  );
}

const styles = themed((colors) => ({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheetWrap: {
    width: '100%',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.md,
  },
  option: {
    height: 116,
    borderRadius: 18,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: colors.surfaceAlt,
  },
  optionImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  optionTint: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(93,18,35,0.46)',
  },
  optionOverlay: {
    ...StyleSheet.absoluteFill,
  },
  optionBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  optionText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  optionTitle: {
    ...typography['body-lg'],
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '400',
    color: '#FFFFFF',
  },
  optionDesc: {
    ...typography['body-md'],
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
  },
}));
