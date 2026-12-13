import React from 'react';
import { Linking, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { Avatar } from '@/components/Avatar';
import { PlaceImage } from '@/components/RestaurantImage';
import type { Place, User } from '@/types';
import { categoryLabel, cuisineLabel, formatDistance } from '@/utils/format';
import { styled, theme } from '../runtime';
import { radius, spacing } from '../tokens/layout';
import { tabularNums, typography } from '../tokens/typography';
import { useReducedMotion } from '../useReducedMotion';
import { NomaRatingBadge } from './NomaRatingBadge';
import { PhotoScrim } from './PhotoScrim';

interface Props {
  place: Place;
  distanceKm?: number | null;
  /** Amigos que avaliaram — avatares empilhados (§7). */
  friends?: readonly User[];
  /**
   * Foto do Google resolvida ao vivo, quando o lugar não tem foto própria.
   *
   * Vem do backend só na página do lugar (ver `google/photo-policy.ts`), e
   * aparecer aqui obriga a exibir o crédito do autor — o que este componente
   * faz sozinho. Não repasse para card ou lista: fora desta tela a foto do
   * Google não pode ser exibida.
   */
  googlePhoto?: Place['googlePhoto'];
  /** Deslocamento do scroll, para o parallax. */
  scrollY?: SharedValue<number>;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

const DEFAULT_HEIGHT = 320;
const MAX_AVATARS = 4;

/**
 * Hero da página do lugar — §7 `NomaVenueHero`.
 *
 * "Foto, título, categoria, local, nota geral e avatar de amigos" (§7).
 *
 * A nota aqui é `community` e vem rotulada: a página do lugar é um dos dois
 * contextos em que o §8 permite a média geral (descoberta e detalhe). Os
 * amigos aparecem ao lado, mas como peça separada — nunca somados à média.
 *
 * O parallax é opcional e fica a cargo de quem monta a tela, que é quem tem
 * o `scrollY`. Sem ele o hero é estático e tudo funciona igual.
 */
export function NomaVenueHero({
  place,
  distanceKm,
  friends = [],
  googlePhoto,
  scrollY,
  height = DEFAULT_HEIGHT,
  style,
}: Props) {
  const cuisine = place.cuisine[0] ? cuisineLabel(place.cuisine[0]) : categoryLabel(place.category);
  const extra = Math.max(0, friends.length - MAX_AVATARS);

  // Parallax é movimento ligado ao scroll — o caso clássico que "Reduzir
  // movimento" existe para desligar. A foto continua lá, só não desliza.
  const reduced = useReducedMotion();

  const parallaxStyle = useAnimatedStyle(() => {
    if (!scrollY || reduced) return {};
    const y = scrollY.value;
    return {
      transform: [
        // Puxar para baixo amplia a foto em vez de descolá-la do topo.
        { translateY: interpolate(y, [-height, 0, height], [-height / 2, 0, height * 0.35]) },
        { scale: y < 0 ? 1 + -y / height : 1 },
      ],
    };
  });

  return (
    <View style={[styles.wrap, { height }, style]}>
      <Animated.View style={[styles.imageWrap, parallaxStyle]}>
        {googlePhoto ? (
          /* Foto de terceiro: `expo-image` direto, sem passar pelo
             `PlaceImage`, que é o componente do acervo próprio e desenha a
             marca d'água da noma quando não há foto. Aqui há foto — só não é
             nossa, e o crédito abaixo diz isso. */
          <Image
            source={{ uri: googlePhoto.url }}
            style={styles.image}
            contentFit="cover"
            transition={200}
            priority="high"
            accessibilityIgnoresInvertColors
          />
        ) : (
          <PlaceImage place={place} style={styles.image} borderRadius={0} priority />
        )}
      </Animated.View>

      {/* O hero carrega mais texto sobre foto do que qualquer outra peça —
          título em 30pt, categoria, local, nota — e ainda tem chrome de vidro
          no terço superior. Por isso é o único lugar com escurecimento
          uniforme além do gradiente do rodapé.

          0,2 fica dentro do limite do §10 ("sem deixar toda a imagem
          excessivamente escura"); acima de ~0,25 a fotografia vira textura.
          O véu sobe para 75% para o nome continuar sobre fundo tratado
          mesmo quando quebra em três linhas. */}
      <PhotoScrim height={0.75} dim={0.2} />

      {/* Crédito da foto do Google. São três exigências das Políticas da
          Places API, e nenhuma é opcional:

           - creditar o autor (`authorAttributions`);
           - atribuir ao Google Maps — "o logo do Google Maps sempre que
             possível; onde o espaço é limitado, o texto Google Maps";
           - dar ao usuário acesso à foto original no Google Maps.

          O toque abre o lugar no Google Maps pelo `place_id` — a URL
          documentada, montada com o único dado que podemos guardar, sem
          gastar chamada. Fica no topo para não disputar espaço com o nome e a
          nota no rodapé. */}
      {googlePhoto && (
        <Pressable
          style={styles.credit}
          onPress={() => {
            const target = place.googlePlaceId
              ? `https://www.google.com/maps/place/?q=place_id:${place.googlePlaceId}`
              : googlePhoto.attributionUri;
            if (target) Linking.openURL(target).catch(() => {});
          }}
          accessibilityRole="link"
          accessibilityLabel={
            googlePhoto.attributionText
              ? `Foto de ${googlePhoto.attributionText}. Abrir no Google Maps`
              : 'Abrir foto no Google Maps'
          }
        >
          <Text style={styles.creditText} numberOfLines={1}>
            {googlePhoto.attributionText
              ? `Foto: ${googlePhoto.attributionText} · Google Maps`
              : 'Foto: Google Maps'}
          </Text>
        </Pressable>
      )}

      <View style={styles.content}>
        <Text style={styles.overline} numberOfLines={1}>
          {cuisine}
        </Text>

        <Text style={styles.name} numberOfLines={3}>
          {place.name}
        </Text>

        {/* Endereço logo abaixo do nome: é o que responde "onde é isso?"
            sem precisar abrir outra aba. O bairro sozinho não localiza. */}
        <Text style={styles.location} numberOfLines={2}>
          {place.address || place.neighborhood}
          {distanceKm != null && (
            <Text style={tabularNums}> · {formatDistance(distanceKm)}</Text>
          )}
        </Text>

        <View style={styles.social}>
          {place.reviewCount > 0 && (
            <NomaRatingBadge
              kind="community"
              value={place.averageOverallRating}
              count={place.reviewCount}
              size="md"
              onPhoto
            />
          )}

          {friends.length > 0 && (
            <View style={styles.friends}>
              <View style={styles.avatars}>
                {friends.slice(0, MAX_AVATARS).map((f, i) => (
                  <View key={f.id} style={i > 0 ? styles.avatarOverlap : undefined}>
                    <Avatar uri={f.avatar} size={24} bordered />
                  </View>
                ))}
                {extra > 0 && (
                  <View style={[styles.avatarOverlap, styles.avatarMore]}>
                    <Text style={styles.avatarMoreText}>+{extra}</Text>
                  </View>
                )}
              </View>
              {/* A palavra "avaliaram" é o que impede este bloco de ser lido
                  como mais uma nota — §11 pede ícone e texto, não só cor. */}
              <Text style={styles.friendsLabel} numberOfLines={1}>
                {friends.length === 1 ? 'amigo avaliou' : 'amigos avaliaram'}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = styled((t) => ({
  wrap: {
    justifyContent: 'flex-end',
    backgroundColor: t.bg.surfaceAlt,
    overflow: 'hidden',
  },
  imageWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  content: {
    padding: spacing.xl,
    gap: 3,
  },
  credit: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    maxWidth: '60%',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.xs,
    backgroundColor: t.onPhoto.veil,
  },
  creditText: {
    ...typography.micro,
    color: t.onPhoto.textMuted,
  },
  overline: {
    ...typography.micro,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: t.onPhoto.textMuted,
  },
  name: {
    ...typography.h1,
    color: t.onPhoto.text,
  },
  location: {
    ...typography.body,
    color: t.onPhoto.textMuted,
  },
  social: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  friends: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.xs,
    backgroundColor: t.onPhoto.veil,
  },
  avatars: {
    flexDirection: 'row',
  },
  avatarOverlap: {
    marginLeft: -9,
  },
  avatarMore: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.accent.fill,
    borderWidth: 1,
    borderColor: t.text.onAccent,
  },
  avatarMoreText: {
    ...typography.micro,
    fontSize: 10,
    color: t.text.onAccent,
  },
  friendsLabel: {
    ...typography.caption,
    color: t.text.onAccent,
  },
}));
