import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar } from './Avatar';
import { CompactReviewCard } from './CompactReviewCard';
import { RatingHistogram } from './RatingHistogram';
import { AchievementTile } from './achievements/AchievementCard';
import { PlaceImage } from './RestaurantImage';
import {
  CameraIcon,
  ChartIcon,
  EditIcon,
  GlassIcon,
  HeartFilledIcon,
  ListIcon,
  StarIcon,
  TrophyIcon,
} from './icons/Icons';
import {
  NomaButton,
  NomaEmptyState,
  NomaRatingBadge,
  NomaSectionHeader,
  NomaTrendingListCard,
  radius,
  spacing,
  styled,
  tabularNums,
  theme,
  typography,
} from '@/design-system';
import { compareByProgress, resolveAchievement } from '@/data/achievementTiers';
import { listCoverImage } from '@/data/lists';
import type { Achievement, Place, PlaceList, Review, User, UserStats } from '@/types';
import { categoryLabel, cuisineLabel } from '@/utils/format';
import { countVisits, visitMap, visitsLabel } from '@/utils/visits';

const MAX_FAVORITES = 4;

/** "3.2k" em vez de "3200" — o layout precisa que caiba na coluna. */
function compact(n: number): string {
  if (n < 1000) return String(n);
  const k = n / 1000;
  return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace('.0', '')}k`;
}

interface Props {
  user: User;
  stats: UserStats;
  achievements: Achievement[];
  favorites: Place[];
  lists: PlaceList[];
  reviews: Review[];
  /** Perfil próprio: edição de foto, de favoritos e os atalhos "ver mais". */
  editable?: boolean;
  onChangePhoto?: () => void;
  /** Renderizado logo abaixo dos números (ex.: o botão de seguir). */
  actions?: React.ReactNode;
}

/**
 * Tudo abaixo do cabeçalho de um perfil.
 *
 * Compartilhado para que a aba do usuário logado e a página de outra pessoa
 * mostrem exatamente as mesmas seções — e para que a diferença entre elas
 * seja só `editable`, não dois arquivos que divergem com o tempo.
 *
 * Três peças internas seguem como estavam: `RatingHistogram`,
 * `TieredAchievementCard` e `CompactReviewCard`. Elas herdam a paleta nova
 * pelo shim e funcionam, mas ainda não foram redesenhadas — ficam para a
 * fase que migrar as telas restantes.
 */
export function ProfileBody({
  user,
  stats,
  achievements,
  favorites,
  lists,
  reviews,
  editable,
  onChangePhoto,
  actions,
}: Props) {
  const t = theme;

  // Numera as visitas repetidas: a lista de reviews do perfil é completa o
  // bastante para os totais por lugar fecharem.
  const visits = React.useMemo(() => visitMap(reviews), [reviews]);
  const visibleFavorites = favorites.slice(0, MAX_FAVORITES);

  // As de nível mais alto primeiro — a prévia mostra quatro.
  const achievementPreview = React.useMemo(
    () => achievements.map(resolveAchievement).sort(compareByProgress).slice(0, 4),
    [achievements],
  );

  return (
    <>
      {/* ── Identidade ──────────────────────────────────────────────── */}
      <View style={styles.identity}>
        {editable ? (
          <Pressable
            onPress={onChangePhoto}
            style={styles.avatarWrap}
            accessibilityRole="button"
            accessibilityLabel="Alterar foto de perfil"
          >
            <Avatar uri={user.avatar} size={96} bordered />
            <View style={styles.cameraBadge}>
              <CameraIcon size={14} color={t.text.onAccent} />
            </View>
          </Pressable>
        ) : (
          <Avatar uri={user.avatar} size={96} bordered />
        )}

        <Text style={styles.name} numberOfLines={2}>
          {user.name}
        </Text>
        <Text style={styles.handle} numberOfLines={1}>
          @{user.username}
          {user.city ? ` · ${user.city}` : ''}
        </Text>
        {!!user.bio && (
          <Text style={styles.bio} numberOfLines={3}>
            {user.bio}
          </Text>
        )}
      </View>

      {/* Dois números, tabulares. "Lugares" saiu: era derivado das
          avaliações e dizia quase a mesma coisa, com outro nome. O §3 pede
          algarismos tabulares em dados — sem eles as colunas dançam quando
          os valores mudam. */}
      <View style={styles.numbers}>
        <Stat value={compact(user.reviewCount)} label="avaliações" />
        <View style={styles.numbersDivider} />
        <Stat value={compact(user.followers)} label="seguidores" />
      </View>

      {editable && (
        <NomaButton
          label="Editar perfil"
          variant="secondary"
          fullWidth
          icon={(c, s) => <EditIcon size={s} color={c} />}
          onPress={() => router.push('/edit-profile')}
          style={styles.editBtn}
        />
      )}

      {!!actions && <View style={styles.actions}>{actions}</View>}

      {/* ── Estatísticas ────────────────────────────────────────────── */}
      <View style={styles.section}>
        <NomaSectionHeader title="Estatísticas" />

        {reviews.length === 0 ? (
          <NomaEmptyState
            compact
            icon={(c, s) => <ChartIcon size={s} color={c} />}
            title="Sem estatísticas ainda"
            text={
              editable
                ? 'Publique sua primeira avaliação para ver seu lugar mais visitado e a distribuição das suas notas.'
                : 'O resumo aparece quando esta pessoa publicar avaliações.'
            }
            actionLabel={editable ? 'Avaliar um lugar' : undefined}
            onAction={
              editable
                ? () => router.push({ pathname: '/review/search', params: { mode: 'review' } })
                : undefined
            }
          />
        ) : (
          <View style={styles.card}>
            {!!stats.mostVisitedPlace && (
              <>
                <Text style={styles.overline}>Lugar mais visitado</Text>
                <Pressable
                  onPress={() => router.push(`/place/${stats.mostVisitedPlace!.id}`)}
                  style={({ pressed }) => [styles.favRow, { opacity: pressed ? 0.9 : 1 }]}
                >
                  <PlaceImage
                    place={stats.mostVisitedPlace}
                    style={styles.favThumb}
                    borderRadius={radius.xs}
                  />
                  <View style={styles.favBody}>
                    <Text style={styles.favTitle} numberOfLines={1}>
                      {stats.mostVisitedPlace.name}
                    </Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {stats.mostVisitedPlace.neighborhood} ·{' '}
                      {cuisineLabel(stats.mostVisitedPlace.cuisine[0]) ||
                        categoryLabel(stats.mostVisitedPlace.category)}
                    </Text>
                    <Text style={[styles.pill, tabularNums]}>
                      {visitsLabel(stats.mostVisitedPlaceVisits ?? 0)}
                    </Text>
                  </View>
                </Pressable>
                <View style={styles.divider} />
              </>
            )}

            <View style={styles.cardHead}>
              <Text style={styles.overline}>Distribuição das suas notas</Text>
              {/* `individual`: é a média das notas que ESTA pessoa deu, não a
                  média de um lugar. O §8 não deixa as duas se parecerem. */}
              <NomaRatingBadge kind="individual" value={stats.averageRating} size="sm" />
            </View>
            <RatingHistogram data={stats.ratingDistribution ?? []} />

            {!!stats.topCuisines?.[0] && (
              <>
                <View style={styles.divider} />
                <Text style={styles.overline}>Cozinha favorita</Text>
                <View style={styles.tasteRow}>
                  <View style={styles.tasteIcon}>
                    <GlassIcon size={18} color={t.accent.ink} />
                  </View>
                  <Text style={styles.favTitle} numberOfLines={1}>
                    {cuisineLabel(stats.topCuisines[0].cuisine)}
                  </Text>
                </View>
              </>
            )}
          </View>
        )}
      </View>

      {/* ── Conquistas ──────────────────────────────────────────────── */}
      <View style={styles.section}>
        <NomaSectionHeader
          title="Conquistas"
          actionLabel={editable && achievements.length > 0 ? 'Ver tudo' : undefined}
          onActionPress={editable ? () => router.push('/achievements') : undefined}
        />
        {achievements.length === 0 ? (
          <NomaEmptyState
            compact
            icon={(c, s) => <TrophyIcon size={s} color={c} />}
            title="Nenhuma conquista ainda"
            text={
              editable
                ? 'As conquistas aparecem conforme as avaliações vão sendo publicadas.'
                : 'Esta pessoa ainda não tem conquistas.'
            }
          />
        ) : (
          <View style={styles.achievementRow}>
            {achievementPreview.map((a) => (
              <View key={a.achievement.id} style={styles.achievementCell}>
                <AchievementTile item={a} />
              </View>
            ))}
          </View>
        )}
      </View>

      {/* ── Favoritos ───────────────────────────────────────────────── */}
      <View style={styles.section}>
        <NomaSectionHeader
          title="Lugares favoritos"
          actionLabel={editable ? `Ver todos (${favorites.length})` : undefined}
          onActionPress={editable ? () => router.push('/favorites') : undefined}
        />
        {favorites.length === 0 && !editable ? (
          <NomaEmptyState
            compact
            icon={(c, s) => <HeartFilledIcon size={s} color={c} />}
            title="Nenhum favorito ainda"
            text="Esta pessoa ainda não escolheu favoritos."
          />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.favStrip}
          >
            {visibleFavorites.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => router.push(`/place/${p.id}`)}
                style={({ pressed }) => [styles.favCard, { opacity: pressed ? 0.9 : 1 }]}
              >
                <PlaceImage place={p} style={styles.favImg} borderRadius={radius.md} />
                <Text style={styles.favName} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={[styles.favVisits, tabularNums]} numberOfLines={1}>
                  {visitsLabel(countVisits(reviews, user.id, p.id))}
                </Text>
              </Pressable>
            ))}

            {/* Os espaços vazios viram atalhos para adicionar. */}
            {editable &&
              Array.from(
                { length: Math.max(0, MAX_FAVORITES - visibleFavorites.length) },
                (_, i) => (
                  <Pressable
                    key={`slot-${i}`}
                    onPress={() => router.push('/favorites')}
                    style={({ pressed }) => [styles.favSlot, { opacity: pressed ? 0.9 : 1 }]}
                    accessibilityRole="button"
                    accessibilityLabel="Adicionar favorito"
                  >
                    <Text style={styles.favSlotPlus}>+</Text>
                  </Pressable>
                ),
              )}
          </ScrollView>
        )}
      </View>

      {/* ── Listas ──────────────────────────────────────────────────── */}
      <View style={styles.section}>
        <NomaSectionHeader title="Listas" />
        {lists.length === 0 ? (
          <NomaEmptyState
            compact
            icon={(c, s) => <ListIcon size={s} color={c} />}
            title="Nenhuma lista ainda"
            text={
              editable
                ? 'Reúna seus lugares favoritos em uma lista.'
                : 'Esta pessoa ainda não criou listas públicas.'
            }
            actionLabel={editable ? 'Criar lista' : undefined}
            onAction={editable ? () => router.push('/list/new') : undefined}
          />
        ) : (
          <View style={styles.stack}>
            {lists.map((l) => (
              <NomaTrendingListCard
                key={l.id}
                title={l.title}
                coverImage={listCoverImage(l)}
                placeCount={l.placeIds.length}
                onPress={() => router.push(`/collection/${l.id}`)}
              />
            ))}
          </View>
        )}
      </View>

      {/* ── Avaliações ──────────────────────────────────────────────── */}
      <View style={styles.section}>
        <NomaSectionHeader
          title="Últimas avaliações"
          actionLabel={reviews.length > 0 ? `Histórico (${reviews.length})` : undefined}
          onActionPress={
            reviews.length > 0 ? () => router.push(`/user/${user.id}/reviews`) : undefined
          }
        />
        {reviews.length === 0 ? (
          <NomaEmptyState
            compact
            icon={(c, s) => <StarIcon size={s} color={c} />}
            title={editable ? 'Você ainda não publicou avaliações' : 'Sem avaliações ainda'}
            text={editable ? 'Avalie um lugar para começar seu histórico.' : undefined}
            actionLabel={editable ? 'Avaliar um lugar' : undefined}
            onAction={
              editable
                ? () => router.push({ pathname: '/review/search', params: { mode: 'review' } })
                : undefined
            }
          />
        ) : (
          <View style={styles.stack}>
            {reviews.map((r) => (
              <CompactReviewCard key={r.id} review={r} visit={visits.get(r.id)} detailed />
            ))}
          </View>
        )}
      </View>
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, tabularNums]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default ProfileBody;

const styles = styled((t) => ({
  // ── Identidade ────────────────────────────────────────────────────
  identity: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingBottom: spacing.xl,
  },
  avatarWrap: {
    position: 'relative',
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.accent.fill,
    borderWidth: 2,
    borderColor: t.bg.canvas,
  },
  name: {
    ...typography.h1,
    color: t.text.primary,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  handle: {
    ...typography.body,
    color: t.text.secondary,
  },
  bio: {
    ...typography.body,
    color: t.text.secondary,
    textAlign: 'center',
    maxWidth: 320,
    marginTop: spacing.xs,
  },

  numbers: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: t.border.subtle,
  },
  numbersDivider: {
    width: 1,
    height: 28,
    backgroundColor: t.border.subtle,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    ...typography.h3,
    color: t.text.primary,
  },
  statLabel: {
    ...typography.micro,
    color: t.text.muted,
  },
  editBtn: {
    marginTop: spacing.lg,
  },
  actions: {
    marginTop: spacing.lg,
  },

  // ── Seções ────────────────────────────────────────────────────────
  section: {
    marginTop: spacing['3xl'],
  },
  stack: {
    gap: spacing.md,
  },
  card: {
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
    gap: spacing.md,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  overline: {
    ...typography.micro,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: t.text.muted,
  },
  divider: {
    height: 1,
    backgroundColor: t.border.subtle,
  },
  meta: {
    ...typography.caption,
    color: t.text.secondary,
  },

  favRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  favThumb: {
    width: 64,
    height: 64,
  },
  favBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  favTitle: {
    ...typography.cardTitle,
    color: t.text.primary,
  },
  pill: {
    ...typography.micro,
    color: t.accent.ink,
    alignSelf: 'flex-start',
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: t.accent.subtle,
    marginTop: 2,
  },

  tasteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  tasteIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.accent.subtle,
  },

  // Quatro conquistas lado a lado: a ilustração quadrada pede pouca largura.
  achievementRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  achievementCell: {
    flex: 1,
    minWidth: 0,
  },

  favStrip: {
    gap: spacing.md,
    paddingRight: spacing.lg,
  },
  favCard: {
    width: 132,
    gap: spacing.xs,
  },
  favImg: {
    width: 132,
    height: 132,
  },
  favName: {
    ...typography.bodyMedium,
    color: t.text.primary,
  },
  favVisits: {
    ...typography.micro,
    color: t.text.muted,
    marginTop: -2,
  },
  favSlot: {
    width: 132,
    height: 132,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: t.border.strong,
    backgroundColor: t.bg.surfaceAlt,
  },
  favSlotPlus: {
    ...typography.h1,
    color: t.text.muted,
  },
}));
