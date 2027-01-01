'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "uk-state-pension-ni",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "GB",
    "jurisdiction": "UK",
    "taxYear": 2026,
    "effectiveFrom": "2026-04-06",
    "effectiveTo": "2027-04-05",
    "reviewDue": "2027-04-01",
    "authority": "Department for Work and Pensions (DWP) & HM Revenue & Customs (HMRC)",
    "officialUrl": "https://www.gov.uk/new-state-pension",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/London",
    "sources": [
      "Pensions Act 2014 — The New State Pension 2026-27 full rate £241.30/week (£12,547.60/year), 35 qualifying years, 10-year minimum (https://www.gov.uk/new-state-pension)",
      "HM Revenue & Customs — Check your National Insurance record & voluntary Class 3 contributions (https://www.gov.uk/check-national-insurance-record)"
    ],
    "exclusions": [
      "Excludes pre-2016 contracting-out deductions (COPE), Triple Lock uprating, Pension Credit interactions, and historic-year pricing rules"
    ],
    "assumptions": [
      "Full 52-week Class 3 NI year cost unless overridden by customCostPence; standalone statutory weekly pension rounded half-up to nearest penny and annual statutory pension equals weekly times 52"
    ]
  },
  "ruleSets": [
    {
      "id": "uk-nsp-2025-26",
      "from": "2025-04-06",
      "toExclusive": "2026-04-06",
      "paramsRef": "uk2025"
    },
    {
      "id": "uk-nsp-2026-27",
      "from": "2026-04-06",
      "toExclusive": "2027-04-06",
      "paramsRef": "uk2026"
    }
  ],
  "format": {
    "currency": "GBP",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "qualifyingYears",
      "type": "integer",
      "min": "0",
      "max": "50",
      "default": "25",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "yearsToBuy",
      "type": "integer",
      "min": "1",
      "max": "35",
      "default": "3",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "taxRate",
      "type": "enum",
      "options": [
        "0",
        "20",
        "40"
      ],
      "default": "0",
      "privacy": "public",
      "required": true
    },
    {
      "id": "customCostPence",
      "type": "money",
      "min": "0",
      "max": "10000000",
      "default": "0",
      "emptyValue": "0",
      "allowGrouping": true,
      "privacy": "public",
      "required": false
    }
  ],
  "params": {
    "uk2025": {
      "fullWeeklyPence": "23025",
      "class3WeeklyPence": "1775",
      "weeksPerYear": "52",
      "costPerFullYearPence": "92300",
      "fullYears": "35",
      "minYears": "10",
      "maxQualifyingYears": "50",
      "maxCustomCostPence": "10000000"
    },
    "uk2026": {
      "fullWeeklyPence": "24130",
      "class3WeeklyPence": "1840",
      "weeksPerYear": "52",
      "costPerFullYearPence": "95680",
      "fullYears": "35",
      "minYears": "10",
      "maxQualifyingYears": "50",
      "maxCustomCostPence": "10000000"
    }
  },
  "nodes": [
    {
      "id": "checkedQualifyingYears",
      "op": "round.clamp",
      "args": [
        "$in.qualifyingYears"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxQualifyingYears",
      "errorField": "qualifyingYears"
    },
    {
      "id": "checkedYearsToBuy",
      "op": "round.clamp",
      "args": [
        "$in.yearsToBuy"
      ],
      "hardMin": {
        "int": "1"
      },
      "hardMax": "$p.fullYears",
      "errorField": "yearsToBuy"
    },
    {
      "id": "checkedCustomCost",
      "op": "round.clamp",
      "args": [
        "$in.customCostPence"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxCustomCostPence",
      "errorField": "customCostPence"
    },
    {
      "id": "isCustomCost",
      "op": "logic.gt",
      "args": [
        "$n.checkedCustomCost",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "defaultCostPence",
      "op": "math.mul",
      "args": [
        "$n.checkedYearsToBuy",
        "$p.costPerFullYearPence"
      ]
    },
    {
      "id": "totalCostPence",
      "op": "logic.if",
      "args": [
        "$n.isCustomCost",
        "$n.checkedCustomCost",
        "$n.defaultCostPence"
      ]
    },
    {
      "id": "beforeMeetsMin",
      "op": "logic.gte",
      "args": [
        "$n.checkedQualifyingYears",
        "$p.minYears"
      ]
    },
    {
      "id": "cappedBefore",
      "op": "math.min",
      "args": [
        "$n.checkedQualifyingYears",
        "$p.fullYears"
      ]
    },
    {
      "id": "effectiveBefore",
      "op": "logic.if",
      "args": [
        "$n.beforeMeetsMin",
        "$n.cappedBefore",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rawAfter",
      "op": "math.add",
      "args": [
        "$n.checkedQualifyingYears",
        "$n.checkedYearsToBuy"
      ]
    },
    {
      "id": "cappedAfter",
      "op": "math.min",
      "args": [
        "$n.rawAfter",
        "$p.fullYears"
      ]
    },
    {
      "id": "afterMeetsMin",
      "op": "logic.gte",
      "args": [
        "$n.cappedAfter",
        "$p.minYears"
      ]
    },
    {
      "id": "effectiveAfter",
      "op": "logic.if",
      "args": [
        "$n.afterMeetsMin",
        "$n.cappedAfter",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "diffEffective",
      "op": "math.sub",
      "args": [
        "$n.effectiveAfter",
        "$n.effectiveBefore"
      ]
    },
    {
      "id": "addedEffectiveYears",
      "op": "math.max",
      "args": [
        "$n.diffEffective",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rawWasted",
      "op": "math.sub",
      "args": [
        "$n.rawAfter",
        "$p.fullYears"
      ]
    },
    {
      "id": "wastedYears",
      "op": "math.max",
      "args": [
        "$n.rawWasted",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "beforeBelowMin",
      "op": "logic.not",
      "args": [
        "$n.beforeMeetsMin"
      ]
    },
    {
      "id": "unlockedMinimum",
      "op": "logic.and",
      "args": [
        "$n.beforeBelowMin",
        "$n.afterMeetsMin"
      ]
    },
    {
      "id": "belowMinimum",
      "op": "logic.not",
      "args": [
        "$n.afterMeetsMin"
      ]
    },
    {
      "id": "alreadyFull",
      "op": "logic.gte",
      "args": [
        "$n.checkedQualifyingYears",
        "$p.fullYears"
      ]
    },
    {
      "id": "currentWeeklyPensionPence",
      "op": "math.mulDivRound",
      "args": [
        "$n.effectiveBefore",
        "$p.fullWeeklyPence",
        "$p.fullYears"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "currentAnnualPensionPence",
      "op": "math.mul",
      "args": [
        "$n.currentWeeklyPensionPence",
        "$p.weeksPerYear"
      ]
    },
    {
      "id": "weeklyPensionPence",
      "op": "math.mulDivRound",
      "args": [
        "$n.effectiveAfter",
        "$p.fullWeeklyPence",
        "$p.fullYears"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "annualPensionPence",
      "op": "math.mul",
      "args": [
        "$n.weeklyPensionPence",
        "$p.weeksPerYear"
      ]
    },
    {
      "id": "isTax20",
      "op": "logic.eq",
      "args": [
        "$in.taxRate",
        {
          "literal": "20"
        }
      ]
    },
    {
      "id": "isTax40",
      "op": "logic.eq",
      "args": [
        "$in.taxRate",
        {
          "literal": "40"
        }
      ]
    },
    {
      "id": "netPctIf40",
      "op": "logic.if",
      "args": [
        "$n.isTax40",
        {
          "int": "60"
        },
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "netPct",
      "op": "logic.if",
      "args": [
        "$n.isTax20",
        {
          "int": "80"
        },
        "$n.netPctIf40"
      ]
    },
    {
      "id": "grossWeeklyNum",
      "op": "math.mul",
      "args": [
        "$n.addedEffectiveYears",
        "$p.fullWeeklyPence"
      ]
    },
    {
      "id": "weeklyGrossGainPence",
      "op": "math.divRound",
      "args": [
        "$n.grossWeeklyNum",
        "$p.fullYears"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "grossAnnualNum",
      "op": "math.mul",
      "args": [
        "$n.grossWeeklyNum",
        "$p.weeksPerYear"
      ]
    },
    {
      "id": "annualGrossGainPence",
      "op": "math.divRound",
      "args": [
        "$n.grossAnnualNum",
        "$p.fullYears"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "gainDen",
      "op": "math.mul",
      "args": [
        "$p.fullYears",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "weeklyNetNum",
      "op": "math.mul",
      "args": [
        "$n.grossWeeklyNum",
        "$n.netPct"
      ]
    },
    {
      "id": "weeklyNetGainPence",
      "op": "math.divRound",
      "args": [
        "$n.weeklyNetNum",
        "$n.gainDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "netAnnualNum",
      "op": "math.mul",
      "args": [
        "$n.grossAnnualNum",
        "$n.netPct"
      ]
    },
    {
      "id": "annualNetGainPence",
      "op": "math.divRound",
      "args": [
        "$n.netAnnualNum",
        "$n.gainDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hasPayback",
      "op": "logic.gt",
      "args": [
        "$n.netAnnualNum",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "safeNetAnnualNum",
      "op": "logic.if",
      "args": [
        "$n.hasPayback",
        "$n.netAnnualNum",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "costTimesGainDen",
      "op": "math.mul",
      "args": [
        "$n.totalCostPence",
        "$n.gainDen"
      ]
    },
    {
      "id": "rawPaybackMonths",
      "op": "math.mulDivRound",
      "args": [
        "$n.costTimesGainDen",
        {
          "int": "12"
        },
        "$n.safeNetAnnualNum"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "paybackMonths",
      "op": "logic.if",
      "args": [
        "$n.hasPayback",
        "$n.rawPaybackMonths",
        {
          "int": "-1"
        }
      ]
    },
    {
      "id": "rawPaybackYearsHundredths",
      "op": "math.mulDivRound",
      "args": [
        "$n.costTimesGainDen",
        {
          "int": "100"
        },
        "$n.safeNetAnnualNum"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "paybackYearsHundredths",
      "op": "logic.if",
      "args": [
        "$n.hasPayback",
        "$n.rawPaybackYearsHundredths",
        {
          "int": "-1"
        }
      ]
    },
    {
      "id": "fullPensionBps",
      "op": "math.mulDivRound",
      "args": [
        "$n.effectiveAfter",
        {
          "int": "10000"
        },
        "$p.fullYears"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "h5Gross",
      "op": "math.mulDivRound",
      "args": [
        "$n.netAnnualNum",
        {
          "int": "5"
        },
        "$n.gainDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "horizon5NetPence",
      "op": "math.sub",
      "args": [
        "$n.h5Gross",
        "$n.totalCostPence"
      ]
    },
    {
      "id": "h10Gross",
      "op": "math.mulDivRound",
      "args": [
        "$n.netAnnualNum",
        {
          "int": "10"
        },
        "$n.gainDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "horizon10NetPence",
      "op": "math.sub",
      "args": [
        "$n.h10Gross",
        "$n.totalCostPence"
      ]
    },
    {
      "id": "h15Gross",
      "op": "math.mulDivRound",
      "args": [
        "$n.netAnnualNum",
        {
          "int": "15"
        },
        "$n.gainDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "horizon15NetPence",
      "op": "math.sub",
      "args": [
        "$n.h15Gross",
        "$n.totalCostPence"
      ]
    },
    {
      "id": "h20Gross",
      "op": "math.mulDivRound",
      "args": [
        "$n.netAnnualNum",
        {
          "int": "20"
        },
        "$n.gainDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "horizon20NetPence",
      "op": "math.sub",
      "args": [
        "$n.h20Gross",
        "$n.totalCostPence"
      ]
    }
  ],
  "outputs": [
    {
      "id": "costPerFullYearPence",
      "ref": "$p.costPerFullYearPence",
      "type": "money"
    },
    {
      "id": "defaultCostPence",
      "ref": "$n.defaultCostPence",
      "type": "money"
    },
    {
      "id": "totalCostPence",
      "ref": "$n.totalCostPence",
      "type": "money"
    },
    {
      "id": "isCustomCost",
      "ref": "$n.isCustomCost",
      "type": "boolean"
    },
    {
      "id": "effectiveBefore",
      "ref": "$n.effectiveBefore",
      "type": "integer",
      "unit": "years"
    },
    {
      "id": "cappedAfter",
      "ref": "$n.cappedAfter",
      "type": "integer",
      "unit": "years"
    },
    {
      "id": "effectiveAfter",
      "ref": "$n.effectiveAfter",
      "type": "integer",
      "unit": "years"
    },
    {
      "id": "addedEffectiveYears",
      "ref": "$n.addedEffectiveYears",
      "type": "integer",
      "unit": "years"
    },
    {
      "id": "wastedYears",
      "ref": "$n.wastedYears",
      "type": "integer",
      "unit": "years"
    },
    {
      "id": "unlockedMinimum",
      "ref": "$n.unlockedMinimum",
      "type": "boolean"
    },
    {
      "id": "belowMinimum",
      "ref": "$n.belowMinimum",
      "type": "boolean"
    },
    {
      "id": "alreadyFull",
      "ref": "$n.alreadyFull",
      "type": "boolean"
    },
    {
      "id": "currentWeeklyPensionPence",
      "ref": "$n.currentWeeklyPensionPence",
      "type": "money"
    },
    {
      "id": "currentAnnualPensionPence",
      "ref": "$n.currentAnnualPensionPence",
      "type": "money"
    },
    {
      "id": "weeklyPensionPence",
      "ref": "$n.weeklyPensionPence",
      "type": "money"
    },
    {
      "id": "annualPensionPence",
      "ref": "$n.annualPensionPence",
      "type": "money"
    },
    {
      "id": "weeklyGrossGainPence",
      "ref": "$n.weeklyGrossGainPence",
      "type": "money"
    },
    {
      "id": "annualGrossGainPence",
      "ref": "$n.annualGrossGainPence",
      "type": "money"
    },
    {
      "id": "weeklyNetGainPence",
      "ref": "$n.weeklyNetGainPence",
      "type": "money"
    },
    {
      "id": "annualNetGainPence",
      "ref": "$n.annualNetGainPence",
      "type": "money"
    },
    {
      "id": "hasPayback",
      "ref": "$n.hasPayback",
      "type": "boolean"
    },
    {
      "id": "paybackMonths",
      "ref": "$n.paybackMonths",
      "type": "integer",
      "unit": "months"
    },
    {
      "id": "paybackYearsHundredths",
      "ref": "$n.paybackYearsHundredths",
      "type": "decimal",
      "scale": 2,
      "unit": "years"
    },
    {
      "id": "fullPensionBps",
      "ref": "$n.fullPensionBps",
      "type": "decimal",
      "scale": 2,
      "unit": "%"
    },
    {
      "id": "horizon5NetPence",
      "ref": "$n.horizon5NetPence",
      "type": "money"
    },
    {
      "id": "horizon10NetPence",
      "ref": "$n.horizon10NetPence",
      "type": "money"
    },
    {
      "id": "horizon15NetPence",
      "ref": "$n.horizon15NetPence",
      "type": "money"
    },
    {
      "id": "horizon20NetPence",
      "ref": "$n.horizon20NetPence",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "kpi",
        "refs": [
          "paybackMonths",
          "totalCostPence",
          "annualNetGainPence",
          "horizon20NetPence"
        ]
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "privacy": {
    "storage": "local",
    "share": "allowlist",
    "shareFields": [
      "qualifyingYears",
      "yearsToBuy",
      "taxRate",
      "customCostPence"
    ],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "UK-NSP-LAW-CASE-1-9Y-BELOW-MIN",
      "UK-NSP-LAW-CASE-2-10Y-MIN-RATE",
      "UK-NSP-LAW-CASE-3-20Y-PRORATA",
      "UK-NSP-LAW-CASE-4-35Y-FULL",
      "UK-NSP-LAW-CASE-5-40Y-CAPPED",
      "UK-NI-TOPUP-2026-DEFAULT-0PCT",
      "UK-NI-TOPUP-2026-BASIC-20PCT",
      "UK-NI-TOPUP-2026-HIGHER-40PCT",
      "UK-NI-TOPUP-2026-CAP-33-PLUS-5",
      "UK-NI-TOPUP-2026-BELOW-MIN-6-PLUS-2",
      "UK-NI-TOPUP-2026-UNLOCK-8-PLUS-2",
      "UK-NI-TOPUP-2025-CUSTOM-PARTIAL-450"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": false,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
