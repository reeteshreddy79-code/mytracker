# Data format and calculation rules

## Source of truth

The project stores a versioned JSON object locally. Current backups use schema version 1.

```json
{
  "version": 1,
  "start": "2026-01-01",
  "goals": [
    {
      "id": "example-goal-id",
      "name": "Read",
      "start": "2026-01-01",
      "end": null
    }
  ],
  "checks": {
    "2026-01-01": ["example-goal-id"]
  },
  "targets": [
    {
      "start": "2026-01-01",
      "value": 80
    }
  ]
}
```

The values above are illustrative, not actual user records.

| Field | Meaning |
| --- | --- |
| `version` | Schema version. |
| `start` | First tracking day, as a local calendar date. |
| `goals` | Goal versions with stable IDs and date-effective intervals. |
| `goals[].start` | First day a goal version is active (inclusive). |
| `goals[].end` | First day a goal version is inactive (exclusive); null means ongoing. |
| `checks` | Map from local date to IDs of checked-off goals. An unlisted assigned goal is incomplete. |
| `targets` | Date-effective completion thresholds of 70–80%. |

Dates use the Mac's local calendar and ISO-style `YYYY-MM-DD` strings. The model does not record completion timestamps, time spent, or fractional weights.

## Historical changes

- Adding a goal creates a record whose start is today (or the tracking start date, if it is later).
- Removing a goal closes its active interval on the effective date. A goal created and removed on the same day may be omitted entirely.
- Renaming a goal from a past day closes its prior version and creates a new version. Today's completion transfers to the replacement version. A same-day rename updates its name directly.
- Target changes create or update the threshold record effective today. Past target values are preserved.
- The UI allows correcting past completion checks. Editing current goals does not rewrite earlier goal lists.

## Calculations

For date d, filter the goal versions whose start is at or before d and whose end is null or after d. Count checked IDs only if active on d.

- Daily completion = completed / assigned × 100.
- A day qualifies if assigned > 0 and completion >= its date-effective target.
- Overall completion = sum(completed goal occurrences) / sum(assigned goal occurrences) × 100.
- The aggregate target is weighted by each day's assigned goal count when thresholds changed within the selected range.
- Consecutive qualifying days form a streak. An unqualified current day does not end the current streak until it becomes a past day.
- Days between the tracking start and today without check-ins are incomplete; pre-start and future dates are ignored.

## Exports

### All goal records CSV

Columns: Date, Goal, Goal ID, Active from, Active through, Status, Points earned, Points possible, Daily goals assigned, Daily goals completed, Daily completion (%), Daily target (%), Daily target met.

One row represents one active goal version on one historical date. The daily context repeats on each goal-level row; **do not sum repeated daily totals** when analyzing this CSV. Sum Points earned and Points possible instead, or use the daily-summary CSV.

Active through is the final inclusive date of an archived goal version and is blank for ongoing goals.

### Daily summary CSV

Columns: Date, Goals assigned, Goals completed, Goals incomplete, Completion (%), Target (%), Target met, Day status, Streak at date (days).

One row per tracked day, including missed days. Completion percentages are numeric 0–100 rounded to two decimal places. If no goal is assigned, completion is blank.

### Encoding, privacy and restoration

CSV is UTF-8 with a byte order mark, quoted fields and CRLF line endings. Goal names that could be interpreted as spreadsheet formulas are prefixed with an apostrophe in CSV only. The JSON backup keeps the exact goal names.

Both CSVs cover all dates from the tracking start through today, regardless of the dashboard's current filter. They are analysis exports, not restore files. Use JSON for full restoration and do not publish personal exports or backups.
