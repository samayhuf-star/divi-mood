# Divi Mood pricing

Native App Store purchases via StoreKit (`expo-iap`). RevenueCat has been removed.

Subscription group in App Store Connect: **Divi Mood Pro**

| Plan | Suggested price | Trial | Product ID | ASC |
|---|---|---|---|---|
| Weekly | $2.99 / week | 7 days | `com.samay.wifeymood.pro.weekly` | *(create in group)* |
| Monthly | $4.99 / month | 7 days | `com.samay.wifeymood.pro.monthly` | 6846344988 |
| Annual | $29.99 / year | 7 days | `com.samay.wifeymood.pro.annual` | 6846344886 |
| Lifetime | $39.99 once | — | `com.samay.wifeymood.pro.lifetime` | *(non-consumable)* |

Create weekly, monthly, and annual as auto-renewable subscriptions in group **Divi Mood Pro** (bundle `com.samay.wifeymood`), with a 7-day free trial introductory offer on each subscription. Lifetime is a non-consumable in-app purchase.

## Free vs Divi Mood Pro

**Free (always):**
- Core period logging, including manual start / end date editing
- Mood, flow, symptoms, journal notes
- Calendar and basic cycle overview
- App lock, default period / fertile / daily mood reminders (up to three helpful nudges per day)
- First person profile

**Divi Mood Pro:**
- Advanced insights (estimate meter / 7-day partner mood notes)
- Predictions history and averages
- Custom reminder times and optional pill nudges
- Accent themes
- CSV export
- Extra people (up to 5)

## Paywall placements

- Soft, dismissible paywall right after onboarding (four plans)
- When tapping a Pro feature
- Once after logging a few cycles