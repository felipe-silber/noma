import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadow } from '@/theme';
import { styled } from '@/design-system';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** `full` ocupa quase a tela (Filtros); `auto` acompanha o conteúdo. */
  size?: 'auto' | 'full';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  /** Cabeçalho (título, fechar). Fica na área de arrastar para fechar. */
  header?: React.ReactNode;
}

/**
 * Bottom sheet de vidro: cantos 36, 8 de margem, alça no topo. Arraste a alça
 * para baixo ou toque fora para fechar.
 */
export function Sheet({ visible, onClose, children, size = 'auto', style, accessibilityLabel, header }: SheetProps) {
  const insets = useSafeAreaInsets();
  const { height: H } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;
  // O PanResponder é criado uma vez; o ref garante que ele chama o onClose atual.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      drag.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (mounted) {
      Animated.timing(progress, {
        toValue: 0,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(() => setMounted(false));
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onMoveShouldSetPanResponderCapture: (_e, g) => g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_e, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_e, g) => {
        if (g.dy > 100 || g.vy > 0.9) closeRef.current();
        else Animated.spring(drag, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
      },
    }),
  ).current;

  if (!mounted) return null;

  const translateY = Animated.add(
    progress.interpolate({ inputRange: [0, 1], outputRange: [H, 0] }),
    drag,
  );

  return (
    <Modal visible transparent statusBarTranslucent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.sheet,
          {
            bottom: Math.max(8, insets.bottom > 0 ? 8 : 8),
            top: size === 'full' ? insets.top + 8 : undefined,
            maxHeight: H - insets.top - 16,
            transform: [{ translateY }],
          },
          style,
        ]}
      >
        <LinearGradient
          colors={[colors.sheetFrom, colors.sheetTo]}
          start={{ x: 0.3, y: 0 }}
          end={{ x: 0.7, y: 1 }}
          style={[StyleSheet.absoluteFill, styles.radius]}
        />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.radius, styles.edge]} />
        <View {...pan.panHandlers}>
          <View style={styles.handleZone}>
            <View style={styles.handle} />
          </View>
          {header}
        </View>
        <View style={[size === 'full' && styles.flex1, { paddingBottom: Math.max(insets.bottom - 8, 8) }]}>
          {children}
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = styled(() => ({
  flex1: { flex: 1 },
  scrim: { backgroundColor: 'rgba(42,10,18,0.36)' },
  sheet: {
    position: 'absolute',
    left: 8,
    right: 8,
    borderRadius: 36,
    ...shadow({ color: colors.ink, opacity: 0.18, radius: 40, y: 12 }, 16),
  },
  radius: { borderRadius: 36 },
  edge: { borderWidth: 1, borderColor: colors.sheetEdge },
  handleZone: { alignItems: 'center', paddingTop: 12, paddingBottom: 10 },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(93,18,35,0.18)' },
}));
