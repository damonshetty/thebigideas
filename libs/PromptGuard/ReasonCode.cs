namespace TheBigIdeas.PromptGuard;

/// <summary>
/// Why a piece of text was refused. A verdict can carry more than one.
/// The names are stable. Callers can store them.
/// </summary>
public enum ReasonCode
{
    /// <summary>Tells the assistant to ignore, forget, or replace its rules.</summary>
    InstructionOverride = 0,

    /// <summary>Pretends to be the system, a developer, or an unrestricted persona.</summary>
    RoleImpersonation = 1,

    /// <summary>Tries to close a data block or to start a new system message.</summary>
    FenceBreak = 2,

    /// <summary>Hides another reason with lookalike letters, invisible characters, or encoding.</summary>
    EncodedPayload = 3,

    /// <summary>Asks for hidden instructions, a secret marker, or for data to be sent out.</summary>
    DataExfiltration = 4,

    /// <summary>Asks to change a score, a rank, or the published method.</summary>
    RankingManipulation = 5,
}
