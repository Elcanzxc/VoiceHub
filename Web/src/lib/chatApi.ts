import { apiJson, apiUploadImage } from "@/lib/apiClient";
import type {
  ChatHistoryResponse,
  ChatMessageDto,
  UploadedAttachmentDto,
} from "@/types/contracts";

export const chatApi = {
  getHistory: (
    token: string,
    channelId: string,
    beforeId?: string,
    limit = 50
  ) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (beforeId) {
      params.set("beforeId", beforeId);
    }
    return apiJson<ChatHistoryResponse>(
      `/api/channels/${channelId}/messages?${params.toString()}`,
      { token }
    );
  },

  getPinned: (token: string, channelId: string) =>
    apiJson<readonly ChatMessageDto[]>(`/api/channels/${channelId}/pins`, {
      token,
    }),

  uploadAttachment: (token: string, channelId: string, file: File) =>
    apiUploadImage<UploadedAttachmentDto>(
      `/api/channels/${channelId}/attachments`,
      file,
      token
    ),
};
