import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeftIcon } from '@/components/icons/Icons';
import { NomaIconButton, layout, spacing, styled, typography } from '@/design-system';
import { LEGAL_UPDATED_AT, type LegalSection } from '@/content/legal';

/**
 * Renderiza um documento legal — política de privacidade ou termos.
 *
 * Os dois têm a mesma forma, então têm a mesma tela. O texto vem de
 * `@/content/legal`, que é a fonte única: a mesma estrutura alimenta a página
 * pública que as lojas exigem, para os dois nunca divergirem.
 */
export function LegalScreen({ title, sections }: { title: string; sections: LegalSection[] }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <NomaIconButton
          icon={(c, s) => <ArrowLeftIcon size={s} color={c} />}
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
        />
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + spacing['4xl'] }]}
      >
        <Text style={styles.updated}>Atualizado em {LEGAL_UPDATED_AT}</Text>

        {sections.map((section) => (
          <View key={section.heading} style={styles.section}>
            <Text style={styles.heading}>{section.heading}</Text>
            {section.body?.map((p) => (
              <Text key={p} style={styles.paragraph}>
                {p}
              </Text>
            ))}
            {section.bullets?.map((b) => (
              <View key={b} style={styles.bullet}>
                <View style={styles.dot} />
                <Text style={styles.bulletText}>{b}</Text>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = styled((t) => ({
  screen: { flex: 1, backgroundColor: t.bg.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing.md,
  },
  title: { ...typography.h3, color: t.text.primary, flex: 1 },
  body: { paddingHorizontal: layout.screenPaddingH },
  updated: { ...typography.caption, color: t.text.muted, marginBottom: spacing.lg },
  section: { marginBottom: spacing.xl, gap: spacing.sm },
  heading: { ...typography.cardTitle, color: t.text.primary },
  paragraph: { ...typography.body, color: t.text.secondary },
  bullet: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: t.text.muted, marginTop: 8 },
  bulletText: { ...typography.body, color: t.text.secondary, flex: 1 },
}));
