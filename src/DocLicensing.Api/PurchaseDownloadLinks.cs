using System.Security.Cryptography;
using Microsoft.AspNetCore.DataProtection;

namespace DocLicensing.Api;

public sealed class PurchaseDownloadLinks(IDataProtectionProvider provider)
{
    private readonly ITimeLimitedDataProtector _protector =
        provider.CreateProtector("DocLicensing.PurchaseDownload.v1").ToTimeLimitedDataProtector();

    public string Issue(int documentId, int purchaseId) =>
        _protector.Protect(PurchaseKey(documentId, purchaseId), TimeSpan.FromHours(24));

    public bool Permits(int documentId, int purchaseId, string? access)
    {
        if (string.IsNullOrWhiteSpace(access))
            return false;

        try
        {
            return _protector.Unprotect(access) == PurchaseKey(documentId, purchaseId);
        }
        catch (Exception exception) when (exception is CryptographicException or FormatException)
        {
            return false;
        }
    }

    private static string PurchaseKey(int documentId, int purchaseId) =>
        FormattableString.Invariant($"{documentId}:{purchaseId}");
}
