/**
 * Kit de UI do handoff de design (`noma-handoff/docs/02-componentes.md`).
 * Telas novas importam daqui; tokens vêm de `@/theme`.
 */
export { Glass, hasNativeGlass } from './Glass';
export type { GlassProps } from './Glass';
export { Icon } from './icons';
export type { IconName } from './icons';
export { Wordmark, BiteMark, CornerMark } from './Brand';
export { SocialLinks, InstagramLogo, TikTokLogo, cleanHandle } from './SocialIcons';
export { RoundButton, RoundButtonGroup, PrimaryButton, SecondaryButton, TextLink } from './Buttons';
export { Chip, Switch, Segmented, Label, SectionHeader, Divider } from './Controls';
export type { Segment } from './Controls';
export { Stars, ScoreStar, StarInput, PartialStar, Score, RatingRows, CommunityBars } from './Stars';
export { Field } from './Field';
export { Avatar, AvatarStack } from './Avatar';
export { Sheet } from './Sheet';
export { PriceRangeSlider, formatPrice, PRICE_MAX, PRICE_STEP } from './PriceRangeSlider';
export { EmptyState, EmptyIllustration } from './EmptyState';
export { TopBar } from './TopBar';
export { TabBar, tabBarBottom, tabBarClearance } from './TabBar';
export type { TabItem } from './TabBar';
export {
  HighlightCard,
  PlaceCard,
  PlaceTile,
  ListCover,
  ListCard,
  ActivityRow,
  ReviewSnippet,
  RichLine,
  placeSubtitle,
  placeRating,
} from './Cards';
export * from './format';
export { ListPage } from './ListPage';
