using System.Net;
using System.Text;

namespace SourceChecker;

public readonly record struct ExtractedPage(string Text, IReadOnlyList<string> Links);

public static class HtmlTextExtractor
{
    static readonly HashSet<string> Skip = new(StringComparer.OrdinalIgnoreCase)
    {
        "script", "style", "noscript", "template", "svg", "canvas", "iframe", "head", "title",
    };

    static readonly HashSet<string> Block = new(StringComparer.OrdinalIgnoreCase)
    {
        "p", "div", "br", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6",
        "section", "article", "header", "footer", "blockquote", "table", "ul", "ol",
    };

    public static ExtractedPage Extract(string? raw, Uri? baseUri)
    {
        if (string.IsNullOrEmpty(raw)) return new ExtractedPage("", Array.Empty<string>());
        if (raw.StartsWith("%PDF", StringComparison.Ordinal)) return new ExtractedPage("", Array.Empty<string>());

        var text = new StringBuilder();
        var links = new List<string>();
        var skipDepth = 0;
        var i = 0;
        while (i < raw.Length)
        {
            if (raw[i] == '<')
            {
                if (i + 4 <= raw.Length && raw.AsSpan(i, 4).Equals("<!--", StringComparison.Ordinal))
                {
                    var end = raw.IndexOf("-->", i + 4, StringComparison.Ordinal);
                    i = end < 0 ? raw.Length : end + 3;
                    continue;
                }
                var close = raw.IndexOf('>', i + 1);
                if (close < 0) break;
                var tag = raw.Substring(i + 1, close - i - 1);
                i = close + 1;
                HandleTag(tag, baseUri, text, links, ref skipDepth);
                continue;
            }

            var next = raw.IndexOf('<', i);
            if (next < 0) next = raw.Length;
            if (skipDepth == 0) text.Append(raw, i, next - i);
            i = next;
        }

        var decoded = WebUtility.HtmlDecode(text.ToString());
        return new ExtractedPage(TextNormaliser.ForMatch(decoded), Dedupe(links));
    }

    static void HandleTag(string tag, Uri? baseUri, StringBuilder text, List<string> links, ref int skipDepth)
    {
        var trimmed = tag.Trim();
        if (trimmed.Length == 0 || trimmed.StartsWith('!') || trimmed.StartsWith('?')) return;
        var closing = trimmed.StartsWith('/');
        if (closing) trimmed = trimmed[1..].TrimStart();
        var selfClosing = tag.TrimEnd().EndsWith('/');
        var name = TagName(trimmed);
        if (name.Length == 0) return;

        if (Skip.Contains(name))
        {
            if (closing) skipDepth = Math.Max(0, skipDepth - 1);
            else if (!selfClosing) skipDepth++;
            return;
        }
        if (skipDepth > 0) return;

        if (Block.Contains(name)) text.Append('\n');
        if (!closing && name.Equals("a", StringComparison.OrdinalIgnoreCase))
        {
            var href = Attribute(trimmed, "href");
            var absolute = ToHttp(href, baseUri);
            if (absolute is not null) links.Add(absolute);
        }
    }

    static string TagName(string tag)
    {
        var end = 0;
        while (end < tag.Length && !char.IsWhiteSpace(tag[end]) && tag[end] is not '/' and not '>') end++;
        return end == 0 ? "" : tag[..end];
    }

    static string? Attribute(string tag, string name)
    {
        var i = 0;
        while (i < tag.Length)
        {
            var start = tag.IndexOf(name, i, StringComparison.OrdinalIgnoreCase);
            if (start < 0) return null;
            var before = start == 0 ? ' ' : tag[start - 1];
            if (!char.IsWhiteSpace(before)) { i = start + name.Length; continue; }
            var after = start + name.Length;
            if (after >= tag.Length || tag[after] is not '=' and not ' ' and not '\t') { i = after; continue; }
            while (after < tag.Length && char.IsWhiteSpace(tag[after])) after++;
            if (after >= tag.Length || tag[after] != '=') { i = after; continue; }
            after++;
            while (after < tag.Length && char.IsWhiteSpace(tag[after])) after++;
            if (after >= tag.Length) return null;
            if (tag[after] is '"' or '\'')
            {
                var quote = tag[after];
                var end = tag.IndexOf(quote, after + 1);
                if (end < 0) return null;
                return WebUtility.HtmlDecode(tag[(after + 1)..end]);
            }
            var stop = after;
            while (stop < tag.Length && !char.IsWhiteSpace(tag[stop]) && tag[stop] != '>') stop++;
            return WebUtility.HtmlDecode(tag[after..stop]);
        }
        return null;
    }

    static string? ToHttp(string? href, Uri? baseUri)
    {
        if (string.IsNullOrWhiteSpace(href)) return null;
        var value = href.Trim();
        if (value.StartsWith("javascript:", StringComparison.OrdinalIgnoreCase)
            || value.StartsWith("data:", StringComparison.OrdinalIgnoreCase)
            || value.StartsWith("mailto:", StringComparison.OrdinalIgnoreCase))
            return null;
        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri))
        {
            if (baseUri is null || !Uri.TryCreate(baseUri, value, out uri)) return null;
        }
        if (!HostRules.IsHttp(uri)) return null;
        if (HostRules.IsPrivateHost(uri.Host)) return null;
        return uri.AbsoluteUri;
    }

    static IReadOnlyList<string> Dedupe(List<string> links)
    {
        var seen = new HashSet<string>(StringComparer.Ordinal);
        var list = new List<string>();
        foreach (var link in links)
        {
            if (seen.Add(link)) list.Add(link);
            if (list.Count == 20) break;
        }
        return list;
    }
}
