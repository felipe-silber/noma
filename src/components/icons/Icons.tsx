import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  Accessibility,
  ArrowLeft,
  Bell,
  BookMarked,
  Bookmark,
  Calendar,
  CalendarCheck,
  Camera,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Coffee,
  Compass,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Heart,
  House,
  Leaf,
  Link,
  ListOrdered,
  Lock,
  MapPin,
  Navigation,
  Phone,
  MessageCircle,
  Music,
  PawPrint,
  Pencil,
  Plus,
  Search,
  Settings,
  Share2,
  Share,
  SlidersHorizontal,
  Snowflake,
  Sofa,
  Star,
  Ticket,
  Trash2,
  Trophy,
  Truck,
  Umbrella,
  User,
  Users,
  UtensilsCrossed,
  Wallet,
  Wifi,
  Wine,
  X,
  CircleParking,
  Ellipsis,
  EllipsisVertical,
  ChefHat,
} from 'lucide-react-native';

/**
 * Os ícones do app.
 *
 * O conjunto é o Lucide: traço fino e uniforme de 24px, que é o que conversa
 * com a serifa e o bordô do resto da interface — os desenhos à mão anteriores
 * tinham espessuras e cantos inconsistentes entre si.
 *
 * Este módulo é só uma camada de nomes: cada componente mantém a assinatura
 * que o app já usava (`size`, `color` e, onde fazia sentido, `fill`), então
 * nenhuma tela precisou mudar. Trocar de biblioteca de novo é mexer só aqui.
 */

interface Props {
  size?: number;
  color?: string;
  /** Cor de preenchimento. Sem ela o ícone fica só com o contorno. */
  fill?: string;
}

/** Espessura do traço. Fina de propósito: o app é claro e tipográfico. */
const STROKE = 1.75;

const INK = '#1A1916';

type LucideLike = React.ComponentType<{
  size?: number;
  color?: string;
  strokeWidth?: number;
  fill?: string;
}>;

/** Cria um componente com a assinatura antiga a partir de um ícone do Lucide. */
function icon(Source: LucideLike, defaults: Partial<Props> = {}) {
  return function Icon({ size = 20, color = defaults.color ?? INK, fill }: Props) {
    return (
      <Source
        size={size}
        color={color}
        strokeWidth={STROKE}
        fill={fill ?? 'none'}
      />
    );
  };
}

// ---------------------------------------------------------------------------
// Avaliação
// ---------------------------------------------------------------------------

export function StarIcon({ size = 16, color = '#C9A961', fill }: Props) {
  return <Star size={size} color={color} strokeWidth={STROKE} fill={fill ?? color} />;
}

export function StarOutline({ size = 16, color = '#A8A39A' }: Props) {
  return <Star size={size} color={color} strokeWidth={STROKE} fill="none" />;
}

/**
 * Meia estrela: uma estrela vazada com só o lado esquerdo pintado.
 *
 * O Lucide não tem meia estrela, então a metade cheia é desenhada por cima com
 * um recorte — é o que permite a nota 4,5 aparecer como 4,5 e não como 4 ou 5.
 */
export function StarHalfIcon({
  size = 16,
  color = '#C9A961',
  trackColor = '#A8A39A',
}: Props & { trackColor?: string }) {
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ position: 'absolute' }}>
        <Star size={size} color={trackColor} strokeWidth={STROKE} fill="none" />
      </View>
      <View style={{ position: 'absolute', width: size / 2, overflow: 'hidden' }}>
        <Star size={size} color={color} strokeWidth={STROKE} fill={color} />
      </View>
    </View>
  );
}

export function HeartFilledIcon({ size = 16, color = '#A6463F' }: Props) {
  return <Heart size={size} color={color} strokeWidth={STROKE} fill={color} />;
}

export const HeartIcon = icon(Heart);
export const BookmarkIcon = icon(Bookmark);

// ---------------------------------------------------------------------------
// Navegação e ações
// ---------------------------------------------------------------------------

export const HomeIcon = icon(House);
export const CompassIcon = icon(Compass);
export const UserIcon = icon(User);
export const UsersIcon = icon(Users);
export const ChevronDownIcon = icon(ChevronDown);
export const ChevronUpIcon = icon(ChevronUp);
export const MapPinIcon = icon(MapPin);
export const NavigationIcon = icon(Navigation);
export const PhoneIcon = icon(Phone);
export const PlusIcon = icon(Plus);
export const ArrowLeftIcon = icon(ArrowLeft);
export const ChevronLeftIcon = icon(ChevronLeft, { color: '#A8A39A' });
export const ChevronRightIcon = icon(ChevronRight, { color: '#A8A39A' });
export const CloseIcon = icon(X);
export const CheckIcon = icon(Check);
export const SearchIcon = icon(Search);
export const SettingsIcon = icon(Settings);
export const FilterIcon = icon(SlidersHorizontal);
export const TrashIcon = icon(Trash2);
export const EditIcon = icon(Pencil);
export const ShareIcon = icon(Share2);
export const CameraIcon = icon(Camera);
export const CommentIcon = icon(MessageCircle);
export const BellIcon = icon(Bell);
export const DotsIcon = icon(Ellipsis);
export const DotsVerticalIcon = icon(EllipsisVertical);
export const EyeIcon = icon(Eye);
export const EyeOffIcon = icon(EyeOff);
export const LockIcon = icon(Lock);
export const GlobeIcon = icon(Globe);
export const ListIcon = icon(ListOrdered);
export const DocumentIcon = icon(FileText);
export const ChartIcon = icon(ChartNoAxesColumn);
export const TrophyIcon = icon(Trophy, { color: '#B8956A' });
export const CalendarIcon = icon(Calendar);
export const CalendarCheckIcon = icon(CalendarCheck);
export const MoneyIcon = icon(Wallet);
export const CardIcon = icon(CreditCard);
export const LinkIcon = icon(Link);
export const ClockIcon = icon(Clock);
export const SaveIcon = icon(Share);
export const CollectionIcon = icon(BookMarked);

// ---------------------------------------------------------------------------
// Comer e beber
// ---------------------------------------------------------------------------

export const ForkKnifeIcon = icon(UtensilsCrossed);
export const GlassIcon = icon(Wine);
export const PlateIcon = icon(Coffee);
export const ClocheIcon = icon(ChefHat);

// ---------------------------------------------------------------------------
// Comodidades
// ---------------------------------------------------------------------------

export const TicketIcon = icon(Ticket);
export const ParkingIcon = icon(CircleParking);
export const WifiIcon = icon(Wifi);
export const PawIcon = icon(PawPrint);
export const AccessibleIcon = icon(Accessibility);
export const DeliveryIcon = icon(Truck);
export const UmbrellaIcon = icon(Umbrella);
export const SnowflakeIcon = icon(Snowflake);
export const LeafIcon = icon(Leaf);
export const MusicIcon = icon(Music);
export const SofaIcon = icon(Sofa);

// ---------------------------------------------------------------------------
// Marca de terceiro
// ---------------------------------------------------------------------------

/**
 * O "G" do Google, em cores oficiais.
 *
 * Continua desenhado à mão porque é uma marca registrada: as cores e as formas
 * são definidas pelo guia da Google e não podem virar um ícone de traço.
 */
/** Logo do TikTok (Simple Icons, CC0), em uma cor só. */
export function TikTokIcon({ size = 18, color = '#000' }: Pick<Props, 'size' | 'color'>) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill={color}
        d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"
      />
    </Svg>
  );
}

export function GoogleIcon({ size = 18 }: Pick<Props, 'size'>) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path
        fill="#4285F4"
        d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z"
      />
      <Path
        fill="#34A853"
        d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z"
      />
      <Path
        fill="#FBBC05"
        d="M11.69 28.18C11.25 26.86 11 25.45 11 24s.25-2.86.69-4.18v-5.7H4.34C2.85 17.09 2 20.45 2 24s.85 6.91 2.34 9.88l7.35-5.7z"
      />
      <Path
        fill="#EA4335"
        d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z"
      />
    </Svg>
  );
}
