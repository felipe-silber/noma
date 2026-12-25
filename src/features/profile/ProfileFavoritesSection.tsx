import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { PlaceImage } from '@/components/RestaurantImage';
import { FAVORITES_MAX } from '@/features/favorites/types';
import { colors, fonts, space } from '@/theme';
import { SectionHeader } from '@/ui';
import type { Place } from '@/types';
import { ProfileEmptyCard } from './ProfileEmptyCard';
import { styled } from '@/design-system';

/**
 * Seção "Lugares favoritos" do Perfil.
 *  - com favoritos: carrossel de cartões 140×170 e, no próprio perfil, "Gerenciar ›";
 *  - sem favoritos, perfil PRÓPRIO: cartão vazio com "Adicionar favorito";
 *  - sem favoritos, perfil de OUTRA pessoa: a seção não aparece.
 */
export function ProfileFavoritesSection({ items, isOwner, userId }: { items: Place[]; isOwner: boolean; userId: string }) {
  if (items.length === 0 && !isOwner) return null;
  return (
    <View style={styles.wrap}>
      <SectionHeader
        title="Lugares favoritos"
        action={items.length > 0 ? (isOwner ? 'Gerenciar ›' : 'Ver tudo ›') : null}
        onAction={() =>
          isOwner ? router.push('/favorites' as Href) : router.push({ pathname: '/user/[id]/favorites', params: { id: userId } })
        }
        style={styles.pad}
      />
      {items.length === 0 ? (
        <ProfileEmptyCard
          icon="heart"
          title="Escolha seus favoritos"
          text={`Destaque até ${FAVORITES_MAX} lugares que você mais ama. Eles aparecem aqui, no topo do seu perfil.`}
          cta="Adicionar favorito"
          onPress={() => router.push('/favorites/add' as Href)}
        />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {items.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => router.push({ pathname: '/place/[id]', params: { id: p.id } })}
              accessibilityRole="button"
              accessibilityLabel={p.name}
              style={styles.card}
            >
              <PlaceImage place={p} borderRadius={20} style={styles.photo} />
              <Text numberOfLines={1} style={styles.name}>
                {p.name}
              </Text>
              <Text numberOfLines={1} style={styles.sub}>
                {p.neighborhood}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = styled(() => ({
  wrap: { gap: 14 },
  pad: { paddingHorizontal: space.screenX },
  row: { paddingHorizontal: space.screenX, gap: 12 },
  card: { width: 140, gap: 8 },
  photo: { width: 140, height: 170 },
  name: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  sub: { marginTop: -6, fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
}));
