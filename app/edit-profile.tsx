/**
 * Editar-Perfil: trocar foto, nome, @usuário, bio (150), cidade, cozinhas
 * favoritas (chips) e links (Instagram, TikTok).
 */
import React, { useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UploadError, uploadImage } from '@/firebase/storage';
import { DESIGN_CATEGORIES } from '@/features/explore/designCategories';
import { useApp } from '@/store/AppContext';
import { useToast } from '@/store/ToastContext';
import { useKeyboardInset } from '@/utils/useKeyboardInset';
import { colors, fonts, shadow } from '@/theme';
import { Avatar, Chip, Glass, Icon, Label, PrimaryButton, TopBar } from '@/ui';
import { styled } from '@/design-system';

const USERNAME_RE = /^[a-z0-9._]{3,30}$/;
const HANDLE_RE = /^[A-Za-z0-9._]{0,30}$/;
const MAX_BIO = 150;

export default function EditProfileScreen() {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardInset();
  const toast = useToast();
  const { user, updateProfile } = useApp();
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio ?? '');
  const [city, setCity] = useState(user.city ?? '');
  const [cuisines, setCuisines] = useState<string[]>(user.preferredCuisines ?? []);
  const [instagram, setInstagram] = useState(user.instagram ?? '');
  const [tiktok, setTiktok] = useState(user.tiktok ?? '');
  const [avatar, setAvatar] = useState(user.avatar);
  // A foto só é processada e enviada quando a pessoa escolhe uma nova aqui.
  // A atual não passa pelo redimensionador: se o endereço salvo não for um
  // arquivo local, ele falha com "could not load the image".
  const [avatarChanged, setAvatarChanged] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const pick = async (camera: boolean) => {
    const perm = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permissão necessária', camera ? 'Permita o acesso à câmera.' : 'Permita o acesso à galeria.');
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { allowsEditing: true, aspect: [1, 1], quality: 0.8, mediaTypes: ['images'] };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets[0]) {
      setAvatar(res.assets[0].uri);
      setAvatarChanged(true);
    }
  };

  const changePhoto = () => {
    const buttons: Parameters<typeof Alert.alert>[2] = [
      { text: 'Escolher da galeria', onPress: () => pick(false) },
      { text: 'Tirar foto', onPress: () => pick(true) },
    ];
    if (avatar) buttons.push({ text: 'Remover foto', style: 'destructive', onPress: () => {
      setAvatar('');
      setAvatarChanged(true);
    } });
    buttons.push({ text: 'Cancelar', style: 'cancel' });
    Alert.alert('Foto de perfil', undefined, buttons);
  };

  const toggleCuisine = (k: string) =>
    setCuisines((cur) => (cur.includes(k) ? cur.filter((c) => c !== k) : [...cur, k]));

  const save = async () => {
    Keyboard.dismiss();
    const u = username.trim().toLowerCase().replace(/^@/, '');
    if (!name.trim()) return setError('O nome não pode ficar vazio.');
    if (!USERNAME_RE.test(u)) return setError('O @ precisa ter de 3 a 30 letras minúsculas, números, ponto ou sublinhado.');
    const ig = instagram.trim().replace(/^@/, '');
    const tt = tiktok.trim().replace(/^@/, '');
    if (!HANDLE_RE.test(ig) || !HANDLE_RE.test(tt)) return setError('Nos links, use só o @ (sem espaços nem endereço).');
    setError(null);
    setSaving(true);
    try {
      const avatarUrl = !avatarChanged ? undefined : avatar ? await uploadImage(avatar, 'avatars', 'avatar') : '';
      await updateProfile({
        name: name.trim(),
        username: u,
        bio: bio.trim(),
        city: city.trim(),
        ...(avatarUrl !== undefined ? { avatar: avatarUrl } : {}),
        preferredCuisines: cuisines,
        instagram: ig,
        tiktok: tt,
      });
      toast.showSuccess('Perfil atualizado');
      router.back();
    } catch (e) {
      setError(e instanceof UploadError ? e.message : e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <TopBar title="Editar perfil" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 120 + kb }]}
      >
        <Pressable onPress={changePhoto} accessibilityRole="button" accessibilityLabel="Trocar foto" style={styles.photo}>
          <View>
            <Avatar uri={avatar} name={name} size={112} />
            <Glass variant="tint" radius={18} style={styles.camera}>
              <Icon name="camera" size={16} color={colors.onFill} />
            </Glass>
          </View>
          <Text style={styles.photoText}>Trocar foto</Text>
        </Pressable>

        <View style={styles.card}>
          <Row label="Nome">
            <TextInput value={name} onChangeText={setName} maxLength={80} style={styles.input} selectionColor={colors.brand} />
          </Row>
          <Row label="Nome de usuário">
            <View style={styles.at}>
              <Text style={styles.atSign}>@</Text>
              <TextInput
                value={username}
                onChangeText={(t) => setUsername(t.replace(/\s/g, '').toLowerCase())}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={30}
                style={[styles.input, styles.flex1]}
                selectionColor={colors.brand}
              />
            </View>
          </Row>
          <Row label="Bio">
            <TextInput
              value={bio}
              onChangeText={setBio}
              maxLength={MAX_BIO}
              multiline
              style={[styles.input, styles.bio]}
              selectionColor={colors.brand}
              placeholder="Conte um pouco do seu paladar"
              placeholderTextColor={colors.inkFaint}
            />
            <Text style={styles.counter}>
              {bio.length} / {MAX_BIO}
            </Text>
          </Row>
          <Row label="Cidade" last>
            <TextInput value={city} onChangeText={setCity} maxLength={80} style={styles.input} selectionColor={colors.brand} placeholder="São Paulo" placeholderTextColor={colors.inkFaint} />
          </Row>
        </View>

        <View style={styles.block}>
          <Label>Cozinhas favoritas</Label>
          <View style={styles.wrap}>
            {DESIGN_CATEGORIES.map((c) => (
              <Chip key={c.key} label={c.label} selected={cuisines.includes(c.key)} onPress={() => toggleCuisine(c.key)} />
            ))}
          </View>
        </View>

        <View style={styles.block}>
          <Label>Links</Label>
          <View style={styles.card}>
            <Row label="Instagram">
              <View style={styles.at}>
                <Text style={styles.atSign}>@</Text>
                <TextInput
                  value={instagram}
                  onChangeText={(t) => setInstagram(t.replace(/\s/g, ''))}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="seuinstagram"
                  placeholderTextColor={colors.inkFaint}
                  style={[styles.input, styles.flex1]}
                  selectionColor={colors.brand}
                />
              </View>
            </Row>
            <Row label="TikTok" last>
              <View style={styles.at}>
                <Text style={styles.atSign}>@</Text>
                <TextInput
                  value={tiktok}
                  onChangeText={(t) => setTiktok(t.replace(/\s/g, ''))}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="seutiktok"
                  placeholderTextColor={colors.inkFaint}
                  style={[styles.input, styles.flex1]}
                  selectionColor={colors.brand}
                />
              </View>
            </Row>
          </View>
        </View>

        {error ? (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
      </ScrollView>

      <Glass variant="light" radius={32} style={[styles.bar, { bottom: Math.max(insets.bottom - 10, 14) + kb }]}>
        <PrimaryButton label="Salvar alterações" height={52} loading={saving} onPress={save} />
      </Glass>
    </View>
  );
}

function Row({ label, children, last }: { label: string; children: React.ReactNode; last?: boolean }) {
  return (
    <View style={[styles.row, !last && styles.divider]}>
      <Text style={styles.rowLabel}>{label}</Text>
      {children}
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex1: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 22, paddingTop: 8 },
  photo: { alignItems: 'center', gap: 10 },
  camera: { position: 'absolute', right: -2, bottom: 2, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  photoText: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.brand },
  card: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    paddingHorizontal: 18,
    ...shadow({ color: colors.ink, opacity: 0.08, radius: 22, y: 8 }, 2),
  },
  row: { paddingVertical: 12, gap: 4 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowLabel: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.inkMuted },
  input: { fontFamily: fonts.body, fontSize: 16, color: colors.ink, paddingVertical: 2 },
  at: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  atSign: { fontFamily: fonts.body, fontSize: 16, color: colors.inkMuted },
  bio: { minHeight: 64, textAlignVertical: 'top' },
  counter: { alignSelf: 'flex-end', fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  block: { gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.tomato },
  bar: { position: 'absolute', left: 16, right: 16, height: 64, padding: 6, justifyContent: 'center' },
}));
