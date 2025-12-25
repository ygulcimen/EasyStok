using System.Text.RegularExpressions;
using StokSync.Core.DTOs;

namespace StokSync.Infrastructure.Services;

/// <summary>
/// Fuzzy command parser for WhatsApp messages
/// Handles typos, different word orders, and Turkish character variations
/// </summary>
public interface IFuzzyCommandParser
{
    WhatsAppCommand Parse(string message);
}

public class FuzzyCommandParser : IFuzzyCommandParser
{
    // Turkish character mappings for fuzzy matching
    private static readonly Dictionary<char, char[]> TurkishCharMappings = new()
    {
        { 'i', new[] { 'i', 'ı', 'İ', 'I' } },
        { 'ı', new[] { 'i', 'ı', 'İ', 'I' } },
        { 'o', new[] { 'o', 'ö', 'O', 'Ö' } },
        { 'ö', new[] { 'o', 'ö', 'O', 'Ö' } },
        { 'u', new[] { 'u', 'ü', 'U', 'Ü' } },
        { 'ü', new[] { 'u', 'ü', 'U', 'Ü' } },
        { 's', new[] { 's', 'ş', 'S', 'Ş' } },
        { 'ş', new[] { 's', 'ş', 'S', 'Ş' } },
        { 'c', new[] { 'c', 'ç', 'C', 'Ç' } },
        { 'ç', new[] { 'c', 'ç', 'C', 'Ç' } },
        { 'g', new[] { 'g', 'ğ', 'G', 'Ğ' } },
        { 'ğ', new[] { 'g', 'ğ', 'G', 'Ğ' } },
    };

    // Command synonyms for fuzzy matching
    private static readonly Dictionary<string, string[]> CommandSynonyms = new()
    {
        { "stok", new[] { "stok", "stock", "stoc", "stck", "stk", "envanter" } },
        { "stoklar", new[] { "stoklar", "dusuk", "düşük", "düsük", "dusuklar", "düşükler", "lowstock", "low", "kritik" } },
        { "yardim", new[] { "yardim", "yardım", "yardm", "help", "?", "komutlar", "ne yapabilirim" } },
        { "ekle", new[] { "ekle", "ekla", "add", "+", "artır", "artir" } },
        { "çıkar", new[] { "cikar", "çıkar", "cıkar", "çikar", "sil", "remove", "-", "düş", "dus", "azalt" } },
    };

    public WhatsAppCommand Parse(string message)
    {
        var command = new WhatsAppCommand
        {
            RawMessage = message,
            IsValid = false
        };

        if (string.IsNullOrWhiteSpace(message))
        {
            command.ErrorMessage = "Boş mesaj";
            return command;
        }

        // Normalize the message
        var normalized = NormalizeMessage(message);
        var tokens = TokenizeMessage(normalized);

        // Try to identify the command type
        var commandType = IdentifyCommandType(tokens);

        switch (commandType)
        {
            case "yardim":
                command.CommandType = "yardim";
                command.IsValid = true;
                break;

            case "stoklar":
                command.CommandType = "stoklar";
                command.IsValid = true;
                break;

            case "stok":
                return ParseStockCommand(tokens, command);

            default:
                // Try to detect if they're trying a stock command but with different word order
                var stockResult = TryParseAsStockCommand(tokens, command);
                if (stockResult.IsValid)
                {
                    return stockResult;
                }

                command.ErrorMessage = "Komut anlaşılamadı. 'yardim' yazarak komutları görebilirsiniz.";
                break;
        }

        return command;
    }

    private string NormalizeMessage(string message)
    {
        // Trim and convert to lowercase
        var normalized = message.Trim().ToLowerInvariant();

        // Normalize Turkish characters
        normalized = NormalizeTurkishChars(normalized);

        // Remove extra whitespace
        normalized = Regex.Replace(normalized, @"\s+", " ");

        return normalized;
    }

    private string NormalizeTurkishChars(string input)
    {
        // Convert Turkish special chars to ASCII equivalents for comparison
        return input
            .Replace('ı', 'i')
            .Replace('İ', 'i')
            .Replace('ğ', 'g')
            .Replace('Ğ', 'g')
            .Replace('ü', 'u')
            .Replace('Ü', 'u')
            .Replace('ş', 's')
            .Replace('Ş', 's')
            .Replace('ö', 'o')
            .Replace('Ö', 'o')
            .Replace('ç', 'c')
            .Replace('Ç', 'c');
    }

    private string[] TokenizeMessage(string message)
    {
        // Split by spaces, but keep +/- numbers together
        return Regex.Split(message, @"\s+")
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .ToArray();
    }

    private string? IdentifyCommandType(string[] tokens)
    {
        if (tokens.Length == 0)
            return null;

        // First pass: look for action words (ekle, cikar) - these indicate stock commands
        foreach (var token in tokens)
        {
            if (MatchesSynonym(token, "ekle") || MatchesSynonym(token, "çıkar"))
                return "stok"; // If there's an action word, it's a stock command
        }

        // Second pass: look for explicit command keywords
        foreach (var token in tokens)
        {
            // Check for help commands (only exact-ish matches)
            if (MatchesSynonymStrict(token, "yardim"))
                return "yardim";

            // Check for low stock commands
            if (MatchesSynonym(token, "stoklar"))
                return "stoklar";

            // Check for stock command
            if (MatchesSynonym(token, "stok"))
                return "stok";
        }

        return null;
    }

    private bool MatchesSynonymStrict(string token, string command)
    {
        if (!CommandSynonyms.TryGetValue(command, out var synonyms))
            return false;

        // Only exact match for strict mode (no Levenshtein)
        return synonyms.Contains(token, StringComparer.OrdinalIgnoreCase);
    }

    private bool MatchesSynonym(string token, string command)
    {
        if (!CommandSynonyms.TryGetValue(command, out var synonyms))
            return false;

        // Exact match
        if (synonyms.Contains(token, StringComparer.OrdinalIgnoreCase))
            return true;

        // Fuzzy match using Levenshtein distance
        foreach (var synonym in synonyms)
        {
            if (GetLevenshteinDistance(token, synonym) <= 2)
                return true;
        }

        return false;
    }

    private WhatsAppCommand ParseStockCommand(string[] tokens, WhatsAppCommand command)
    {
        command.CommandType = "stok";

        // Find the product code (alphanumeric with possible dashes/underscores)
        string? productCode = null;
        int? stockChange = null;
        bool isAdd = false;
        bool isSubtract = false;

        foreach (var token in tokens)
        {
            // Skip the command word itself
            if (MatchesSynonym(token, "stok"))
                continue;

            // Check if it's a number FIRST (before checking action words)
            // This ensures +10 and -5 are parsed as numbers, not as "+" action word
            if (TryParseStockChange(token, out var change))
            {
                stockChange = change;
                continue;
            }

            // Check for action words (ekle, cikar, etc.)
            if (MatchesSynonym(token, "ekle"))
            {
                isAdd = true;
                continue;
            }
            if (MatchesSynonym(token, "çıkar"))
            {
                isSubtract = true;
                continue;
            }

            // Skip filler words
            if (token == "tane" || token == "adet")
                continue;

            // Must be the product code
            if (productCode == null && Regex.IsMatch(token, @"^[a-zA-Z0-9\-_]+$"))
            {
                productCode = token.ToUpperInvariant();
            }
        }

        // Apply add/subtract modifiers if stock change was a plain number
        if (stockChange.HasValue)
        {
            if (isSubtract && stockChange > 0)
            {
                stockChange = -stockChange;
            }
            else if (isAdd && stockChange < 0)
            {
                stockChange = Math.Abs(stockChange.Value);
            }
        }

        if (productCode == null)
        {
            command.IsValid = false;
            command.ErrorMessage = "Ürün kodu bulunamadı. Örnek: stok NIKE-001";
            return command;
        }

        command.ProductCode = productCode;
        command.StockChange = stockChange;
        command.IsValid = true;

        return command;
    }

    private WhatsAppCommand TryParseAsStockCommand(string[] tokens, WhatsAppCommand command)
    {
        // Try to detect patterns like:
        // "nike +10" or "nike 10 ekle" or "10 tane nike ekle" etc.

        string? productCode = null;
        int? stockChange = null;
        bool isAdd = false;
        bool isSubtract = false;

        foreach (var token in tokens)
        {
            // Check for add/subtract keywords
            if (MatchesSynonym(token, "ekle"))
            {
                isAdd = true;
                continue;
            }
            if (MatchesSynonym(token, "çıkar"))
            {
                isSubtract = true;
                continue;
            }

            // Skip filler words
            if (token == "tane" || token == "adet")
                continue;

            // Try to parse as number
            if (TryParseStockChange(token, out var change))
            {
                stockChange = change;
                continue;
            }

            // Could be product code
            if (productCode == null && Regex.IsMatch(token, @"^[a-zA-Z0-9\-_]+$") && token.Length >= 2)
            {
                productCode = token.ToUpperInvariant();
            }
        }

        if (productCode == null)
        {
            command.IsValid = false;
            return command;
        }

        // Apply add/subtract modifiers
        if (stockChange.HasValue)
        {
            if (isSubtract && stockChange > 0)
            {
                stockChange = -stockChange;
            }
            else if (isAdd && stockChange < 0)
            {
                stockChange = Math.Abs(stockChange.Value);
            }
        }

        command.CommandType = "stok";
        command.ProductCode = productCode;
        command.StockChange = stockChange;
        command.IsValid = true;

        return command;
    }

    private bool TryParseStockChange(string token, out int change)
    {
        change = 0;

        // Handle formats like +10, -5, 10, etc.
        if (int.TryParse(token, out change))
            return true;

        // Handle formats like "10+" or "5-" (less common but possible)
        if (token.EndsWith("+") || token.EndsWith("-"))
        {
            var sign = token.EndsWith("+") ? 1 : -1;
            if (int.TryParse(token.TrimEnd('+', '-'), out var num))
            {
                change = num * sign;
                return true;
            }
        }

        return false;
    }

    /// <summary>
    /// Calculate Levenshtein distance between two strings for fuzzy matching
    /// </summary>
    private int GetLevenshteinDistance(string s1, string s2)
    {
        if (string.IsNullOrEmpty(s1))
            return s2?.Length ?? 0;
        if (string.IsNullOrEmpty(s2))
            return s1.Length;

        int[,] d = new int[s1.Length + 1, s2.Length + 1];

        for (int i = 0; i <= s1.Length; i++)
            d[i, 0] = i;
        for (int j = 0; j <= s2.Length; j++)
            d[0, j] = j;

        for (int i = 1; i <= s1.Length; i++)
        {
            for (int j = 1; j <= s2.Length; j++)
            {
                int cost = s1[i - 1] == s2[j - 1] ? 0 : 1;
                d[i, j] = Math.Min(
                    Math.Min(d[i - 1, j] + 1, d[i, j - 1] + 1),
                    d[i - 1, j - 1] + cost);
            }
        }

        return d[s1.Length, s2.Length];
    }
}
