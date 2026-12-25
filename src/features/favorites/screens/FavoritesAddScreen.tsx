import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { favoritesService } from '@/api/services/favoritesService';
import { PlaceImage } from '@/components/RestaurantImage';
import { useToast } from '@/store/ToastContext';
import { colors, fonts } from '@/theme';
import { Chip, Glass, Icon, TopBar } from '@/ui';
import { useFavorites } from '../favoritesStore';
import { placeMeta } from '../components/FavoriteRow';
import { FAVORITES_MAX, type CandidateTab, type FavoriteCandidate } from '../types';
import { styled } from '@/design-system';

const TABS: { key: CandidateTab; label: string }[] = [
  { key: 'saved', label: 'Salvos' },
  { key: 'visited', label: 'Visitados' },
  { key: 'suggested', label: 'Sugeridos' },
];

const EMPTY: Record<CandidateTab, string> = {
  saved: 'Você ainda não salvou lugares. Salve um lugar para escolhê-lo aqui.',
  visited: 'Avalie lugares para escolhê-los aqui.',
  suggested: 'Ainda não temos sugestões. Siga amigos para ver o que eles amam.',
};

/** Canvas: Favoritos-Adicionar. Rota: /favorites/add. */
export function FavoritesAddScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const f = useFavorites();
  const [tab, setTab] = useState<CandidateTab>('saved');
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  // A seleção sobrevive à troca de aba.
  const [picked, setPicked] = useState<FavoriteCandidate[]>([]);
  const [saving, setSaving] = useState(false);

  // A busca espera a pessoa parar de digitar.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 350);
    return () => clearTimeout(timer);
  }, [query]);

  const searching = term.length >= 2;
  const key = `${tab}|${searching ? term : ''}`;
  const [result, setResult] = useState<{ key: string; rows: FavoriteCandidate[] } | null>(null);
  useEffect(() => {
    let alive = true;
    favoritesService
      .candidates(tab, searching ? term : undefined)
      .then((rows) => alive && setResult({ key, rows }))
      .catch(() => alive && setResult({ key, rows: [] }));
    return () => {
      alive = false;
    };
    // `key` já resume tab e termo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const loading = result?.key !== key;
  const rows = result?.key === key ? result.rows : [];

  const k = picked.length;
  const full = k >= f.remaining; // já escolheu tudo que cabe
  const toggle = (c: FavoriteCandidate) =>
    setPicked((p) => (p.some((x) => x.id === c.id) ? p.filter((x) => x.id !== c.id) : full ? p : [...p, c]));

  const confirm = async () => {
    if (saving || k === 0) return;
    setSaving(true);
    try {
      await f.add(picked);
      router.replace('/favorites' as Href);
    } catch {
      toast.showError(`Não foi possível adicionar. Você pode ter até ${FAVORITES_MAX} favoritos.`);
    } finally {
      setSaving(false);
    }
  };

  const remainingLabel = `${f.remaining} ${f.remaining === 1 ? 'lugar' : 'lugares'}`;

  return (
    <View style={styles.screen}>
      <TopBar title="Favoritos" />
      <View style={styles.body}>
        <View style={styles.head}>
          <Text style={styles.h1}>Adicionar favorito</Text>
          <Text style={styles.p}>
            Você ainda pode adicionar {remainingLabel} ({f.count} de {FAVORITES_MAX} usados).
          </Text>
        </View>

        <View style={styles.pad}>
          <Glass variant="light" radius={26} style={styles.search}>
            <Icon name="search" size={20} color={colors.inkMuted} strokeWidth={2} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar um lugar"
              placeholderTextColor={colors.inkMuted}
              selectionColor={colors.brand}
              autoCorrect={false}
              returnKeyType="search"
              style={styles.input}
              accessibilityLabel="Buscar um lugar"
            />
          </Glass>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={styles.tabsRow}>
          {TABS.map((t) => (
            <Chip key={t.key} label={t.label} selected={tab === t.key && !searching} onPress={() => { setQuery(''); setTab(t.key); }} />
          ))}
        </ScrollView>

        <FlatList
          data={rows}
          keyExtractor={(r) => r.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 130 }]}
          ListEmptyComponent={
            loading ? undefined : (
              <Text style={styles.empty}>{searching ? 'Nenhum lugar encontrado.' : EMPTY[tab]}</Text>
            )
          }
          renderItem={({ item, index }) => {
            const on = picked.some((x) => x.id === item.id);
            const blocked = !on && full;
            return (
              <View style={[styles.row, index > 0 && styles.rowDivider]}>
                <PlaceImage place={item} borderRadius={16} style={styles.photo} />
                <View style={styles.rowText}>
                  <Text numberOfLines={1} style={styles.name}>
                    {item.name}
                  </Text>
                  <Text numberOfLines={1} style={styles.meta}>
                    {placeMeta(item)}
                  </Text>
                  {item.hint ? <Text style={styles.hint}>{item.hint}</Text> : null}
                </View>
                <Pressable
                  onPress={() => toggle(item)}
                  disabled={blocked}
                  accessibilityRole="checkbox"
                  accessibilityLabel={`${on ? 'Desmarcar' : 'Escolher'} ${item.name}`}
                  accessibilityState={{ checked: on, disabled: blocked }}
                  style={[styles.toggle, { backgroundColor: on ? colors.brand : colors.brandWash, opacity: blocked ? 0.35 : 1 }]}
                >
                  <Icon name={on ? 'check' : 'plus'} size={20} color={on ? colors.onFill : colors.brand} strokeWidth={on ? 2.6 : 2.3} />
                </Pressable>
              </View>
            );
          }}
        />
      </View>

      {/* Botão fixo na base, em vidro. */}
      <Glass variant="light" radius={32} style={[styles.bar, { bottom: Math.max(insets.bottom, 24) }]}>
        <Pressable
          disabled={k === 0 || saving}
          onPress={confirm}
          accessibilityRole="button"
          style={[styles.cta, { backgroundColor: k === 0 ? colors.brandWash : colors.brand }]}
        >
          <Text style={[styles.ctaText, { color: k === 0 ? colors.inkFaint : colors.onFill }]}>
            {k === 0
              ? `Escolha até ${remainingLabel}`
              : `Adicionar ${k} ${k === 1 ? 'favorito' : 'favoritos'}`}
          </Text>
        </Pressable>
      </Glass>
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  body: { flex: 1, gap: 18, paddingTop: 4 },
  head: { paddingHorizontal: 20, gap: 4 },
  pad: { paddingHorizontal: 20 },
  h1: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 33, letterSpacing: -0.3, color: colors.ink },
  p: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft },
  search: { height: 52, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  tabs: { flexGrow: 0 },
  tabsRow: { paddingHorizontal: 20, gap: 12 },
  listContent: { paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingLeft: 4, paddingRight: 4 },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  photo: { width: 52, height: 52 },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  hint: { fontFamily: fonts.body, fontSize: 11, color: colors.inkFaint },
  toggle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  empty: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkMuted, textAlign: 'center', paddingTop: 36, paddingHorizontal: 24 },
  bar: { position: 'absolute', left: 16, right: 16, padding: 6 },
  cta: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  ctaText: { fontFamily: fonts.bodySemi, fontSize: 15 },
}));
