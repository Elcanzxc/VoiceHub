using Livekit.Server.Sdk.Dotnet;
using Microsoft.Extensions.Options;
using VoiceHub.Server.Configuration;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data.Entities;

namespace VoiceHub.Server.Services;

/// <summary>
/// Выпуск подписанных JWT-токенов для подключения клиента к голосовой комнате LiveKit.
/// Вызывается строго после проверки прав пользователя на сервере.
/// </summary>
public sealed class LiveKitTokenService(IOptions<LiveKitSettings> options)
{
    private readonly LiveKitSettings _settings = options.Value;

    public static string BuildRoomName(Guid serverId, Guid channelId) =>
        $"vh_{serverId:N}_{channelId:N}";

    public VoiceTokenResponse IssueRoomToken(UserEntity user, Guid serverId, Guid channelId)
    {
        var roomName = BuildRoomName(serverId, channelId);

        var accessToken = new AccessToken(_settings.ApiKey, _settings.ApiSecret)
            .WithIdentity(user.Id.ToString())
            .WithName(user.DisplayName)
            .WithGrants(new VideoGrants
            {
                RoomJoin = true,
                Room = roomName,
                CanPublish = true,
                CanSubscribe = true,
                CanPublishData = true
            })
            .WithTtl(TimeSpan.FromHours(8));

        return new VoiceTokenResponse(
            Token: accessToken.ToJwt(),
            WsUrl: _settings.WsUrl,
            RoomName: roomName,
            ServerId: serverId,
            ChannelId: channelId);
    }
}
