import { User } from '@/types';
import { apiClient } from '../client';
import type { PlaceReportType } from './placesService';

export type ReportTarget = 'review' | 'list' | 'user';
export type ReportReason = 'spam' | 'offensive' | 'harassment' | 'fake' | 'other';

/** Uma sugestão de correção de lugar, como a fila de moderação a mostra. */
export interface AdminPlaceReport {
  id: string;
  type: PlaceReportType;
  message: string | null;
  createdAt: string;
  ageHours: number;
  place: {
    id: string;
    name: string;
    address: string;
    neighborhood: string;
    city: string;
    hiddenReason: string | null;
    googlePlaceId: string | null;
  };
  reporter: { id: string; username: string; displayName: string };
  /** Quantas sugestões abertas o mesmo lugar tem, por tipo. */
  openForPlace: Partial<Record<PlaceReportType, number>>;
}

export type PlaceReportAction = 'dismissed' | 'fixed' | 'closed';

/** Uma denúncia de conteúdo (avaliação, lista ou perfil), com o que ela aponta. */
export interface AdminContentReport {
  id: string;
  targetType: ReportTarget;
  targetId: string;
  reason: ReportReason;
  message: string | null;
  ageHours: number;
  reporter: { id: string; username: string };
  /** Quantas denúncias abertas o autor do conteúdo acumula. */
  openReportsAgainstAuthor: number;
  /** `null` quando o conteúdo já foi apagado. */
  target: { headline: string; body: string | null; author: string } | null;
}

export type ContentReportAction = 'dismissed' | 'removed';

/**
 * Denúncia e bloqueio — diretriz 1.2 da App Store.
 *
 * O filtro do que um bloqueio esconde mora no backend: o app não precisa
 * lembrar de quem esconder, só pedir de novo o que estava na tela.
 */
export const moderationService = {
  report(input: { targetType: ReportTarget; targetId: string; reason: ReportReason; message?: string }) {
    return apiClient.post<{ ok: true }>('/moderation/reports', input);
  },
  block(userId: string) {
    return apiClient.post<{ blocked: boolean }>(`/moderation/blocks/${userId}`);
  },
  unblock(userId: string) {
    return apiClient.delete<{ blocked: boolean }>(`/moderation/blocks/${userId}`);
  },
  listBlocked(): Promise<User[]> {
    return apiClient.get<User[]>('/moderation/blocks');
  },

  // --- Moderação (só contas em ADMIN_USER_IDS) ------------------------------
  adminStatus(): Promise<{ isAdmin: boolean }> {
    return apiClient.get<{ isAdmin: boolean }>('/moderation/admin/status');
  },
  contentReports(): Promise<AdminContentReport[]> {
    return apiClient.get<AdminContentReport[]>('/moderation/admin/reports');
  },
  resolveContentReport(id: string, action: ContentReportAction) {
    return apiClient.post<{ ok: true }>(`/moderation/admin/reports/${id}/resolve`, { action });
  },
  placeReports(): Promise<AdminPlaceReport[]> {
    return apiClient.get<AdminPlaceReport[]>('/moderation/admin/place-reports');
  },
  resolvePlaceReport(id: string, action: PlaceReportAction) {
    return apiClient.post<{ ok: true }>(`/moderation/admin/place-reports/${id}/resolve`, { action });
  },
};
