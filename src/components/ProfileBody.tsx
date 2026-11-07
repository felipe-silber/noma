import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { themed, colors, radius, spacing, typography } from '@/theme';
import { Achievement, Place, PlaceList, Review, User, UserStats } from '@/types';
import { TieredAchievementCard } from './TieredAchievementCard';
import { buildTieredAchievements } from '@/data/achievementTiers';
import { Avatar } from './Avatar';
import { CompactReviewCard } from './CompactReviewCard';
import { EmptyState } from './EmptyState';
import { RatingHistogram } from './RatingHistogram';
import { SectionHeader } from './SectionHeader';
import {
  CameraIcon,
  ChartIcon,
  EditIcon,
  GlassIcon,
  GlobeIcon,
  LockIcon,
  ListIcon,
  StarIcon,
  TrophyIcon,
  HeartFilledIcon,
} from './icons/Icons';
import { categoryLabel, cuisineLabel } from '@/utils/format';
import { countVisits, visitMap, visitsLabel } from '@/utils/visits';
import { PlaceImage } from '@/components/RestaurantImage';
import { listCoverImage } from '@/data/lists';

/** "3.2k" em vez de "3200" — o layout precisa que caiba na coluna. */
function compact(n: number): string {
  if (n < 1000) return String(n);
  const k = n / 1000;
  return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace('.0', '')}k`;
}

/**
 * Card de lista do perfil.
 *
 * Em bordô cheio, com a capa ao fundo sob um véu: a lista é uma peça
 * editorial, não mais um card branco na pilha — e o véu garante que o título
 * em serifa branca se leia por cima de qualquer foto.
 */
function CuratedListCard({ list }: { list: PlaceList }) {
  const count = list.placeIds.length;
  const cover = listCoverImage(list);
  return (
    <Pressable
      onPress={() => router.push(`/collection/${list.id}`)}
      style={({ pressed }) => [styles.curated, { opacity: pressed ? 0.95 : 1 }]}
    >
      {!!cover && <Image source={{ uri: cover }} style={styles.curatedImg} />}
      <View style={styles.curatedScrim} />
      <View style={styles.curatedBody}>
        <Text style={styles.curatedTitle} numberOfLines={2}>{list.title}</Text>
        <Text style={styles.curatedMeta} numberOfLines={1}>
          {count} {count === 1 ? 'lugar' : 'lugares'}
        </Text>
      </View>
      {/* O layout traz curtidas aqui, mas `PlaceList` não carrega esse número.
          No lugar vai o estado da lista, que é real e é o que o dono precisa
          saber de relance: quem consegue ver isto. */}
      <View style={styles.curatedLikes}>
        {list.isPublic ? (
          <GlobeIcon size={14} color="rgba(255,255,255,0.8)" />
        ) : (
          <LockIcon size={14} color="rgba(255,255,255,0.8)" />
        )}
        <Text style={styles.curatedLikesText}>{list.isPublic ? 'Pública' : 'Privada'}</Text>
      </View>
    </Pressable>
  );
}

/** A seção de favoritos tem quatro espaços. */
const MAX_FAVORITES = 4;

interface Props {
  user: User;
  stats: UserStats;
  achievements: Achievement[];
  favorites: Place[];
  lists: PlaceList[];
  reviews: Review[];
  /** Own profile: photo editing, favorites editing and the "ver mais" links. */
  editable?: boolean;
  onChangePhoto?: () => void;
  /** Rendered right below the follower row (e.g. the follow button). */
  actions?: React.ReactNode;
}

/**
 * Everything below the screen header on a profile. Shared so the current user's
 * tab and another user's page show exactly the same sections.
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
  // Numera as visitas repetidas: a lista de reviews do perfil é completa o
  // bastante para os totais por lugar fecharem.
  const visits = React.useMemo(() => visitMap(reviews), [reviews]);
  const visibleFavorites = favorites.slice(0, MAX_FAVORITES);
  // As cinco trilhas, as de nível mais alto primeiro — a prévia mostra quatro.
  const achievementPreview = React.useMemo(() => {
    return buildTieredAchievements(achievements)
      .sort((a, b) => b.tierIndex - a.tierIndex || b.progress - a.progress)
      .slice(0, 4);
  }, [achievements]);

  return (
    <>
      <View style={styles.userBlock}>
        {editable ? (
          <Pressable onPress={onChangePhoto} style={styles.avatarWrap}>
            <Avatar uri={user.avatar} size={104} bordered />
            <View style={styles.cameraBadge}>
              <CameraIcon size={14} color={colors.textInverse} />
            </View>
          </Pressable>
        ) : (
          <Avatar uri={user.avatar} size={104} bordered />
        )}
        <View style={styles.userText}>
          <Text style={styles.displayName} numberOfLines={1}>{user.name}</Text>
          <Text style={styles.handle} numberOfLines={1}>
            @{user.username}{user.city ? ` • ${user.city}` : ''}
          </Text>
          {!!user.bio && <Text style={styles.bio} numberOfLines={3}>{user.bio}</Text>}
        </View>
      </View>

      {/* Só dois números, grandes: é o que alguém quer saber de um perfil. */}
      <View style={styles.followRow}>
        <View style={styles.followItem}>
          <Text style={styles.followValue}>{compact(user.reviewCount)}</Text>
          <Text style={styles.followLabel}>REVIEWS</Text>
        </View>
        <View style={styles.followItem}>
          <Text style={styles.followValue}>{compact(user.followers)}</Text>
          <Text style={styles.followLabel}>SEGUIDORES</Text>
        </View>
      </View>

      {editable && (
        <Pressable
          onPress={() => router.push('/edit-profile')}
          style={({ pressed }) => [styles.editBtn, { opacity: pressed ? 0.9 : 1 }]}
        >
          <EditIcon size={17} color="#FFFFFF" />
          <Text style={styles.editBtnText}>Editar Perfil</Text>
        </Pressable>
      )}

      {!!actions && <View style={styles.actions}>{actions}</View>}

      {/* Resumo */}
      <View style={styles.section}>
        <SectionHeader title="Estatísticas" />

        {/* Sem reviews não há o que resumir: um empty state só para a seção toda. */}
        {reviews.length === 0 ? (
          <EmptyState
            compact
            icon={<ChartIcon size={22} color={colors.textTertiary} />}
            title="Sem estatísticas ainda"
            text={
              editable
                ? 'Publique seu primeiro review para ver seu lugar mais visitado e a distribuição das suas notas.'
                : 'O resumo aparece quando este usuário publicar reviews.'
            }
            actionLabel={editable ? 'Avaliar um lugar' : undefined}
            onActionPress={
              editable
                ? () => router.push({ pathname: '/review/search', params: { mode: 'review' } })
                : undefined
            }
          />
        ) : (
          <View style={styles.statsCard}>
            {!!stats.mostVisitedPlace && (
              <>
                <Text style={styles.statsOverline}>Lugar favorito</Text>
                <Pressable
                  onPress={() => router.push(`/place/${stats.mostVisitedPlace!.id}`)}
                  style={({ pressed }) => [styles.statsInner, { opacity: pressed ? 0.9 : 1 }]}
                >
                  <PlaceImage
                    place={stats.mostVisitedPlace}
                    style={styles.statsThumb}
                    borderRadius={10}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={styles.statsNameRow}>
                      <Text style={styles.statsName} numberOfLines={1}>
                        {stats.mostVisitedPlace.name}
                      </Text>
                      {stats.mostVisitedPlace.reviewCount > 0 && (
                        <View style={styles.statsRating}>
                          <StarIcon size={13} color={colors.star} />
                          <Text style={styles.statsRatingText}>
                            {stats.mostVisitedPlace.rating.toFixed(1)}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.statsMeta} numberOfLines={1}>
                      {stats.mostVisitedPlace.neighborhood} •{' '}
                      {cuisineLabel(stats.mostVisitedPlace.cuisine[0]) ||
                        categoryLabel(stats.mostVisitedPlace.category)}
                    </Text>
                    <View style={styles.statsVisitRow}>
                      <View style={styles.visitPill}>
                        <Text style={styles.visitPillText}>
                          {visitsLabel(stats.mostVisitedPlaceVisits ?? 0)}
                        </Text>
                      </View>
                      <Text style={styles.statsHint}>Mesa frequente</Text>
                    </View>
                  </View>
                </Pressable>

                <View style={styles.statsDivider} />
              </>
            )}

            <View style={styles.statsHeadRow}>
              <Text style={styles.statsOverline}>Distribuição de avaliações</Text>
              <View style={styles.statsAveragePill}>
                <Text style={styles.statsAverage}>Média geral:</Text>
                <StarIcon size={12} color={colors.star} />
                <Text style={styles.statsAverageValue}>{stats.averageRating.toFixed(1)}</Text>
              </View>
            </View>
            <RatingHistogram data={stats.ratingDistribution ?? []} />

            {!!stats.topCuisines?.[0] && (
              <>
                <View style={styles.statsDivider} />
                <Text style={styles.statsOverline}>Categoria favorita</Text>
                <View style={styles.statsInner}>
                  <View style={styles.tasteIcon}>
                    <GlassIcon size={18} color={colors.bordeaux ?? colors.accent} />
                  </View>
                  <Text style={styles.tasteName} numberOfLines={1}>
                    {cuisineLabel(stats.topCuisines[0].cuisine)}
                  </Text>
                </View>
              </>
            )}
          </View>
        )}
      </View>

      {/* Conquistas */}
      <View style={styles.section}>
        <SectionHeader
          title="Conquistas"
          actionLabel={editable && achievements.length > 0 ? 'Ver tudo' : undefined}
          onActionPress={editable ? () => router.push('/achievements') : undefined}
        />
        {/* A tela de conquistas mostra as do usuário logado: atalhos só no próprio perfil. */}
        {achievements.length === 0 ? (
          <EmptyState
            compact
            icon={<TrophyIcon size={24} color={colors.textTertiary} />}
            title="Nenhuma conquista ainda"
            text={
              editable
                ? 'As conquistas aparecem conforme os reviews vão sendo publicados.'
                : 'Este usuário ainda não tem conquistas.'
            }
            actionLabel={editable ? 'Ver todas as conquistas' : undefined}
            onActionPress={editable ? () => router.push('/achievements') : undefined}
          />
        ) : (
          // Grade de duas colunas: as quatro conquistas aparecem de uma vez, sem
          // rolagem lateral escondendo metade delas.
          <View style={styles.achievementGrid}>
            {achievementPreview.map((a) => (
              <View key={a.category} style={styles.achievementGridCell}>
                <TieredAchievementCard item={a} tile />
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Favoritos */}
      <View style={styles.section}>
        <SectionHeader
          title="Lugares Favoritos"
          actionLabel={editable ? `Ver todos (${favorites.length})` : undefined}
          onActionPress={
            editable
              ? () => router.push('/favorites')
              : undefined
          }
        />
        {favorites.length === 0 && !editable ? (
          <EmptyState
            compact
            icon={<HeartFilledIcon size={22} color={colors.textTertiary} />}
            title="Nenhum favorito ainda"
            text="Este usuário ainda não escolheu favoritos."
          />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.lg }}
          >
            {visibleFavorites.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => router.push(`/place/${p.id}`)}
                style={({ pressed }) => [styles.favCard, { opacity: pressed ? 0.9 : 1 }]}
              >
                <View style={styles.favImgWrap}>
                  <PlaceImage place={p} style={styles.favImg} borderRadius={20} />
                  <View style={styles.favVisitPill}>
                    <Text style={styles.visitPillText}>
                      {visitsLabel(countVisits(reviews, user.id, p.id))}
                    </Text>
                  </View>
                </View>
                <Text style={styles.favName} numberOfLines={1}>{p.name}</Text>
              </Pressable>
            ))}

            {/* Quatro espaços: os vazios viram atalhos para adicionar. */}
            {editable &&
              Array.from({ length: Math.max(0, MAX_FAVORITES - visibleFavorites.length) }, (_, i) => (
                <Pressable
                  key={`slot-${i}`}
                  onPress={() => router.push('/favorites')}
                  style={({ pressed }) => [styles.addFavoriteCard, { opacity: pressed ? 0.9 : 1 }]}
                  accessibilityLabel="Adicionar favorito"
                >
                  <View style={styles.addFavoriteIconWrap}>
                    <Text style={styles.addFavoriteIcon}>+</Text>
                  </View>
                </Pressable>
              ))}
          </ScrollView>
        )}
      </View>

      {/* Listas */}
      <View style={styles.section}>
        <SectionHeader title="Listas" />
        {lists.length === 0 ? (
          <EmptyState
            compact
            icon={<ListIcon size={22} color={colors.textTertiary} />}
            title="Nenhuma lista ainda"
            text={
              editable
                ? 'Reúna seus lugares favoritos em uma lista.'
                : 'Este usuário ainda não criou listas públicas.'
            }
            actionLabel={editable ? 'Criar lista' : undefined}
            onActionPress={editable ? () => router.push('/list/new') : undefined}
          />
        ) : (
          <View style={{ gap: spacing.md }}>
            {lists.map((l) => (
              <CuratedListCard key={l.id} list={l} />
            ))}
          </View>
        )}
      </View>

      {/* Reviews */}
      <View style={styles.section}>
        <SectionHeader
          title="Últimas Avaliações"
          actionLabel={reviews.length > 0 ? `Histórico (${reviews.length})` : undefined}
          onActionPress={
            reviews.length > 0 ? () => router.push(`/user/${user.id}/reviews`) : undefined
          }
        />
        {reviews.length === 0 ? (
          <EmptyState
            compact
            icon={<StarIcon size={22} color={colors.textTertiary} />}
            title={editable ? 'Você ainda não publicou reviews' : 'Sem reviews ainda'}
            text={
              editable ? 'Avalie um lugar para começar seu histórico.' : undefined
            }
            actionLabel={editable ? 'Avaliar um lugar' : undefined}
            onActionPress={
              editable
                ? () => router.push({ pathname: '/review/search', params: { mode: 'review' } })
                : undefined
            }
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {reviews.map((r) => (
              <CompactReviewCard key={r.id} review={r} visit={visits.get(r.id)} detailed />
            ))}
          </View>
        )}
      </View>
    </>
  );
}

export default ProfileBody;

const styles = themed((colors) => ({
  favCard: {
    width: 168,
  },
  favImg: {
    width: '100%',
    height: '100%',
  },
  favName: {
    ...typography['body-lg'],
    fontSize: 15,
    fontWeight: '400',
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  favMeta: {
    ...typography['body-md'],
    fontSize: 13,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
    marginTop: 2,
  },
  favImgWrap: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  favRatingPill: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  favVisits: {
    ...typography['meta-data'],
    fontSize: 12,
    fontWeight: '400',
    color: colors.bordeaux ?? colors.accent,
    marginTop: 3,
  },
  curated: {
    minHeight: 112,
    borderRadius: 14,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.primary ?? colors.bordeaux,
  },
  curatedImg: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  // Véu mais leve que antes (0.80): a foto da capa precisa aparecer.
  curatedScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(63,14,26,0.52)',
  },
  curatedBody: {
    flex: 1,
    minWidth: 0,
  },
  curatedTitle: {
    ...typography['display-hero'],
    fontSize: 19,
    lineHeight: 24,
    color: '#FFFFFF',
    marginTop: 3,
  },
  curatedMeta: {
    ...typography['body-md'],
    fontSize: 13,
    color: 'rgba(255,255,255,0.72)',
    marginTop: 4,
  },
  curatedLikes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-end',
  },
  curatedLikesText: {
    ...typography['meta-data'],
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(255,255,255,0.8)',
  },
  achievementGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  achievementGridCell: {
    // Duas por linha, descontando o gap entre as colunas.
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
  },
  displayName: {
    ...typography['display-hero'],
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.4,
    textAlign: 'center',
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  handle: {
    ...typography['body-lg'],
    fontSize: 15,
    textAlign: 'center',
    color: colors['on-surface-variant'] ?? colors.textSecondary,
    marginTop: 2,
  },
  followRow: {
    flexDirection: 'row',
    borderRadius: 14,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors['surface-container'] ?? colors.surfaceAlt,
  },
  followItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  followValue: {
    ...typography['headline-lg'],
    fontSize: 25,
    color: colors.primary ?? colors.bordeaux,
  },
  followLabel: {
    ...typography['meta-caps'],
    fontSize: 10,
    letterSpacing: 1,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 15,
    borderRadius: 14,
    marginBottom: spacing.xl,
    backgroundColor: colors.primary ?? colors.bordeaux,
  },
  editBtnText: {
    ...typography['body-lg'],
    fontSize: 16,
    fontWeight: '400',
    color: '#FFFFFF',
  },
  statsCard: {
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
    borderRadius: 16,
    padding: spacing.lg,
  },
  statsOverline: {
    ...typography['label-caps'],
    fontSize: 10,
    letterSpacing: 1,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
    marginBottom: spacing.sm,
  },
  statsHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsAveragePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: spacing.sm,
    backgroundColor: colors['surface-container'] ?? colors.surfaceAlt,
  },
  statsAverage: {
    ...typography['body-md'],
    fontSize: 13,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  statsAverageValue: {
    ...typography['body-md'],
    fontSize: 13,
    fontWeight: '400',
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  tasteName: {
    ...typography['body-lg'],
    fontSize: 16,
    flex: 1,
    minWidth: 0,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  statsInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors['surface-container'] ?? colors.surfaceAlt,
  },
  statsThumb: {
    width: 72,
    height: 62,
  },
  statsNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statsName: {
    ...typography['body-lg'],
    fontSize: 17,
    fontWeight: '400',
    color: colors['charcoal-ink'] ?? colors.textPrimary,
    flex: 1,
  },
  statsRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statsRatingText: {
    ...typography['body-md'],
    fontWeight: '400',
    color: colors.bordeaux ?? colors.accent,
  },
  statsMeta: {
    ...typography['body-md'],
    fontSize: 13,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
    marginTop: 2,
  },
  statsVisitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 6,
  },
  favVisitPill: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.bordeauxSoft ?? colors.surfaceAlt,
  },
  visitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.bordeauxSoft ?? colors.surfaceAlt,
  },
  visitPillText: {
    ...typography['meta-data'],
    fontSize: 11,
    fontWeight: '400',
    color: colors.bordeaux ?? colors.accent,
  },
  statsHint: {
    ...typography['meta-data'],
    fontStyle: 'italic',
    color: colors.textTertiary,
  },
  statsDivider: {
    height: 1,
    marginVertical: spacing.lg,
    backgroundColor: colors['divider-silk'] ?? colors.divider,
  },
  tasteIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bordeauxSoft ?? colors.surfaceAlt,
  },
  // Foto centralizada com o @ logo abaixo — nada de cabeçalho em duas colunas.
  // Foto centralizada, nome logo abaixo: a identidade antes dos números.
  userBlock: {
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  avatarWrap: {
    position: 'relative',
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background,
  },
  userText: {
    alignSelf: 'stretch',
    minWidth: 0,
    alignItems: 'center',
  },
  bio: {
    ...typography['body-md'],
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: colors['on-surface-variant'] ?? colors.textSecondary,
    marginTop: 6,
  },
  actions: {
    marginTop: spacing.md,
  },
  section: {
    marginTop: spacing['2xl'],
  },
  // Sem altura fixa: estica até a altura dos cards preenchidos ao lado.
  addFavoriteCard: {
    width: 160,
    minHeight: 150,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.bordeaux ?? colors.accent,
    borderStyle: 'dashed',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addFavoriteIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.bordeaux ?? colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addFavoriteIcon: {
    color: colors.textInverse,
    fontSize: 30,
    lineHeight: 30,
    fontWeight: '500',
  },
  favRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  // Same treatment as the rating in "Seus reviews" (CompactReviewCard).
  favRatingText: {
    ...typography['meta-data'],
    color: colors['charcoal-ink'] || colors.textPrimary,
    fontSize: 12,
  },
}));
