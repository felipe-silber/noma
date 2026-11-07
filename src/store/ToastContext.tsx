import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { themed, radius, spacing, typography } from '@/theme';
import { CheckIcon, CloseIcon } from '@/components/icons/Icons';

type ToastVariant = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  message: string;
  variant: ToastVariant;
  /** Ação opcional à direita (ex.: "Ver lista"). */
  actionLabel?: string;
  onActionPress?: () => void;
}

interface ToastOptions {
  actionLabel?: string;
  onActionPress?: () => void;
  /** Tempo em tela; 0 mantém até tocar. */
  duration?: number;
}

interface ToastApi {
  showSuccess: (message: string, options?: ToastOptions) => void;
  showError: (message: string, options?: ToastOptions) => void;
  showInfo: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const DEFAULT_DURATION = 2600;

/**
 * Feedback curto no rodapé para confirmar ações (review publicada, lista criada,
 * favorito adicionado...). Uma fila simples: o toast novo substitui o anterior.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(0);

  const show = useCallback(
    (message: string, variant: ToastVariant, options?: ToastOptions) => {
      if (timer.current) clearTimeout(timer.current);
      nextId.current += 1;
      setToast({
        id: nextId.current,
        message,
        variant,
        actionLabel: options?.actionLabel,
        onActionPress: options?.onActionPress,
      });

      const duration = options?.duration ?? DEFAULT_DURATION;
      if (duration > 0) {
        timer.current = setTimeout(() => setToast(null), duration);
      }
    },
    [],
  );

  const api = useMemo<ToastApi>(
    () => ({
      showSuccess: (message, options) => show(message, 'success', options),
      showError: (message, options) => show(message, 'error', options),
      showInfo: (message, options) => show(message, 'info', options),
    }),
    [show],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast && <ToastView toast={toast} onDismiss={() => setToast(null)} />}
    </ToastContext.Provider>
  );
}

function ToastView({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    slide.setValue(0);
    Animated.spring(slide, {
      toValue: 1,
      useNativeDriver: true,
      damping: 18,
      stiffness: 180,
    }).start();
  }, [toast.id, slide]);

  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [80, 0] });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        { bottom: insets.bottom + spacing.xl, opacity: slide, transform: [{ translateY }] },
      ]}
    >
      <Pressable
        onPress={onDismiss}
        style={[styles.toast, toast.variant === 'error' && styles.toastError]}
      >
        <View style={styles.icon}>
          {toast.variant === 'error' ? (
            <CloseIcon size={16} color="#FFFFFF" />
          ) : (
            <CheckIcon size={16} color="#FFFFFF" />
          )}
        </View>
        <Text style={styles.message} numberOfLines={2}>
          {toast.message}
        </Text>
        {!!toast.actionLabel && (
          <Pressable
            onPress={() => {
              onDismiss();
              toast.onActionPress?.();
            }}
            hitSlop={8}
          >
            <Text style={styles.action}>{toast.actionLabel}</Text>
          </Pressable>
        )}
      </Pressable>
    </Animated.View>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

const styles = themed((colors) => ({
  wrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    alignItems: 'center',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    maxWidth: 460,
    width: '100%',
    backgroundColor: colors.surfaceDark,
    borderRadius: 18,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    ...({
      shadowColor: '#1C1B17',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.2,
      shadowRadius: 16,
      elevation: 8,
    }),
  },
  toastError: {
    backgroundColor: colors.danger,
  },
  icon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  message: {
    ...typography['body-lg'],
    fontSize: 15,
    lineHeight: 21,
    color: colors.textInverse,
    flex: 1,
  },
  action: {
    ...typography['body-lg'],
    fontSize: 14,
    color: colors.textInverse,
    fontWeight: '400',
    textDecorationLine: 'underline',
  },
}));
