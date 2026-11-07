import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { themed, colors } from '@/theme';

interface Props {
  /** Sem URI (ou se ela falhar), entra a silhueta padrão. */
  uri?: string;
  size?: number;
  bordered?: boolean;
}

/**
 * Foto de perfil.
 *
 * Quando não há foto — ou quando a que existe não carrega — aparece a silhueta
 * genérica, no mesmo espírito da do Facebook e do Instagram: um busto sobre
 * fundo neutro. É melhor do que um círculo vazio porque o espaço continua
 * legível como "pessoa" mesmo sem a imagem, e todo lugar que mostra avatar
 * ganha isso de graça por passar por aqui.
 */
export function Avatar({ uri, size = 36, bordered = false }: Props) {
  const [failed, setFailed] = useState(false);
  const hasPhoto = !!uri && uri.trim().length > 0 && !failed;

  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: bordered ? 1 : 0,
        },
      ]}
    >
      {hasPhoto ? (
        <Image
          source={{ uri }}
          style={[styles.image, { borderRadius: size / 2 }]}
          onError={() => setFailed(true)}
        />
      ) : (
        <AvatarPlaceholder size={size} />
      )}
    </View>
  );
}

/**
 * A silhueta: cabeça e ombros desenhados em SVG.
 *
 * Em SVG, e não em imagem, para escalar sem borrar de 24 px (uma linha de
 * comentário) a 104 px (o topo do perfil) e para seguir a paleta do tema.
 */
function AvatarPlaceholder({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Circle cx={20} cy={20} r={20} fill={colors['surface-container-high'] ?? colors.surfaceAlt} />
      {/* Cabeça */}
      <Circle cx={20} cy={15.5} r={6.4} fill={colors['outline-variant'] ?? colors.textTertiary} />
      {/* Ombros: um arco que o círculo de fora corta nas laterais. */}
      <Path
        d="M20 24c-6.3 0-11.4 4.3-11.4 9.6V40h22.8v-6.4C31.4 28.3 26.3 24 20 24z"
        fill={colors['outline-variant'] ?? colors.textTertiary}
      />
    </Svg>
  );
}

const styles = themed((colors) => ({
  wrapper: {
    borderColor: colors.border,
    backgroundColor: colors['surface-container-high'] ?? colors.surfaceAlt,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
}));
