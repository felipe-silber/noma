/**
 * Noma Design System v1 — ponto de entrada único.
 *
 * Importe daqui, não dos arquivos internos:
 *
 *   import { styled, theme, typography, spacing, radius } from '@/design-system';
 *
 * Regra do §13: nomes de token são contratos estáveis, e nenhum componente
 * escreve cor literal. Se um componente precisa de uma cor que não existe
 * aqui, o que falta é um token — não um hexadecimal no componente.
 */

export { getTheme, setActiveScheme, styled, theme } from './runtime';
export type { ActiveTheme, ColorScheme } from './runtime';

export type { Theme } from './themes/types';
export { lightTheme } from './themes/light';
export { darkTheme } from './themes/dark';

export { caps, fontScaleCap, tabularNums, typography } from './tokens/typography';
export type { TypographyToken } from './tokens/typography';

export {
  concentricRadius,
  layout,
  radius,
  sheetDetents,
  spacing,
  UNIT,
} from './tokens/layout';
export type { RadiusToken, SpacingToken } from './tokens/layout';

export { duration, easing, pressScale, spring, timing } from './tokens/motion';

export { elevationDark, elevationLight } from './tokens/elevation';
export type { ElevationToken } from './tokens/elevation';

export { useMotion, useReducedMotion } from './useReducedMotion';

export { GlassSurface } from './components/GlassSurface';

export { PressableScale } from './components/PressableScale';
export type { PressableScaleProps } from './components/PressableScale';
export { NomaButton } from './components/NomaButton';
export type { ButtonVariant, ButtonSize } from './components/NomaButton';
export { NomaIconButton } from './components/NomaIconButton';
export type { IconButtonVariant, IconButtonSize } from './components/NomaIconButton';
export { NomaFilterChip } from './components/NomaFilterChip';
export { NomaSegmentedControl } from './components/NomaSegmentedControl';
export type { Segment } from './components/NomaSegmentedControl';
export { NomaSearchBar, NomaSearchTrigger } from './components/NomaSearchBar';
export { NomaRatingBadge } from './components/NomaRatingBadge';
export type { RatingKind, RatingBadgeSize } from './components/NomaRatingBadge';
export { NomaSkeleton, NomaSkeletonRow, NomaSkeletonCard } from './components/NomaSkeleton';
export { GoogleAttribution } from './components/GoogleAttribution';
export { NomaEmptyState } from './components/NomaEmptyState';
export { NomaBottomSheet } from './components/NomaBottomSheet';
export type { NomaBottomSheetRef } from './components/NomaBottomSheet';
export { NomaTabs } from './components/NomaTabs';
export type { TabItem } from './components/NomaTabs';
export { NomaToast } from './components/NomaToast';
export type { ToastKind } from './components/NomaToast';
export { NomaNavBar } from './components/NomaNavBar';
export type { NavDestination } from './components/NomaNavBar';
export { NomaDialog } from './components/NomaDialog';
export { PhotoScrim } from './components/PhotoScrim';
export { NomaCategoryCard } from './components/NomaCategoryCard';
export { NomaVenueListCard } from './components/NomaVenueListCard';
export { NomaHighlightCard } from './components/NomaHighlightCard';
export { NomaTrendingListCard } from './components/NomaTrendingListCard';
export { NomaFriendActivityCard } from './components/NomaFriendActivityCard';
export { NomaRankingRow } from './components/NomaRankingRow';
export { NomaSelectedVenueSheet } from './components/NomaSelectedVenueSheet';
export { NomaMapPin, NomaMapCluster } from './components/NomaMapPin';
export { NomaVenueHero } from './components/NomaVenueHero';
export { NomaSectionHeader } from './components/NomaSectionHeader';
export { mix, ramp } from './tokens/mix';
export { NomaReorderableList } from './components/NomaReorderableList';
export type { ReorderRenderArgs } from './components/NomaReorderableList';
export { NomaPersonCard } from './components/NomaPersonCard';
