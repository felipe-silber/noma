import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeftIcon } from "@/components/icons/Icons";
import {
  NomaButton,
  NomaIconButton,
  layout,
  radius,
  spacing,
  styled,
  theme,
  typography,
} from "@/design-system";
import { profileService } from "@/api/services/profileService";
import {
  AuthError,
  currentSignInProvider,
  deleteFirebaseAccount,
  requiresRecentLogin,
  type Reauthentication,
} from "@/firebase/auth";
import { requestAppleCredential } from "@/firebase/useAppleSignIn";
import { useGoogleSignIn } from "@/firebase/useGoogleSignIn";
import { useApp } from "@/store/AppContext";
import { useToast } from "@/store/ToastContext";

/** O que a pessoa digita para confirmar. Maiúsculas/minúsculas não importam. */
const CONFIRMATION = "APAGAR";

/**
 * Exclusão de conta.
 *
 * Existe porque a diretriz 5.1.1(v) da App Store exige que todo app com
 * criação de conta permita apagá-la de dentro do app — e porque quem entrega
 * dados precisa poder retirá-los.
 *
 * A tela é deliberadamente lenta de atravessar: lista o que será perdido,
 * exige digitar uma palavra e ainda confirma num alerta. Não é fricção
 * gratuita — é uma ação sem volta, e o custo de errar é total.
 *
 * A ordem das duas exclusões (backend primeiro, Firebase depois) está
 * explicada no controller. Se o Firebase exigir login recente, a senha é
 * pedida aqui mesmo, sem jogar a pessoa de volta para o login com a conta já
 * apagada do lado do servidor.
 */
export default function DeleteAccountScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useApp();
  const toast = useToast();

  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [needsPassword, setNeedsPassword] = useState(false);
  const [needsGoogle, setNeedsGoogle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /** Como a pessoa entra — decide que prova de identidade pedir. */
  const provider = currentSignInProvider();

  /*
   * O backend só é apagado uma vez. Numa segunda tentativa — depois de a
   * pessoa digitar a senha, por exemplo — o perfil já saiu, e chamar de novo
   * faria o guard de autenticação provisionar uma conta vazia só para apagá-la
   * em seguida.
   */
  const backendDone = useRef(false);

  const confirmed = typed.trim().toUpperCase() === CONFIRMATION;

  const finish = async (reauth?: Reauthentication) => {
    if (!backendDone.current) {
      // 1. O perfil e tudo que ele produziu.
      await profileService.deleteAccount();
      backendDone.current = true;
    }
    // 2. A credencial (e, na Apple, a revogação do token).
    await deleteFirebaseAccount(reauth);
    // 3. Limpa a sessão local — o `RootNavigator` leva para o login.
    await signOut();
    toast.showSuccess("Sua conta foi apagada.");
  };

  const fail = (err: unknown) => {
    if (requiresRecentLogin(err) && provider === "google.com") {
      setNeedsGoogle(true);
      setError("Confirme com o Google para concluir.");
    } else if (
      requiresRecentLogin(err) &&
      provider === "password" &&
      !needsPassword
    ) {
      setNeedsPassword(true);
      setError("Confirme sua senha para concluir.");
    } else {
      setError(
        err instanceof AuthError
          ? err.message
          : "Não foi possível apagar a conta agora. Tente de novo.",
      );
    }
  };

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      let reauth: Reauthentication | undefined;

      /*
       * Conta da Apple: a folha da Apple vem ANTES de qualquer exclusão. A
       * revogação do token é obrigatória e precisa de um código recente — e
       * se a pessoa fechar a folha, nada terá sido apagado ainda.
       */
      if (provider === "apple.com") {
        const apple = await requestAppleCredential();
        if (!apple) return;
        reauth = {
          kind: "apple",
          idToken: apple.idToken,
          rawNonce: apple.rawNonce,
          authorizationCode: apple.authorizationCode,
        };
      } else if (needsPassword) {
        reauth = { kind: "password", password };
      }

      await finish(reauth);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  // Conta do Google com sessão velha: nova passagem pelo Google e conclui.
  const google = useGoogleSignIn(async (idToken) => {
    setBusy(true);
    setError("");
    try {
      await finish({ kind: "google", idToken });
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  });

  const confirm = () => {
    Alert.alert(
      "Apagar sua conta?",
      "Isso é permanente. Suas avaliações, listas e fotos somem e não há como recuperar.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Apagar conta", style: "destructive", onPress: run },
      ],
    );
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <NomaIconButton
          icon={(c, s) => <ArrowLeftIcon size={s} color={c} />}
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
        />
        <Text style={styles.title}>Apagar conta</Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.body,
            { paddingBottom: insets.bottom + spacing["4xl"] },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.lead}>
            {user?.name ? `${user.name}, isso` : "Isso"} apaga sua conta para
            sempre. Não dá para desfazer.
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>O que some junto</Text>
            {[
              "Suas avaliações e as notas que elas deram aos lugares",
              "Suas listas e os lugares salvos nelas",
              "Suas fotos, inclusive as que aparecem na página dos lugares",
              "Quem você segue e quem segue você",
              "Suas conquistas e seu histórico",
            ].map((item) => (
              <View key={item} style={styles.bullet}>
                <View style={styles.dot} />
                <Text style={styles.bulletText}>{item}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.label}>
            Para confirmar, digite{" "}
            <Text style={styles.strong}>{CONFIRMATION}</Text>
          </Text>
          <TextInput
            value={typed}
            onChangeText={(t) => {
              setTyped(t);
              if (error) setError("");
            }}
            placeholder={CONFIRMATION}
            placeholderTextColor={theme.text.muted}
            autoCapitalize="characters"
            autoCorrect={false}
            style={styles.input}
            accessibilityLabel={`Digite ${CONFIRMATION} para confirmar`}
          />

          {needsPassword && (
            <>
              <Text style={styles.label}>Sua senha</Text>
              <TextInput
                autoFocus
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={theme.text.muted}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                style={styles.input}
                accessibilityLabel="Sua senha"
              />
            </>
          )}

          {!!error && <Text style={styles.error}>{error}</Text>}

          {needsGoogle ? (
            <NomaButton
              label="Confirmar com o Google e apagar"
              variant="destructive"
              fullWidth
              disabled={busy || google.pending || !google.available}
              onPress={google.signIn}
              style={styles.action}
            />
          ) : (
            <NomaButton
              label={
                provider === "apple.com"
                  ? "Confirmar com a Apple e apagar"
                  : "Apagar minha conta"
              }
              variant="destructive"
              fullWidth
              disabled={
                !confirmed || busy || (needsPassword && password.length === 0)
              }
              onPress={confirm}
              style={styles.action}
            />
          )}
          {busy && (
            <ActivityIndicator
              style={styles.spinner}
              color={theme.accent.ink}
            />
          )}

          <Text style={styles.footnote}>
            Prefere só sair? Voltar e usar “Deslogar” mantém sua conta e seus
            dados.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = styled((t) => ({
  screen: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing.md,
  },
  title: {
    ...typography.h3,
    color: t.text.primary,
  },
  body: {
    paddingHorizontal: layout.screenPaddingH,
    gap: spacing.lg,
  },
  lead: {
    ...typography.bodyLg,
    color: t.text.secondary,
  },
  card: {
    backgroundColor: t.bg.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.border.subtle,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardTitle: {
    ...typography.cardTitle,
    color: t.text.primary,
    marginBottom: spacing.xs,
  },
  bullet: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: t.text.muted,
    marginTop: 8,
  },
  bulletText: {
    ...typography.body,
    color: t.text.secondary,
    flex: 1,
  },
  label: {
    ...typography.caption,
    color: t.text.secondary,
  },
  strong: {
    color: t.text.primary,
    fontFamily: typography.bodyMedium.fontFamily,
  },
  input: {
    ...typography.body,
    color: t.text.primary,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  error: {
    ...typography.caption,
    color: t.status.error,
  },
  action: {
    marginTop: spacing.sm,
  },
  spinner: {
    marginTop: spacing.sm,
  },
  footnote: {
    ...typography.caption,
    color: t.text.muted,
    textAlign: "center",
  },
}));
