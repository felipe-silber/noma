import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, space } from '@/theme';
import { Icon, PrimaryButton, type IconName } from '@/ui';
import { styled } from '@/design-system';

/**
 * Cartão de seção vazia do Perfil (canvas: Vazio-Perfil-Sem-Listas), usado em
 * "Lugares favoritos" e em "Listas" quando o dono do perfil ainda não tem nada.
 *
 * A borda tracejada fica neste View e não no `Glass`: o `Glass` desenha a própria
 * borda por cima e apagaria o tracejado (a "armadilha" do guia do pacote).
 */
export function ProfileEmptyCard({
  icon,
  title,
  text,
  cta,
  onPress,
}: {
  icon: IconName;
  title: string;
  text: string;
  cta: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.outer}>
      <View style={styles.card}>
        <View style={styles.icon}>
          <Icon name={icon} size={24} color={colors.brand} strokeWidth={2} />
        </View>
        <View style={styles.copy}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.text}>{text}</Text>
        </View>
        <PrimaryButton label={cta} icon="plus" height={44} fontSize={14} compact onPress={onPress} />
      </View>
    </View>
  );
}

const styles = styled(() => ({
  outer: { paddingHorizontal: space.screenX },
  card: {
    borderRadius: 24,
    paddingVertical: 22,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    backgroundColor: colors.ghost,
  },
  icon: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.brandWash, alignItems: 'center', justifyContent: 'center' },
  copy: { gap: 4, alignItems: 'center' },
  title: { fontFamily: fonts.heading, fontSize: 18, color: colors.ink, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.inkSoft, textAlign: 'center' },
}));
