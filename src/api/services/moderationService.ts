import { User } from '@/types';
import { apiClient } from '../client';

export type ReportTarget = 'review' | 'list' | 'user';
export type ReportReason = 'spam' | 'offensive' | 'harassment' | 'fake' | 'other';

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
};
