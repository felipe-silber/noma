import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Place, PlaceList, Review, SavedList, SavedListType, SavedPlace, User } from '@/types';
import { currentUser as seedUser } from '@/data/users';
import { reviews as seedReviews } from '@/data/reviews';
import { savedPlaces as seedSaved } from '@/data/saved';
import { lists as seedLists } from '@/data/lists';
import { USE_MOCKS } from '@/api/config';
import {
  authService,
  favoritesService,
  listsService,
  placesService,
  profileService,
  reviewsService,
  savedService,
} from '@/api';
import { observeAuth } from '@/firebase/auth';
import { useToast } from './ToastContext';
import { clearCatalog, registerUsers, setFriends, registerPlaces } from '@/data/runtime';

interface AppState {
  user: User;
  reviews: Review[];
  saved: SavedPlace[];
  /** Lists the user bookmarked (local only — there's no backend for it yet). */
  savedLists: SavedList[];
  lists: PlaceList[];
  isAuthenticated: boolean;
  /**
   * Mensagem de erro quando o login no Firebase deu certo mas o perfil não veio
   * do backend (API fora do ar, sem credenciais do Firebase Admin, etc.).
   */
  profileError: string | null;
  /** sessão restaurada do armazenamento — evita flash da tela de login */
  hydrated: boolean;
  /** true quando rodando sem backend (dados mockados) */
  offline: boolean;
}

interface AppActions {
  signIn: (credentials: { email: string; password: string }) => Promise<void>;
  /** Recebe o id_token do Google e abre a sessão no Firebase. */
  signInWithGoogle: (idToken: string) => Promise<void>;
  signInWithApple: (idToken: string, rawNonce: string, fullName?: string) => Promise<void>;
  signUp: (data: { email: string; password: string; username: string }) => Promise<void>;
  signOut: () => Promise<void>;
  /** Tenta buscar o perfil de novo depois de uma falha. */
  refreshProfile: () => Promise<void>;
  updateProfile: (
    data: Partial<Pick<User, 'username' | 'avatar' | 'name' | 'bio' | 'city' | 'preferredCuisines' | 'instagram' | 'tiktok'>>,
  ) => Promise<void>;
  addReview: (review: Omit<Review, 'id' | 'createdAt' | 'likes'>) => Promise<void>;
  /** `liked` informa o estado atual quando o review não está no store. */
  toggleLike: (reviewId: string, liked?: boolean) => void;
  toggleSaved: (placeId: string, listType?: SavedListType) => void;
  removeSaved: (placeId: string) => void;
  isSaved: (placeId: string, listType?: SavedListType) => boolean;
  toggleSavedList: (list: Omit<SavedList, 'savedAt'>) => void;
  removeSavedList: (listId: string) => void;
  isListSaved: (listId: string) => boolean;
  toggleFavorite: (placeId: string) => void;
  isFavorite: (placeId: string) => boolean;
  /** Alinha os ids dos favoritos (e a ordem) com a lista que a tela de favoritos acabou de gravar. */
  syncFavorites: (placeIds: string[]) => void;
  addList: (list: Omit<PlaceList, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => string;
  updateList: (listId: string, input: Partial<Omit<PlaceList, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>) => void;
  removeList: (listId: string) => void;
  /** Inclui/remove um lugar de uma lista sem toast (sheet Salvar-Lista). */
  setListPlace: (listId: string, placeId: string, included: boolean) => Promise<void>;
  /** Exclui a própria avaliação. Resolve `true` se o servidor confirmou. */
  removeReview: (reviewId: string) => Promise<boolean>;
}

const AppContext = createContext<(AppState & AppActions) | null>(null);

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Estado inicial. Com os mocks desligados (padrão), o app começa vazio e só
 * mostra o que vier do backend; `EXPO_PUBLIC_USE_MOCKS=true` recarrega os dados
 * de exemplo para desenvolver sem a API.
 */
function initialState(): AppState {
  return {
    user: USE_MOCKS ? seedUser : EMPTY_USER,
    reviews: USE_MOCKS ? seedReviews : [],
    saved: USE_MOCKS ? seedSaved : [],
    savedLists: [],
    lists: USE_MOCKS ? seedLists : [],
    isAuthenticated: false,
    profileError: null,
    hydrated: false,
    offline: false,
  };
}

/** Placeholder até o backend responder com o perfil real. */
const EMPTY_USER: User = {
  id: '',
  username: '',
  name: '',
  email: '',
  avatar: '',
  followers: 0,
  following: 0,
  reviewCount: 0,
  placesVisited: 0,
  city: '',
  badges: [],
  favoriteCuisines: [],
  favoritePlaces: [],
  averageRating: 0,
  joinedAt: new Date().toISOString().slice(0, 10),
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>({ ...initialState() });
  const toast = useToast();
  /** UID já resolvido, para o listener não refazer o trabalho do login. */
  const handledUid = useRef<string | null>(null);
  /**
   * Espelho síncrono do estado. O updater do `setState` não roda de imediato,
   * então quem precisa decidir algo (ex.: curtir ou descurtir) a partir do
   * estado atual lê daqui, e não de uma variável preenchida dentro do updater.
   */
  const stateRef = useRef(state);
  stateRef.current = state;

  /** Carrega os dados do usuário autenticado do backend (best-effort). */
  const loadUserData = useCallback(async (user: User) => {
    registerUsers([user]);
    try {
      const [saved, savedLists, lists, places, following] = await Promise.all([
        savedService.list().catch(() => null),
        listsService.saved().catch(() => null),
        listsService.mine().catch(() => null),
        placesService.list({ limit: 100 }).catch(() => null),
        profileService.following(user.id, 1, 100).catch(() => null),
      ]);

      // Hidrata o catálogo em memória usado pelos componentes compartilhados.
      if (places?.data) registerPlaces(places.data);
      /*
       * Os lugares salvos vêm com o `place` embutido, e registrá-los é o que
       * faz a tela de Salvos funcionar: o catálogo em memória só tem as 100
       * primeiras páginas de `/places`, então um lugar salvo pelo mapa (entre
       * dezenas de milhares) não estava em lugar nenhum e sumia da lista.
       */
      if (saved) registerPlaces(saved.map((sp) => sp.place).filter((p): p is Place => !!p));
      if (following?.data) setFriends(following.data);

      setState((s) => ({
        ...s,
        user,
        saved:
          saved?.map((sp) => ({
            placeId: sp.placeId,
            listType: sp.listType,
            savedAt: sp.savedAt,
          })) ?? s.saved,
        savedLists: savedLists ?? s.savedLists,
        lists: lists ?? s.lists,
      }));
    } catch {
      setState((s) => ({ ...s, user }));
    }
  }, []);

  /** Busca o perfil no backend e guarda o erro quando não dá certo. */
  const fetchProfile = useCallback(async () => {
    try {
      const user = await authService.me();
      setState((s) => ({ ...s, user, isAuthenticated: true, profileError: null }));
      await loadUserData(user);
    } catch (err) {
      // Autenticado no Firebase, mas o backend não respondeu: mantém a sessão e
      // guarda o motivo para a tela de perfil mostrar (em vez de ficar vazia).
      setState((s) => ({
        ...s,
        isAuthenticated: true,
        profileError: err instanceof Error ? err.message : 'Falha ao carregar o perfil',
      }));
    }
  }, [loadUserData]);

  // A sessão é restaurada pelo Firebase (persistido em AsyncStorage): quando ele
  // avisa que há um usuário, buscamos o perfil no backend.
  useEffect(() => {
    let mounted = true;
    const unsubscribe = observeAuth(async (firebaseUser) => {
      if (!mounted) return;
      if (!firebaseUser) {
        setState((s) => ({ ...s, isAuthenticated: false, hydrated: true }));
        return;
      }
      // O cadastro/login explícito já carrega o perfil (e grava o username
      // escolhido); aqui só cuidamos da sessão restaurada no boot.
      if (!handledUid.current || handledUid.current !== firebaseUser.uid) {
        handledUid.current = firebaseUser.uid;
        await fetchProfile();
      }
      if (mounted) setState((s) => ({ ...s, hydrated: true }));
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [fetchProfile]);

  /** Estado comum depois de qualquer forma de login bem-sucedida. */
  const applySignedIn = useCallback(
    async (user: User, uid?: string) => {
      handledUid.current = uid ?? handledUid.current;
      setState((s) => ({
        ...s,
        user,
        isAuthenticated: true,
        profileError: null,
        offline: false,
      }));
      await loadUserData(user);
    },
    [loadUserData],
  );

  const signIn = useCallback<AppActions['signIn']>(
    async ({ email, password }) => {
      const { user, uid } = await authService.login({ email, password });
      await applySignedIn(user, uid);
    },
    [applySignedIn],
  );

  const signInWithGoogle = useCallback<AppActions['signInWithGoogle']>(
    async (idToken) => {
      const { user, uid } = await authService.loginWithGoogle(idToken);
      await applySignedIn(user, uid);
    },
    [applySignedIn],
  );

  const signInWithApple = useCallback<AppActions['signInWithApple']>(
    async (idToken, rawNonce, fullName) => {
      const { user, uid } = await authService.loginWithApple(idToken, rawNonce, fullName);
      await applySignedIn(user, uid);
    },
    [applySignedIn],
  );

  const signUp = useCallback<AppActions['signUp']>(
    async ({ email, password, username }) => {
      const { user, uid } = await authService.register({ email, password, username });
      await applySignedIn(user, uid);
    },
    [applySignedIn],
  );

  const refreshProfile = useCallback<AppActions['refreshProfile']>(async () => {
    await fetchProfile();
  }, [fetchProfile]);

  const signOut = useCallback<AppActions['signOut']>(async () => {
    await authService.logout();
    handledUid.current = null;
    clearCatalog();
    setState({ ...initialState(), hydrated: true });
  }, []);

  const updateProfile = useCallback<AppActions['updateProfile']>(async (data) => {
    let previous: User | null = null;
    setState((s) => {
      previous = s.user;
      return { ...s, user: { ...s.user, ...data } };
    });
    try {
      const updated = await profileService.updateMe(data);
      setState((s) => ({ ...s, user: updated }));
    } catch (err) {
      // Reverte a alteração otimista e propaga o erro para a tela.
      if (previous) setState((s) => ({ ...s, user: previous as User }));
      throw err;
    }
  }, []);

  const addReview = useCallback<AppActions['addReview']>(async (review) => {  // eslint-disable-line
    // Atualização otimista local para refresh imediato da UI.
    const optimistic: Review = {
      ...review,
      id: `r_${Date.now()}`,
      createdAt: today(),
      likes: 0,
    };
    setState((s) => ({ ...s, reviews: [optimistic, ...s.reviews] }));

    try {
      const created = await reviewsService.create({
        placeId: review.placeId,
        overallRating: review.overallRating,
        foodRating: review.foodRating,
        serviceRating: review.serviceRating,
        atmosphereRating: review.atmosphereRating,
        pricePerPerson: review.pricePerPerson,
        reviewText: review.reviewText,
        visitDate: review.visitDate,
        companions: review.companions,
        photos: review.photos.map((p) => p.uri),
        amenities: review.amenities,
      });
      setState((s) => ({
        ...s,
        reviews: s.reviews.map((r) => (r.id === optimistic.id ? created : r)),
      }));
      toast.showSuccess('Review publicada');
    } catch {
      // Sem servidor a review não existe de verdade: desfaz e avisa.
      setState((s) => ({ ...s, reviews: s.reviews.filter((r) => r.id !== optimistic.id) }));
      toast.showError('Não foi possível publicar seu review.');
      throw new Error('Não foi possível publicar seu review.');
    }
  }, []);

  const toggleLike = useCallback<AppActions['toggleLike']>(
    (reviewId, liked) => {
      // Review que veio direto da API não está no store: a tela informa o
      // estado atual. Caso contrário, o estado vem do store.
      const current =
        liked ?? stateRef.current.reviews.find((r) => r.id === reviewId)?.likedByMe ?? false;
      const nowLiked = !current;

      const apply = (likedByMe: boolean, delta: number) =>
        setState((s) => ({
          ...s,
          reviews: s.reviews.map((r) =>
            r.id === reviewId ? { ...r, likedByMe, likes: Math.max(0, r.likes + delta) } : r,
          ),
        }));

      apply(nowLiked, nowLiked ? 1 : -1);
      const call = nowLiked ? reviewsService.like : reviewsService.unlike;
      call(reviewId).catch(() => {
        // O servidor não registrou: volta ao que era e avisa.
        apply(current, nowLiked ? -1 : 1);
        toast.showError('Não foi possível registrar a curtida. Tente de novo.');
      });
    },
    [toast],
  );

  const toggleSaved = useCallback<AppActions['toggleSaved']>(
    (placeId, listType = 'want_to_go') => {
      let wasSaved = false;
      setState((s) => {
        const existing = s.saved.find((sp) => sp.placeId === placeId);
        wasSaved = !!existing;
        if (existing) {
          return { ...s, saved: s.saved.filter((sp) => sp.placeId !== placeId) };
        }
        return {
          ...s,
          saved: [...s.saved, { placeId, listType, savedAt: today() }],
        };
      });

      const call = wasSaved ? savedService.remove(placeId) : savedService.save(placeId, listType);
      call
        .then(() => toast.showSuccess(wasSaved ? 'Removido dos salvos' : 'Lugar salvo'))
        .catch(() => {
          // Desfaz a alteração otimista quando o servidor recusa.
          setState((s) =>
            wasSaved
              ? { ...s, saved: [...s.saved, { placeId, listType, savedAt: today() }] }
              : { ...s, saved: s.saved.filter((sp) => sp.placeId !== placeId) },
          );
          toast.showError('Não foi possível salvar. Tente de novo.');
        });
    },
    [toast],
  );

  const removeSaved = useCallback<AppActions['removeSaved']>(
    (placeId) => {
      const removed = stateRef.current.saved.find((sp) => sp.placeId === placeId);
      setState((s) => ({ ...s, saved: s.saved.filter((sp) => sp.placeId !== placeId) }));
      savedService.remove(placeId).catch(() => {
        if (removed) setState((s) => ({ ...s, saved: [removed, ...s.saved] }));
        toast.showError('Não foi possível remover dos salvos. Tente de novo.');
      });
    },
    [toast],
  );

  const isSaved = useCallback<AppActions['isSaved']>(
    (placeId, listType) =>
      state.saved.some(
        (sp) => sp.placeId === placeId && (!listType || sp.listType === listType),
      ),
    [state.saved],
  );

  const toggleSavedList = useCallback<AppActions['toggleSavedList']>(
    (list) => {
      let wasSaved = false;
      setState((s) => {
        wasSaved = s.savedLists.some((l) => l.id === list.id);
        return {
          ...s,
          savedLists: wasSaved
            ? s.savedLists.filter((l) => l.id !== list.id)
            : [{ ...list, savedAt: today() }, ...s.savedLists],
        };
      });

      listsService
        .toggleSaved(list.id)
        .then(({ saved }) => toast.showSuccess(saved ? 'Lista salva' : 'Lista removida'))
        .catch(() => {
          setState((s) => ({
            ...s,
            savedLists: wasSaved
              ? [{ ...list, savedAt: today() }, ...s.savedLists]
              : s.savedLists.filter((l) => l.id !== list.id),
          }));
          toast.showError('Não foi possível salvar a lista.');
        });
    },
    [toast],
  );

  const removeSavedList = useCallback<AppActions['removeSavedList']>(
    (listId) => {
      const removed = state.savedLists.find((l) => l.id === listId);
      setState((s) => ({ ...s, savedLists: s.savedLists.filter((l) => l.id !== listId) }));
      listsService
        .toggleSaved(listId)
        .then(() => toast.showSuccess('Lista removida dos salvos'))
        .catch(() => {
          if (removed) setState((s) => ({ ...s, savedLists: [removed, ...s.savedLists] }));
          toast.showError('Não foi possível remover a lista.');
        });
    },
    [state.savedLists, toast],
  );

  const isListSaved = useCallback<AppActions['isListSaved']>(
    (listId) => state.savedLists.some((l) => l.id === listId),
    [state.savedLists],
  );

  const toggleFavorite = useCallback<AppActions['toggleFavorite']>(
    (placeId) => {
      let wasFavorite = false;
      setState((s) => {
        wasFavorite = s.user.favoritePlaces.includes(placeId);
        return {
          ...s,
          user: {
            ...s.user,
            favoritePlaces: wasFavorite
              ? s.user.favoritePlaces.filter((id) => id !== placeId)
              : [placeId, ...s.user.favoritePlaces],
          },
        };
      });

      const call = wasFavorite ? favoritesService.remove(placeId) : favoritesService.add(placeId);
      call
        .then(() =>
          toast.showSuccess(
            wasFavorite ? 'Removido dos favoritos' : 'Adicionado aos favoritos',
          ),
        )
        .catch(() => {
          setState((s) => ({
            ...s,
            user: {
              ...s.user,
              favoritePlaces: wasFavorite
                ? [placeId, ...s.user.favoritePlaces]
                : s.user.favoritePlaces.filter((id) => id !== placeId),
            },
          }));
          toast.showError('Não foi possível atualizar os favoritos.');
        });
    },
    [toast],
  );

  const isFavorite = useCallback<AppActions['isFavorite']>(
    (placeId) => state.user.favoritePlaces.includes(placeId),
    [state.user.favoritePlaces],
  );

  const syncFavorites = useCallback<AppActions['syncFavorites']>((placeIds) => {
    setState((s) => {
      const same =
        s.user.favoritePlaces.length === placeIds.length && s.user.favoritePlaces.every((id, i) => id === placeIds[i]);
      return same ? s : { ...s, user: { ...s.user, favoritePlaces: placeIds } };
    });
  }, []);

  const addList = useCallback<AppActions['addList']>(
    (list) => {
      const id = `l_${Date.now()}`;
      const now = today();
      setState((s) => ({
        ...s,
        lists: [{ ...list, id, userId: s.user.id, createdAt: now, updatedAt: now }, ...s.lists],
      }));
      listsService
        .create({
          title: list.title,
          description: list.description,
          coverImage: list.coverImage,
          isPublic: list.isPublic,
          isRanked: list.isRanked ?? list.rankedPlaces.length > 0,
          placeIds: list.placeIds,
          notes: list.notes,
        })
        .then((created) => {
          setState((s) => ({
            ...s,
            lists: s.lists.map((l) => (l.id === id ? { ...created } : l)),
          }));
          toast.showSuccess('Lista criada');
        })
        .catch(() => {
          setState((s) => ({ ...s, lists: s.lists.filter((l) => l.id !== id) }));
          toast.showError('Não foi possível criar a lista.');
        });
      return id;
    },
    [toast],
  );

  const updateList = useCallback<AppActions['updateList']>((listId, input) => {
    setState((s) => ({
      ...s,
      lists: s.lists.map((l) =>
        l.id === listId ? { ...l, ...input, updatedAt: today() } : l,
      ),
    }));
    // O backend rejeita campos fora do DTO (forbidNonWhitelisted): mandar o
    // objeto inteiro — com `rankedPlaces` — fazia toda edição voltar 400.
    const { title, description, coverImage, isPublic, placeIds, rankedPlaces, isRanked, notes } = input;
    listsService
      .update(listId, {
        title,
        description,
        coverImage,
        isPublic,
        placeIds,
        notes,
        isRanked: isRanked ?? (rankedPlaces ? rankedPlaces.length > 0 : undefined),
      })
      .then(() => toast.showSuccess('Lista atualizada'))
      .catch(() => toast.showError('Não foi possível atualizar a lista.'));
  }, [toast]);

  const setListPlace = useCallback<AppActions['setListPlace']>(async (listId, placeId, included) => {
    const apply = (inc: boolean) =>
      setState((s) => ({
        ...s,
        lists: s.lists.map((l) => {
          if (l.id !== listId) return l;
          const has = l.placeIds.includes(placeId);
          if (inc === has) return l;
          const placeIds = inc ? [...l.placeIds, placeId] : l.placeIds.filter((id) => id !== placeId);
          return { ...l, placeIds, rankedPlaces: l.isRanked ? placeIds : l.rankedPlaces, updatedAt: today() };
        }),
      }));
    apply(included);
    try {
      if (included) await listsService.addPlace(listId, placeId);
      else await listsService.removePlace(listId, placeId);
    } catch {
      apply(!included);
      toast.showError('Não foi possível atualizar a lista.');
    }
  }, [toast]);

  const removeList = useCallback<AppActions['removeList']>(
    (listId) => {
      const removed = stateRef.current.lists.find((l) => l.id === listId);
      setState((s) => ({
        ...s,
        lists: s.lists.filter((l) => l.id !== listId),
      }));
      listsService
        .remove(listId)
        .then(() => toast.showSuccess('Lista excluída'))
        .catch(() => {
          // O servidor não excluiu: a lista volta, senão ela some só daqui.
          if (removed) setState((s) => ({ ...s, lists: [removed, ...s.lists] }));
          toast.showError('Não foi possível excluir a lista.');
        });
    },
    [toast],
  );

  const removeReview = useCallback<AppActions['removeReview']>(
    async (reviewId) => {
      try {
        await reviewsService.remove(reviewId);
      } catch {
        toast.showError('Não foi possível excluir a avaliação.');
        return false;
      }
      setState((s) => ({ ...s, reviews: s.reviews.filter((r) => r.id !== reviewId) }));
      toast.showSuccess('Avaliação excluída');
      // Estatísticas, conquistas e notas do lugar dependem das avaliações.
      refreshProfile().catch(() => undefined);
      return true;
    },
    [toast, refreshProfile],
  );

  const value = useMemo(
    () => ({
      ...state,
      signIn,
      signInWithGoogle,
      signInWithApple,
      signUp,
      signOut,
      refreshProfile,
      updateProfile,
      addReview,
      toggleLike,
      toggleSaved,
      removeSaved,
      isSaved,
      toggleSavedList,
      removeSavedList,
      isListSaved,
      toggleFavorite,
      isFavorite,
      syncFavorites,
      addList,
      updateList,
      removeList,
      setListPlace,
      removeReview,
    }),
    [
      state,
      signIn,
      signInWithGoogle,
      signInWithApple,
      signUp,
      signOut,
      refreshProfile,
      updateProfile,
      addReview,
      toggleLike,
      toggleSaved,
      removeSaved,
      isSaved,
      toggleSavedList,
      removeSavedList,
      isListSaved,
      toggleFavorite,
      isFavorite,
      syncFavorites,
      addList,
      updateList,
      removeList,
      setListPlace,
      removeReview,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
