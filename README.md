# Channel Grouping Variable for Google Tag Manager Web Container

The **Channel Grouping** variable turns a source, medium, campaign, referrer and click IDs into a clean channel name, such as Paid Search, Paid Social, Organic Search or Email. It uses editable rules plus GA4's default channel rules and source lists.

The channel is available when a lead or purchase happens, so CRM and ad platform tags can send it.

A [server container version](https://github.com/stape-io/channel-grouping-variable) with the same rules is also available.

## Input

| Input | Reads |
|---|---|
| **Current page** | `utm_source`, `utm_medium`, `utm_campaign`, click IDs and the referrer of the current page: the page URL and `document.referrer`, or the URL and referrer you provide |
| **Channel Flow first touch** | The `cf_first_*` cookies of the Channel Flow tag ([web](https://github.com/stape-io/channel-flow-web-tag) or [server](https://github.com/stape-io/channel-flow-tag)) |
| **Channel Flow last touch** | The `cf_last_*` cookies of the Channel Flow tag ([web](https://github.com/stape-io/channel-flow-web-tag) or [server](https://github.com/stape-io/channel-flow-tag)) |
| **Custom values** | Source, medium, campaign, referrer and a URL (for click IDs) from variables |

The Channel Flow inputs need **Store first and last touch details** enabled in the Channel Flow tag.

> The web variable can't read cookies that the server Channel Flow tag sets with the HttpOnly flag.

### Using the current page with Channel Flow

With **Use the current page when it applies** enabled (the default):

- **First touch** falls back to the current page when there are no touch cookies yet.
- **Last touch** uses the current page when it has UTM parameters, a click ID or an external referrer, because that is the touch Channel Flow writes on this page view.
- Both cover conversions that happen before Channel Flow has set its cookies on the landing page.
- In single-page apps, a page whose only signal is the referrer the stored last touch came from is treated as that same touch. Route changes then don't replace a paid touch with the landing referrer.

## How the variable picks the channel

1. **Clean up.** Source, medium and campaign are trimmed and lowercased, and a leading `www.` is removed from the source.
2. **Source aliases** map variants to one clean source, e.g. `google ads`, `googleads` and `adwords` to `google`. The first matching row wins.
3. **Infer the source and medium** when there are none, from click IDs or the referrer ([see below](#inferring-the-source-and-medium)).
4. **Custom rules** run in order. The first matching rule wins ([see below](#custom-rules)).
5. **Direct.** Visits with no source, medium or external referrer, and a Channel Flow first touch stored as `(direct)` / `(none)`, get the **Direct label**.
6. **GA4 default channel rules**, when enabled (the default), run in GA4's order: Direct, Cross-network, Paid Shopping, Paid Search, Paid Social, Paid Video, Display, Paid Other, Organic Shopping, Organic Social, Organic Video, Organic Search, AI Assistant, Referral, Email, Affiliates, Audio, SMS and Mobile Push Notifications.
7. **Fallback.** Anything else gets the **Unassigned label**.

### Inferring the source and medium

**From click IDs**, with **Infer source and medium from click IDs** enabled:

| Click ID | Source / medium |
|---|---|
| `gclid`, `gbraid`, `wbraid` | `google` / `cpc` |
| `dclid` | `google` / `display` |
| `msclkid` | `bing` / `cpc` |
| `ttclid` | `tiktok` / `cpc` |
| `li_fat_id` | `linkedin` / `cpc` |
| `twclid` | `twitter` / `cpc` |
| `ScCid` | `snapchat` / `cpc` |
| `rdt_cid` | `reddit` / `cpc` |
| `fbclid` | `facebook` / `cpc`, only with **Also infer facebook / cpc from fbclid**, because Facebook also adds it to organic link clicks |
| `epik` | Never: it has been seen on organic Pinterest pins |

**Otherwise from the referrer:**

| Referrer | Source / medium |
|---|---|
| Search engine | Engine name / `organic` |
| AI assistant | Hostname / `ai-assistant` |
| Any other external site | Hostname / `referral` |
| The page's own hostname, **Own domains**, or a match of **Exclude referrers regular expression** (e.g. payment gateways) | Direct |

Sites in GA4's lists keep their own category, so `sites.google.com` is social and `gemini.google.com` an AI assistant, even though the search engine expression matches Google hostnames.

### Custom rules

- Each rule can check the source, medium, campaign and referrer host (equals, contains, starts with, ends with or matches RegEx), and a click ID that must be present.
- A condition counts when its value is filled in. An operator left on "any" means equals.
- All filled conditions of a rule must match.
- Rules run in order, after the aliases and before the GA4 default rules. The first match wins.

**Example:** a rule with source **equals** `google`, campaign **contains** `brand` and channel `Paid Brand` sends Google brand campaigns to their own channel.

### Differences from GA4

The default rules are based on GA4's, not identical to them:

- GA4 splits Google Ads traffic by ad network and campaign type (Search, Shopping, Performance Max, Video, Demand Gen). Tag Manager doesn't have that data. A Google click ID without UTM parameters counts as Paid Search, unless the campaign name matches Cross-network or Shopping first. Use a custom rule to change this.
- GA4's rules for Display & Video 360, Campaign Manager 360, Search Ads 360 and Merchant Center don't apply.
- Visits from social sites get the medium `referral`, as in GA4 and in the Channel Flow tag. The channel is still Organic Social, through GA4's list of social sites.

### Source lists

The variable includes GA4's full list of sources and categories, from the spreadsheet linked in [GA4's default channel group documentation](https://support.google.com/analytics/answer/9756891):

| Category | Sources |
|---|---|
| Search | 129 |
| Social | 592 |
| Video | 46 |
| Shopping | 52 |

Matching ignores case and a leading `www.`.

Stape adds a few sources that aren't in Google's list:

- **Social:** `x.com`, `threads.net`, `bsky.app`
- **AI assistants:** `chatgpt.com`, `perplexity.ai`, `gemini.google.com`, `copilot.microsoft.com`, `claude.ai`

Add your own in the **Extra search / social / video / shopping sources** fields, comma-separated.

### Regular expressions

Sandboxed JavaScript can't catch errors, so the variable skips a regular expression that looks invalid (unbalanced brackets or parentheses, a trailing backslash, or a quantifier with nothing before it) instead of failing.

> Check your expressions in preview mode after editing them.

## Examples

| Input | Channel |
|---|---|
| `utm_source=Google Ads&utm_medium=cpc` | Paid Search (source `google` after the alias) |
| `utm_source=newsletter&utm_medium=email` | Email |
| `gclid=...` without UTM parameters | Paid Search |
| Referrer `https://www.facebook.com/` | Organic Social |
| Referrer `https://chatgpt.com/` | AI Assistant |
| No UTM parameters, click ID or external referrer | Direct |

## Output

| Return | Value |
|---|---|
| Channel | e.g. `Paid Search` |
| Clean source | e.g. `google` |
| Clean medium | e.g. `cpc` |
| Matched rule | `custom:<rule name>`, `default:<channel>`, `direct` or `fallback`; helps when checking results in preview mode |
| Object with all values | `channel`, `source`, `medium`, `campaign` and `matchedRule` |

## What this data is for

**Use the channel for operational work:** writing a lead source to a CRM, routing leads, or sending a channel parameter to ad platform tags.

**Don't use it as the source of truth for reporting.** GA4 and the ad platforms keep their own attribution models, so their channel numbers will differ.

## Credits

This template was built from an idea by **Jannis Rothe**, Data and Analytics Specialist at DNM Digital, one of the winning ideas of the Stape Relay 2026 GTM Templates Competition.

## Open Source

Channel Grouping Variable for GTM Web Container is developed and maintained by [Stape Team](https://stape.io/) under the Apache 2.0 license.

### GTM Gallery Status
🔴 Not listed
