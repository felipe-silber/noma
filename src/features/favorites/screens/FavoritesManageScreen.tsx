import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenLoader } from '@/components/ScreenLoader';
import { useToast } from '@/store/ToastContext';
import { colors, fonts } from '@/theme';
import { EmptyState, Glass, Icon, PrimaryButton, TopBar } from '@/ui';
import { useFavorites } from '../favoritesStore';
import { FAVORITES_MAX, HEART_ON_PLACE_PAGE } from '../types';
import { FavoriteRow } from '../components/FavoriteRow';
import { HowToAdd } from '../components/HowToAdd';
import { styled } from '@/design-system';

/**
 * Canvas: Favoritos-Gerenciar (com itens) e Favoritos-Vazio (sem itens). Rota: /favorites.
 * Cabeçalho do app (voltar + pílula "Favoritos"); a barra de baixo tem "Concluído".
 */
export function FavoritesManageScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const f = useFavorites();

  const run = (action: () => Promise<unknown>) =>
    action().catch(() => toast.showError('Não foi possível atualizar os favoritos.'));

  if (!f.loaded) {
    return (
      <View style={styles.screen}>
        <TopBar title="Favoritos" />
        <ScreenLoader />
      </View>
    );
  }

  // ---- sem favoritos: Favoritos-Vazio
  if (f.count === 0) {
    return (
      <View style={styles.screen}>
        <TopBar title="Favoritos" />
        <EmptyState
          icon="heart"
          title="Você ainda não tem favoritos"
          text={`Escolha até ${FAVORITES_MAX} lugares que você mais ama. Eles ficam em destaque no seu perfil. ${
            HEART_ON_PLACE_PAGE ? 'Toque no coração em qualquer estabelecimento ou adicione por aqui.' : 'Adicione por aqui.'
          }`}
          action={{ label: 'Adicionar favorito', onPress: () => router.push('/favorites/add' as Href) }}
          secondary={{ label: 'Explorar lugares', onPress: () => router.navigate('/(tabs)/explore') }}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopBar title="Favoritos" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 120 }]}
      >
        <View style={styles.head}>
          <View style={styles.headRow}>
            <Text style={styles.label}>PERFIL · FAVORITOS</Text>
            <Glass variant="light" radius={14} style={styles.count}>
              <Text style={styles.countText}>
                {f.count} de {FAVORITES_MAX}
              </Text>
            </Glass>
          </View>
          <Text style={styles.h1}>Seus lugares favoritos</Text>
          <Text style={styles.p}>
            Aparecem no topo do seu perfil, na ordem abaixo. Escolha até {FAVORITES_MAX} lugares.
          </Text>
        </View>

        <Glass variant="light" radius={24} style={styles.list}>
          {f.items.map((place, i) => (
            <FavoriteRow
              key={place.id}
              place={place}
              index={i}
              onMoveUp={() => run(() => f.moveUp(i))}
              onRemove={() => run(() => f.remove(place.id))}
            />
          ))}
        </Glass>

        {f.isFull ? (
          <View style={styles.full}>
            <Text style={styles.fullText}>Limite de {FAVORITES_MAX} favoritos. Remova um para adicionar outro.</Text>
          </View>
        ) : (
          <Pressable onPress={() => router.push('/favorites/add' as Href)} accessibilityRole="button" style={styles.add}>
            <Icon name="plus" size={18} color={colors.brand} strokeWidth={2.2} />
            <Text style={styles.addText}>Adicionar favorito</Text>
          </Pressable>
        )}

        <HowToAdd />
      </ScrollView>

      {/* Barra de ação em vidro, colada na base. */}
      <Glass variant="light" radius={32} style={[styles.bar, { bottom: Math.max(insets.bottom, 24) }]}>
        <PrimaryButton label="Concluído" icon="check" height={52} onPress={() => router.back()} />
      </Glass>
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  scroll: { paddingTop: 8, paddingHorizontal: 20, gap: 20 },
  head: { gap: 6 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: fonts.bodySemi, fontSize: 12, letterSpacing: 0.96, color: colors.inkMuted },
  count: { height: 28, paddingHorizontal: 12, justifyContent: 'center' },
  countText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.brand },
  h1: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 33, letterSpacing: -0.3, color: colors.ink },
  p: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  list: { overflow: 'hidden' },
  add: {
    height: 56,
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addText: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.brand },
  full: { height: 56, borderRadius: 20, backgroundColor: colors.brandWash, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  fullText: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted, textAlign: 'center' },
  bar: { position: 'absolute', left: 16, right: 16, padding: 6 },
}));
