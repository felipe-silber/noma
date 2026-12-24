/**
 * Configuracoes: cartão do perfil, Conta (e-mail, senha, contas conectadas),
 * Privacidade (pessoas bloqueadas), Preferências (cidade, cozinhas
 * favoritas), Sobre (ajuda, termos, privacidade, créditos), Sair e Excluir.
 *
 * Fora por decisão de produto, por enquanto: perfil privado, "quem pode me
 * marcar" e preferências de notificação (não há notificações ainda).
 */
import React from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { router, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONTACT_EMAIL } from '@/content/legal';
import { linkedProviders, sendPasswordReset } from '@/firebase/auth';
import { useApiData } from '@/api/useApiData';
import { moderationService } from '@/api/services/moderationService';
import { useApp } from '@/store/AppContext';
import { useToast } from '@/store/ToastContext';
import { colors, fonts, shadow } from '@/theme';
import { Avatar, Icon, Label, TopBar, type IconName } from '@/ui';

const PROVIDER_LABEL = { 'apple.com': 'Apple', 'google.com': 'Google', password: 'E-mail' } as const;

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user, signOut } = useApp();
  const providers = linkedProviders();
  const hasPassword = providers.includes('password');
  // A entrada da moderação só existe para contas em ADMIN_USER_IDS.
  const { data: admin } = useApiData(() => moderationService.adminStatus(), { isAdmin: false });

  const logout = () =>
    Alert.alert('Sair da conta', 'Tem certeza que deseja encerrar a sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => signOut() },
    ]);

  const password = () => {
    if (!hasPassword) {
      Alert.alert(
        'Senha',
        `Sua conta entra com ${providers.map((p) => PROVIDER_LABEL[p]).join(' e ')} — não há senha do noma para trocar.`,
      );
      return;
    }
    Alert.alert('Trocar senha', `Vamos enviar um link para ${user.email} para você criar uma senha nova.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Enviar link',
        onPress: () =>
          sendPasswordReset(user.email)
            .then(() => toast.showSuccess('Link enviado. Confira seu e-mail.'))
            .catch(() => toast.showError('Não foi possível enviar agora.')),
      },
    ]);
  };

  const email = () =>
    Alert.alert('E-mail', `${user.email}\n\nPara trocar o e-mail da conta, fale com a gente em ${CONTACT_EMAIL}.`);

  const cuisines = user.preferredCuisines?.length ?? 0;
  const version = Constants.expoConfig?.version ?? '';

  return (
    <View style={styles.screen}>
      <TopBar title="Configurações" />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => router.push('/edit-profile')}
          accessibilityRole="button"
          style={({ pressed }) => pressed && styles.pressed}
        >
          <View style={[styles.card, styles.profile]}>
            <Avatar uri={user.avatar} name={user.name} size={56} />
            <View style={styles.flex1}>
              <Text style={styles.profileName} numberOfLines={1}>
                {user.name}
              </Text>
              <Text style={styles.profileSub} numberOfLines={1}>
                @{user.username} · Editar perfil
              </Text>
            </View>
            <Icon name="chevronRight" size={18} color={colors.inkMuted} />
          </View>
        </Pressable>

        <Group title="Conta">
          <Row icon="mail" label="E-mail" value={user.email} onPress={email} />
          <Row icon="lock" label="Senha" onPress={password} />
          <Row
            icon="users"
            label="Contas conectadas"
            value={providers.map((p) => PROVIDER_LABEL[p]).join(', ')}
            last
          />
        </Group>

        <Group title="Privacidade">
          <Row label="Pessoas bloqueadas" onPress={() => router.push('/blocked-users')} last />
        </Group>

        <Group title="Preferências">
          <Row icon="pin" label="Cidade" value={user.city || 'Escolher'} onPress={() => router.push('/edit-profile')} />
          <Row
            label="Cozinhas favoritas"
            value={cuisines === 0 ? 'Escolher' : `${cuisines} ${cuisines === 1 ? 'escolhida' : 'escolhidas'}`}
            onPress={() => router.push('/edit-profile')}
            last
          />
        </Group>

        {admin.isAdmin ? (
          <Group title="Moderação">
            <Row
              icon="flag"
              label="Denúncias de conteúdo"
              onPress={() => router.push('/admin/content-reports' as Href)}
            />
            <Row
              icon="shield"
              label="Sugestões de lugares"
              // O arquivo de tipos das rotas só inclui a nova depois de o Expo rodar uma vez.
              onPress={() => router.push('/admin/place-reports' as Href)}
              last
            />
          </Group>
        ) : null}

        <Group title="Sobre">
          <Row
            label="Central de ajuda"
            onPress={() =>
              Linking.openURL(`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Ajuda com o noma')}`).catch(
                () => undefined,
              )
            }
          />
          <Row label="Termos de uso" onPress={() => router.push('/terms')} />
          <Row label="Política de privacidade" onPress={() => router.push('/privacy')} />
          {/* Créditos exigidos pelas licenças das fontes de dados. */}
          <Row
            label="Dados de lugares"
            value="OpenStreetMap"
            onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
          />
          <Row
            label="Dados de lugares"
            value="© Overture Maps Foundation"
            onPress={() => Linking.openURL('https://overturemaps.org/')}
          />
          <Row
            label="Distritos de São Paulo"
            value="GeoSampa"
            onPress={() => Linking.openURL('https://geosampa.prefeitura.sp.gov.br/')}
            last
          />
        </Group>

        <Pressable onPress={logout} accessibilityRole="button" style={({ pressed }) => pressed && styles.pressed}>
          <View style={[styles.card, styles.logout]}>
            <Text style={styles.logoutText}>Sair da conta</Text>
          </View>
        </Pressable>

        <View style={styles.footer}>
          <Text style={styles.version}>noma · versão {version}</Text>
          <Text style={styles.delete} onPress={() => router.push('/delete-account')} accessibilityRole="link">
            Excluir conta
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Label style={styles.groupLabel}>{title}</Label>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function Row({
  icon,
  label,
  value,
  onPress,
  last,
}: {
  icon?: IconName;
  label: string;
  value?: string;
  onPress?: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={value ? `${label}: ${value}` : label}
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}
    >
      {icon ? (
        <View style={styles.rowIcon}>
          <Icon name={icon} size={18} color={colors.brand} />
        </View>
      ) : null}
      <Text style={[styles.rowLabel, styles.flex1]} numberOfLines={2}>
        {label}
      </Text>
      {value ? (
        <Text style={styles.rowValue} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {onPress ? <Icon name="chevronRight" size={16} color={colors.inkMuted} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex1: { flex: 1 },
  pressed: { opacity: 0.7 },
  scroll: { paddingHorizontal: 20, paddingTop: 8, gap: 20 },
  card: {
    borderRadius: 24,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    ...shadow({ color: colors.ink, opacity: 0.08, radius: 22, y: 8 }, 2),
  },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  profileName: { fontFamily: fonts.bodySemi, fontSize: 17, color: colors.ink },
  profileSub: { marginTop: 2, fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
  group: { gap: 8 },
  groupLabel: { marginLeft: 4 },
  row: { minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.brandWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  rowValue: { maxWidth: '45%', fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted },
  logout: { paddingVertical: 16 },
  logoutText: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.tomato },
  footer: { alignItems: 'center', gap: 4 },
  version: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  delete: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, textDecorationLine: 'underline' },
});
