import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeftIcon,
  BookmarkIcon,
  ListIcon,
  MapPinIcon,
  NavigationIcon,
  SearchIcon,
  UsersIcon,
} from '@/components/icons/Icons';
import {
  GlassSurface,
  NomaBottomSheet,
  NomaButton,
  NomaCategoryCard,
  NomaDialog,
  NomaEmptyState,
  NomaFilterChip,
  NomaFriendActivityCard,
  NomaHighlightCard,
  NomaIconButton,
  NomaMapCluster,
  NomaMapPin,
  NomaRankingRow,
  NomaRatingBadge,
  NomaSearchBar,
  NomaSearchTrigger,
  NomaSegmentedControl,
  NomaSelectedVenueSheet,
  NomaSkeletonCard,
  NomaSkeletonRow,
  NomaTabs,
  NomaToast,
  NomaTrendingListCard,
  NomaVenueHero,
  NomaVenueListCard,
  layout,
  radius,
  spacing,
  styled,
  theme,
  typography,
  type NomaBottomSheetRef,
} from '@/design-system';
import { places } from '@/data/places';
import { reviews } from '@/data/reviews';
import { friends } from '@/data/users';
import { useTheme } from '@/store/ThemeContext';
import { router } from 'expo-router';

/**
 * Catálogo de componentes — item do §14 ("Storybook/catálogo de
 * componentes").
 *
 * Mostra cada peça do §7 em cada estado, nos dois temas. Serve a dois fins:
 * aprovar a linguagem visual antes de aplicá-la às telas, e depois funcionar
 * como a referência de "como esta peça deveria parecer" quando uma tela
 * divergir.
 *
 * Rota de desenvolvimento. Não é alcançável pela navegação do app — abra por
 * deep link: `noma:///_design`.
 */

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <View style={s.section}>
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>{title}</Text>
        {!!note && <Text style={s.sectionNote}>{note}</Text>}
      </View>
      {children}
    </View>
  );
}

function Row({ children, wrap = true }: { children: React.ReactNode; wrap?: boolean }) {
  return (
    <View style={[s.row, wrap && { flexWrap: 'wrap' }]}>{children}</View>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <Text style={s.label}>{children}</Text>;
}

export default function DesignCatalogue() {
  const { scheme, toggleScheme } = useTheme();
  const t = theme;

  const place = places[0];
  const place2 = places[1] ?? places[0];
  const review = useMemo(
    () => ({
      ...reviews[0],
      user: friends[0],
      place: places[0],
    }),
    [],
  );

  const [query, setQuery] = useState('');
  const [view, setView] = useState<'list' | 'map'>('list');
  const [tab, setTab] = useState<'about' | 'reviews' | 'photos'>('about');
  const [chips, setChips] = useState<Record<string, boolean>>({ friends: true });
  const [dialog, setDialog] = useState(false);
  const [toast, setToast] = useState(false);
  const sheetRef = useRef<NomaBottomSheetRef>(null);

  const toggleChip = (k: string) => setChips((p) => ({ ...p, [k]: !p[k] }));

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <View style={s.topBar}>
        <NomaIconButton
          icon={(c, sz) => <ArrowLeftIcon size={sz} color={c} />}
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
        />
        <Text style={s.topTitle}>Catálogo</Text>
        <NomaButton
          label={scheme === 'dark' ? 'Claro' : 'Escuro'}
          variant="secondary"
          size="compact"
          onPress={toggleScheme}
        />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Fundamentos ─────────────────────────────────────────────── */}

        <Section title="Cor" note="Tokens semânticos do tema ativo. Todos validados em WCAG AA.">
          <View style={s.swatches}>
            {([
              ['bg.canvas', t.bg.canvas],
              ['bg.surface', t.bg.surface],
              ['bg.surfaceAlt', t.bg.surfaceAlt],
              ['accent.fill', t.accent.fill],
              ['accent.ink', t.accent.ink],
              ['accent.subtle', t.accent.subtle],
              ['text.primary', t.text.primary],
              ['text.secondary', t.text.secondary],
              ['text.muted', t.text.muted],
              ['border.subtle', t.border.subtle],
              ['border.strong', t.border.strong],
              ['rating.fill', t.rating.fill],
              ['status.success', t.status.success],
              ['status.warning', t.status.warning],
              ['status.error', t.status.error],
              ['status.info', t.status.info],
            ] as const).map(([name, value]) => (
              <View key={name} style={s.swatch}>
                <View style={[s.swatchChip, { backgroundColor: value }]} />
                <Text style={s.swatchName}>{name}</Text>
                <Text style={s.swatchHex}>{value.toUpperCase()}</Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Tipografia" note="Fraunces 600 para títulos, Inter para UI (§3).">
          <View style={s.typeList}>
            {([
              ['display', typography.display, '36/42'],
              ['h1', typography.h1, '30/36'],
              ['h2', typography.h2, '24/30'],
              ['h3', typography.h3, '20/26'],
              ['cardTitle', typography.cardTitle, '18/24'],
              ['bodyLg', typography.bodyLg, '16/24'],
              ['body', typography.body, '14/21'],
              ['bodyMedium', typography.bodyMedium, '14/21'],
              ['caption', typography.caption, '12/17'],
              ['micro', typography.micro, '11/15'],
              ['button', typography.button, '15/20'],
              ['tab', typography.tab, '12/16'],
            ] as const).map(([name, style, size]) => (
              <View key={name} style={s.typeRow}>
                <Text style={[style, { color: t.text.primary }]} numberOfLines={1}>
                  Bistrô Barletta
                </Text>
                <Text style={s.typeMeta}>
                  {name} · {size}
                </Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Espaço e raios" note="Grid de 4pt (§5).">
          <Label>spacing</Label>
          <Row>
            {([4, 8, 12, 16, 20, 24, 32, 40, 48, 64] as const).map((v) => (
              <View key={v} style={s.metric}>
                <View style={[s.metricBar, { width: v }]} />
                <Text style={s.metricLabel}>{v}</Text>
              </View>
            ))}
          </Row>
          <Label>radius</Label>
          <Row>
            {(['xs', 'sm', 'md', 'lg', 'xl', 'sheet'] as const).map((k) => (
              <View key={k} style={s.metric}>
                <View style={[s.radiusBox, { borderRadius: radius[k] }]} />
                <Text style={s.metricLabel}>
                  {k} · {radius[k]}
                </Text>
              </View>
            ))}
          </Row>
        </Section>

        {/* ── Primitivos ──────────────────────────────────────────────── */}

        <Section title="NomaButton" note="48–52pt, Inter 600. Quatro variantes × quatro estados.">
          <Label>default</Label>
          <Row>
            <NomaButton label="Primary" onPress={() => {}} />
            <NomaButton label="Secondary" variant="secondary" onPress={() => {}} />
            <NomaButton label="Tertiary" variant="tertiary" onPress={() => {}} />
            <NomaButton label="Destructive" variant="destructive" onPress={() => {}} />
          </Row>
          <Label>loading · disabled · com ícone · compact</Label>
          <Row>
            <NomaButton label="Salvando" loading onPress={() => {}} />
            <NomaButton label="Indisponível" disabled onPress={() => {}} />
            <NomaButton
              label="Salvar"
              variant="secondary"
              icon={(c, sz) => <BookmarkIcon size={sz} color={c} />}
              onPress={() => {}}
            />
            <NomaButton label="Compacto" size="compact" onPress={() => {}} />
          </Row>
          <Label>fullWidth</Label>
          <NomaButton label="Publicar avaliação" fullWidth onPress={() => {}} />
        </Section>

        <Section title="NomaIconButton" note="filled, glass e quiet. Alvo de 48pt via hitSlop.">
          <Row>
            {(['filled', 'quiet'] as const).map((v) => (
              <View key={v} style={s.stack}>
                <NomaIconButton
                  variant={v}
                  icon={(c, sz) => <BookmarkIcon size={sz} color={c} />}
                  accessibilityLabel={v}
                />
                <Text style={s.caption}>{v}</Text>
              </View>
            ))}
            <View style={s.stack}>
              <NomaIconButton
                variant="quiet"
                active
                icon={(c, sz) => <BookmarkIcon size={sz} color={c} fill={c} />}
                accessibilityLabel="ativo"
              />
              <Text style={s.caption}>active</Text>
            </View>
            {(['sm', 'md', 'lg'] as const).map((sz) => (
              <View key={sz} style={s.stack}>
                <NomaIconButton
                  variant="filled"
                  size={sz}
                  icon={(c, i) => <NavigationIcon size={i} color={c} />}
                  accessibilityLabel={sz}
                />
                <Text style={s.caption}>{sz}</Text>
              </View>
            ))}
          </Row>
          <Label>glass — sobre fotografia</Label>
          <View style={s.glassDemo}>
            <NomaHighlightCard place={place} variant="full" />
            <View style={s.glassOverlay}>
              <NomaIconButton
                variant="glass"
                icon={(c, sz) => <ArrowLeftIcon size={sz} color={c} />}
                accessibilityLabel="Voltar"
              />
              <NomaIconButton
                variant="glass"
                icon={(c, sz) => <BookmarkIcon size={sz} color={c} />}
                accessibilityLabel="Salvar"
              />
            </View>
          </View>
        </Section>

        <Section title="NomaSearchBar" note="Apenas lupa — sem microfone (§7, §14).">
          <NomaSearchBar
            value={query}
            onChangeText={setQuery}
            onClear={() => setQuery('')}
            placeholder="Buscar culinária, prato ou lugar"
          />
          <Label>trigger (abre a tela de busca)</Label>
          <NomaSearchTrigger onPress={() => {}} label="Buscar restaurantes, bares, listas" />
          <Label>glass — sobre o mapa</Label>
          <View style={s.mapDemo}>
            <NomaSearchTrigger glass onPress={() => {}} label="Vinho natural & charcutaria" />
          </View>
        </Section>

        <Section
          title="NomaSegmentedControl"
          note="O mesmo toggle Lista/Mapa em Explorar e em resultados por categoria (§8)."
        >
          <NomaSegmentedControl
            segments={[
              { value: 'list', label: 'Lista', icon: (c, sz) => <ListIcon size={sz} color={c} /> },
              { value: 'map', label: 'Mapa', icon: (c, sz) => <MapPinIcon size={sz} color={c} /> },
            ]}
            value={view}
            onChange={setView}
          />
          <Label>sem largura total</Label>
          <NomaSegmentedControl
            segments={[
              { value: 'list', label: 'Amigos' },
              { value: 'map', label: 'Comunidade' },
            ]}
            value={view}
            onChange={setView}
            fullWidth={false}
          />
        </Section>

        <Section title="NomaFilterChip" note="Selecionado é bordô E ganha check (§11).">
          <Row>
            <NomaFilterChip
              label="Amigos foram"
              count={32}
              selected={chips.friends}
              onPress={() => toggleChip('friends')}
              icon={(c, sz) => <UsersIcon size={sz} color={c} />}
            />
            <NomaFilterChip
              label="Abertos agora"
              selected={chips.open}
              onPress={() => toggleChip('open')}
            />
            <NomaFilterChip label="Japonesa" selected={chips.jp} onPress={() => toggleChip('jp')} />
            <NomaFilterChip label="Indisponível" disabled />
          </Row>
        </Section>

        <Section
          title="NomaRatingBadge"
          note="As três variantes diferem em ícone, rótulo e forma — não só em cor (§8, §11)."
        >
          <View style={s.ratingGrid}>
            <View style={s.ratingCell}>
              <NomaRatingBadge kind="individual" value={4.8} size="lg" />
              <Text style={s.caption}>individual{'\n'}a nota de UMA pessoa, num post</Text>
            </View>
            <View style={s.ratingCell}>
              <NomaRatingBadge kind="community" value={4.6} count={128} size="lg" />
              <Text style={s.caption}>community{'\n'}média do lugar, só em descoberta</Text>
            </View>
            <View style={s.ratingCell}>
              <NomaRatingBadge kind="friends" value={4.9} count={3} size="lg" />
              <Text style={s.caption}>friends{'\n'}resumo de quem você segue</Text>
            </View>
          </View>
          <Label>sobre fotografia</Label>
          <View style={s.mapDemo}>
            <Row>
              <NomaRatingBadge kind="individual" value={4.8} onPhoto />
              <NomaRatingBadge kind="community" value={4.6} count={128} onPhoto />
              <NomaRatingBadge kind="friends" value={4.9} count={3} onPhoto />
            </Row>
          </View>
        </Section>

        {/* ── Superfícies ─────────────────────────────────────────────── */}

        <Section title="GlassSurface" note="A receita única de vidro: desfoque, cor, aresta.">
          <View style={s.mapDemo}>
            <GlassSurface radius={radius.lg} contentStyle={s.glassCard}>
              <Text style={[typography.bodyMedium, { color: t.text.primary }]}>
                Chrome de vidro
              </Text>
              <Text style={[typography.caption, { color: t.text.secondary }]}>
                Conteúdo opaco embaixo, chrome translúcido em cima.
              </Text>
            </GlassSurface>
          </View>
        </Section>

        <Section title="NomaTabs" note="Sobre / Avaliações / Fotos (§9). Sublinhado, não pílula.">
          <NomaTabs
            tabs={[
              { value: 'about', label: 'Sobre' },
              { value: 'reviews', label: 'Avaliações', count: 128 },
              { value: 'photos', label: 'Fotos', count: 24 },
            ]}
            value={tab}
            onChange={setTab}
          />
        </Section>

        <Section title="NomaBottomSheet" note="Medium 58%, expandido 90%, CTA fixo (§8).">
          <NomaButton label="Abrir filtros" onPress={() => sheetRef.current?.present()} />
        </Section>

        <Section title="NomaDialog · NomaToast" note="Diálogo com parcimônia (§7).">
          <Row>
            <NomaButton label="Abrir diálogo" variant="secondary" onPress={() => setDialog(true)} />
            <NomaButton
              label={toast ? 'Esconder toast' : 'Mostrar toast'}
              variant="secondary"
              onPress={() => setToast((v) => !v)}
            />
          </Row>
        </Section>

        {/* ── Cards ───────────────────────────────────────────────────── */}

        <Section
          title="NomaCategoryCard"
          note="Apenas foto e título — sem ícone, sem contador (§6)."
        >
          <View style={s.grid2}>
            <NomaCategoryCard title="Japonesa & Sushi" image={place.coverImage} style={s.gridItem} />
            <NomaCategoryCard title="Wine Bar & Enoteca" image={place2.coverImage} style={s.gridItem} />
          </View>
        </Section>

        <Section title="NomaVenueListCard" note="Imagem de 112pt, dados à direita (§5).">
          <View style={s.stackGap}>
            <NomaVenueListCard place={place} distanceKm={1.2} onPress={() => {}} onToggleSave={() => {}} />
            <NomaVenueListCard
              place={place2}
              distanceKm={0.85}
              saved
              onPress={() => {}}
              onToggleSave={() => {}}
            />
            <NomaVenueListCard place={place} position={1} distanceKm={3.4} onPress={() => {}} />
          </View>
        </Section>

        <Section title="NomaHighlightCard" note="Fotografia protagoniza; véu só no rodapé (§10).">
          <NomaHighlightCard place={place} variant="full" eyebrow="Destaque da semana" />
        </Section>

        <Section title="NomaTrendingListCard" note="Foto, título, criador, lugares, salvos (§7).">
          <View style={s.stackGap}>
            <NomaTrendingListCard
              title="Mesas intimistas para dois"
              authorName="Helena Rostand"
              coverImage={place.coverImage}
              placeCount={8}
              savedCount={1243}
              onPress={() => {}}
              onToggleSave={() => {}}
            />
            <NomaTrendingListCard
              title="Os melhores tartares da cidade"
              authorName="Thiago Mendes"
              coverImage={place2.coverImage}
              placeCount={6}
              savedCount={850}
              saved
              onPress={() => {}}
              onToggleSave={() => {}}
            />
          </View>
        </Section>

        <Section
          title="NomaFriendActivityCard"
          note="Nota individual, sem comentários (§7, §9, §14). Curtir e salvar vivem na página da avaliação."
        >
          <View style={s.stackGap}>
            <NomaFriendActivityCard review={review} onPress={() => {}} />
            <NomaFriendActivityCard
              review={{ ...review, reviewText: '', photos: [] }}
              onPress={() => {}}
            />
          </View>
          <Text style={s.caption}>
            O segundo card não tem texto nem foto — não deixa buraco (§5), e
            continua inteiro tocável.
          </Text>
        </Section>

        <Section
          title="NomaRankingRow"
          note="Ordenado por visitantes distintos, não por nota (§9). Pódio em 1–3. A nota é opcional e nasce desligada: ao lado de uma ordem que não é dela, confunde."
        >
          <View>
            {places.slice(0, 5).map((p, i) => (
              <NomaRankingRow
                key={p.id}
                place={p}
                position={i + 1}
                visitorCount={[42, 38, 31, 24, 19][i]}
                scope="community"
                onPress={() => {}}
              />
            ))}
          </View>
        </Section>

        <Section title="NomaVenueHero" note="Nota da comunidade e amigos, separados (§7).">
          <NomaVenueHero place={place} distanceKm={1.2} friends={friends.slice(0, 6)} height={300} />
        </Section>

        <Section
          title="NomaSelectedVenueSheet"
          note="Somente 'Ver detalhes' — sem Ligar, Rotas ou Compartilhar (§9)."
        >
          <View style={s.mapDemo}>
            <NomaSelectedVenueSheet place={place} distanceKm={1.2} onPressDetails={() => {}} />
          </View>
        </Section>

        <Section title="NomaMapPin" note="Selecionado cresce, ganha halo e elevação (§8).">
          <View style={[s.mapDemo, s.pinRow]}>
            <View style={s.stack}>
              <NomaMapPin category="restaurant" />
              <Text style={s.captionOnMap}>default</Text>
            </View>
            <View style={s.stack}>
              <NomaMapPin category="wine_bar" selected />
              <Text style={s.captionOnMap}>selected</Text>
            </View>
            <View style={s.stack}>
              <NomaMapCluster count={12} />
              <Text style={s.captionOnMap}>cluster</Text>
            </View>
            <View style={s.stack}>
              <NomaMapCluster count={148} />
              <Text style={s.captionOnMap}>cluster grande</Text>
            </View>
          </View>
        </Section>

        {/* ── Estados ─────────────────────────────────────────────────── */}

        <Section title="NomaSkeleton" note="Mesmo layout do conteúdo final (§7).">
          <View style={s.stackGap}>
            <NomaSkeletonRow />
            <NomaSkeletonCard />
          </View>
        </Section>

        <Section title="NomaEmptyState" note="Texto direto + ação clara (§7).">
          <NomaEmptyState
            icon={(c, sz) => <BookmarkIcon size={sz} color={c} />}
            title="Nada salvo ainda"
            text="Toque no marcador de um lugar para guardá-lo aqui."
            actionLabel="Explorar lugares"
            onAction={() => {}}
          />
          <Label>compact — dentro de uma seção</Label>
          <NomaEmptyState
            compact
            icon={(c, sz) => <SearchIcon size={sz} color={c} />}
            title="Nenhum resultado"
            text="Tente limpar os filtros."
          />
        </Section>

        <View style={{ height: spacing['6xl'] }} />
      </ScrollView>

      <NomaBottomSheet ref={sheetRef} title="Filtros" footer={<NomaButton label="Aplicar" fullWidth onPress={() => sheetRef.current?.dismiss()} />}>
        <View style={s.stackGap}>
          <Label>Culinária</Label>
          <Row>
            <NomaFilterChip label="Japonesa" selected onPress={() => {}} />
            <NomaFilterChip label="Italiana" onPress={() => {}} />
            <NomaFilterChip label="Francesa" onPress={() => {}} />
            <NomaFilterChip label="Brasileira" onPress={() => {}} />
          </Row>
          <Label>Social</Label>
          <Row>
            <NomaFilterChip
              label="Avaliado por amigos"
              selected
              onPress={() => {}}
              icon={(c, sz) => <UsersIcon size={sz} color={c} />}
            />
          </Row>
        </View>
      </NomaBottomSheet>

      <NomaDialog
        visible={dialog}
        title="Apagar esta lista?"
        message="Os lugares continuam salvos, mas a lista some para quem a seguia."
        confirmLabel="Apagar"
        destructive
        onConfirm={() => setDialog(false)}
        onCancel={() => setDialog(false)}
      />

      <NomaToast visible={toast} kind="success" message="Lugar salvo em Quero ir" />
    </SafeAreaView>
  );
}

const s = styled((t) => ({
  screen: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: t.border.subtle,
  },
  topTitle: {
    ...typography.h3,
    color: t.text.primary,
    flex: 1,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.xl,
  },
  section: {
    gap: spacing.md,
    paddingBottom: spacing['4xl'],
  },
  sectionHead: {
    gap: 2,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: t.border.subtle,
  },
  sectionTitle: {
    ...typography.h2,
    color: t.text.primary,
  },
  sectionNote: {
    ...typography.caption,
    color: t.text.secondary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stack: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  stackGap: {
    gap: spacing.md,
  },
  label: {
    ...typography.micro,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: t.text.muted,
    marginTop: spacing.sm,
  },
  caption: {
    ...typography.caption,
    color: t.text.secondary,
    textAlign: 'center',
  },
  captionOnMap: {
    ...typography.micro,
    color: t.text.secondary,
  },

  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  swatch: {
    width: 96,
    gap: 3,
  },
  swatchChip: {
    height: 44,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  swatchName: {
    ...typography.micro,
    color: t.text.primary,
  },
  swatchHex: {
    ...typography.micro,
    fontSize: 10,
    color: t.text.muted,
    fontVariant: ['tabular-nums'],
  },

  typeList: {
    gap: spacing.md,
  },
  typeRow: {
    gap: 1,
  },
  typeMeta: {
    ...typography.micro,
    color: t.text.muted,
  },

  metric: {
    alignItems: 'center',
    gap: 4,
    minWidth: 68,
  },
  metricBar: {
    height: 16,
    borderRadius: 2,
    backgroundColor: t.accent.fill,
  },
  metricLabel: {
    ...typography.micro,
    color: t.text.muted,
    fontVariant: ['tabular-nums'],
  },
  radiusBox: {
    width: 52,
    height: 52,
    backgroundColor: t.accent.subtle,
    borderWidth: 1,
    borderColor: t.accent.ink,
  },

  grid2: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  gridItem: {
    flex: 1,
  },

  ratingGrid: {
    gap: spacing.lg,
  },
  ratingCell: {
    alignItems: 'flex-start',
    gap: spacing.xs,
  },

  // Fundo que simula fotografia/mapa, para julgar vidro e texto sobre imagem.
  mapDemo: {
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: t.accent.strong,
    gap: spacing.md,
  },
  glassCard: {
    padding: spacing.lg,
    gap: 2,
  },
  glassDemo: {
    position: 'relative',
  },
  glassOverlay: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
}));
