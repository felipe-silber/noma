import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
/*
 * ScrollView do gesture-handler, não o do React Native.
 *
 * `blocksExternalGesture` só enxerga componentes registrados no
 * gesture-handler. Com o ScrollView do RN o ref não resolve, a chamada vira
 * no-op, a rolagem continua ganhando a disputa e o arraste nunca ativa —
 * era por isso que arrastar não fazia nada.
 */
import { GestureDetector, ScrollView } from 'react-native-gesture-handler';
import {
  NomaReorderableList,
  theme as dsTheme,
  type ReorderRenderArgs,
} from '@/design-system';
import { ListCover } from '@/components/ListCover';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CameraIcon,
  CloseIcon,
  CollectionIcon,
  DotsVerticalIcon,
  GlobeIcon,
  StarIcon,
  ListIcon,
  PlusIcon,
  SearchIcon,
} from '@/components/icons/Icons';
import { cuisineLabel } from '@/utils/format';
import { useApp } from '@/store/AppContext';
import { clearPickedPlaces, usePickedPlaces } from '@/store/placePicker';
import { getPlaceById, places as seedPlaces } from '@/data/places';
import { registerPlaces } from '@/data/runtime';
import { Place } from '@/types';
import { placesService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { PlaceImage } from '@/components/RestaurantImage';

/** Limites dos campos de texto — os contadores do layout usam estes números. */
const MAX_TITLE = 60;
const MAX_DESCRIPTION = 300;

/*
 * Altura da linha, em pontos.
 *
 * As linhas são posicionadas em absoluto, então `marginBottom` não cria
 * espaço entre elas — o respiro tem que sair da diferença entre a altura do
 * slot e a do cartão. E os dois números precisam bater com o layout real
 * (miniatura de 58 + 8 de respiro em cima e embaixo), senão as linhas se
 * sobrepõem ou ficam com buraco.
 */
const ROW_CARD = 58 + 8 * 2;
const ROW_GAP = 10;
const ROW_HEIGHT = ROW_CARD + ROW_GAP;

/** Alça de arraste: três filetes. Lê como "pegue aqui" melhor que um ícone. */
function DragHandleIcon({ color }: { color: string }) {
  return (
    <View style={styles.handleIcon}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={[styles.handleBar, { backgroundColor: color }]} />
      ))}
    </View>
  );
}

export default function NewListScreen() {
  const params = useLocalSearchParams<{ placeId?: string; listId?: string }>();
  const { addList, updateList, lists } = useApp();
  const { data: places } = useApiData(
    () => placesService.list({ limit: 100 }).then((r) => r.data),
    seedPlaces,
  );
  // O catálogo em memória é o que `getPlaceById` consulta para montar os cards.
  useEffect(() => {
    registerPlaces(places);
  }, [places]);
  const listId = params.listId as string | undefined;
  const existingList = useMemo(
    () => (listId ? lists.find((item) => item.id === listId) : undefined),
    [listId, lists],
  );
  const [title, setTitle] = useState(existingList?.title ?? '');
  const [description, setDescription] = useState(existingList?.description ?? '');
  /** Vazio = sem foto escolhida; a capa vira a montagem com as fotos dos lugares. */
  const [coverImage, setCoverImage] = useState(existingList?.coverImage ?? '');
  const [isPublic, setIsPublic] = useState(existingList?.isPublic ?? true);
  const [isRanked, setIsRanked] = useState(
    existingList ? existingList.isRanked ?? existingList.rankedPlaces.length > 0 : true,
  );
  const [selected, setSelected] = useState<string[]>(
    existingList?.placeIds ?? (params.placeId ? [params.placeId] : []),
  );
  // Lugares escolhidos na tela de busca (mode=picker) entram aqui.
  const picked = usePickedPlaces();
  useEffect(() => {
    if (picked.length === 0) return;
    setSelected((current) => [...current, ...picked.filter((id) => !current.includes(id))]);
    clearPickedPlaces();
  }, [picked]);

  // Limpa qualquer resíduo de uma sessão anterior ao abrir a tela.
  useEffect(() => {
    clearPickedPlaces();
  }, []);

  const selectedPlaces = useMemo(
    () => selected.map(getPlaceById).filter((p): p is Place => !!p),
    [selected, places],
  );

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const canSave = title.trim().length > 1 && selected.length > 0;

  /*
   * Como a foto de perfil, a capa guarda o URI local escolhido na galeria.
   *
   * Sem pedir permissão antes: `launchImageLibraryAsync` já pede sozinho
   * quando precisa. O pedido separado consumia o primeiro toque mostrando o
   * diálogo do sistema e voltava sem abrir a galeria — o usuário tocava de
   * novo para abrir de fato.
   *
   * A trava evita que dois toques rápidos enfileirem duas galerias.
   */
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // Estável: o gesto do arraste lê os callbacks de refs, mas uma função
  // nova a cada render ainda re-renderiza as linhas sem motivo.
  const onReorder = useCallback(
    (next: Place[]) => setSelected(next.map((p) => p.id)),
    [],
  );
  const picking = useRef(false);
  const pickCover = async () => {
    if (picking.current) return;
    picking.current = true;
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });
      if (!res.canceled && res.assets[0]) setCoverImage(res.assets[0].uri);
    } catch {
      Alert.alert('Não foi possível abrir a galeria', 'Verifique a permissão de fotos nos ajustes.');
    } finally {
      picking.current = false;
    }
  };

  const openPicker = () =>
    router.push({ pathname: '/review/search', params: { mode: 'picker' } });

  const save = () => {
    if (!canSave) return;
    const payload = {
      title: title.trim(),
      description: description.trim() || undefined,
      // Na edição, string vazia apaga a capa antiga e volta para a montagem.
      coverImage: coverImage || (listId ? '' : undefined),
      placeIds: selected,
      rankedPlaces: isRanked ? selected : [],
      isRanked,
      isPublic,
    };

    if (listId) {
      updateList(listId, payload);
      router.replace(`/collection/${listId}`);
      return;
    }

    const id = addList(payload);
    router.replace(`/collection/${id}`);
  };

  /**
   * Reordenar arrastando.
   *
   * A lista tinha duas setas por linha — subir e descer, um toque por
   * posição. Mover um lugar do fim para o topo numa lista de dez custava
   * nove toques. O `react-native-draggable-flatlist` já estava instalado e
   * não era usado em lugar nenhum.
   *
   * O arraste começa no toque longo sobre a alça, não em qualquer ponto da
   * linha: a linha inteira também é tocável (remover, abrir), e um arraste
   * que dispara em qualquer lugar rouba esses toques.
   */
  const renderRanked = useCallback(
    ({ item, index, isActive, drag }: ReorderRenderArgs<Place>) => {
      const position = index + 1;
      return (
        <View style={[styles.rankRow, isActive && styles.rankRowActive]}>
          <GestureDetector gesture={drag}>
            <View
              style={styles.dragHandle}
              accessibilityLabel={`Arrastar ${item.name} para reordenar`}
            >
              <DragHandleIcon color={colors.textTertiary} />
            </View>
          </GestureDetector>

          {isRanked && <Text style={styles.rankNum}>{position}</Text>}
          <PlaceImage place={item} style={styles.rankImg} borderRadius={10} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.rankName} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.rankMeta} numberOfLines={1}>
              {item.neighborhood}
              {item.cuisine[0] ? ` • ${cuisineLabel(item.cuisine[0])}` : ''}
            </Text>
          </View>
          {item.reviewCount > 0 && (
            <View style={styles.rankRating}>
              <Text style={styles.rankRatingText}>{item.averageOverallRating.toFixed(1)}</Text>
              <StarIcon size={12} color={colors.star} />
            </View>
          )}
          <Pressable onPress={() => toggle(item.id)} hitSlop={8} style={styles.rankRemove}>
            <CloseIcon size={15} color={colors.textTertiary} />
          </Pressable>
        </View>
      );
    },
    [isRanked, toggle],
  );

  const headerContent = (
    <View>
      {/* ---------------- capa ---------------- */}
      <Pressable
        onPress={pickCover}
        style={({ pressed }) => [styles.cover, { opacity: pressed ? 0.92 : 1 }]}
        accessibilityLabel={coverImage ? 'Trocar foto da capa' : 'Escolher foto da capa'}
      >
        <ListCover
          coverImage={coverImage}
          images={selected.map(
            (id) => (places.find((p) => p.id === id) ?? getPlaceById(id))?.coverImage,
          )}
          style={styles.coverFill}
        />
        <LinearGradient
          colors={['transparent', 'rgba(20,12,14,0.72)']}
          locations={[0.45, 1]}
          style={styles.coverScrim}
          pointerEvents="none"
        />
        <View style={styles.coverBtn}>
          <CameraIcon size={14} color={colors['charcoal-ink'] ?? colors.textPrimary} />
          <Text style={styles.coverBtnText}>Trocar capa</Text>
        </View>
      </Pressable>

      {/* ---------------- título ---------------- */}
      <View style={styles.field}>
        <View style={styles.fieldHead}>
          <Text style={styles.label}>Título da Lista</Text>
          <Text style={styles.counter}>{title.length} / {MAX_TITLE}</Text>
        </View>
        <TextInput
          value={title}
          onChangeText={(t) => setTitle(t.slice(0, MAX_TITLE))}
          placeholder="Ex.: Os melhores wine bars de SP"
          placeholderTextColor={colors.textTertiary}
          style={styles.input}
        />
      </View>

      <View style={styles.field}>
        <View style={styles.fieldHead}>
          <Text style={styles.label}>Proposta & Notas de Curadoria</Text>
          <Text style={styles.counter}>{description.length} / {MAX_DESCRIPTION}</Text>
        </View>
        <TextInput
          value={description}
          onChangeText={(t) => setDescription(t.slice(0, MAX_DESCRIPTION))}
          placeholder="O que une os lugares desta lista?"
          placeholderTextColor={colors.textTertiary}
          style={[styles.input, styles.textArea]}
          multiline
        />
      </View>

      {/* ---------------- lugares ---------------- */}
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>Lugares Selecionados</Text>
        <View style={styles.countChip}>
          <Text style={styles.countChipText}>{selected.length}</Text>
        </View>
      </View>

      <Pressable
        onPress={openPicker}
        style={({ pressed }) => [styles.searchTrigger, { opacity: pressed ? 0.8 : 1 }]}
      >
        <SearchIcon size={17} color={colors.textTertiary} />
        <Text style={styles.searchTriggerText}>Adicionar lugar</Text>
      </Pressable>
    </View>
  );

  const footerContent = (
    <View>
      <Pressable
        onPress={openPicker}
        style={({ pressed }) => [styles.addMore, { opacity: pressed ? 0.8 : 1 }]}
      >
        <PlusIcon size={16} color={colors['charcoal-ink'] ?? colors.textPrimary} />
        <Text style={styles.addMoreText}>Adicionar outro estabelecimento</Text>
      </Pressable>

      {/* ---------------- configurações ---------------- */}
      <Text style={[styles.sectionTitle, { marginTop: spacing.xl, marginBottom: spacing.md }]}>
        Configurações da Coleção
      </Text>

      <SettingRow
        icon={GlobeIcon}
        title="Lista Pública"
        description="Visível na aba de descobertas e no seu perfil"
        value={isPublic}
        onChange={setIsPublic}
      />
      <SettingRow
        icon={ListIcon}
        title="Lista Ranqueada"
        description="Exibe numeração ordinal e ordem de preferência dos lugares"
        value={isRanked}
        onChange={setIsRanked}
      />

      <View style={{ height: spacing['4xl'] }} />
    </View>
  );

  /*
   * A identidade de header e footer precisa ser estável: mudando a cada render,
   * o React remonta a subárvore e o teclado fecha a cada tecla digitada. Por
   * isso o componente é fixo e o conteúdo vem de um ref atualizado no render.
   */
/*
   * O cabeçalho e o rodapé vão como ELEMENTOS, direto.
   *
   * Antes eram componentes estáveis que liam `headerRef.current` durante o
   * render. O ref muda a cada tecla digitada no título, e o React não tem
   * como saber disso — o resultado era uma subárvore reconstruída fora do
   * ciclo normal, que cancelava toques em andamento. Era por isso que o
   * botão "Trocar capa" só respondia depois de várias tentativas.
   */

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Fechar, não voltar: montar uma lista é uma tarefa que se abandona. */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <CloseIcon size={22} color={colors['charcoal-ink'] ?? colors.textPrimary} />
        </Pressable>
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        {/*
          * ScrollView comum, não lista virtualizada.
          *
          * Uma lista curada tem dezenas de itens, não milhares — virtualizar
          * não compra nada aqui e custa a altura fixa de linha de que o
          * arraste precisa.
          */}
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {headerContent}

          <NomaReorderableList
            data={selectedPlaces}
            keyExtractor={(item) => item.id}
            rowHeight={ROW_HEIGHT}
            onReorder={onReorder}
            renderItem={renderRanked}
            scrollRef={scrollRef}
            style={styles.reorderList}
          />

          {footerContent}
        </ScrollView>

        <View style={styles.bottomBar}>
          <Pressable
            onPress={save}
            disabled={!canSave}
            style={({ pressed }) => [
              styles.publishBtn,
              { opacity: !canSave ? 0.45 : pressed ? 0.88 : 1 },
            ]}
          >
            <CollectionIcon size={18} color="#FFFFFF" />
            <Text style={styles.publishText}>{listId ? 'Salvar alterações' : 'Publicar'}</Text>
          </Pressable>
          <Text style={styles.bottomHint}>
            Você poderá alterar ou reordenar os lugares a qualquer momento.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Uma chave de configuração da lista: ícone, explicação e o interruptor. */
function SettingRow({
  icon: Icon,
  title,
  description,
  value,
  onChange,
}: {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  title: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingIcon}>
        <Icon size={18} color={colors.bordeaux ?? colors.accent} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDesc}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#D9D0C9', true: colors.primary ?? colors.bordeaux }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

const styles = themed((colors) => ({
  topBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  cover: {
    width: '100%',
    height: 172,
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: spacing.md,
    marginBottom: spacing.xl,
    backgroundColor: colors.surfaceAlt,
  },
  coverScrim: {
    ...({ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const),
  },
  coverBtn: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    // Véu escuro fixo, não `text.primary`: no tema escuro aquele token é
    // quase branco, e a etiqueta virava claro sobre claro.
    backgroundColor: dsTheme.onPhoto.veil,
  },
  coverBtnText: {
    ...typography['body-md'],
    color: dsTheme.onPhoto.text,
  },
  field: {
    marginBottom: spacing.xl,
  },
  fieldHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  counter: {
    ...typography['meta-data'],
    color: colors.textTertiary,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography['display-hero'],
    fontSize: 22,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  countChip: {
    minWidth: 24,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    alignItems: 'center',
    backgroundColor: colors['surface-container-high'] ?? colors.surfaceAlt,
  },
  countChipText: {
    ...typography['meta-data'],
    color: colors.textSecondary,
  },
  addMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 15,
    borderRadius: 12,
    marginTop: spacing.sm,
    backgroundColor: colors['surface-container'] ?? colors.surfaceAlt,
  },
  addMoreText: {
    ...typography['body-lg'],
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 14,
    marginBottom: spacing.sm,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
  },
  settingIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bordeauxSoft ?? colors.surfaceAlt,
  },
  settingTitle: {
    ...typography['body-lg'],
    fontSize: 16,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  settingDesc: {
    ...typography['body-md'],
    fontSize: 13,
    lineHeight: 18,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
    marginTop: 2,
  },
  bottomBar: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 0.5,
    borderTopColor: colors['divider-silk'] ?? colors.divider,
  },
  publishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: colors.primary ?? colors.bordeaux,
  },
  publishText: {
    ...typography['body-lg'],
    fontSize: 16,
    color: '#FFFFFF',
  },
  bottomHint: {
    ...typography['meta-data'],
    textAlign: 'center',
    color: colors.textTertiary,
    marginTop: spacing.sm,
  },
  coverPreview: {
    width: '100%',
    height: 160,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  coverFill: {
    width: '100%',
    height: '100%',
  },
  coverBadge: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20,16,14,0.6)',
  },
  coverRemove: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20,16,14,0.6)',
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.lg,
  },
  saveText: {
    ...typography.bodySmall,
    color: colors.accent,
    fontWeight: '400',
  },
  section: {
    marginTop: spacing.lg,
  },
  label: {
    ...typography.overline,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
  },
  hint: {
    ...typography.bodySmall,
    color: colors.textTertiary,
  },
  input: {
    ...typography.body,
    color: colors.textPrimary,
    height: 48,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  textArea: {
    height: 88,
    paddingTop: spacing.md,
    textAlignVertical: 'top',
  },
  privacyRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  toggleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  toggleLabel: {
    ...typography.body,
    color: colors.textPrimary,
  },
  handleIcon: {
    gap: 3,
    alignItems: 'center',
  },
  handleBar: {
    width: 18,
    height: 2,
    borderRadius: 1,
  },
  dragHandle: {
    width: 36,
    height: ROW_CARD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankRowActive: {
    opacity: 0.95,
  },
  // A lista começava colada no campo de busca; o respiro separa "adicionar"
  // de "organizar", que são duas tarefas diferentes.
  reorderList: {
    marginTop: spacing.xl,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    height: ROW_CARD,
    borderRadius: 14,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
  },
  rankRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  rankRatingText: {
    ...typography['body-md'],
    color: colors.bordeaux ?? colors.accent,
  },
  rankNum: {
    ...typography.h3,
    fontSize: 16,
    color: colors.accent,
    width: 20,
    textAlign: 'center',
  },
  rankImg: {
    width: 58,
    height: 58,
  },
  rankName: {
    ...typography['body-lg'],
    fontSize: 16,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  rankMeta: {
    ...typography['body-md'],
    fontSize: 13,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
    marginTop: 2,
  },
  rankRemove: {
    width: 36,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 44,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  search: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  searchTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  searchTriggerText: {
    ...typography.body,
    color: colors.textTertiary,
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
}));
