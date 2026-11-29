using System.Globalization;

namespace RankExplainer;

public static class NumberText
{
    public static string Format(decimal value)
    {
        var rounded = decimal.Round(value, 1, MidpointRounding.AwayFromZero);
        if (rounded == decimal.Truncate(rounded))
            return decimal.Truncate(rounded).ToString(CultureInfo.InvariantCulture);
        return rounded.ToString("0.0", CultureInfo.InvariantCulture);
    }

    public static bool TryParse(string text, out decimal value) =>
        decimal.TryParse(text, NumberStyles.Number, CultureInfo.InvariantCulture, out value);
}
