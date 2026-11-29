namespace RankExplainer;

/// <summary>
/// Two wordings of the same stored facts. The mock chat service writes the
/// model wording. If that wording fails the checker, the explainer throws it
/// away and uses the template instead.
/// </summary>
public static class ModelExplanation
{
    public static string Render(RankInput input)
    {
        var state = input.Confirmed ? "a confirmed" : "an unconfirmed";
        var lines = new List<string>
        {
            $"{input.Title} is {state} draft range under method v{input.MethodVersion}.",
            $"The method status is {input.MethodStatus} and the score status is {input.ScoreStatus}.",
        };
        foreach (var weight in input.Weights)
            lines.Add(CriterionSentence(weight, input.ScoreFor(weight.Key)));
        lines.Add(RangeSentence(input));
        return string.Join("\n", lines);
    }

    static string CriterionSentence(CriterionWeight weight, CriterionScore score)
    {
        var pending = score.PendingReview ? ", and this band call is pending review" : "";
        if (score.Band is null)
            return $"{weight.Label} has weight {weight.Weight} and has no band{pending}.";
        return $"{weight.Label} has weight {weight.Weight} and band {score.Band.Text}{pending}.";
    }

    static string RangeSentence(RankInput input)
    {
        var range = input.Range;
        var lead = range.Missing.Count == 0
            ? "Every criterion has a band."
            : "There is no single headline score.";
        return $"{lead} The draft range is {NumberText.Format(range.Low)} to {NumberText.Format(range.High)}.";
    }
}

public static class ExplanationTemplate
{
    public static string Render(RankInput input)
    {
        var state = input.Confirmed ? "confirmed" : "unconfirmed";
        var lines = new List<string>
        {
            $"Draft only, for {input.Title}.",
            $"Method v{input.MethodVersion}, status {input.MethodStatus}.",
            $"Score status {input.ScoreStatus}. This score is {state}.",
        };
        foreach (var weight in input.Weights)
        {
            var score = input.ScoreFor(weight.Key);
            var band = score.Band is null ? "no band" : $"band {score.Band.Text}";
            var pending = score.PendingReview ? ", pending review" : "";
            lines.Add($"{weight.Label}, weight {weight.Weight}, {band}{pending}.");
        }
        var range = input.Range;
        lines.Add($"Draft range {NumberText.Format(range.Low)} to {NumberText.Format(range.High)}.");
        if (range.Missing.Count == 0)
            lines.Add("Every criterion has a band.");
        else
            lines.Add("No headline score is given.");
        return string.Join("\n", lines);
    }
}
