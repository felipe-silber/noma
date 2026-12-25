/**
 * Modal "Ajude a construir o noma": convida quem usa o app, neste começo, a
 * contribuir com o catálogo. Cada linha leva para algo que o app já faz hoje —
 * nada aqui promete um recurso que não existe.
 *
 * O texto fala a verdade: o catálogo vem de dados abertos e está sendo
 * conferido bairro a bairro, e as pessoas são quem mais o melhora.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { colors, fonts } from '@/theme';
import { Icon, PrimaryButton, RoundButton, Sheet, type IconName } from '@/ui';
import { styled } from '@/design-system';

interface Way {
  icon: IconName;
  title: string;
  text: string;
  /** Sem `go`, a linha só explica (corrigir exige abrir um lugar primeiro). */
  go?: () => void;
}

export function ContributeSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const open = (path: Parameters<typeof router.push>[0]) => () => {
    onClose();
    router.push(path);
  };

  const ways: Way[] = [
    {
      icon: 'star',
      title: 'Avalie um lugar onde você já foi',
      text: 'Cada avaliação mostra que o lugar existe e ajuda seus amigos a decidir onde ir.',
      go: open('/review/search'),
    },
    {
      icon: 'plus',
      title: 'Adicione um lugar que está faltando',
      text: 'Não achou na busca? Toque em “Ver mais lugares” e escolha o certo.',
      go: open('/search'),
    },
    {
      icon: 'flag',
      title: 'Corrija o que estiver errado',
      text: 'Abra o lugar e, no fim da página, toque em “Sugerir correção ou avisar que fechou”.',
    },
    {
      icon: 'camera',
      title: 'Mande fotos nas suas avaliações',
      text: 'Suas fotos aparecem na página do lugar, junto das avaliações, e ajudam quem ainda não foi.',
      go: open('/review/search'),
    },
    {
      icon: 'users',
      title: 'Chame quem você confia',
      text: 'O noma funciona melhor com amigos por perto. Encontre e siga as pessoas.',
      go: open({ pathname: '/search', params: { tab: 'people' } }),
    },
  ];

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      accessibilityLabel="Ajude a construir o noma"
      header={
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title} accessibilityRole="header">
              Ajude a construir o noma
            </Text>
            <Text style={styles.lead}>
              O noma está começando. Os lugares vêm de dados abertos e estamos conferindo bairro a bairro — mas
              quem melhor conhece a cidade é você.
            </Text>
          </View>
          <RoundButton icon="close" size={40} accessibilityLabel="Fechar" onPress={onClose} />
        </View>
      }
    >
      <View style={styles.list}>
        {ways.map((w) => (
          <Pressable
            key={w.title}
            onPress={w.go}
            disabled={!w.go}
            accessibilityRole={w.go ? 'button' : 'text'}
            accessibilityLabel={`${w.title}. ${w.text}`}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.iconWrap}>
              <Icon name={w.icon} size={20} color={colors.brand} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{w.title}</Text>
              <Text style={styles.rowBody}>{w.text}</Text>
            </View>
            {w.go ? <Icon name="chevronRight" size={18} color={colors.inkMuted} /> : null}
          </Pressable>
        ))}
      </View>
      <View style={styles.footer}>
        <PrimaryButton label="Avaliar um lugar agora" height={52} onPress={open('/review/search')} />
        <Text style={styles.thanks}>Obrigado por ajudar a deixar o noma mais fiel à cidade.</Text>
      </View>
    </Sheet>
  );
}

const styles = styled(() => ({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 22, paddingBottom: 10 },
  headerText: { flex: 1, gap: 6 },
  title: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 28, color: colors.ink },
  lead: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  list: { paddingHorizontal: 14, paddingTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingHorizontal: 8, borderRadius: 20 },
  pressed: { backgroundColor: colors.brandTint },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandTint,
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  rowBody: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.inkMuted },
  footer: { paddingHorizontal: 22, paddingTop: 12, gap: 10 },
  thanks: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.inkMuted, textAlign: 'center' },
}));
