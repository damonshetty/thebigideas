using System.Net;
using System.Net.Sockets;

namespace SourceChecker;

public static class HostRules
{
    static readonly string[] LeadSuffixes =
    [
        "wikipedia.org",
        "wikimedia.org",
        "wikidata.org",
        "wikiwand.com",
        "britannica.com",
        "encyclopedia.com",
        "ourworldindata.org",
        "archive.org",
        "medium.com",
        "reddit.com",
        "quora.com",
        "facebook.com",
        "twitter.com",
        "x.com",
        "youtube.com",
        "news.google.com",
        "crossref.org",
    ];

    static readonly string[] PreferredSuffixes =
    [
        "nobelprize.org",
        "who.int",
        "un.org",
        "unicef.org",
        "unesco.org",
        "europa.eu",
        "nih.gov",
        "cdc.gov",
        "nasa.gov",
        "nature.com",
        "science.org",
        "thelancet.com",
        "nejm.org",
        "ieee.org",
        "ietf.org",
        "w3.org",
        "doi.org",
    ];

    public static string HostOf(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return "";
        if (!Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri)) return "";
        return NormalHost(uri.Host);
    }

    public static string NormalHost(string? host)
    {
        var h = (host ?? "").Trim().TrimEnd('.').ToLowerInvariant();
        if (h.StartsWith("[", StringComparison.Ordinal) && h.EndsWith("]", StringComparison.Ordinal))
            h = h[1..^1];
        return h;
    }

    public static bool IsLeadOnly(string? host)
    {
        var h = NormalHost(host);
        if (h.Length == 0) return false;
        return LeadSuffixes.Any(suffix => h == suffix || h.EndsWith("." + suffix, StringComparison.Ordinal));
    }

    public static bool IsPreferred(string? host)
    {
        var h = NormalHost(host);
        if (h.Length == 0 || IsLeadOnly(h)) return false;
        if (h.EndsWith(".gov", StringComparison.Ordinal)
            || h.EndsWith(".gov.uk", StringComparison.Ordinal)
            || h.EndsWith(".gov.au", StringComparison.Ordinal)
            || h.EndsWith(".gc.ca", StringComparison.Ordinal)
            || h.EndsWith(".gouv.fr", StringComparison.Ordinal))
            return true;
        return PreferredSuffixes.Any(suffix => h == suffix || h.EndsWith("." + suffix, StringComparison.Ordinal));
    }

    public static string LeadReason(string? host)
    {
        var h = NormalHost(host);
        if (h is "wikipedia.org" || h.EndsWith(".wikipedia.org", StringComparison.Ordinal)
            || h is "wikimedia.org" || h.EndsWith(".wikimedia.org", StringComparison.Ordinal)
            || h is "wikiwand.com" || h.EndsWith(".wikiwand.com", StringComparison.Ordinal))
            return "Wikipedia is a lead only. It is not an acceptable published source.";
        if (h is "wikidata.org" || h.EndsWith(".wikidata.org", StringComparison.Ordinal))
            return "Wikidata is a lead only. It is not an acceptable published source.";
        if (h is "archive.org" || h.EndsWith(".archive.org", StringComparison.Ordinal))
            return "An archive copy is a lead only. It does not replace the official page.";
        if (h is "ourworldindata.org" || h.EndsWith(".ourworldindata.org", StringComparison.Ordinal))
            return "Our World in Data is an aggregator. It is a lead only, not an acceptable published source.";
        if (h is "crossref.org" || h.EndsWith(".crossref.org", StringComparison.Ordinal))
            return "Crossref metadata is a lead only. It is not a substitute for the work itself.";
        return "This site is a lead only. It is not an acceptable published source.";
    }

    public static bool IsHttp(Uri uri) =>
        uri.Scheme.Equals("https", StringComparison.OrdinalIgnoreCase)
        || uri.Scheme.Equals("http", StringComparison.OrdinalIgnoreCase);

    public static bool IsPrivateHost(string? host)
    {
        var h = NormalHost(host);
        if (h.Length == 0) return true;
        if (h is "localhost" or "metadata.google.internal" or "metadata.google" || h.EndsWith(".localhost", StringComparison.Ordinal) || h.EndsWith(".local", StringComparison.Ordinal))
            return true;
        if (IPAddress.TryParse(h, out var ip)) return IsPrivateIp(ip);
        return false;
    }

    public static bool IsPrivateIp(IPAddress ip)
    {
        if (IPAddress.IsLoopback(ip)) return true;
        if (ip.IsIPv4MappedToIPv6) ip = ip.MapToIPv4();
        var bytes = ip.GetAddressBytes();
        if (ip.AddressFamily == AddressFamily.InterNetwork && bytes.Length == 4)
        {
            var a = bytes[0];
            var b = bytes[1];
            if (a is 0 or 10 or 127) return true;
            if (a == 169 && b == 254) return true;
            if (a == 172 && b is >= 16 and <= 31) return true;
            if (a == 192 && b == 168) return true;
            if (a == 100 && b is >= 64 and <= 127) return true;
            return false;
        }
        if (ip.AddressFamily == AddressFamily.InterNetworkV6)
        {
            if (ip.IsIPv6LinkLocal) return true;
            if ((bytes[0] & 0xFE) == 0xFC) return true;
            return false;
        }
        return true;
    }

    public static async ValueTask<Stream> ConnectPublicAsync(SocketsHttpConnectionContext context, CancellationToken cancellationToken)
    {
        var host = context.DnsEndPoint.Host;
        IPAddress[] addresses;
        if (IPAddress.TryParse(host, out var literal))
            addresses = [literal];
        else
            addresses = await Dns.GetHostAddressesAsync(host, cancellationToken).ConfigureAwait(false);

        if (addresses.Length == 0 || addresses.All(IsPrivateIp))
            throw new PrivateAddressException(host);

        var chosen = addresses.First(address => !IsPrivateIp(address));
        var socket = new Socket(chosen.AddressFamily, SocketType.Stream, ProtocolType.Tcp) { NoDelay = true };
        try
        {
            await socket.ConnectAsync(new IPEndPoint(chosen, context.DnsEndPoint.Port), cancellationToken).ConfigureAwait(false);
            return new NetworkStream(socket, ownsSocket: true);
        }
        catch
        {
            socket.Dispose();
            throw;
        }
    }
}

public sealed class PrivateAddressException : Exception
{
    public PrivateAddressException(string host) : base("Refusing a private or local address.")
    {
        Host = host;
    }

    public string Host { get; }
}
