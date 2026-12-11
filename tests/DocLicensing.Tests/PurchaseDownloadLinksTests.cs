using DocLicensing.Api;
using Microsoft.AspNetCore.DataProtection;
using Xunit;

namespace DocLicensing.Tests;

public class PurchaseDownloadLinksTests
{
    private readonly EphemeralDataProtectionProvider _provider = new();

    [Fact]
    public void LinkOnlyPermitsItsDocumentAndPurchase()
    {
        var links = new PurchaseDownloadLinks(_provider);
        var (access, expiresAt) = links.Issue(11, 26);
        var protector = _provider.CreateProtector("DocLicensing.PurchaseDownload.v1")
            .ToTimeLimitedDataProtector();
        _ = protector.Unprotect(access, out var protectedExpiration);
        Assert.Equal(expiresAt, protectedExpiration);

        Assert.True(links.Permits(11, 26, access));
        Assert.False(links.Permits(11, 27, access));
        Assert.False(links.Permits(12, 26, access));
    }

    [Fact]
    public void LinkRejectsMissingMalformedAlteredAndExpiredGrants()
    {
        var links = new PurchaseDownloadLinks(_provider);
        var valid = links.Issue(11, 26).Token;
        var altered = (valid[0] == 'A' ? "B" : "A") + valid[1..];
        var expired = _provider.CreateProtector("DocLicensing.PurchaseDownload.v1")
            .ToTimeLimitedDataProtector()
            .Protect("11:26", TimeSpan.FromSeconds(-1));

        Assert.False(links.Permits(11, 26, null));
        Assert.False(links.Permits(11, 26, "not/base/64"));
        Assert.False(links.Permits(11, 26, altered));
        Assert.False(links.Permits(11, 26, expired));
    }
}
