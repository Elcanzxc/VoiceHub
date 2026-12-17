import { apiJson } from "@/lib/apiClient";
import type {
  ServerVoicePresenceDto,
  VoiceTokenResponse,
} from "@/types/contracts";

export const voiceApi = {
  issueVoiceToken: (token: string, channelId: string) =>
    apiJson<VoiceTokenResponse>(`/api/channels/${channelId}/voice-token`, {
      method: "POST",
      token,
    }),

  getServerVoicePresence: (token: string, serverId: string) =>
    apiJson<ServerVoicePresenceDto>(`/api/servers/${serverId}/voice-presence`, {
      token,
    }),
};
