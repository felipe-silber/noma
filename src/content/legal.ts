/**
 * Política de Privacidade e Termos de Uso.
 *
 * O texto mora aqui, em dados, para ser renderizado pelas telas e também
 * exportado para a página pública que as lojas exigem — a mesma fonte nos
 * dois lugares, para não divergirem com o tempo.
 *
 * IMPORTANTE: este texto descreve o que o app FAZ HOJE, verificado no código.
 * Quando o comportamento mudar, o texto muda junto. Dois pontos já conhecidos
 * que vão exigir revisão:
 *
 *  - Hospedagem de imagem. Fotos e avatares sobem para o Firebase Storage e
 *    ficam públicos; a seção "Fotos" diz isso. Se mudar de provedor, mude lá.
 *  - Analytics ou relatório de erro. Não existe nenhum hoje. Se entrar
 *    Sentry, Firebase Analytics ou equivalente, entra aqui também.
 *
 * Não é parecer jurídico: é a descrição honesta do tratamento de dados, que é
 * o que a LGPD e as lojas pedem como base. Vale uma revisão antes da
 * publicação.
 */

/** Precisa ser um endereço que alguém lê. As lojas verificam. */
export const CONTACT_EMAIL = 'contato.nomaapp@gmail.com';

/** Data da última revisão, exibida no topo dos documentos. */
export const LEGAL_UPDATED_AT = '20 de dezembro de 2026';

export interface LegalSection {
  heading: string;
  /** Parágrafos. */
  body?: string[];
  /** Itens de lista, quando a informação é um inventário. */
  bullets?: string[];
}

export const PRIVACY_POLICY: LegalSection[] = [
  {
    heading: 'O que é a noma',
    body: [
      'A noma é um app para descobrir e avaliar bares e restaurantes. Esta política explica quais dados o app coleta, por que coleta, com quem compartilha e como você apaga tudo.',
    ],
  },
  {
    heading: 'Dados que você nos dá',
    bullets: [
      'Conta: seu email e sua senha, que ficam no Firebase Authentication (Google). Nós nunca vemos sua senha. Se você entrar com a Apple ou com o Google, recebemos só o nome e o email que você autorizar — com a Apple, pode ser um email de encaminhamento que esconde o seu.',
      'Perfil: nome de exibição, nome de usuário e, se você quiser, foto, bio e cidade.',
      'Conteúdo: suas avaliações, notas, preço por pessoa, acompanhantes, texto, link de vídeo, listas, lugares salvos e favoritos.',
      'Quem você segue e quem segue você.',
    ],
  },
  {
    heading: 'Localização',
    body: [
      'O app só pede sua localização quando você usa uma função que depende dela — ver lugares próximos ou centralizar o mapa. A permissão é sua e pode ser revogada nas configurações do aparelho a qualquer momento.',
      'Quando você usa essas funções, suas coordenadas são enviadas ao nosso servidor para calcular o que está perto. Não guardamos histórico de localização: a coordenada é usada na consulta e descartada.',
    ],
  },
  {
    heading: 'Fotos',
    body: [
      'As fotos que você envia — de perfil, de avaliação ou de capa de lista — são reduzidas no seu aparelho e guardadas no Firebase Storage (Google). Elas ficam públicas junto com o conteúdo a que pertencem: a foto de uma avaliação aparece para quem vê a avaliação.',
      'Ao apagar sua conta, apagamos também as fotos que você enviou.',
    ],
  },
  {
    heading: 'O que é público',
    body: [
      'Seu perfil, suas avaliações e suas listas públicas podem ser vistos por outras pessoas no app. Seu email nunca aparece para outros usuários.',
      'Ao criar uma lista você escolhe se ela é pública ou não.',
    ],
  },
  {
    heading: 'Dados da sua conta Google ou Apple',
    body: [
      'Ao entrar com o Google, a noma pede apenas o escopo básico de identidade: seu nome, seu endereço de email e sua foto de perfil. Ao entrar com a Apple, recebemos o nome e o email que você autorizar, que pode ser o email privado da Apple.',
      'Usamos esses dados somente para criar e identificar a sua conta na noma. Não acessamos seus contatos, seu Gmail, seu Google Drive, seu calendário nem qualquer outro serviço da sua conta Google ou Apple.',
      'O uso e a transferência, pela noma, de informações recebidas das APIs do Google seguem a Política de Dados do Usuário dos Serviços de API do Google, incluindo os requisitos de uso limitado. Não vendemos esses dados, não os usamos para publicidade e não os transferimos a terceiros, exceto aos provedores listados abaixo, necessários para o app funcionar.',
      'Você pode revogar o acesso a qualquer momento, nas configurações da sua conta Google ou Apple, ou apagando a conta em Configurações › Apagar conta.',
    ],
  },
  {
    heading: 'Com quem compartilhamos',
    bullets: [
      'Firebase Authentication (Google LLC): cuida do login e da sua senha.',
      'Apple e Google, quando você escolhe entrar com eles: confirmam sua identidade. Ao apagar uma conta criada com a Apple, revogamos o acesso da noma junto à Apple.',
      'Neon (banco de dados): onde seu perfil e seu conteúdo ficam armazenados.',
      'Firebase Storage (Google): onde ficam as fotos que você envia.',
      'Google Places API: consultamos para mostrar fotos de alguns lugares. Enviamos o identificador do lugar, nunca os seus dados.',
    ],
    body: [
      'Não vendemos seus dados. Não usamos seus dados para publicidade. Não há rastreamento de terceiros nem ferramenta de analytics no app.',
    ],
  },
  {
    heading: 'De onde vêm os dados dos lugares',
    body: [
      'O catálogo de bares e restaurantes vem de fontes abertas — OpenStreetMap (ODbL), Overture Maps Foundation (CDLA-Permissive-2.0) e GeoSampa / Prefeitura de São Paulo (CC BY-SA 4.0) — e, para algumas fotos, do Google Maps. Os créditos completos estão em Configurações › Créditos.',
    ],
  },
  {
    heading: 'Por quanto tempo guardamos',
    body: [
      'Enquanto sua conta existir. Quando você apaga a conta, apagamos junto.',
    ],
  },
  {
    heading: 'Como apagar tudo',
    body: [
      'Em Configurações › Apagar conta. É permanente e imediato: somem suas avaliações, listas, lugares salvos, favoritos, conquistas, quem você segue, suas fotos no acervo dos lugares e o seu login.',
      'Não há versão "desativada" guardada em segundo plano. Apagar é apagar.',
    ],
  },
  {
    heading: 'Seus direitos',
    body: [
      'Pela LGPD você pode pedir acesso, correção ou exclusão dos seus dados, e saber com quem foram compartilhados. Correção e exclusão você faz sozinho no app; para o resto, escreva para a gente.',
    ],
  },
  {
    heading: 'Crianças',
    body: [
      'A noma não é destinada a menores de 13 anos e não coletamos dados de quem sabemos ter menos que isso.',
    ],
  },
  {
    heading: 'Mudanças nesta política',
    body: [
      'Se algo mudar de forma relevante, avisamos no app antes de passar a valer.',
    ],
  },
  {
    heading: 'Contato',
    body: [`Dúvidas sobre privacidade: ${CONTACT_EMAIL}`],
  },
];

export const TERMS_OF_USE: LegalSection[] = [
  {
    heading: 'Usar a noma',
    body: [
      'A noma é gratuita e serve para descobrir, avaliar e organizar bares e restaurantes. Ao criar uma conta você concorda com estes termos.',
      'Você precisa ter ao menos 13 anos.',
    ],
  },
  {
    heading: 'Sua conta',
    body: [
      'Você é responsável pelo que acontece na sua conta e por manter sua senha segura. Avise a gente se perceber uso indevido.',
    ],
  },
  {
    heading: 'O que você publica',
    body: [
      'O conteúdo que você cria continua seu. Ao publicá-lo na noma você nos dá permissão de exibi-lo no app para outras pessoas — é o que faz o app funcionar.',
      'Publique só o que é seu. Não publique foto de terceiro sem autorização.',
    ],
  },
  {
    heading: 'O que não vale',
    bullets: [
      'Avaliação falsa, comprada ou de lugar onde você não esteve.',
      'Ataque pessoal, discurso de ódio, assédio ou conteúdo ilegal.',
      'Fazer-se passar por outra pessoa ou por um estabelecimento.',
      'Raspar o catálogo, automatizar acesso ou tentar derrubar o serviço.',
    ],
    body: [
      'Conteúdo que viole estas regras pode ser removido, e a conta pode ser encerrada.',
      'Viu algo assim? Use “Denunciar” no menu (…) da avaliação, da lista ou do perfil. Analisamos toda denúncia em até 24 horas. Para parar de ver alguém na hora, use “Bloquear” no mesmo menu.',
    ],
  },
  {
    heading: 'Sobre as informações dos lugares',
    body: [
      'Endereço, horário, telefone e fotos vêm de fontes externas e podem estar errados ou desatualizados. Confirme com o estabelecimento antes de se deslocar. As notas são opinião de quem avaliou, não nossa.',
    ],
  },
  {
    heading: 'Encerrar',
    body: [
      'Você pode apagar sua conta quando quiser, em Configurações › Apagar conta. Nós podemos encerrar contas que violem estes termos.',
    ],
  },
  {
    heading: 'Contato',
    body: [`Dúvidas sobre os termos: ${CONTACT_EMAIL}`],
  },
];
