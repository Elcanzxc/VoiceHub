namespace VoiceHub.Server.Services;

/// <summary>
/// Письмо с кодом подтверждения не удалось доставить (SMTP недоступен, неверные учётные данные или не настроен).
/// Эндпоинты превращают его в понятный ответ 503 вместо 500 со стек-трейсом.
/// </summary>
public sealed class EmailDeliveryException(string message, Exception? innerException = null)
    : Exception(message, innerException);
