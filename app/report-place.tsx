import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { ScreenHeader } from '@/components/ScreenHeader';
import { CheckIcon } from '@/components/icons/Icons';
import { placesService } from '@/api';
import type { PlaceReportType } from '@/api/services/placesService';
import { useToast } from '@/store/ToastContext';

const OPTIONS: { id: PlaceReportType; label: string; hint: string }[] = [
  { id: 'closed', label: 'Este lugar fechou', hint: 'Não funciona mais nesse endereço.' },
  { id: 'wrong_info', label: 'Tem informação errada', hint: 'Nome, endereço, telefone, horário, categoria…' },
  { id: 'other', label: 'Outra coisa', hint: 'Qualquer outro problema com este lugar.' },
];

/**
 * Sugestão de correção de um lugar. Vai para moderação no backend — os dados
 * vêm de fontes abertas e é assim que os usuários ajudam a mantê-los certos.
 */
export default function ReportPlaceScreen() {
  const { placeId, name } = useLocalSearchParams<{ placeId: string; name?: string }>();
  const toast = useToast();
  const [type, setType] = useState<PlaceReportType | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  // "Fechou" se explica sozinho; nos outros casos o texto é o que ajuda a corrigir.
  const needsMessage = type === 'wrong_info' || type === 'other';
  const canSend = !!type && !sending && (!needsMessage || message.trim().length >= 3);

  const send = async () => {
    if (!canSend || !type || !placeId) return;
    setSending(true);
    try {
      await placesService.report(placeId, { type, message: message.trim() || undefined });
      toast.showSuccess('Obrigado! Vamos conferir.');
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
        title="Sugerir correção"
        right={
          <Pressable onPress={send} disabled={!canSend} hitSlop={8}>
            <Text style={[styles.send, { opacity: canSend ? 1 : 0.4 }]}>
              {sending ? 'Enviando…' : 'Enviar'}
            </Text>
          </Pressable>
        }
      />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {!!name && <Text style={styles.placeName}>{name}</Text>}
          <Text style={styles.label}>O que aconteceu?</Text>
          <View style={{ gap: spacing.sm }}>
            {OPTIONS.map((option) => {
              const active = type === option.id;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => setType(option.id)}
                  style={({ pressed }) => [styles.option, active && styles.optionActive, { opacity: pressed ? 0.8 : 1 }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optionLabel}>{option.label}</Text>
                    <Text style={styles.optionHint}>{option.hint}</Text>
                  </View>
                  <View style={[styles.radio, active && styles.radioActive]}>
                    {active && <CheckIcon size={12} color="#FFFFFF" />}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.label, { marginTop: spacing.xl }]}>
            {needsMessage ? 'Conte o que está diferente' : 'Algum detalhe? (opcional)'}
          </Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Ex.: o telefone mudou, abre só à noite, mudou de endereço…"
            placeholderTextColor={colors.textTertiary}
            style={styles.input}
            multiline
            maxLength={500}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = themed((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: layout.screenPaddingH, paddingTop: spacing.lg, paddingBottom: spacing['4xl'] },
  send: { ...typography['body-lg'], fontSize: 15, fontWeight: '400', color: colors.bordeaux ?? colors.accent },
  placeName: { ...typography['headline-md'], color: colors['charcoal-ink'] ?? colors.textPrimary, marginBottom: spacing.lg },
  label: { ...typography.overline, color: colors.textTertiary, marginBottom: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionActive: { borderColor: colors.bordeaux ?? colors.accent },
  optionLabel: { ...typography['body-lg'], fontWeight: '400', color: colors['charcoal-ink'] ?? colors.textPrimary },
  optionHint: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 2 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.borderStrong ?? colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { backgroundColor: colors.bordeaux ?? colors.accent, borderColor: colors.bordeaux ?? colors.accent },
  input: {
    ...typography.body,
    color: colors.textPrimary,
    minHeight: 110,
    textAlignVertical: 'top',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
}));
