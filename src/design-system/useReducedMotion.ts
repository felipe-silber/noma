import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { duration, spring, timing } from './tokens/motion';

/**
 * Preferência "Reduzir movimento" do sistema (§8, §11).
 *
 * Lida uma vez na montagem e acompanhada enquanto o componente vive — o
 * usuário pode ligá-la na Central de Controle sem sair do app.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => mounted && setReduced(v))
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) =>
      setReduced(v),
    );

    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  return reduced;
}

/**
 * Configurações de movimento já ajustadas à preferência do usuário.
 *
 * Com Reduce Motion ligado, o §11 não pede que nada deixe de acontecer — pede
 * que não se mova. Então as transições continuam existindo, mas quase
 * instantâneas, e a mola vira um tempo linear: o estado final é o mesmo, sem
 * o percurso. Esconder a mudança por completo seria pior, porque o usuário
 * perderia o feedback de que a ação funcionou.
 */
export function useMotion() {
  const reduced = useReducedMotion();

  if (!reduced) {
    return { reduced, timing, spring, duration, useSpring: true as const };
  }

  const instant = { duration: 1, easing: timing.fast.easing };
  return {
    reduced,
    timing: { fast: instant, normal: instant, sheet: instant },
    // Mesma forma de config, para o call site não precisar ramificar — mas
    // sem oscilação: chega no destino e para.
    spring: { ...spring, damping: 100, stiffness: 1000, mass: 0.1 },
    duration: { fast: 1, normal: 1, sheet: 1 },
    useSpring: false as const,
  };
}
