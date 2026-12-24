import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import {
  FirebaseStorage,
  deleteObject,
  getDownloadURL,
  getStorage,
  listAll,
  ref,
  uploadBytes,
} from 'firebase/storage';
import { firebaseApp, firebaseAuth, isFirebaseConfigured } from './app';

/**
 * Envio de imagem para o Firebase Storage.
 *
 * Antes disto, o app guardava o caminho local do arquivo como se fosse uma
 * URL: `file:///var/mobile/Containers/...`. Funciona na tela de quem acabou de
 * escolher a foto e em mais lugar nenhum — nem para outro usuário, nem para o
 * mesmo usuário depois de reinstalar.
 *
 * O envio é feito pelo app, não pelo backend, por duas razões: a credencial
 * do Firebase já está no aparelho (as regras do Storage autorizam pela mesma
 * identidade do login), e a imagem não precisa atravessar o nosso servidor
 * para chegar ao destino. O backend recebe só a URL final.
 */

/**
 * Larguras máximas por tipo de imagem.
 *
 * A câmera de um celular entrega 12 MP (~4 MB). Nada no app exibe mais que a
 * largura da tela em retina, então o que passa disso é banda de quem envia,
 * armazenamento que se paga por mês e espera na hora de carregar — sem um
 * pixel a mais na tela.
 */
const MAX_WIDTH = {
  /** Avatar aparece no máximo a 96pt; 512 cobre retina com folga. */
  avatar: 512,
  /** Foto de review e capa de lista ocupam a largura da tela. */
  photo: 1440,
} as const;

/** Compressão JPEG. 0,82 é o ponto em que o artefato deixa de ser visível. */
const QUALITY = 0.82;

export type ImageKind = keyof typeof MAX_WIDTH;

export class UploadError extends Error {}

function storage(): FirebaseStorage {
  const app = firebaseApp();
  if (!isFirebaseConfigured || !app) {
    throw new UploadError(
      'Firebase não configurado. Preencha EXPO_PUBLIC_FIREBASE_* no .env.',
    );
  }
  return getStorage(app);
}

/** Nome de arquivo estável e único, sem depender do nome que veio do picker. */
function fileName(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
}

/**
 * Reduz e recomprime antes de enviar. Devolve um URI local novo.
 *
 * Também normaliza o formato: HEIC do iPhone vira JPEG, que todo navegador e
 * todo `expo-image` sabem ler.
 */
async function shrink(localUri: string, kind: ImageKind): Promise<string> {
  try {
    const image = await ImageManipulator.manipulate(localUri)
      .resize({ width: MAX_WIDTH[kind] })
      .renderAsync();
    const saved = await image.saveAsync({ compress: QUALITY, format: SaveFormat.JPEG });
    return saved.uri;
  } catch {
    // O redimensionador não abriu o arquivo ("could not load the image"):
    // envia o original em vez de impedir o salvamento.
    return localUri;
  }
}

/**
 * Envia uma imagem local e devolve a URL pública e permanente.
 *
 * `folder` organiza o bucket por tipo (`avatars`, `reviews`, `lists`) e o uid
 * entra no caminho porque é assim que as regras do Storage autorizam a
 * escrita — ver `firebase/storage.rules`.
 *
 * Um URI que já é `http(s)` passa direto: isso acontece ao editar uma review
 * cujas fotos já foram enviadas antes, e reenviá-las duplicaria o arquivo.
 */
export async function uploadImage(
  localUri: string,
  folder: 'avatars' | 'reviews' | 'lists',
  kind: ImageKind = 'photo',
): Promise<string> {
  if (/^https?:\/\//.test(localUri)) return localUri;

  const auth = firebaseAuth();
  const uid = auth?.currentUser?.uid;
  if (!uid) throw new UploadError('Entre na sua conta para enviar fotos.');

  const small = await shrink(localUri, kind);

  // `fetch` de um `file://` devolve o binário; é assim que se obtém um Blob
  // em React Native sem carregar o arquivo em base64 na memória do JS.
  const response = await fetch(small);
  if (!response.ok) throw new UploadError('Não consegui ler a imagem escolhida.');
  const blob = await response.blob();

  try {
    const target = ref(storage(), `${folder}/${uid}/${fileName()}`);
    await uploadBytes(target, blob, { contentType: 'image/jpeg' });
    return await getDownloadURL(target);
  } catch (error) {
    throw new UploadError(
      `Não consegui enviar a imagem: ${(error as Error).message ?? 'erro desconhecido'}`,
    );
  }
}

/**
 * Envia várias imagens, mantendo a ordem.
 *
 * Em série, de propósito: três fotos de 1440px em paralelo numa rede de
 * celular competem entre si e o conjunto demora mais do que uma de cada vez —
 * e o progresso para quem espera fica honesto.
 */
export async function uploadImages(
  localUris: string[],
  folder: 'avatars' | 'reviews' | 'lists',
  onProgress?: (done: number, total: number) => void,
): Promise<string[]> {
  const urls: string[] = [];
  for (const [index, uri] of localUris.entries()) {
    urls.push(await uploadImage(uri, folder));
    onProgress?.(index + 1, localUris.length);
  }
  return urls;
}

/**
 * Apaga do Storage tudo o que a pessoa enviou.
 *
 * Sem isto, apagar a conta removia o registro no banco mas deixava os
 * arquivos no bucket — ainda legíveis por quem tivesse a URL, o que
 * contradiz a política de privacidade ("apagar é apagar").
 *
 * Roda com a pessoa ainda autenticada: as regras só deixam o dono apagar na
 * própria pasta, e depois de `deleteUser` ela já não é ninguém.
 *
 * Melhor esforço, de propósito: se o Storage estiver fora do ar, a exclusão
 * da conta não pode travar — a pessoa pediu para sair, e ficar presa aqui é
 * pior que deixar arquivos órfãos. O custo é que uma falha não é detectada.
 */
export async function deleteAllUserImages(uid: string): Promise<void> {
  const bucket = storage();
  for (const folder of ['avatars', 'reviews', 'lists'] as const) {
    try {
      const { items } = await listAll(ref(bucket, `${folder}/${uid}`));
      await Promise.all(items.map((item) => deleteObject(item)));
    } catch {
      // Segue para a próxima pasta; ver a nota acima.
    }
  }
}
