# Divi Mood pricing

Decided by Samay (17 Nov 2026; weekly and yearly unchanged, monthly set to $5.99, lifetime added at $39.99). Weekly, monthly, and yearly include a 7-day free trial. Lifetime is a one-time purchase with no trial.

| Plan | Price | Trial | RevenueCat package | Store product |
|---|---|---|---|---|
| Weekly | $2.99 | 7 days | `$rc_weekly` | `divi_plus_weekly` |
| Monthly | $5.99 | 7 days | `$rc_monthly` | `divi_plus_monthly` |
| Yearly | $29.99 | 7 days | `$rc_annual` | `divi_plus_yearly` |
| Lifetime | $39.99 | none | `$rc_lifetime` | `divi_plus_lifetime` |

The paywall reads localized prices from the current RevenueCat offering and uses the USD amounts above only when a package is missing. Copy states a 7-day free trial only for plans whose store intro is a free 7-day offer (or while the store has not loaded yet). Lifetime is described as a one-time purchase that does not auto-renew.

Entitlement: `premium` (7-day forecast and mood insights). Free: first person, calendar, flow and mood log, Divi, full history.

Extra people (assumption, $1.99/month each, to be confirmed): subscription tiers mapped to entitlements `people_2`, `people_3`, `people_4`, `people_5` (slots = 1 + highest active tier), because Apple has no per-quantity subscriptions. Those products are not shown on the Divi Plus paywall.

Offering `default` holds weekly, monthly, yearly, and lifetime. Offering `people` holds the tier products. The app presents its own paywall (close, Restore Purchases, Privacy Policy, Terms, trial and auto-renewal disclosure) and purchases the RevenueCat package the user picks.

## RevenueCat setup
- Project "Divi Mood", iOS app com.samay.wifeymood, entitlement `premium`.
- Offering `default`: `$rc_weekly` -> `divi_plus_weekly`, `$rc_monthly` -> `divi_plus_monthly`, `$rc_annual` -> `divi_plus_yearly`, `$rc_lifetime` -> `divi_plus_lifetime`.
- Weekly, monthly, and yearly products need a 7-day free introductory offer in App Store Connect. Lifetime is a non-consumable.
- Privacy Policy: https://klenzer.online/divi-mood/privacy
- Terms of Use: https://klenzer.online/divi-mood/terms
