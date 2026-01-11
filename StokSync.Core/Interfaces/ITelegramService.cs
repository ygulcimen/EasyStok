using StokSync.Core.DTOs;

namespace StokSync.Core.Interfaces;

public interface ITelegramBotService
{
    Task ProcessUpdateAsync(TelegramUpdate update);
    Task SendMessageAsync(long chatId, string message, object? replyMarkup = null);
    Task SendMainMenuAsync(long chatId, string? greeting = null);
}

public interface ITelegramCommandParser
{
    TelegramCommand Parse(string text);
}
