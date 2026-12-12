# Divi Mood pricing

Native App Store subscriptions via StoreKit (`expo-iap`). RevenueCat has been removed.

| Plan | Suggested price | Trial | Product ID |
|---|---|---|---|
| Annual | $29.99 / year | 7 days | `com.samay.wifeymood.pro.annual` |
| Monthly | $4.99 / month | 7 days | `com.samay.wifeymood.pro.monthly` |

Create both as auto-renewable subscriptions in App Store Connect (bundle `com.samay.wifeymood`), with a 7-day free trial introductory offer on each.

## Free vs Divi Plus

**Free (always):**
- Core period logging, including manual start / end date editing
- Mood, flow, symptoms, journal notes
- Calendar and basic cycle overview
- App lock, default period / fertile / daily mood reminders
- First person profile

**Divi Plus:**
- Advanced insights (estimate meter / 7-day partner mood notes)
- Predictions history and averages
- Custom reminder times and optional pill nudges
- Accent themes
- CSV export
- Extra people (up to 5)

## Paywall placements

- Soft, dismissible paywall right after pastel onboarding
- When tapping a Pro feature
- Once after logging a few cycles
