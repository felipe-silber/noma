import React, { forwardRef, useCallback, useImperativeHandle, useMemo, useRef } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
  type BottomSheetFooterProps,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CloseIcon } from '@/components/icons/Icons';
import { styled } from '../runtime';
import { radius, sheetDetents, spacing } from '../tokens/layout';
import { typography } from '../tokens/typography';
import { NomaIconButton } from './NomaIconButton';

export type NomaBottomSheetRef = BottomSheetModal;

interface Props {
  title?: string;
  children: React.ReactNode;
  /**
   * Paradas da folha, como fração da altura útil. O padrão é o do §8:
   * medium em 58% e expandido em 90%.
   */
  snapPoints?: readonly number[];
  /** Rodapé fixo — tipicamente o "Aplicar" dos filtros (§8). */
  footer?: React.ReactNode;
  onDismiss?: () => void;
  /** Esconde o X do cabeçalho quando a folha só sai pelo rodapé. */
  hideClose?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * Bottom sheet — §7 `NomaBottomSheet`.
 *
 * O §8 é específico sobre filtros: "medium sheet em aproximadamente 55–60% da
 * altura útil, parte inferior alinhada à borda inferior da tela e botão
 * Aplicar fixo; **nunca modal central**". A folha anterior do Explorar era
 * feita à mão, sem detents de verdade e sem rodapé fixo.
 *
 * O rodapé é renderizado pelo `BottomSheetFooter` da biblioteca, e não como
 * um `View` no fim do conteúdo, porque é isso que o mantém colado na borda
 * enquanto o conteúdo rola por baixo — e acima do teclado quando ele abre
 * (§11: "sheets devem rolar corretamente com teclado aberto").
 */
export const NomaBottomSheet = forwardRef<NomaBottomSheetRef, Props>(function NomaBottomSheet(
  {
    title,
    children,
    snapPoints = [sheetDetents.medium, sheetDetents.modalExpanded],
    footer,
    onDismiss,
    hideClose,
    contentStyle,
  },
  ref,
) {
  const insets = useSafeAreaInsets();

  // Ref interno próprio, espelhado no que vem de fora. Sem isto, o X do
  // cabeçalho só funcionaria quando o chamador passasse um ref-objeto — um
  // ref-callback deixaria o botão inerte, em silêncio.
  const sheetRef = useRef<BottomSheetModal>(null);
  useImperativeHandle(ref, () => sheetRef.current as BottomSheetModal, []);

  const points = useMemo(() => snapPoints.map((p) => `${Math.round(p * 100)}%`), [snapPoints]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.5}
        pressBehavior="close"
      />
    ),
    [],
  );

  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) =>
      footer ? (
        <BottomSheetFooter {...props} bottomInset={0}>
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
            {footer}
          </View>
        </BottomSheetFooter>
      ) : null,
    [footer, insets.bottom],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={points}
      onDismiss={onDismiss}
      enablePanDownToClose
      /*
       * Ligado por padrão no gorhom v5, faz a folha se dimensionar pelo
       * conteúdo e ignorar os snapPoints — a folha de filtros abria do
       * tamanho do conteúdo, atrás da navbar.
       */
      enableDynamicSizing={false}
      /*
       * A folha é arrastada só pela alça.
       *
       * Com o gesto de conteúdo ligado, qualquer arraste dentro dela é
       * disputado pela folha — e os sliders de preço e nota perdiam a
       * disputa: mover o polegar arrastava a folha em vez de mudar o valor.
       */
      enableContentPanningGesture={false}
      // O teclado empurra a folha em vez de cobri-la (§11).
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      backdropComponent={renderBackdrop}
      footerComponent={footer ? renderFooter : undefined}
      handleIndicatorStyle={styles.handle}
      backgroundStyle={styles.background}
      style={styles.sheet}
    >
      <BottomSheetView style={[styles.content, contentStyle]}>
        {!!title && (
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            {!hideClose && (
              <NomaIconButton
                icon={(c, s) => <CloseIcon size={s} color={c} />}
                size="sm"
                accessibilityLabel="Fechar"
                onPress={() => sheetRef.current?.dismiss()}
              />
            )}
          </View>
        )}

        {children}

        {/* Respiro para o conteúdo não terminar debaixo do rodapé fixo. */}
        {footer && <View style={{ height: spacing['5xl'] }} />}
      </BottomSheetView>
    </BottomSheetModal>
  );
});

const styles = styled((t) => ({
  sheet: {
    // Sem margem lateral: o §8 pede a folha ancorada na borda inferior da
    // tela, e recuá-la das laterais a faria ler como diálogo flutuante.
    ...t.elevation.floating,
  },
  background: {
    backgroundColor: t.bg.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  handle: {
    backgroundColor: t.border.strong,
    width: 36,
    height: 4,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  title: {
    ...typography.h3,
    color: t.text.primary,
    flex: 1,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    backgroundColor: t.bg.surface,
    borderTopWidth: 1,
    borderTopColor: t.border.subtle,
  },
}));
