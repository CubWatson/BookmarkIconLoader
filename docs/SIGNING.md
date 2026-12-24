# Getting releases signed by Mozilla

Ladybird checks for Mozilla's signature and blocks unsigned extensions by default. Mozilla signs extensions through its add-ons site, addons.mozilla.org (AMO).

There are two channels:

- **Unlisted**: Mozilla signs the file and you share it yourself. This is what the workflow uses.
- **Listed**: the extension also gets a public page on AMO.

Both go through automated checks, and Mozilla can review the code by hand at any time. Signing can take up to 24 hours, or longer if a submission is picked for manual review.

## Set it up once

Only the owner of the project can do this, because it needs their Mozilla account and their agreement to Mozilla's terms.

1. Sign in at <https://addons.mozilla.org/developers/> and accept the developer agreement.
2. Create API credentials at <https://addons.mozilla.org/developers/addon/api/key/>.
3. In this repository, open **Settings > Secrets and variables > Actions** and add two secrets:
   - `AMO_JWT_ISSUER`: the JWT issuer
   - `AMO_JWT_SECRET`: the JWT secret
4. Open **Actions > CI**, click **Run workflow** and choose `main`.

The workflow signs the current version and adds the `.xpi` to its release. Later versions are signed as they are released.

Never paste the credentials into a file, an issue or a chat.

## If signing fails

- **It timed out waiting for approval.** The workflow waits 20 minutes. The version is already with Mozilla, and a version number cannot be submitted twice, so running the workflow again will not help. When Mozilla approves it, download the `.xpi` from the Developer Hub and add it to the release by hand. If the release was not created, raise the version and push instead.
- **Validation failed.** The log says why. Fix it, raise the version and push.

## Sources

- [Signing and distribution overview](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/)
- [Declaring data collection](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/)
- [Ladybird's signature checks](https://github.com/LadybirdBrowser/ladybird/pull/18713)
