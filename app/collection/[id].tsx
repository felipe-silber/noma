import React, { useMemo } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  PhotoScrim,
  layout,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
import { Avatar } from '@/components/Avatar';
import { ScreenHeader } from '@/components/ScreenHeader';
import { PlaceRow } from '@/components/PlaceRow';
import { EmptyState } from '@/components/EmptyState';
import { BookmarkIcon, ChevronLeftIcon, DotsIcon, EditIcon, HeartFilledIcon, HeartIcon, ListIcon, ShareIcon, StarIcon, TrashIcon } from '@/components/icons/Icons';
import { NomaButton, NomaIconButton } from '@/design-system';
import { ListStory } from '@/components/story/ListStory';
import { ListCover } from '@/components/ListCover';
import { StoryStage, useStoryShare } from '@/components/story/StoryStage';
import { collectionCreator, collectionPlaces, getCollectionById } from '@/data/collections';
import { useApp } from '@/store/AppContext';
import { getPlaceById } from '@/data/places';
import { getUserById } from '@/data/users';
import { listCoverImage } from '@/data/lists';
import { Place, User } from '@/types';
import { listsService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { showContentMenu } from '@/features/moderation/contentMenu';
import { useToast } from '@/store/ToastContext';

type DerivedCollection = {
  title: string;
  description?: string;
  coverImage: string;
  isRanked: boolean;
  likes: number;
  likedByMe: boolean;
  creator?: User;
  placeList: Place[];
};

export default function CollectionDetailScreen() {
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, lists, savedLists, toggleSavedList, removeList } = useApp();
  // Curtida: estado otimista local, confirmado pelo backend. Começa no que o
  // detalhe da lista informou e só muda sozinho se a chamada falhar.
  const [liked, setLiked] = React.useState(false);
  const [likes, setLikes] = React.useState(0);
  const story = useStoryShare();
  const insets = useSafeAreaInsets();
  const saved = savedLists.some((l) => l.id === id);

  // A list can be a curated collection or one of the user's own lists — both
  // open this same screen, so the offline fallback looks in both places.
  const fallback = useMemo<DerivedCollection | undefined>(() => {
    const c = getCollectionById(id ?? '');
    if (c) {
      return {
        title: c.title,
        description: c.description,
        coverImage: c.coverImage,
        isRanked: c.isRanked,
        likes: c.likes,
        likedByMe: false,
        creator: collectionCreator(c),
        placeList: collectionPlaces(c),
      };
    }
    const own = lists.find((l) => l.id === id);
    if (!own) return undefined;
    const order = own.rankedPlaces?.length ? own.rankedPlaces : own.placeIds;
    return {
      title: own.title,
      description: own.description,
      coverImage: own.coverImage ?? '',
      isRanked: !!own.rankedPlaces?.length,
      likes: 0,
      likedByMe: false,
      creator: getUserById(own.userId),
      placeList: order.map(getPlaceById).filter((p): p is Place => !!p),
    };
  }, [id, lists]);

  const {
    data: collection,
    initialLoading: collectionLoading,
    refetch,
  } = useApiData<DerivedCollection | undefined>(
    () =>
      listsService.detail(id ?? '').then((l) => ({
        title: l.title,
        description: l.description,
        coverImage: l.coverImage ?? '',
        isRanked: l.isRanked ?? false,
        likes: l.likes ?? 0,
        likedByMe: l.likedByMe ?? false,
        creator: l.creator,
        placeList: l.places ?? [],
      })),
    fallback,
    [id],
  );

  /*
   * TODOS OS HOOKS ANTES DE QUALQUER `return`.
   *
   * Estes dois ficavam abaixo dos returns de carregando / não encontrado.
   * Enquanto a lista carregava o componente montava 4 hooks; quando os dados
   * chegavam, 6 — e o React derrubava a tela com "Rendered more hooks than
   * during the previous render".
   *
   * Por isso ambos usam encadeamento opcional em `collection`: aqui em cima
   * ela ainda pode ser `undefined`.
   */
  // Volta da edição com os dados novos. Sem isto a tela continuaria
  // mostrando o título e a ordem de antes até o app ser reaberto.
  useFocusEffect(
    React.useCallback(() => {
      refetch();
    }, [refetch]),
  );

  React.useEffect(() => {
    setLiked(!!collection?.likedByMe);
    setLikes(collection?.likes ?? 0);
  }, [collection?.likedByMe, collection?.likes]);

  /** Curtir/descurtir com reversão se o servidor recusar. */
  const onLike = React.useCallback(() => {
    const next = !liked;
    setLiked(next);
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    const call = next ? listsService.like : listsService.unlike;
    call(id ?? '').catch(() => {
      setLiked(!next);
      setLikes((n) => Math.max(0, n + (next ? -1 : 1)));
    });
  }, [liked, id]);

  if (collectionLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader showBack title="Lista" />
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  if (!collection) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader showBack title="Lista" />
        <EmptyState
          icon={<ListIcon size={26} color={theme.text.muted} />}
          title="Lista não encontrada"
          text="Ela pode ter sido removida pelo autor."
        />
      </SafeAreaView>
    );
  }

  const creator = collection.creator;
  const placeList = collection.placeList;
  const confirmDelete = () =>
    Alert.alert('Excluir lista?', 'Os lugares continuam no app; só a lista some. Não dá para desfazer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          router.back();
          removeList(id ?? '');
        },
      },
    ]);

  const isMine = creator?.id === user.id || lists.some((l) => l.id === id && l.userId === user.id);

  /** Compartilhar gera a arte de story e abre a folha do sistema. */
  const shareStory = () => story.share(`noma-lista-${id}.png`);

  const onSave = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleSavedList({
      id: id ?? '',
      title: collection.title,
      coverImage: collection.coverImage || placeList[0]?.coverImage,
      placeCount: placeList.length,
      authorName: creator?.name,
    });
  };

  return (
    <View style={styles.container}>
      {/* Chrome de vidro sobre a capa — o mesmo da página do lugar e da
          categoria. Eram círculos de tinta sólida a 55%. */}
      <View style={[styles.coverControls, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
        <NomaIconButton
          variant="glass"
          icon={(c, sz) => <ChevronLeftIcon size={sz} color={c} />}
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
        />
        <View style={styles.coverActions}>
          {isMine && (
            <NomaIconButton
              variant="glass"
              icon={(c, sz) => <EditIcon size={sz} color={c} />}
              onPress={() => router.push({ pathname: '/list/new', params: { listId: id ?? '' } })}
              accessibilityLabel="Editar lista"
            />
          )}
          {isMine && (
            <NomaIconButton
              variant="glass"
              icon={(c, sz) => <TrashIcon size={sz} color={c} />}
              onPress={confirmDelete}
              accessibilityLabel="Excluir lista"
            />
          )}
          <NomaIconButton
            variant="glass"
            icon={(c, sz) => <ShareIcon size={sz} color={c} />}
            onPress={shareStory}
            disabled={story.sharing}
            accessibilityLabel="Compartilhar lista nos stories"
          />
          {/* Denunciar e bloquear — diretriz 1.2 da App Store. Só em lista
              de outra pessoa. */}
          {!isMine && (
            <NomaIconButton
              variant="glass"
              icon={(c, sz) => <DotsIcon size={sz} color={c} />}
              onPress={() =>
                showContentMenu({
                  kind: 'list',
                  id: id ?? '',
                  label: collection.title,
                  author: creator ? { id: creator.id, username: creator.username } : undefined,
                  onBlocked: () => router.back(),
                  notify: { success: toast.showSuccess, error: toast.showError },
                })
              }
              accessibilityLabel="Mais opções"
            />
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 96 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Capa: a foto da lista quando existe, sempre sob um véu bordô — é o
            que dá ao título o contraste que ele precisa sem depender da foto. */}
        <View style={styles.cover}>
          {!!collection.coverImage && (
            <Image source={{ uri: collection.coverImage }} style={styles.coverImg} contentFit="cover" />
          )}
          {/* A mesma peça que o editor de lista usa. Antes aqui era um
              lavado bordô e lá um gradiente neutro: dois tratamentos para a
              mesma coisa, que é a deriva que o §10 existe para impedir. */}
          <PhotoScrim height={1} />
        </View>

        {/* Título, autoria e números: fora da capa, para ler como página e não
            como banner. */}
        <Text style={styles.listTitle}>{collection.title}</Text>

        {!!creator && (
          <Pressable
            onPress={() => router.push(`/user/${creator.id}`)}
            style={({ pressed }) => [styles.authorRow, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Avatar uri={creator.avatar} size={30} bordered />
            <Text style={styles.authorMeta} numberOfLines={1}>
              criada por <Text style={styles.authorName}>{creator.username}</Text>
            </Text>
          </Pressable>
        )}

        {!!collection.description && (
          <Text style={styles.description}>{collection.description}</Text>
        )}

        <Text style={styles.statText}>
          {collection.placeList.length} {collection.placeList.length === 1 ? 'lugar' : 'lugares'}
          {' · '}
          {likes} curtidas
        </Text>

        {/* lugares */}
        <View style={{ gap: spacing.lg, marginTop: spacing.lg }}>
          {collection.placeList.length === 0 && (
            <EmptyState
              icon={<ListIcon size={26} color={theme.text.muted} />}
              title="Nenhum lugar na lista"
              text="Quando lugares forem adicionados, eles aparecem aqui."
            />
          )}

          {collection.placeList.map((p, idx) => (
            <PlaceRow key={p.id} place={p} position={idx + 1} showFriends />
          ))}
        </View>
      </ScrollView>

      {/* Compartilhar saiu daqui: já está no chrome de vidro sobre a capa,
          e tê-lo nos dois lugares era a mesma ação duas vezes na tela. */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom || spacing.md }]}>
        <Pressable
          onPress={onLike}
          style={({ pressed }) => [styles.ctaIcon, { opacity: pressed ? 0.7 : 1 }]}
          accessibilityLabel={liked ? 'Remover curtida' : 'Curtir lista'}
        >
          {liked ? (
            <HeartFilledIcon size={19} color={theme.accent.ink} />
          ) : (
            <HeartIcon size={19} color={theme.text.primary} />
          )}
        </Pressable>

        {!!creator && (
          <NomaButton
            label="Ver perfil"
            variant="secondary"
            onPress={() => router.push(`/user/${creator.id}`)}
            style={{ flex: 1 }}
          />
        )}

        {!isMine && (
          <NomaButton
            label={saved ? 'Salvo' : 'Salvar'}
            onPress={onSave}
            icon={(c, sz) => (
              <BookmarkIcon size={sz} color={c} fill={saved ? c : undefined} />
            )}
            style={{ flex: 1 }}
          />
        )}
      </View>

      <StoryStage innerRef={story.ref}>
        <ListStory
          title={collection.title}
          places={collection.placeList}
          author={creator}
          totalPlaces={collection.placeList.length}
        />
      </StoryStage>
    </View>
  );
}

const styles = styled((t) => ({
  container: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.md,
  },
  cover: {
    height: 230,
    overflow: 'hidden',
    alignSelf: 'stretch',
    marginHorizontal: -layout.screenPaddingH,
    backgroundColor: t.accent.ink,
  },
  coverActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  coverControls: {
    position: 'absolute',
    left: layout.screenPaddingH,
    right: layout.screenPaddingH,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listTitle: {
    ...typography.display,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.5,
    color: t.text.primary,
    marginTop: spacing.xl,
  },
  coverImg: {
    ...({ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const),
  },
  description: {
    ...typography.bodyLg,
    fontSize: 15,
    lineHeight: 23,
    color: t.text.secondary,
    marginTop: spacing.md,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  authorName: {
    ...typography.bodyLg,
    fontSize: 15,
    color: t.text.primary,
  },
  authorMeta: {
    ...typography.body,
    fontSize: 15,
    flex: 1,
    minWidth: 0,
    color: t.text.secondary,
  },
  statText: {
    ...typography.body,
    color: t.text.muted,
    marginTop: spacing.md,
  },
  placeImg: {
    ...({ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const),
  },
  placeScrim: {
    ...({ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const),
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    backgroundColor: t.bg.surface,
    borderTopWidth: 0.5,
    borderTopColor: t.border.subtle,
  },
  cta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: t.accent.ink,
    backgroundColor: t.bg.surface,
  },
  ctaText: {
    ...typography.bodyLg,
    fontWeight: '400',
    color: t.accent.ink,
  },
  ctaIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.bg.surfaceAlt,
  },
}));
