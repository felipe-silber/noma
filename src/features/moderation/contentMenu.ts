import { ActionSheetIOS, Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { moderationService } from '@/api';
import type { ReportTarget } from '@/api/services/moderationService';

const NOUN: Record<ReportTarget, string> = {
  review: 'avaliação',
  list: 'lista',
  user: 'perfil',
};

interface ContentMenuOptions {
  kind: ReportTarget;
  id: string;
  /** Mostrado no topo da tela de denúncia: o nome do lugar, da lista, da pessoa. */
  label?: string;
  /** Quem publicou. Sem ele, o menu só oferece denunciar. */
  author?: { id: string; username: string };
  /** Chamado depois de um bloqueio — em geral, sair da tela do conteúdo. */
  onBlocked?: () => void;
  /** Mensagens de retorno, para o menu não depender de um provider de toast. */
  notify: { success: (m: string) => void; error: (m: string) => void };
}

/**
 * O menu "…" de conteúdo de outra pessoa: denunciar e bloquear.
 *
 * Exigido pela diretriz 1.2 da App Store para todo conteúdo de usuário. Uma
 * peça só para avaliação, lista e perfil, para as três telas oferecerem
 * exatamente as mesmas opções com os mesmos nomes.
 *
 * Folha de ações nativa no iOS; no Android, um alerta — o Android não tem
 * folha de ações nativa no React Native, e o alerta comporta três botões.
 */
export function showContentMenu(opts: ContentMenuOptions): void {
  const reportLabel = `Denunciar ${NOUN[opts.kind]}`;
  const blockLabel = opts.author ? `Bloquear @${opts.author.username}` : null;

  const report = () =>
    router.push({
      pathname: '/report',
      params: { targetType: opts.kind, targetId: opts.id, label: opts.label ?? '' },
    });

  const block = () => {
    if (!opts.author) return;
    const { id, username } = opts.author;
    Alert.alert(
      `Bloquear @${username}?`,
      'Vocês deixam de ver o conteúdo um do outro e de se seguir. Dá para desfazer em Configurações › Bloqueados.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Bloquear',
          style: 'destructive',
          onPress: () => {
            moderationService
              .block(id)
              .then(() => {
                opts.notify.success(`@${username} foi bloqueado.`);
                opts.onBlocked?.();
              })
              .catch(() => opts.notify.error('Não foi possível bloquear agora.'));
          },
        },
      ],
    );
  };

  if (Platform.OS === 'ios') {
    const options = ['Cancelar', reportLabel, ...(blockLabel ? [blockLabel] : [])];
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options,
        cancelButtonIndex: 0,
        destructiveButtonIndex: blockLabel ? 2 : undefined,
      },
      (index) => {
        if (index === 1) report();
        if (index === 2) block();
      },
    );
    return;
  }

  Alert.alert('Opções', undefined, [
    { text: 'Cancelar', style: 'cancel' },
    { text: reportLabel, onPress: report },
    ...(blockLabel ? [{ text: blockLabel, style: 'destructive' as const, onPress: block }] : []),
  ]);
}
