import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { themed, colors, radius, spacing, typography } from '@/theme';
import { Companion, User } from '@/types';
import { Avatar } from './Avatar';
import SearchBar from './SearchBar';
import { CloseIcon, PlusIcon } from './icons/Icons';
import { friends as seedFriends, getUserById } from '@/data/users';
import { registerUsers, runtimeFriends } from '@/data/runtime';
import { profileService } from '@/api';
import { USE_MOCKS } from '@/api/config';
import { useApp } from '@/store/AppContext';

/** Espera entre as teclas antes de buscar no backend. */
const SEARCH_DEBOUNCE_MS = 250;

interface Props {
  value: Companion[];
  onChange: (companions: Companion[]) => void;
  /** Avatar diameter for both the picked friends and the "+" circle. */
  size?: number;
}

/**
 * "Com quem eu fui?" — a row of picked friends followed by a dashed "+" circle.
 * Tapping "+" reveals a search field; picking a result adds their avatar to the
 * row. Tapping a picked avatar removes it.
 *
 * Sem busca, sugere quem o usuário segue; digitando, busca qualquer usuário do
 * noma no backend (por @ ou nome).
 */
export function CompanionPicker({ value, onChange, size = 48 }: Props) {
  const { user: me } = useApp();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);

  // O cache de "seguindo" é preenchido depois do login; o seed só vale com mocks.
  const following = runtimeFriends() ?? (USE_MOCKS ? seedFriends : []);
  const term = query.trim();

  useEffect(() => {
    if (!term) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(() => {
      profileService
        .search(term, 1, 10)
        .then((res) => {
          if (cancelled) return;
          // Registra para o avatar aparecer depois (aqui e no detalhe do review).
          registerUsers(res.data);
          setSearchResults(res.data);
        })
        .catch(() => {
          if (cancelled) return;
          // Sem API, cai para um filtro local em quem o usuário segue.
          const q = term.toLowerCase().replace(/^@/, '');
          setSearchResults(
            following.filter(
              (f) => f.name.toLowerCase().includes(q) || f.username.toLowerCase().includes(q),
            ),
          );
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // `following` é lido do cache a cada render; a busca só depende do termo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const picked = useMemo(
    () => value.map((c) => ({ ...c, avatar: c.id ? getUserById(c.id)?.avatar : undefined })),
    [value],
  );

  const results = useMemo(
    () =>
      (term ? searchResults : following).filter(
        (u) => u.id !== me.id && !value.some((c) => c.id === u.id),
      ),
    [term, searchResults, following, me.id, value],
  );

  const add = (friend: User) => {
    registerUsers([friend]);
    onChange([...value, { id: friend.id, name: friend.name }]);
    setQuery('');
    setOpen(false);
  };

  const remove = (companion: Companion) => {
    onChange(value.filter((c) => (companion.id ? c.id !== companion.id : c.name !== companion.name)));
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {picked.map((c) => (
          <Pressable
            key={c.id ?? c.name}
            onPress={() => remove(c)}
            style={({ pressed }) => [styles.pickedWrap, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Avatar uri={c.avatar} size={size} bordered />
            <View style={styles.removeBadge}>
              <CloseIcon size={9} color={colors.textInverse} />
            </View>
          </Pressable>
        ))}

        <Pressable
          onPress={() => setOpen((v) => !v)}
          style={({ pressed }) => [
            styles.addCircle,
            { width: size, height: size, borderRadius: size / 2, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <PlusIcon size={18} color={colors.bordeaux ?? colors.accent} />
        </Pressable>
      </View>

      {open && (
        <View style={styles.searchBlock}>
          <SearchBar
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar por nome ou @"
            autoFocus
            onClear={() => setQuery('')}
          />
          <View style={styles.results}>
            {searching ? (
              <ActivityIndicator style={styles.loader} color={colors.bordeaux ?? colors.accent} />
            ) : results.length === 0 ? (
              <Text style={styles.empty}>
                {term
                  ? 'Nenhum usuário encontrado.'
                  : 'Digite o nome ou @ de quem foi com você.'}
              </Text>
            ) : (
              results.slice(0, 6).map((f) => (
                <Pressable
                  key={f.id}
                  onPress={() => add(f)}
                  style={({ pressed }) => [styles.resultRow, { opacity: pressed ? 0.7 : 1 }]}
                >
                  <Avatar uri={f.avatar} size={32} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.resultName} numberOfLines={1}>{f.name}</Text>
                    <Text style={styles.resultHandle} numberOfLines={1}>@{f.username}</Text>
                  </View>
                </Pressable>
              ))
            )}
          </View>
        </View>
      )}
    </View>
  );
}

export default CompanionPicker;

const styles = themed((colors) => ({
  wrap: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  pickedWrap: {
    position: 'relative',
  },
  removeBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.bordeaux ?? colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background,
  },
  addCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.bordeaux ?? colors.accent,
    backgroundColor: colors.surface,
  },
  searchBlock: {
    gap: spacing.sm,
  },
  results: {
    gap: spacing.xs,
  },
  loader: {
    paddingVertical: spacing.md,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resultName: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '400',
  },
  resultHandle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  empty: {
    ...typography.caption,
    color: colors.textTertiary,
    paddingVertical: spacing.sm,
  },
}));
