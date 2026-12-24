# GoalTrack

GoalTrack is a private, offline daily goal tracker with a macOS desktop app and a standalone browser version. It records each day's goals, tracks consistency over time, and preserves previous daily scores whenever a recurring goal is added, renamed, or removed.

**Version:** 1.1.0 · **Platforms:** macOS (desktop); modern desktop browsers (standalone HTML)

## Features

- First-run setup: choose the number of goals, name them, set a 70–80% completion threshold, and start today or tomorrow.
- Daily checklists, one point per goal, and green/red completion charts.
- Historical goal lists: additions, removals, renames and target changes apply from their effective date, not retrospectively.
- Daily, 2-day, 3-day, weekly, fortnightly, 30-day, 90-day and custom-range reports.
- Current and longest qualifying-day streaks, daily target status, and progress charts.
- Download all historical goal-level records or a daily summary as Excel-compatible CSV files.
- Full JSON backup and restore.
- Local-only storage. No account, server, cloud backend, API key, or public app deployment is required.

## Quick start — browser version

1. Download or clone this repository.
2. Open `GoalTrack.html` directly in Safari, Chrome, or another modern browser. Do not open the file inside a restricted attachment preview.
3. Enter your goals and start tracking.

The page runs without a web server or external libraries. Browser records are stored in local storage associated with that browser/profile and file location. Some browsers restrict local-file storage, so use the native macOS app if necessary.

> **Updating?** Export a JSON backup in the older version first, replace the HTML file at the same path, then open it in the same browser profile. Restore the backup if needed. Do not clear the old browser data before exporting.

## Install the macOS desktop app

The Mac app wraps the same offline HTML interface in a native Swift/AppKit/WebKit window. You do not need an Apple Developer account, full Xcode, an App Store listing, or a paid dependency.

**Requirements:** macOS 12.3 or later, and Apple Command Line Tools.

1. Open Terminal and install Command Line Tools if they are not already installed:

   ```bash
   xcode-select --install
   ```

2. Navigate to your extracted or cloned repository. If you are not comfortable with Terminal, type `cd ` (with the trailing space), drag the GoalTrack folder into Terminal, and press Return.

3. Run:

   ```bash
   bash Install-GoalTrack.command
   ```

4. The script compiles the app, ad-hoc signs it, installs it in your user's Applications folder, and launches it.

   ```text
   ~/Applications/GoalTrack.app
   ```

You can open it from Finder (Go → Go to Folder → `~/Applications`) or add it to the Dock.

The installer keeps a timestamped copy of a previous app bundle when updating. Your tracking data lives separately from the app bundle and is not deleted by the installer:

```text
~/Library/Application Support/GoalTrack/goals.json
```

If moving from the browser version to the native app, export JSON in your browser first, then import that file through Settings in the Mac app. Browser and Mac storage are separate.

## Usage

### Daily check-in

Check each completed goal. A day's completion score is:

```text
completed goals / assigned goals × 100
```

At an 80% threshold, 6 out of 7 goals qualify (85.7%); 7 out of 8 goals qualify (87.5%).

### Changing goals or targets

Use **My goals** to add, rename or remove a recurring goal. These changes take effect today (or on the future start date if tracking has not started). Existing past days retain their original goal list. A changed goal's previous version remains available to historical reports.

Use **Settings** to adjust the daily target. The new target applies from today onward; previous days retain the target that applied then.

### Progress and streaks

Choose a preset date range or a custom start and end date. The period score counts all assigned goal occurrences, not an unweighted average of daily percentages.

For example, 7 goals per day for four days and 8 goals per day for three days gives 52 possible points. Completing 45 of those gives 86.5%.

A qualifying streak counts consecutive calendar days at or above each day's threshold. An incomplete current day does not break yesterday's streak until the day ends. Missed past days count as incomplete. Future days do not count until they arrive.

### Export your data

Select **Progress → Download data** or **Settings → Download data**:

| Export | Contents | Use |
| --- | --- | --- |
| All goal records (CSV) | A row for every goal occurrence on every tracked date; completion, points, active dates, and daily context | Excel, Numbers, Power BI, Tableau |
| Daily summary (CSV) | A row per tracked date: assigned, completed, incomplete, completion %, target %, target status and streak | Personal analytics and trends |
| Full backup (JSON) | All goals and historical versions, daily completions, and target history | Restore or transfer GoalTrack |

Reports include your entire tracked history through today, regardless of the dashboard's selected range. CSV is for analysis; JSON is the restorable backup.

## Project structure

```text
GoalTrack/
├── GoalTrack.html               Complete standalone app: UI, styles and JavaScript
├── main.swift                   Native AppKit / WebKit host and file-storage bridge
├── Install-GoalTrack.command    Build, sign and install the macOS desktop app
├── README.md                    Setup, usage and repository documentation
├── CHANGELOG.md                 Release notes
├── package.json                 Test command; no npm dependencies
├── .gitignore                   Excludes local builds, personal backups and data
├── .gitattributes               Consistent source line endings
├── .github/
│   └── workflows/
│       └── ci.yml               JavaScript tests and macOS Swift type-check
├── docs/
│   └── DATA_FORMAT.md           Data model, calculations and export format
└── tests/
    ├── core.test.cjs            Dates, calculations, history, targets and streaks
    ├── onboarding.test.cjs      Setup event logic and goal creation
    ├── export.test.cjs          CSV data reconciliation and native export messages
    └── browser-download.test.cjs  Mocked browser download behavior
```

### Technology

- **Frontend:** HTML5, CSS, vanilla JavaScript.
- **Desktop interface:** Swift, AppKit, WebKit.
- **Browser persistence:** localStorage.
- **Native persistence:** an atomically written local JSON data file.
- **Exports:** CSV with UTF-8 BOM and JSON.
- **Tests:** built-in Node.js assertion, VM, and test-runner APIs. No npm packages are required.

## Run the tests

Node.js 18 or newer is required **only for development and tests**. The app itself does not need Node.js.

```bash
npm test
```

The suite checks goal denominators, historical changes, missed days, local-date arithmetic, streaks, direct-button onboarding, CSV escaping and totals, and export signaling. Interface tests use a small DOM/bridge shim; they do not replace an interactive browser or macOS test.

On macOS, additionally check the Swift source:

```bash
xcrun swiftc -typecheck main.swift
```

GitHub Actions is configured to run the JavaScript checks and a Swift type-check on pushes and pull requests. It does not publish or deploy the app. The included tests were run in a Linux workspace; the native build and actual browser interactions should be tested on your Mac.

## Upload to GitHub

Create an empty repository named **GoalTrack** on GitHub. A private repository is recommended if you only want to back up or develop the project privately. Do not initialize it with another README if you plan to push this directory as-is.

Then, from this project's root folder:

```bash
git init
git add .
git commit -m "Initial commit: GoalTrack 1.1.0"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/GoalTrack.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your GitHub username. Authenticate with GitHub when prompted using your configured Git credentials. If you prefer uploading through the GitHub website, extract the project ZIP and upload the **contents** of the folder, not the ZIP itself. Git can also include hidden files such as `.gitignore` and `.github`.

## Privacy and repository hygiene

The project contains application code only; it does not include personal goals or your tracking history. The ignore file excludes typical CSV exports, JSON backups, local app bundles, and environment files. Never commit your personal backup files, authentication tokens, or private datasets.

No software license has been assigned in this package. If you intend to distribute it as open-source software, choose and add a license appropriate for that purpose.

## Troubleshooting

- **Continue or Start tracking does not work:** download the latest version and open it directly in a browser or reinstall the native app. GoalTrack uses explicit click handlers rather than form submission.
- **Browser storage is inaccessible:** open the downloaded file directly in your regular browser profile, or use the native Mac installer.
- **Existing data seems missing after an update:** restore your exported JSON backup. Browser storage depends on the profile and file location.
- **Command Line Tools unavailable:** complete `xcode-select --install` before running the Mac installer.
- **CSV download unavailable in a preview:** open the standalone app directly. On macOS, the desktop app uses the native Save dialog.
- **Data transfer:** export JSON on the old installation, then use Settings → Import JSON in the new installation.

See [docs/DATA_FORMAT.md](docs/DATA_FORMAT.md) for the data model. See [CHANGELOG.md](CHANGELOG.md) for release history.
