import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { layout, radius, spacing, styled, typography } from '@/design-system';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState } from '@/components/EmptyState';
import { Avatar } from '@/components/Avatar';
import { ScreenLoader } from '@/components/ScreenLoader';
import { UserIcon } from '@/components/icons/Icons';
import { moderationService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { useToast } from '@/store/ToastContext';
import { theme } from '@/design-system';
import type { User } from '@/types';

const NONE: User[] = [];

/**
 * Quem a pessoa bloqueou, com o desbloqueio.
 *
 * O bloqueio esconde o perfil bloqueado da busca, então sem esta tela não
 * haveria caminho de volta — e um bloqueio que não se desfaz assusta quem
 * hesita em usar.
 */
export default function BlockedUsersScreen() {
  const toast = useToast();
  const { data, initialLoading, refetch, loading: fetching } = useApiData(() => moderationService.listBlocked(), NONE);
  const refresh = useRefresh([{ refetch, loading: fetching }]);

  const unblock = async (user: User) => {
    try {
      await moderationService.unblock(user.id);
      toast.showSuccess(`@${user.username} foi desbloqueado.`);
      refetch();
    } catch {
      toast.showError('Não foi possível desbloquear agora.');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader showBack title="Bloqueados" />
      {initialLoading ? (
        <ScreenLoader />
      ) : data.length === 0 ? (
        <EmptyState
          icon={<UserIcon size={26} color={theme.text.muted} />}
          title="Ninguém bloqueado"
          text="Quem você bloquear aparece aqui, e daqui dá para desfazer."
        />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} refreshControl={refresh.control}>
          <Text style={styles.note}>
            Vocês não veem o conteúdo um do outro. Desbloquear não refaz o seguir.
          </Text>
          <View style={styles.card}>
            {data.map((user, i) => (
              <View key={user.id} style={[styles.row, i > 0 && styles.rowDivided]}>
                <Avatar uri={user.avatar} size={40} />
                <View style={styles.body}>
                  <Text style={styles.name} numberOfLines={1}>{user.name}</Text>
                  <Text style={styles.username} numberOfLines={1}>@{user.username}</Text>
                </View>
                <Pressable
                  onPress={() => unblock(user)}
                  accessibilityRole="button"
                  accessibilityLabel={`Desbloquear @${user.username}`}
                  style={({ pressed }) => [styles.unblock, { opacity: pressed ? 0.7 : 1 }]}
                >
                  <Text style={styles.unblockText}>Desbloquear</Text>
                </Pressable>
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = styled((t) => ({
  container: { flex: 1, backgroundColor: t.bg.canvas },
  scroll: { paddingHorizontal: layout.screenPaddingH, paddingTop: spacing.lg, gap: spacing.md },
  note: { ...typography.caption, color: t.text.muted },
  card: {
    backgroundColor: t.bg.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  rowDivided: { borderTopWidth: layout.hairline, borderTopColor: t.border.subtle },
  body: { flex: 1, minWidth: 0 },
  name: { ...typography.bodyMedium, color: t.text.primary },
  username: { ...typography.caption, color: t.text.secondary },
  unblock: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.border.strong,
  },
  unblockText: { ...typography.caption, color: t.text.primary },
}));
