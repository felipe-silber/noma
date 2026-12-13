import React, { useCallback, useMemo, useState } from 'react';
import { Alert, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { UploadError, uploadImage } from '@/firebase/storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  NomaEmptyState,
  NomaIconButton,
  layout,
  spacing,
  styled,
} from '@/design-system';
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
  const insets = useSafeAreaInsets();
  const toast = useToast();

  /*
   * O caminho que o picker devolve (`file://...`) só existe neste aparelho.
   * Guardá-lo como avatar era o que fazia a foto de perfil não aparecer para
   * mais ninguém — e sumir na reinstalação. Agora a imagem sobe para o
   * Firebase Storage e o que vai para o backend é a URL pública.
   */
  const applyAvatar = async (localUri: string) => {
    toast.showInfo('Enviando foto…');
    try {
      const url = await uploadImage(localUri, 'avatars', 'avatar');
      await updateProfile({ avatar: url });
      toast.showSuccess('Foto atualizada');
    } catch (error) {
      toast.showError(
        error instanceof UploadError ? error.message : 'Não foi possível atualizar a foto.',
      );
    }
  };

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
    if (!res.canceled && res.assets[0]) void applyAvatar(res.assets[0].uri);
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
    if (!res.canceled && res.assets[0]) void applyAvatar(res.assets[0].uri);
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
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: insets.top + spacing.md,
            paddingBottom: layout.navBarHeight + insets.bottom + spacing['4xl'],
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Ajustes à direita, sem título: o nome da pessoa logo abaixo já
            diz de quem é a página. */}
        <View style={styles.headerTop}>
          <NomaIconButton
            icon={(c, s) => <SettingsIcon size={s} color={c} />}
            onPress={() => router.push('/settings')}
            accessibilityLabel="Configurações"
          />
        </View>

        {!user.id ? (
          <NomaEmptyState
            icon={(c, s) => <UserIcon size={s} color={c} />}
            title="Não foi possível carregar seu perfil"
            text={profileHint(profileError)}
            actionLabel="Tentar novamente"
            onAction={refreshProfile}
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
      </ScrollView>
    </View>
  );
}

const styles = styled((t) => ({
  container: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: spacing.xs,
  },
}));
