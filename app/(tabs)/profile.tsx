import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, spacing, typography } from '@/theme';
import { EmptyState } from '@/components/EmptyState';
import { ProfileBody } from '@/components/ProfileBody';
import { SettingsIcon, UserIcon } from '@/components/icons/Icons';
import { useApp } from '@/store/AppContext';
import { useToast } from '@/store/ToastContext';
import { achievements as seedAchievements } from '@/data/achievements';
import { userStats as seedStats } from '@/data/stats';
import { getPlaceById } from '@/data/places';
import { achievementsService, reviewsService, statsService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';

/** Traduz a falha de carregamento do perfil em algo acionável. */
function profileHint(error: string | null): string {
  if (!error) return 'O login funcionou, mas a API não respondeu.';
  if (/token|401|unauthorized/i.test(error)) {
    return (
      'Você está autenticado no Firebase, mas a API recusou o token. ' +
      'Falta configurar FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL e ' +
      'FIREBASE_PRIVATE_KEY no backend/.env.'
    );
  }
  return `O login funcionou, mas a API não respondeu: ${error}`;
}

export default function ProfileScreen() {
  const { user, reviews, lists, updateProfile, profileError, refreshProfile } = useApp();
  const toast = useToast();

  const pickFromLibrary = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permissão necessária', 'Permita o acesso à galeria para escolher uma foto.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!res.canceled && res.assets[0]) {
      updateProfile({ avatar: res.assets[0].uri })
        .then(() => toast.showSuccess('Foto atualizada'))
        .catch(() => toast.showError('Não foi possível atualizar a foto.'));
    }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permissão necessária', 'Permita o acesso à câmera para tirar uma foto.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!res.canceled && res.assets[0]) {
      updateProfile({ avatar: res.assets[0].uri })
        .then(() => toast.showSuccess('Foto atualizada'))
        .catch(() => toast.showError('Não foi possível atualizar a foto.'));
    }
  };

  const changePhoto = () => {
    const buttons: Parameters<typeof Alert.alert>[2] = [
      { text: 'Escolher da galeria', onPress: pickFromLibrary },
      { text: 'Tirar foto', onPress: takePhoto },
    ];
    if (user.avatar) {
      buttons.push({ text: 'Remover foto', style: 'destructive', onPress: () => updateProfile({ avatar: '' }) });
    }
    buttons.push({ text: 'Cancelar', style: 'cancel' });
    Alert.alert('Foto de perfil', 'Alterar foto', buttons);
  };

  const seedMyReviews = useMemo(
    () =>
      reviews
        .filter((r) => r.userId === user.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reviews, user.id],
  );
  const { data: myReviews, refetch: refetchReviews, initialLoading: reviewsLoading } = useApiData(
    () => reviewsService.byUser(user.id, 1, 50).then((r) => r.data),
    seedMyReviews,
    [user.id],
  );

  const { data: achievements, refetch: refetchAchievements, initialLoading: achievementsLoading } = useApiData(
    () => achievementsService.me(),
    seedAchievements,
  );
  const { data: userStats, refetch: refetchStats, initialLoading: statsLoading } = useApiData(
    () => statsService.me(),
    seedStats,
  );

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    refetchReviews();
    refetchAchievements();
    refetchStats();
    await refreshProfile();
    setRefreshing(false);
  }, [refetchReviews, refetchAchievements, refetchStats, refreshProfile]);

  const myLists = useMemo(
    () => lists.filter((l) => l.userId === user.id),
    [lists, user.id],
  );

  const favorites = useMemo(
    () => user.favoritePlaces.map(getPlaceById).filter((p): p is NonNullable<typeof p> => !!p),
    [user.favoritePlaces],
  );

  if (reviewsLoading || achievementsLoading || statsLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={[styles.scroll, styles.headerTop]}>
          <Text style={styles.brand}>Perfil</Text>
          <Pressable
            onPress={() => router.push('/settings')}
            style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.6 : 1 }]}
          >
            <SettingsIcon size={20} color={colors.textPrimary} />
          </Pressable>
        </View>
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.bordeaux ?? colors.accent}
            colors={[colors.bordeaux ?? colors.accent]}
          />
        }
      >
        <View style={styles.headerTop}>
          <Text style={styles.brand}>Perfil</Text>
          <Pressable
            onPress={() => router.push('/settings')}
            style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.6 : 1 }]}
          >
            <SettingsIcon size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        {!user.id ? (
          <EmptyState
            icon={<UserIcon size={26} color={colors.textTertiary} />}
            title="Não foi possível carregar seu perfil"
            text={profileHint(profileError)}
            actionLabel="Tentar novamente"
            onActionPress={refreshProfile}
          />
        ) : (
        <ProfileBody
          editable
          user={user}
          stats={userStats}
          achievements={achievements}
          favorites={favorites}
          lists={myLists}
          reviews={myReviews}
          onChangePhoto={changePhoto}
        />
        )}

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
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    marginBottom: spacing.lg,
  },
  brand: {
    ...typography['display-hero'],
    fontSize: 32,
    letterSpacing: -0.5,
    color: colors.primary ?? colors.bordeaux,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
