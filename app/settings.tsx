import React from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeftIcon, CheckIcon, ChevronRightIcon, EditIcon } from '@/components/icons/Icons';
import {
  NomaIconButton,
  NomaSectionHeader,
  layout,
  radius,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
import { useApp } from '@/store/AppContext';
import { useTheme, type ThemePreference } from '@/store/ThemeContext';

/**
 * Só claro e escuro.
 *
 * O §11 prevê também "Sistema", e o ThemeContext continua sabendo lidar com
 * essa preferência — mas a escolha explícita é a que o produto expõe. Para
 * reativar, basta devolver a linha `system` aqui.
 */
const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

/**
 * Configurações.
 *
 * O seletor de tema cumpre o §11: "opção explícita Sistema / Claro /
 * Escuro". Ele não existia — o tema escuro estava inteiro no código, com os
 * 35 pares de contraste validados, e não havia como chegar nele pelo app.
 */
export default function SettingsScreen() {
  const { signOut } = useApp();
  const { preference, setPreference } = useTheme();
  const insets = useSafeAreaInsets();
  const t = theme;

  const confirmLogout = () => {
    Alert.alert('Deslogar', 'Tem certeza que deseja encerrar a sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Deslogar', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <NomaIconButton
          icon={(c, s) => <ArrowLeftIcon size={s} color={c} />}
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
        />
        <Text style={styles.title}>Configurações</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + spacing['4xl'] },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Aparência ──────────────────────────────────────────────── */}
        <View style={styles.section}>
          <NomaSectionHeader title="Aparência" />
          <View
            style={styles.card}
            accessibilityRole="radiogroup"
            accessibilityLabel="Tema do aplicativo"
          >
            {THEME_OPTIONS.map((opt, i) => {
              const active = preference === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setPreference(opt.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={opt.label}
                  style={({ pressed }) => [
                    styles.row,
                    i > 0 && styles.rowDivided,
                    { opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <View style={styles.rowBody}>
                    <Text style={[styles.rowLabel, active && styles.rowLabelActive]}>
                      {opt.label}
                    </Text>
                  </View>
                  {/* Marca de seleção além da cor — o §11 não aceita estado
                      comunicado só por tom. */}
                  {active && (
                    <View style={styles.check}>
                      <CheckIcon size={14} color={t.text.onAccent} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* ── Conta ──────────────────────────────────────────────────── */}
        <View style={styles.section}>
          <NomaSectionHeader title="Conta" />
          <View style={styles.card}>
            <Row
              label="Editar perfil"
              icon={(c, s) => <EditIcon size={s} color={c} />}
              onPress={() => router.push('/edit-profile')}
            />
            <Row
              divided
              label="Bloqueados"
              hint="Quem você bloqueou, e o desbloqueio"
              onPress={() => router.push('/blocked-users')}
            />
            <Row
              divided
              label="Apagar conta"
              hint="Remove para sempre suas avaliações, listas e fotos"
              onPress={() => router.push('/delete-account')}
            />
          </View>
        </View>

        {/* Ferramenta de construção do design system, não função do app.
            `__DEV__` é false em qualquer build de produção. */}
        {__DEV__ && (
          <View style={styles.section}>
            <NomaSectionHeader title="Desenvolvimento" />
            <View style={styles.card}>
              <Row label="Catálogo de design" onPress={() => router.push('/_design')} />
            </View>
          </View>
        )}

        {/* ── Legal ──────────────────────────────────────────────────── */}
        <View style={styles.section}>
          <NomaSectionHeader title="Privacidade e termos" />
          <View style={styles.card}>
            <Row
              label="Política de privacidade"
              hint="O que coletamos, com quem dividimos e como apagar"
              onPress={() => router.push('/privacy')}
            />
            <Row
              divided
              label="Termos de uso"
              onPress={() => router.push('/terms')}
            />
          </View>
        </View>

        {/* ── Créditos ───────────────────────────────────────────────── */}
        <View style={styles.section}>
          <NomaSectionHeader
            title="Créditos"
            subtitle="Atribuição exigida pelas licenças das fontes"
          />
          <View style={styles.card}>
            <Row
              label="Dados de lugares"
              hint="© colaboradores do OpenStreetMap (ODbL)"
              onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
            />
            <Row
              divided
              label="Base de lugares"
              hint="© Overture Maps Foundation (CDLA-Permissive-2.0)"
              onPress={() => Linking.openURL('https://docs.overturemaps.org/attribution/')}
            />
            <Row
              divided
              label="Distritos de São Paulo"
              hint="GeoSampa / Prefeitura de São Paulo (CC BY-SA 4.0)"
              onPress={() => Linking.openURL('https://geosampa.prefeitura.sp.gov.br/')}
            />
            <Row
              divided
              label="Fotos dos lugares"
              hint="Fotos de terceiros vêm do Google Maps, com crédito do autor na página do lugar"
              onPress={() => Linking.openURL('https://www.google.com/maps')}
            />
          </View>
        </View>

        {/* ── Sessão ─────────────────────────────────────────────────── */}
        <View style={styles.section}>
          <NomaSectionHeader title="Sessão" />
          <View style={styles.card}>
            <Pressable
              onPress={confirmLogout}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Text style={[styles.rowLabel, styles.danger]}>Deslogar</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Row({
  label,
  hint,
  icon,
  onPress,
  divided,
}: {
  label: string;
  hint?: string;
  icon?: (color: string, size: number) => React.ReactNode;
  onPress: () => void;
  divided?: boolean;
}) {
  const t = theme;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={hint ? `${label}. ${hint}` : label}
      style={({ pressed }) => [styles.row, divided && styles.rowDivided, { opacity: pressed ? 0.7 : 1 }]}
    >
      {icon?.(t.text.secondary, 18)}
      <View style={styles.rowBody}>
        <Text style={styles.rowLabel}>{label}</Text>
        {!!hint && <Text style={styles.rowHint}>{hint}</Text>}
      </View>
      <ChevronRightIcon size={18} color={t.text.muted} />
    </Pressable>
  );
}

const styles = styled((t) => ({
  screen: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing.md,
  },
  title: {
    ...typography.h3,
    color: t.text.primary,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
  },
  section: {
    marginTop: spacing.xl,
  },
  card: {
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.minTouchTarget + 8,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  rowDivided: {
    borderTopWidth: 1,
    borderTopColor: t.border.subtle,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowLabel: {
    ...typography.bodyLg,
    color: t.text.primary,
  },
  rowLabelActive: {
    ...typography.bodyMedium,
    fontSize: 16,
    color: t.accent.ink,
  },
  rowHint: {
    ...typography.caption,
    color: t.text.secondary,
    marginTop: 1,
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.accent.fill,
  },
  danger: {
    color: t.status.error,
  },
}));
