import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { layout, radius, spacing, styled, theme, typography } from '@/design-system';
import { ScreenHeader } from '@/components/ScreenHeader';
import { CheckIcon } from '@/components/icons/Icons';
import { moderationService } from '@/api';
import type { ReportReason, ReportTarget } from '@/api/services/moderationService';
import { useToast } from '@/store/ToastContext';

const OPTIONS: { id: ReportReason; label: string; hint: string }[] = [
  { id: 'offensive', label: 'Ofensivo ou impróprio', hint: 'Discurso de ódio, conteúdo sexual, violência.' },
  { id: 'harassment', label: 'Assédio', hint: 'Ataque a uma pessoa ou perseguição.' },
  { id: 'fake', label: 'Falso', hint: 'Avaliação de quem não foi, comprada ou de concorrente.' },
  { id: 'spam', label: 'Spam', hint: 'Propaganda, links ou texto repetido.' },
  { id: 'other', label: 'Outra coisa', hint: 'Conte no campo abaixo.' },
];

const TITLES: Record<ReportTarget, string> = {
  review: 'Denunciar avaliação',
  list: 'Denunciar lista',
  user: 'Denunciar perfil',
};

/**
 * Denúncia de conteúdo de usuário — avaliação, lista ou perfil.
 *
 * Existe pela diretriz 1.2 da App Store. A denúncia vai para uma fila que
 * precisa ser tratada em até 24 horas; o texto final da tela promete isso
 * porque é o compromisso assumido com a Apple, não um enfeite.
 *
 * Bloquear não fica aqui: é outra decisão, com outro efeito (some da sua
 * vista na hora), e mora no menu de quem publicou.
 */
export default function ReportScreen() {
  const { targetType, targetId, label } = useLocalSearchParams<{
    targetType: ReportTarget;
    targetId: string;
    label?: string;
  }>();
  const toast = useToast();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const needsMessage = reason === 'other';
  const canSend = !!reason && !sending && (!needsMessage || message.trim().length >= 3);

  const send = async () => {
    if (!canSend || !reason || !targetId || !targetType) return;
    setSending(true);
    try {
      await moderationService.report({
        targetType,
        targetId,
        reason,
        message: message.trim() || undefined,
      });
      toast.showSuccess('Denúncia enviada. Vamos analisar em até 24 horas.');
      router.back();
    } catch {
      toast.showError('Não foi possível enviar agora. Tente de novo.');
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        showBack
        title={TITLES[targetType ?? 'review']}
        right={
          <Pressable onPress={send} disabled={!canSend} hitSlop={8} accessibilityRole="button">
            <Text style={[styles.send, { opacity: canSend ? 1 : 0.4 }]}>
              {sending ? 'Enviando…' : 'Enviar'}
            </Text>
          </Pressable>
        }
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {!!label && <Text style={styles.target}>{label}</Text>}
          <Text style={styles.label}>O que há de errado?</Text>
          <View style={{ gap: spacing.sm }}>
            {OPTIONS.map((option) => {
              const active = reason === option.id;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => setReason(option.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.option,
                    active && styles.optionActive,
                    { opacity: pressed ? 0.8 : 1 },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optionLabel}>{option.label}</Text>
                    <Text style={styles.optionHint}>{option.hint}</Text>
                  </View>
                  <View style={[styles.radio, active && styles.radioActive]}>
                    {active && <CheckIcon size={12} color={theme.text.onAccent} />}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.label, { marginTop: spacing.xl }]}>
            {needsMessage ? 'Conte o que aconteceu' : 'Algum detalhe? (opcional)'}
          </Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="O que nos ajuda a entender o problema"
            placeholderTextColor={theme.text.muted}
            style={styles.input}
            multiline
            maxLength={500}
          />

          <Text style={styles.footnote}>
            Quem publicou não fica sabendo quem denunciou. Se quiser também parar de ver o conteúdo
            dessa pessoa, use “Bloquear” no menu do perfil ou da avaliação.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = styled((t) => ({
  container: { flex: 1, backgroundColor: t.bg.canvas },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.lg,
    paddingBottom: spacing['4xl'],
  },
  send: { ...typography.bodyLg, fontSize: 15, fontWeight: '400', color: t.accent.ink },
  target: { ...typography.cardTitle, color: t.text.primary, marginBottom: spacing.lg },
  label: { ...typography.micro, color: t.text.muted, marginBottom: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: t.border.subtle,
    backgroundColor: t.bg.surface,
  },
  optionActive: { borderColor: t.accent.ink },
  optionLabel: { ...typography.bodyLg, fontWeight: '400', color: t.text.primary },
  optionHint: { ...typography.body, color: t.text.secondary, marginTop: 2 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: t.border.strong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { backgroundColor: t.accent.ink, borderColor: t.accent.ink },
  input: {
    ...typography.body,
    color: t.text.primary,
    minHeight: 110,
    textAlignVertical: 'top',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.border.subtle,
    backgroundColor: t.bg.surface,
  },
  footnote: { ...typography.caption, color: t.text.muted, marginTop: spacing.xl },
}));
