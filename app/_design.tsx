/**
 * Playground do kit de UI (Fase 1 do handoff). Ferramenta de desenvolvimento:
 * abra por deep link `noma:///_design`. Mostra cada componente de `src/ui`
 * para comparar com `noma-handoff/screens/app/*.png`.
 */
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, space } from '@/theme';
import {
  Avatar,
  AvatarStack,
  Chip,
  CommunityBars,
  EmptyState,
  Field,
  Glass,
  Label,
  PRICE_MAX,
  PriceRangeSlider,
  PrimaryButton,
  RatingRows,
  RoundButton,
  RoundButtonGroup,
  SecondaryButton,
  SectionHeader,
  Segmented,
  Sheet,
  StarInput,
  Stars,
  Switch,
  Wordmark,
  formatPrice,
  formatScore,
} from '@/ui';
import { styled } from '@/design-system';

const HIST = [2, 4, 7, 11, 15, 18, 20, 19, 16, 14, 12, 10, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 1, 2, 1];

export default function Playground() {
  const insets = useSafeAreaInsets();
  const [on, setOn] = useState(true);
  const [chip, setChip] = useState('4,0+');
  const [seg, setSeg] = useState<'places' | 'lists'>('places');
  const [rating, setRating] = useState(4.5);
  const [price, setPrice] = useState<[number, number]>([40, 150]);
  const [sheet, setSheet] = useState(false);
  const [text, setText] = useState('');

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 60 }]}>
        <View style={styles.row}>
          <RoundButton icon="back" accessibilityLabel="Voltar" onPress={() => router.back()} />
          <Wordmark />
          <RoundButton icon="bell" accessibilityLabel="Notificações" badge />
        </View>

        <SectionHeader title="Botões" onAction={() => {}} />
        <PrimaryButton label="Publicar avaliação" />
        <PrimaryButton label="Avaliar este lugar" icon="plus" />
        <View style={styles.row}>
          <SecondaryButton label="Rota" icon="pin" style={styles.flex1} />
          <SecondaryButton label="Ligar" icon="phone" style={styles.flex1} />
        </View>

        <View style={styles.photo}>
          <View style={styles.row}>
            <RoundButton icon="back" variant="clear" accessibilityLabel="Voltar" />
            <RoundButtonGroup
              items={[
                { icon: 'bookmark', accessibilityLabel: 'Salvar' },
                { icon: 'share', accessibilityLabel: 'Compartilhar' },
              ]}
            />
          </View>
          <Glass variant="dark" radius={18} style={styles.badge}>
            <Text style={styles.onPhoto}>Aberto até 23h</Text>
          </Glass>
        </View>

        <SectionHeader title="Chips e switch" />
        <View style={styles.row}>
          {['Qualquer', '3,5+', '4,0+', '4,5+'].map((l, i) => (
            <Chip key={l} label={l} star={i > 0} selected={chip === l} onPress={() => setChip(l)} fill />
          ))}
        </View>
        <View style={styles.row}>
          <Text style={styles.body}>Só onde amigos foram</Text>
          <Switch value={on} onValueChange={setOn} accessibilityLabel="Só onde amigos foram" />
        </View>
        <Segmented
          value={seg}
          onChange={setSeg}
          segments={[
            { key: 'places', label: 'Lugares · 24', icon: 'bookmark' },
            { key: 'lists', label: 'Listas · 9', icon: 'listRanked' },
          ]}
        />

        <SectionHeader title="Estrelas" />
        <Stars value={4.2} size={16} />
        <Text style={styles.body}>{formatScore(rating)}</Text>
        <StarInput value={rating} onChange={setRating} />
        <RatingRows food={4.7} service={4.4} ambience={4.6} />
        <CommunityBars food={4.7} service={4.4} ambience={4.6} />

        <SectionHeader title="Preço" />
        <View style={styles.row}>
          <Label>Preço por pessoa</Label>
          <Text style={styles.price}>
            {formatPrice(price[0])} – {formatPrice(price[1])}
          </Text>
        </View>
        <PriceRangeSlider
          low={price[0]}
          high={Math.min(price[1], PRICE_MAX)}
          histogram={HIST}
          onChange={(l, h) => setPrice([l, h])}
        />

        <SectionHeader title="Campos e avatar" />
        <Field label="E-mail ou nome de usuário" placeholder="voce@email.com" value={text} onChangeText={setText} />
        <Field label="Senha" placeholder="Sua senha" password />
        <View style={styles.row}>
          <Avatar name="Felipe Silber" size={44} />
          <AvatarStack
            people={[
              { id: '1', name: 'Ana' },
              { id: '2', name: 'Bruno' },
              { id: '3', name: 'Carla' },
            ]}
            total={5}
          />
        </View>

        <PrimaryButton label="Abrir sheet" onPress={() => setSheet(true)} />
        <EmptyState
          icon="bookmark"
          title="Nada salvo ainda"
          text="Toque no marcador de um lugar ou de uma lista para guardar aqui e decidir depois."
          action={{ label: 'Explorar lugares', onPress: () => {} }}
        />
      </ScrollView>

      <Sheet visible={sheet} onClose={() => setSheet(false)}>
        <View style={styles.sheetBody}>
          <Text style={styles.sheetTitle}>Filtros</Text>
          <Text style={styles.body}>Arraste a alça para baixo para fechar.</Text>
          <PrimaryButton label="Fechar" onPress={() => setSheet(false)} />
        </View>
      </Sheet>
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  scroll: { paddingHorizontal: space.screenX, gap: 18 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  flex1: { flex: 1 },
  photo: { height: 220, borderRadius: 28, backgroundColor: colors.brandDeep, padding: 16, justifyContent: 'space-between' },
  badge: { alignSelf: 'flex-start', height: 36, paddingHorizontal: 14, justifyContent: 'center' },
  onPhoto: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.white },
  body: { fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  price: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.brand },
  sheetBody: { padding: 20, gap: 16 },
  sheetTitle: { fontFamily: fonts.heading, fontSize: 26, color: colors.ink },
}));
