import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { space } from '@/theme';
import { SectionHeader } from '@/ui';
import { ProfileEmptyCard } from './ProfileEmptyCard';

/**
 * Seção "Listas" do Perfil. Só o ESTADO VAZIO é novo: com listas, passe o
 * carrossel de `ListCard` que já existe em `children`. No perfil de outra pessoa
 * sem listas, a seção não aparece.
 */
export function ProfileListsSection({
  count,
  isOwner,
  userId,
  children,
}: {
  userId: string;
  count: number;
  isOwner: boolean;
  children?: React.ReactNode;
}) {
  if (count === 0 && !isOwner) return null;
  return (
    <View style={styles.wrap}>
      <SectionHeader
        title="Listas"
        action={count > 0 ? 'Ver tudo ›' : null}
        onAction={() =>
          isOwner ? router.push('/my-lists' as Href) : router.push({ pathname: '/user/[id]/lists', params: { id: userId } })
        }
        style={styles.pad}
      />
      {count === 0 ? (
        <ProfileEmptyCard
          icon="list"
          title="Crie sua primeira lista"
          text="Reúna lugares por ocasião, como “Brunch de domingo” ou “Primeiro encontro”, e compartilhe com amigos."
          cta="Criar lista"
          onPress={() => router.push('/list/new' as Href)}
        />
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  pad: { paddingHorizontal: space.screenX },
});
