import React from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ChevronRightIcon, EditIcon } from '@/components/icons/Icons';
import { useApp } from '@/store/AppContext';
import { useTheme } from '@/store/ThemeContext';

export default function SettingsScreen() {
  const { signOut } = useApp();
  const { scheme, toggleScheme } = useTheme();
  const isDark = scheme === 'dark';

  const confirmLogout = () => {
    Alert.alert('Deslogar', 'Tem certeza que deseja encerrar a sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Deslogar', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader showBack title="Configurações" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Aparência (removido Dark Mode conforme solicitado) */}

        {/* Conta */}
        <Text style={styles.section}>Conta</Text>
        <View style={styles.card}>
          <Pressable
            onPress={() => router.push('/edit-profile')}
            style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
          >
            <View style={styles.rowIcon}>
              <EditIcon size={16} color={colors.textPrimary} />
            </View>
            <Text style={styles.rowAction}>Editar perfil</Text>
            <ChevronRightIcon size={18} color={colors.textTertiary} />
          </Pressable>
        </View>

        {/* Catálogo de componentes (§14). Só em desenvolvimento: é
            ferramenta de construção do design system, não função do app, e
            `__DEV__` é false em qualquer build de produção. */}
        {__DEV__ && (
          <>
            <Text style={styles.section}>Desenvolvimento</Text>
            <View style={styles.card}>
              <Pressable
                onPress={() => router.push('/_design')}
                style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
              >
                <Text style={styles.rowAction}>Catálogo de design</Text>
                <ChevronRightIcon size={18} color={colors.textTertiary} />
              </Pressable>
            </View>
          </>
        )}

        {/* Sessão */}
        <Text style={styles.section}>Sessão</Text>
        <View style={styles.card}>
          <Pressable
            onPress={confirmLogout}
            style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[styles.rowAction, styles.danger]}>Deslogar</Text>
          </Pressable>
        </View>

        {/* Atribuição exigida pelas licenças das fontes de dados. */}
        <Text style={styles.section}>Créditos</Text>
        <View style={styles.card}>
          <Pressable
            onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
            style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Dados de lugares</Text>
              <Text style={styles.rowHint}>© colaboradores do OpenStreetMap (ODbL)</Text>
            </View>
            <ChevronRightIcon size={18} color={colors.textTertiary} />
          </Pressable>
          <Pressable
            onPress={() => Linking.openURL('https://docs.overturemaps.org/attribution/')}
            style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Base de lugares</Text>
              <Text style={styles.rowHint}>© Overture Maps Foundation (CDLA-Permissive-2.0)</Text>
            </View>
            <ChevronRightIcon size={18} color={colors.textTertiary} />
          </Pressable>
          <Pressable
            onPress={() => Linking.openURL('https://geosampa.prefeitura.sp.gov.br/')}
            style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Distritos de São Paulo</Text>
              <Text style={styles.rowHint}>GeoSampa / Prefeitura de São Paulo (CC BY-SA 4.0)</Text>
            </View>
            <ChevronRightIcon size={18} color={colors.textTertiary} />
          </Pressable>
          <Pressable
            onPress={() => Linking.openURL('https://foursquare.com/')}
            style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Fotos dos lugares</Text>
              <Text style={styles.rowHint}>Powered by Foursquare</Text>
            </View>
            <ChevronRightIcon size={18} color={colors.textTertiary} />
          </Pressable>
        </View>

        <View style={{ height: spacing['4xl'] }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themed((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.lg,
  },
  section: {
    ...typography.overline,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  rowLabel: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textPrimary,
  },
  rowHint: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rowIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowAction: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textPrimary,
    flex: 1,
  },
  danger: {
    color: colors.danger,
  },
}));
