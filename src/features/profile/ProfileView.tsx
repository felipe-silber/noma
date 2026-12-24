/**
 * Perfil (próprio e de outra pessoa): faixa bordô com o "o" mordido, foto,
 * nome, @usuário · cidade, bio, nº de avaliações e de seguidores (NUNCA
 * "seguindo"), Editar perfil / Seguir, estatísticas, conquistas, lugares
 * favoritos, listas e últimas avaliações.
 *
 * Topo do próprio perfil: SÓ a engrenagem, sem compartilhar (regra do produto).
 */
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type RefreshControlProps } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlaceImage } from '@/components/RestaurantImage';
import { AchievementArt } from '@/components/achievements/AchievementArt';
import { TIER_LABEL, compareByProgress, resolveAchievement, type AchievementProgress } from '@/data/achievementTiers';
import { listMeta } from '@/features/lists/listMeta';
import type { Achievement, Place, PlaceList, Review, User, UserStats } from '@/types';
import { CategoryIcon } from '@/features/explore/CategoryTile';
import { categoryForCuisine } from '@/features/explore/designCategories';
import { cuisineLabel } from '@/utils/format';
import { colors, fonts, tiers } from '@/theme';
import {
  Avatar,
  AvatarStack,
  CornerMark,
  EmptyState,
  Glass,
  Icon,
  ListCard,
  PrimaryButton,
  RoundButton,
  SecondaryButton,
  SectionHeader,
  SocialLinks,
  formatCount,
  formatDate,
  formatScore,
  tabBarClearance,
} from '@/ui';

const BAND = 190;
const AVATAR = 110;

export interface ProfileViewProps {
  user: User;
  stats: Partial<UserStats>;
  achievements: Achievement[];
  favorites: Place[];
  lists: PlaceList[];
  reviews: Review[];
  isMe: boolean;
  following?: boolean;
  onToggleFollow?: () => void;
  /** Quem a pessoa logada segue e que segue este perfil ("Seguido por"). */
  followedBy?: User[];
  onMore?: () => void;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  /** Exibido com a tab bar por baixo (perfil próprio, Perfil-Amigo). */
  withTabBar?: boolean;
}

export function ProfileView(p: ProfileViewProps) {
  const insets = useSafeAreaInsets();
  const { user, isMe } = p;

  // A cozinha e o rótulo: a cozinha dá o ícone e a cor (as mesmas do Explorar).
  const favoriteCuisine = useMemo(() => {
    const top = p.stats.topCuisines?.[0]?.cuisine;
    if (top) return { type: top as string, label: cuisineLabel(top) };
    const counts = new Map<string, number>();
    for (const r of p.reviews) {
      const c = r.place?.cuisine?.[0];
      if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    return best ? { type: best, label: cuisineLabel(best as never) } : null;
  }, [p.stats.topCuisines, p.reviews]);

  const distribution = useMemo(() => {
    const bins = Array.from({ length: 10 }, (_, i) => ({ rating: (i + 1) / 2, count: 0 }));
    if (p.stats.ratingDistribution?.length) {
      for (const d of p.stats.ratingDistribution) {
        const idx = Math.round(d.rating * 2) - 1;
        if (bins[idx]) bins[idx].count += d.count;
      }
    } else {
      for (const r of p.reviews) {
        const idx = Math.round(r.overallRating * 2) - 1;
        if (bins[idx]) bins[idx].count++;
      }
    }
    return bins;
  }, [p.stats.ratingDistribution, p.reviews]);

  const average =
    p.stats.averageRating ||
    (p.reviews.length ? p.reviews.reduce((s, r) => s + r.overallRating, 0) / p.reviews.length : 0);

  const achievements = useMemo(
    () => p.achievements.map(resolveAchievement).sort(compareByProgress).slice(0, 8),
    [p.achievements],
  );

  const reviewCount = user.reviewCount || p.reviews.length;
  const empty = reviewCount === 0;
  const openFollowers = () => router.push({ pathname: '/followers', params: { userId: user.id, name: user.name } });

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={p.refreshControl}
        contentContainerStyle={{ paddingBottom: p.withTabBar ? tabBarClearance(insets.bottom) : insets.bottom + 40 }}
      >
        {/* Faixa bordô */}
        <View style={[styles.band, { height: BAND + insets.top * 0.4 }]}>
          <CornerMark size={320} right={-110} top={-110} color={colors.brandLight} />
        </View>

        <View style={[styles.head, { marginTop: -(AVATAR * 0.6) }]}>
          <Pressable
            onPress={isMe ? () => router.push('/edit-profile') : undefined}
            disabled={!isMe}
            accessibilityRole={isMe ? 'button' : 'image'}
            accessibilityLabel={isMe ? 'Editar foto de perfil' : `Foto de ${user.name}`}
          >
            <Avatar uri={user.avatar} name={user.name} size={AVATAR} ring={5} />
          </Pressable>
          <Text style={styles.name} accessibilityRole="header">
            {user.name}
          </Text>
          <Text style={styles.handle}>
            @{user.username}
            {user.city ? ` · ${user.city}` : ''}
          </Text>
          {user.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}
          <SocialLinks instagram={user.instagram} tiktok={user.tiktok} />
        </View>

        <View style={styles.pad}>
          {/* Avaliações e seguidores — nunca "seguindo". */}
          <Glass variant="light" radius={24} style={styles.counts}>
            <View style={styles.count}>
              <Text style={styles.countValue}>{formatCount(reviewCount)}</Text>
              <Text style={styles.countLabel}>{reviewCount === 1 ? 'avaliação' : 'avaliações'}</Text>
            </View>
            <View style={styles.countDivider} />
            <Pressable onPress={openFollowers} style={styles.count} accessibilityRole="button" accessibilityLabel={`${user.followers} seguidores`}>
              <Text style={styles.countValue}>{formatCount(user.followers)}</Text>
              <Text style={styles.countLabel}>seguidores ›</Text>
            </Pressable>
          </Glass>

          {isMe ? (
            empty ? null : (
              <PrimaryButton label="Editar perfil" icon="edit" height={46} onPress={() => router.push('/edit-profile')} />
            )
          ) : p.following ? (
            <SecondaryButton label="Seguindo" icon="check" height={46} onPress={p.onToggleFollow} />
          ) : (
            <PrimaryButton label="Seguir" height={46} onPress={p.onToggleFollow} />
          )}

          {!isMe && p.followedBy && p.followedBy.length > 0 ? (
            <View style={styles.followedBy}>
              <AvatarStack
                people={p.followedBy.map((f) => ({ id: f.id, avatarUrl: f.avatar, name: f.name }))}
                size={24}
                max={2}
                total={2}
              />
              <Text style={styles.followedText}>
                Seguido por <Text style={styles.bold}>{p.followedBy[0].name.split(' ')[0]}</Text>
                {p.followedBy.length > 1 ? ` e mais ${p.followedBy.length - 1}` : ''}
              </Text>
            </View>
          ) : null}
        </View>

        {empty ? (
          <EmptyState
            icon="star"
            title={isMe ? 'Sua primeira mordida' : 'Nenhuma avaliação ainda'}
            text={
              isMe
                ? 'Avalie o primeiro lugar e desbloqueie a conquista Primeira mordida. Suas estatísticas aparecem aqui.'
                : `Quando @${user.username} avaliar um lugar, aparece aqui.`
            }
            action={isMe ? { label: 'Avaliar um lugar', onPress: () => router.push('/review/search') } : undefined}
            secondary={
              isMe ? { label: 'Encontrar amigos', onPress: () => router.push({ pathname: '/search', params: { tab: 'people' } }) } : undefined
            }
            style={styles.empty}
          />
        ) : (
          <View style={styles.sections}>
            {/* Estatísticas */}
            <View style={[styles.pad, styles.statGroup]}>
              <SectionHeader title="Estatísticas" action={null} />
              {p.stats.mostVisitedPlace ? (
                <Pressable
                  onPress={() => router.push({ pathname: '/place/[id]', params: { id: p.stats.mostVisitedPlace!.id } })}
                  accessibilityRole="button"
                >
                  <Glass variant="light" radius={22} style={styles.statCard}>
                    <PlaceImage place={p.stats.mostVisitedPlace} borderRadius={14} style={styles.statThumb} />
                    <View style={styles.flex1}>
                      <Text style={styles.statLabel}>Lugar mais visitado</Text>
                      <Text style={styles.statTitle} numberOfLines={1}>
                        {p.stats.mostVisitedPlace.name}
                      </Text>
                      <Text style={styles.statSub}>
                        {p.stats.mostVisitedPlaceVisits ?? 1} {(p.stats.mostVisitedPlaceVisits ?? 1) === 1 ? 'visita' : 'visitas'}
                      </Text>
                    </View>
                    <Icon name="chevronRight" size={18} color={colors.inkMuted} />
                  </Glass>
                </Pressable>
              ) : null}

              <Glass variant="light" radius={22} style={styles.distCard}>
                <View style={styles.distHead}>
                  <Text style={styles.statLabel}>Distribuição das notas</Text>
                  <Text style={styles.avg}>
                    média <Text style={styles.avgValue}>{formatScore(average)}</Text>
                  </Text>
                </View>
                <Histogram bins={distribution} />
                <View style={styles.axis}>
                  <Text style={styles.axisText}>0,5</Text>
                  <Text style={styles.axisText}>2,5</Text>
                  <Text style={styles.axisText}>5</Text>
                </View>
              </Glass>

              {favoriteCuisine ? (
                <Glass variant="light" radius={22} style={styles.statCard}>
                  <CategoryIcon category={categoryForCuisine(favoriteCuisine.type)} size={52} iconSize={24} />
                  <View style={styles.flex1}>
                    <Text style={styles.statLabel}>Cozinha favorita</Text>
                    <Text style={styles.cuisine}>{favoriteCuisine.label}</Text>
                  </View>
                </Glass>
              ) : null}
            </View>

            {/* Lugares favoritos */}
            {p.favorites.length > 0 || isMe ? (
              <View style={styles.section}>
                <SectionHeader
                  title="Lugares favoritos"
                  // Favoritos só se mudam aqui: em "Editar" (até 4 lugares), não na página do lugar.
                  action={isMe ? 'Editar ›' : undefined}
                  style={styles.pad}
                  onAction={() => router.push(isMe ? '/favorites' : { pathname: '/favorites', params: { userId: user.id } })}
                />
                {p.favorites.length === 0 ? (
                  <Text style={[styles.favEmpty, styles.pad]}>
                    Escolha até 4 lugares para mostrar no seu perfil. Toque em “Editar” para adicionar.
                  </Text>
                ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                  {p.favorites.map((pl) => (
                    <Pressable
                      key={pl.id}
                      onPress={() => router.push({ pathname: '/place/[id]', params: { id: pl.id } })}
                      style={styles.fav}
                      accessibilityRole="button"
                      accessibilityLabel={pl.name}
                    >
                      <PlaceImage place={pl} borderRadius={20} style={styles.favPhoto} />
                      <Text style={styles.favName} numberOfLines={1}>
                        {pl.name}
                      </Text>
                      <Text style={styles.favSub} numberOfLines={1}>
                        {pl.neighborhood}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
                )}
              </View>
            ) : null}

            {/* Conquistas */}
            {achievements.length > 0 ? (
              <View style={styles.section}>
                <SectionHeader
                  title="Conquistas"
                  style={styles.pad}
                  onAction={() =>
                    router.push(isMe ? '/achievements' : { pathname: '/achievements', params: { userId: user.id } })
                  }
                />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                  {achievements.map((a) => (
                    <AchievementMini key={a.achievement.id} item={a} />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {/* Listas */}
            {p.lists.length > 0 ? (
              <View style={styles.section}>
                <SectionHeader
                  title="Listas"
                  style={styles.pad}
                  onAction={isMe ? () => router.navigate({ pathname: '/(tabs)/saved', params: { tab: 'lists' } }) : undefined}
                />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                  {p.lists.map((l) => (
                    <ListCard
                      key={l.id}
                      width={220}
                      title={l.title}
                      meta={listMeta(l, { author: false })}
                      cover={l.coverImage}
                      onPress={() => router.push({ pathname: '/collection/[id]', params: { id: l.id } })}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {/* Últimas avaliações */}
            {p.reviews.length > 0 ? (
              <View style={[styles.pad, styles.sectionTight]}>
                <SectionHeader
                  title="Últimas avaliações"
                  onAction={() => router.push({ pathname: '/user/[id]/reviews', params: { id: user.id } })}
                />
                {p.reviews.slice(0, 3).map((r, i, arr) => (
                  <Pressable
                    key={r.id}
                    onPress={() => router.push({ pathname: '/review/[id]', params: { id: r.id } })}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.rv, i < arr.length - 1 && styles.divider, pressed && styles.pressed]}
                  >
                    {r.place ? (
                      <PlaceImage place={r.place} borderRadius={16} style={styles.rvThumb} />
                    ) : (
                      <View style={[styles.rvThumb, styles.rvThumbEmpty]} />
                    )}
                    <View style={styles.flex1}>
                      <View style={styles.rvTop}>
                        <Text style={styles.rvName} numberOfLines={1}>
                          {r.place?.name ?? 'Lugar'}
                        </Text>
                        <Text style={styles.rvScore}>{formatScore(r.overallRating)}</Text>
                      </View>
                      <Text style={styles.rvDate}>{formatDate(r.visitDate || r.createdAt)}</Text>
                      {r.reviewText ? (
                        <Text style={styles.rvText} numberOfLines={2}>
                          {r.reviewText}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>

      {/* Topo */}
      <View style={[styles.top, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
        {isMe ? (
          <View />
        ) : (
          <RoundButton icon="back" variant="clear" accessibilityLabel="Voltar" onPress={() => router.back()} />
        )}
        {isMe ? (
          <RoundButton icon="gear" variant="clear" accessibilityLabel="Configurações" onPress={() => router.push('/settings')} />
        ) : p.onMore ? (
          <RoundButton icon="dots" variant="clear" accessibilityLabel="Mais opções" onPress={p.onMore} />
        ) : (
          <View />
        )}
      </View>
    </View>
  );
}

function Histogram({ bins }: { bins: { rating: number; count: number }[] }) {
  const max = Math.max(1, ...bins.map((b) => b.count));
  // Do claro ao escuro: a nota mais alta pesa mais na cor.
  const tone = (i: number) => (i >= 8 ? colors.brandDark : i >= 6 ? colors.brand : i >= 4 ? colors.brandLight : colors.line);
  return (
    <View style={styles.hist} accessibilityLabel="Distribuição das notas" accessible>
      {bins.map((b, i) => (
        <View key={b.rating} style={styles.histCol}>
          <View
            style={[
              styles.histBar,
              b.count === 0
                ? styles.histEmpty
                : { height: Math.max(8, (b.count / max) * 90), backgroundColor: tone(i), opacity: 0.55 + (i / 9) * 0.45 },
            ]}
          />
        </View>
      ))}
    </View>
  );
}

function AchievementMini({ item }: { item: AchievementProgress }) {
  const { achievement, tier, earned, single } = item;
  const ring = tier ? tiers[tier] : earned ? colors.gold : colors.line;
  const label = tier ? TIER_LABEL[tier] : single && earned ? 'Conquistada' : 'Bloqueada';
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/achievements', params: { focus: achievement.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${achievement.title}: ${label}`}
      style={[styles.ach, { borderColor: ring }]}
    >
      <View style={styles.achArt}>
        <AchievementArt id={achievement.id} variant="square" />
        {!earned ? <View style={styles.achVeil} /> : null}
      </View>
      <View style={styles.achBody}>
        <Text style={styles.achTitle} numberOfLines={1}>
          {achievement.title}
        </Text>
        <Text style={[styles.achTier, { color: tier ? ring : colors.inkMuted }]}>{label.toUpperCase()}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex1: { flex: 1 },
  pad: { paddingHorizontal: 20, gap: 16 },
  pressed: { opacity: 0.75 },
  band: { backgroundColor: colors.brand, overflow: 'hidden' },
  head: { alignItems: 'center', paddingHorizontal: 24, gap: 6, marginBottom: 20 },
  name: { marginTop: 8, fontFamily: fonts.heading, fontSize: 26, lineHeight: 31, color: colors.ink, textAlign: 'center' },
  handle: { fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted },
  bio: { marginTop: 10, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkSoft, textAlign: 'center' },
  counts: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  count: { flex: 1, alignItems: 'center', gap: 2 },
  countValue: { fontFamily: fonts.heading, fontSize: 24, color: colors.brand },
  countLabel: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
  countDivider: { width: 1, alignSelf: 'stretch', backgroundColor: colors.divider },
  followedBy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  followedText: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft },
  bold: { fontFamily: fonts.bodySemi, color: colors.ink },
  empty: { marginTop: 40 },
  sections: { gap: 32, marginTop: 32 },
  statGroup: { gap: 12 },
  section: { gap: 14 },
  sectionTight: { gap: 4 },
  row: { paddingHorizontal: 20, gap: 12 },
  statCard: { padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 },
  statThumb: { width: 60, height: 60 },
  statLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.88,
    textTransform: 'uppercase',
    color: colors.inkMuted,
  },
  statTitle: { marginTop: 3, fontFamily: fonts.heading, fontSize: 17, color: colors.ink },
  statSub: { marginTop: 2, fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  distCard: { padding: 18, gap: 12 },
  distHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  avg: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft },
  avgValue: { fontFamily: fonts.heading, fontSize: 17, color: colors.brand },
  hist: { height: 96, flexDirection: 'row', alignItems: 'flex-end', gap: 5 },
  histCol: { flex: 1, justifyContent: 'flex-end' },
  histBar: { borderRadius: 4 },
  histEmpty: { height: 4, backgroundColor: colors.lineSoft },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  axisText: { fontFamily: fonts.body, fontSize: 11, color: colors.inkMuted },
  cuisine: { marginTop: 3, fontFamily: fonts.heading, fontSize: 20, color: colors.ink },
  fav: { width: 140, gap: 4 },
  favPhoto: { width: 140, height: 170, marginBottom: 6 },
  favEmpty: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkMuted },
  favName: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  favSub: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  rv: { flexDirection: 'row', gap: 14, paddingVertical: 14 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  rvThumb: { width: 64, height: 64 },
  rvThumbEmpty: { borderRadius: 16, backgroundColor: colors.photo },
  rvTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  rvName: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  rvScore: { fontFamily: fonts.heading, fontSize: 16, color: colors.brand },
  rvDate: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  rvText: { marginTop: 3, fontFamily: fonts.headingMedium, fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  top: { position: 'absolute', left: 16, right: 16, top: 0, flexDirection: 'row', justifyContent: 'space-between' },
  ach: { width: 130, borderRadius: 20, borderWidth: 2, overflow: 'hidden', backgroundColor: colors.white },
  achArt: { height: 100, overflow: 'hidden' },
  achVeil: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.cream, opacity: 0.5 },
  achBody: { padding: 12, gap: 2 },
  achTitle: { fontFamily: fonts.heading, fontSize: 15, color: colors.ink },
  achTier: { fontFamily: fonts.bodySemi, fontSize: 10, letterSpacing: 0.8 },
});
