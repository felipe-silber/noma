import React, { useState } from 'react';
import {
  Image as RNImage,
  type LayoutChangeEvent,
  type ImageStyle as RNImageStyle,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Image, type ImageStyle } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { radius, typography } from '@/design-system';
import { Place, PlaceCategory } from '@/types';
import { ForkKnifeIcon, GlassIcon, PlateIcon } from './icons/Icons';
import { BiteMark, Wordmark } from '@/ui/Brand';
import { useGooglePhoto } from '@/features/googlePhotos/googlePhotos';

/**
 * A imagem de um lugar — em todo lugar.
 *
 * Existe para uma garantia só: nenhum card de lugar aparece sem imagem. Cada
 * tela que desenhava um `<Image source={{ uri: place.coverImage }} />` ficava
 * com um retângulo cinza quando a URL faltava ou falhava; com este componente
 * esse caso vira o fallback da noma, que é uma peça desenhada e não um vazio.
 *
 * O fallback nunca finge ser fotografia daquele restaurante: é fundo da marca,
 * ícone da categoria e o nome do lugar. Mostrar a foto genérica de outro
 * restaurante seria mais bonito e seria mentira.
 */

/** Procedência da capa, como o backend devolve em `coverImageSource`. */
export type CoverImageSource = 'noma_user' | 'noma_admin' | 'fallback';

interface Props {
  /** URL da capa. Vazia ou nula cai direto no fallback. */
  uri?: string | null;
  /** Nome do lugar — aparece no fallback e é o texto acessível da imagem. */
  name: string;
  category?: PlaceCategory;
  source?: CoverImageSource;
  style?: StyleProp<ViewStyle>;
  /** Raio dos cantos; o padrão acompanha os cards. */
  borderRadius?: number;
  /** Fora da primeira dobra, deixe `false` para a imagem carregar só ao aparecer. */
  priority?: boolean;
  /**
   * Use dentro de um card que vai virar imagem (os stories, via view-shot).
   * O `expo-image` desenha por uma camada nativa que nem sempre entra na
   * captura; o `Image` do React Native entra sempre, ao custo do cache melhor.
   */
  capture?: boolean;
  /**
   * A foto é do Google. Mostra o crédito "Google Maps" sobre ela e não grava
   * a imagem em disco — os termos da Places API não permitem cachear o
   * conteúdo, e o crédito é obrigatório onde não há mapa do Google na tela.
   */
  fromGoogle?: boolean;
}

const CATEGORY_ICON: Record<PlaceCategory, (props: { size: number; color: string }) => React.ReactElement> = {
  restaurant: ForkKnifeIcon,
  bar: GlassIcon,
  cafe: PlateIcon,
  bakery: PlateIcon,
  rooftop: GlassIcon,
  wine_bar: GlassIcon,
  speakeasy: GlassIcon,
};

/** Paleta do fallback: bordô da marca, para ler como peça do noma. */
const FALLBACK_COLORS = ['#7A2236', '#5D1223', '#330C17'] as const;
const FALLBACK_GLOW = ['rgba(255, 236, 228, 0.16)', 'rgba(255, 236, 228, 0)'] as const;
const FALLBACK_MARK = 'rgba(246, 239, 232, 0.10)';
const FALLBACK_INK = 'rgba(246, 239, 232, 0.92)';
const FALLBACK_INK_SOFT = 'rgba(246, 239, 232, 0.55)';

export function RestaurantImage({
  uri,
  name,
  category = 'restaurant',
  source,
  style,
  borderRadius = radius.sm,
  priority = false,
  capture = false,
  fromGoogle = false,
}: Props) {
  // Uma falha de carregamento é definitiva para esta montagem: nada de ficar
  // tentando de novo e piscando entre skeleton e erro.
  const [failed, setFailed] = useState(false);

  const hasPhoto = !!uri && uri.trim().length > 0 && source !== 'fallback' && !failed;

  if (!hasPhoto) {
    return <RestaurantImageFallback name={name} category={category} style={style} borderRadius={borderRadius} />;
  }

  if (capture) {
    return (
      <RNImage
        source={{ uri: uri! }}
        style={[styles.image, { borderRadius }, style] as StyleProp<RNImageStyle>}
        resizeMode="cover"
        onError={() => setFailed(true)}
        accessibilityLabel={name}
      />
    );
  }

  if (fromGoogle) {
    return (
      <View style={[styles.image, { borderRadius, overflow: 'hidden' }, style]}>
        <Image
          source={{ uri: uri! }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={180}
          // Só memória: foto do Google não pode ficar guardada no aparelho.
          cachePolicy="memory"
          priority={priority ? 'high' : 'normal'}
          recyclingKey={uri}
          onError={() => setFailed(true)}
          accessibilityLabel={`${name}. Foto do Google Maps`}
        />
        {/* Crédito exigido pelas políticas da Places API quando o conteúdo
            aparece fora de um mapa do Google. Em miniatura cabe só a fonte;
            o autor está creditado na página do lugar, que o toque abre. */}
        <View style={styles.googleCredit} pointerEvents="none">
          <Text style={styles.googleCreditText}>Google Maps</Text>
        </View>
      </View>
    );
  }

  return (
    <Image
      source={{ uri: uri! }}
      // Os chamadores passam medidas de layout (tamanho, raio), que valem para
      // os dois tipos de estilo; o cast só reconcilia as tipagens.
      style={[styles.image, { borderRadius }, style] as StyleProp<ImageStyle>}
      contentFit="cover"
      // Enquanto a foto chega, um tom da marca: nunca o cinza do sistema.
      placeholderContentFit="cover"
      transition={180}
      cachePolicy="memory-disk"
      priority={priority ? 'high' : 'normal'}
      recyclingKey={uri}
      onError={() => setFailed(true)}
      accessibilityLabel={name}
    />
  );
}

/**
 * O fallback sozinho — exportado para telas que precisam dele sem ter um lugar
 * em mãos (um card em carregamento, por exemplo).
 *
 * Peça da marca, sem texto: degradê bordô, o "o" mordido grande saindo pelo
 * canto e o ícone da categoria num anel no centro. O nome do lugar já aparece
 * ao lado ou sobre a imagem em todas as telas, então aqui ele só repetia.
 * Tudo escala com a medida real da peça (miniatura de 56pt ou capa inteira).
 */
export function RestaurantImageFallback({
  name,
  category = 'restaurant',
  style,
  borderRadius = radius.sm,
}: Pick<Props, 'name' | 'category' | 'style' | 'borderRadius'>) {
  const Icon = CATEGORY_ICON[category] ?? ForkKnifeIcon;
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (Math.abs(width - box.w) > 1 || Math.abs(height - box.h) > 1) setBox({ w: width, h: height });
  };
  const min = Math.min(box.w, box.h);
  const max = Math.max(box.w, box.h);
  const ring = Math.max(28, Math.min(120, min * 0.34));
  const icon = Math.round(ring * 0.44);
  const mark = max * 0.95;
  const showWordmark = min >= 140;

  return (
    <View
      style={[styles.image, { borderRadius, overflow: 'hidden' }, style]}
      onLayout={onLayout}
      accessibilityRole="image"
      accessibilityLabel={`${name}. Sem foto`}
    >
      <LinearGradient
        colors={FALLBACK_COLORS}
        locations={[0, 0.55, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* Luz suave no alto à esquerda, para não ficar chapado. */}
      <LinearGradient
        colors={FALLBACK_GLOW}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 0.7 }}
        style={StyleSheet.absoluteFill}
      />
      {min > 0 ? (
        <>
          <BiteMark
            size={mark}
            color={FALLBACK_MARK}
            strokeWidth={10}
            style={{ position: 'absolute', right: -mark * 0.38, bottom: -mark * 0.42 }}
          />
          <View style={styles.fallbackBody} pointerEvents="none">
            <View style={[styles.fallbackRing, { width: ring, height: ring, borderRadius: ring / 2 }]}>
              <Icon size={icon} color={FALLBACK_INK} />
            </View>
            {showWordmark ? <Wordmark width={Math.min(79, min * 0.27)} color={FALLBACK_INK_SOFT} /> : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

/** Atalho para o caso mais comum: desenhar a capa de um `Place`. */
export function PlaceImage({
  place,
  ...rest
}: {
  place: Pick<Place, 'id' | 'name' | 'category' | 'coverImage' | 'coverImageSource' | 'googlePhoto'>;
} & Omit<
  Props,
  'uri' | 'name' | 'category' | 'source'
>) {
  /*
   * Foto do Google quando ela veio, foto própria quando existe, marca d'água
   * quando não há nenhuma.
   *
   * `googlePhoto` só chega preenchido nas rotas que o pediram — Home, busca,
   * categoria. O módulo do mapa nunca o devolve, e é isso que impede o
   * Explorar de exibir conteúdo da Places API ao lado do mapa da Apple
   * (§14.2). A decisão é da rota, não deste componente.
   *
   * O crédito do autor não cabe numa miniatura, e as políticas da Places API
   * permitem omiti-lo "quando o espaço é limitado, desde que o usuário possa
   * acessar uma versão maior com a atribuição completa" — que é exatamente o
   * que o toque no card faz: abre a página do lugar, onde o crédito está.
   */
  // Foto própria vence; sem ela, a do Google — que vem pronta do servidor
  // ou é pedida em lote pela tela (ver `useGooglePhoto`). No Explorar o
  // pedido está desligado por causa do mapa da Apple (§14.2).
  const google = useGooglePhoto(place)?.url;
  return (
    <RestaurantImage
      uri={google ?? place.coverImage}
      name={place.name}
      category={place.category}
      source={google ? 'noma_admin' : place.coverImageSource}
      fromGoogle={!!google}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  googleCredit: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
    // Fundo escuro translúcido: o texto branco precisa ler sobre qualquer foto.
    backgroundColor: 'rgba(20, 13, 15, 0.62)',
  },
  googleCreditText: {
    fontSize: 8,
    lineHeight: 10,
    color: '#FFFFFF',
    fontFamily: typography.caption.fontFamily,
  },
  image: {
    width: '100%',
    height: '100%',
    backgroundColor: '#2A0E14',
  },
  fallbackBody: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  fallbackRing: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
});
