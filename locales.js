'use strict';

// Class (A) hard region-limited app (GB): target-region British English (en-GB) UI only during Beta.
const messages = {
  "en": {
    "name": "English (UK)",
    "pastTitle": "Version history",
    "pastCurrent": "Current version",
    "pastHint": "Open a fixed version in a new tab with separate settings, or download its HTML file. Your current app stays unchanged.",
    "openPast": "Open",
    "savePast": "Download",
    "pastAll": "Show all versions",
    "pastLoading": "Loading…",
    "pastEmpty": "No earlier versions available.",
    "pastUnavailable": "Connect to the internet and reopen version history to retry.",
    "language": "Language",
    "auto": "Automatic",
    "help": "Help",
    "close": "Close",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "browserUpdates": "Your browser checks for updates when you open this page.",
    "updates": "To update this installed app, select “Check for updates and install”. The new version takes effect next time you open it.",
    "downloadHelp": "Save the current version as an offline HTML file. This does not update the installed app. Download again for a newer version.",
    "fixedVersion": "The HTML file never updates itself, even online. Download it again for a newer version.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.",
    "moreApps": "More apps by TaiOne ↗",
    "feedback": "Report issue / suggestion / wish",
    "clear": "Reset defaults",
    "checkUpdate": "Check for updates and install",
    "checking": "Checking…",
    "latest": "Already up to date.",
    "updated": "Update saved. It will apply next time you open the app.",
    "updateFailed": "Update failed. Try again when online.",

    "appTitle": "UK State Pension NI Top-Up Calc",
    "regionTag": "GB",
    "paybackEyebrow": "Estimated payback period",
    "costLabel": "Top-up cost",
    "gainLabel": "Net uplift / yr",
    "profit20Label": "20-yr net gain",
    "projectedLabel": "Projected pension",
    "horizonLabel": "Cumulative net return after cost",
    "yearsOnRecordLabel": "Qualifying years on record",
    "yearsOnRecordHint": "Full new State Pension needs 35 years (10-year minimum).",
    "yearsToBuyLabel": "Missing Class 3 years to buy",
    "yearsToBuyHint": "Each qualifying year adds 1/35th of the full weekly rate.",
    "taxBandLabel": "Income tax in retirement",
    "taxBand0": "0% (Non-taxpayer)",
    "taxBand20": "20% (Basic rate)",
    "taxBand40": "40% (Higher rate)",
    "taxYearLabel": "GOV.UK rate year",
    "customCostLabel": "Custom total cost (£, optional)",
    "customCostHint": "Leave blank for full 52-week years, or enter an exact HMRC partial-year quote.",
    "shareSummary": "Share summary",
    "disclaimerMain": "Local estimate only — not financial, tax or pension advice. Uses GOV.UK 2026/27 rates (£241.30/wk full new State Pension; £18.40/wk Class 3 NI). Excludes pre-2016 COPE deductions, triple lock uprating and Pension Credit.",

    "helpScopeTitle": "Scope (United Kingdom · GB)",
    "helpScopeBody": "This calculator estimates the breakeven payback period for buying voluntary Class 3 National Insurance (NI) years toward the UK new State Pension. All calculations stay on your device with zero uploads.",
    "helpHowTitle": "How payback works",
    "helpHowBody": "Each full qualifying year adds 1/35th of the full new State Pension. You normally need at least 10 qualifying years to receive any State Pension, and 35 years for the full amount. Because State Pension counts as taxable income, paying 20% or 40% tax in retirement lengthens payback.",
    "helpRatesTitle": "GOV.UK rate assumptions",
    "helpRatesBody": "2026/27 tax year: £241.30/wk full new State Pension (£12,547.60/yr over 52 weeks) and £18.40/wk Class 3 NI (£956.80/yr). 2025/26 tax year: £230.25/wk pension (£11,973.00/yr) and £17.75/wk Class 3 NI (£923.00/yr). Use Custom total cost for partial-year gaps or historic year pricing.",
    "helpDisclaimerTitle": "Important notice",
    "helpDisclaimerBody": "Figures are for local estimation only and are not regulated financial, tax or pension advice. Always check your State Pension forecast on GOV.UK and contact the Future Pension Centre before paying voluntary contributions to HMRC.",
    "shareApp": "Share this app"
  }
};

function matchLanguage(tag) {
  if (!tag) return;
  const [base] = String(tag).toLowerCase().replaceAll('_', '-').split('-');
  if (base === 'en') return 'en';
}

function detectLanguage() {
  return 'en';
}

if (typeof module !== 'undefined') module.exports = { messages, matchLanguage, detectLanguage };
