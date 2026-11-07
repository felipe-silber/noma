import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { styled, theme } from '../runtime';
import { radius, spacing } from '../tokens/layout';
import { typography } from '../tokens/typography';
import { NomaButton } from './NomaButton';

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
}

/**
 * Diálogo de confirmação — §7 `NomaDialog`.
 *
 * O §7 pede parcimônia: "usar com parcimônia; preferir bottom sheet para
 * escolhas extensas". Este componente é para uma pergunta de duas respostas
 * em que uma delas é difícil de desfazer — apagar uma lista, sair da conta.
 * Qualquer coisa com três opções ou um formulário é `NomaBottomSheet`.
 *
 * A ação destrutiva fica à direita, na posição de confirmação, mas em
 * vermelho e com verbo explícito ("Apagar", nunca "OK") — para ninguém
 * confirmar no automático.
 */
export function NomaDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
  destructive,
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      {/* Tocar fora cancela — nunca confirma. */}
      <Pressable style={styles.scrim} onPress={onCancel} accessibilityElementsHidden>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.copy}>
            <Text style={styles.title}>{title}</Text>
            {!!message && <Text style={styles.message}>{message}</Text>}
          </View>

          <View style={styles.actions}>
            <NomaButton
              label={cancelLabel}
              variant="secondary"
              onPress={onCancel}
              style={{ flex: 1 }}
            />
            <NomaButton
              label={confirmLabel}
              variant={destructive ? 'destructive' : 'primary'}
              onPress={onConfirm}
              style={{ flex: 1 }}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = styled((t) => ({
  scrim: {
    flex: 1,
    backgroundColor: t.overlay.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    gap: spacing.xl,
    padding: spacing.xl,
    borderRadius: radius.lg,
    backgroundColor: t.bg.surface,
    ...t.elevation.floating,
  },
  copy: {
    gap: spacing.sm,
  },
  title: {
    ...typography.h3,
    color: t.text.primary,
  },
  message: {
    ...typography.body,
    color: t.text.secondary,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
}));
