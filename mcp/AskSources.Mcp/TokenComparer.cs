using System.Security.Cryptography;
using System.Text;

namespace AskSources.Mcp;

/// <summary>
/// Compares bearer tokens in constant time. Both sides are copied into equal-length
/// buffers before CryptographicOperations.FixedTimeEquals, so a mismatch does not return early.
/// </summary>
public static class TokenComparer
{
    public const int MaxTokenChars = 512;

    public static bool Equals(string? expected, string? presented)
    {
        if (string.IsNullOrEmpty(expected) || string.IsNullOrEmpty(presented))
            return false;
        if (expected.Length > MaxTokenChars || presented.Length > MaxTokenChars)
            return false;

        var a = Encoding.UTF8.GetBytes(expected);
        var b = Encoding.UTF8.GetBytes(presented);
        var n = Math.Max(a.Length, b.Length);
        var aa = new byte[n];
        var bb = new byte[n];
        a.AsSpan().CopyTo(aa);
        b.AsSpan(0, Math.Min(b.Length, n)).CopyTo(bb);
        var sameBytes = CryptographicOperations.FixedTimeEquals(aa, bb);
        return sameBytes && a.Length == b.Length;
    }
}
