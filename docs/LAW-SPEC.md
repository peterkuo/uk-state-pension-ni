# LAW-SPEC: UK 2026–27 New State Pension & National Insurance Qualifying Years (`uk-state-pension-ni`)

## 1. Metadata & Effective Window
- **App Slug**: `uk-state-pension-ni`
- **Jurisdiction**: United Kingdom (UK — Department for Work and Pensions / DWP & HMRC)
- **Statute / Scheme**: Pensions Act 2014 — 2026–27 New State Pension Full Rate £241.30/Week (£12,547.60/Year), 35 Qualifying Years for Full Rate, & 10-Year Minimum Threshold
- **Active Law Window**: `2026-04-06` to `2027-04-05`
- **Review Due (`reviewDue`)**: `2027-04-01`
- **Currency & Rounding**: GBP (£); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Department for Work and Pensions (GOV.UK) | The New State Pension — 2026–27 Full Rate (£241.30/Week), 35 Qualifying Years, & 10-Year Minimum | https://www.gov.uk/new-state-pension |
| S2 | HM Revenue & Customs (GOV.UK) | Check Your National Insurance Record & Voluntary Class 3 Contributions | https://www.gov.uk/check-national-insurance-record |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `qualifyingYears` | integer | `0..50` | `35` | Total qualifying NI years on post-2016 record (`< 10` -> `£0`; capped at `35` for full rate). |

### 3.2 Core Statutory Constants (2026–27, S1, S2)
1. **Full New State Pension Rate (2026–27)**: **`£241.30/week`** (`£12,547.60/year` over 52 weeks; old Basic State Pension full rate = `£184.90/week`).
2. **Minimum Qualifying Years**: **`10`** (`qualifyingYears < 10` -> `£0.00`).
3. **Full Qualifying Years**: **`35`** (`proRata = min(qualifyingYears, 35) / 35`).

### 3.3 Exact Calculation Algorithm
```text
if qualifyingYears < 10:
  weeklyPensionGbp = 0
else:
  weeklyPensionGbp = round2(241.30 * (min(qualifyingYears, 35) / 35))
annualPensionGbp = round2(weeklyPensionGbp * 52)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (9 qualifying years < 10 minimum -> £0.00/wk)**: `qualifyingYears=9, weeklyPensionGbp=0, annualPensionGbp=0` (S1).
2. **Case 2 (10 qualifying years -> 10/35 × £241.30 = £68.94/wk)**: `qualifyingYears=10, weeklyPensionGbp=68.94` (S1).
3. **Case 3 (20 qualifying years -> 20/35 × £241.30 = £137.89/wk)**: `qualifyingYears=20, weeklyPensionGbp=137.89` (S1).
4. **Case 4 (35 qualifying years -> full £241.30/wk = £12,547.60/yr)**: `qualifyingYears=35, weeklyPensionGbp=241.3, annualPensionGbp=12547.6` (S1).
5. **Case 5 (40 qualifying years -> capped at 35/35 = £241.30/wk)**: `qualifyingYears=40, weeklyPensionGbp=241.3` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified UK 2026-27 New State Pension (£241.30/wk full rate, 35 qualifying years, 10-year minimum) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | R0 read-only runtime audit confirmed MATCH across all 5 spot checks (app.js 2026/27 £241.30/wk, 35 full yrs, 10 min yrs, 52 wks); upgraded to R0-VERIFIED. | S1, S2 |
