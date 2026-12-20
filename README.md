# Abattoir Meat Inspection & Food Safety Reporting

![n8n](https://img.shields.io/badge/n8n-EA4B71?style=flat-square&logo=n8n&logoColor=white) ![Google Sheets](https://img.shields.io/badge/Google_Sheets-34A853?style=flat-square&logo=googlesheets&logoColor=white) ![Gmail](https://img.shields.io/badge/Gmail-EA4335?style=flat-square&logo=gmail&logoColor=white) ![Google Gemini](https://img.shields.io/badge/Google_Gemini-4285F4?style=flat-square&logo=googlegemini&logoColor=white) [![tests](https://github.com/aisha-imam/n8n-abattoir-inspection/actions/workflows/tests.yml/badge.svg)](https://github.com/aisha-imam/n8n-abattoir-inspection/actions/workflows/tests.yml) ![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square) ![Status: portfolio demo](https://img.shields.io/badge/status-portfolio_demo-6E7781?style=flat-square)

**Designed by a veterinarian who has worked as an abattoir meat inspector.** Inspectors log each day's results on a phone-friendly n8n form. The workflow checks the numbers, logs them, alerts the supervising vet immediately on zoonotic findings or high condemnations, and emails a weekly report with rates by species and week-on-week trends.

![Overview](screenshots/overview.png)

## Architecture

```mermaid
flowchart LR
  A([Inspector phone form]) --> B[Check counts + rates]
  B --> C[(Google Sheets log)]
  C --> D{Zoonotic / high / bad data?}
  D -->|yes| E[Urgent email to vet]
  W([Monday 7am]) --> R[(Read inspections)]
  R --> S[Weekly stats in code]
  S --> T[Gemini writes summary]
  T --> U[HTML report email]
```

## The problem

Inspection records are kept on paper. Totals don't reconcile, zoonotic findings such as tuberculous lesions reach the veterinary authority late, and weekly returns take hours to compile by hand.

## What it does

**Daily record (form):** inspector, date, species, animals presented, ante-mortem rejections, carcasses passed, whole and partial condemnations, main cause, organs condemned, and whether a notifiable or zoonotic disease is suspected.

1. **Check & Calculate:** verifies presented - rejected = slaughtered, and passed + whole condemned = slaughtered. Works out the whole-carcass condemnation rate.
2. **Log** every record to Google Sheets, including any data issues.
3. **Urgent email to the supervising vet** when a notifiable or zoonotic disease is suspected, a zoonotic cause is recorded (tuberculous lesions, cysticercosis, hydatid cysts), the condemnation rate exceeds the limit, or the record doesn't add up.

**Weekly report (Mondays 7am):** totals, condemnation rate by species with the change from last week, and top causes. **All figures are calculated in code.** Gemini only writes a short summary paragraph from those figures, and a plain-sentence fallback is used if it is unavailable.

![Sample weekly report](screenshots/weekly-report.png)

## Design decisions

- **Food safety data must be right:** arithmetic checks on every record, and the AI never produces numbers.
- **Alert thresholds and zoonotic causes are set in Config** to match local regulations and the veterinary authority's guidance.
- **Phone-first:** n8n's hosted form works on any phone browser, with no app to install.

## Tools

n8n Form Trigger · Google Sheets · Gmail · Google Gemini API

## Set it up

1. Import `workflow/abattoir-inspection.json`.
2. Create a Google Sheet with a tab `Inspections` and the headers in `sample-data/inspections-headers.csv`.
3. Set recipients, thresholds and alert causes in both **Config** nodes, and add credentials.
4. Share the form URL with inspectors.

No API keys or credentials are stored in this repo. All names and figures in samples are fictional.

## Testing & monitoring

Every workflow's logic is covered by automated tests that run on each push ([GitHub Actions](../../actions)). They run the real Code-node JavaScript from the workflow file against realistic and broken inputs, with no n8n instance or API keys needed.

```bash
npm test
```

What the tests check:

- Slaughter numbers and condemnation rate are calculated.
- A condemnation rate above the limit raises an alert.
- A zoonotic finding such as TB always alerts the vet.
- Records that do not add up are flagged for the inspector.
- Weekly statistics only count the last 7 days.
- Every workflow file is structurally sound: all connections point to real steps, no step is left unconnected, every Code node compiles and no real credentials are committed.

**When something fails in production:** `workflow/error-alerts.json` is a shared error workflow. Set it as the *Error Workflow* in each workflow's settings and the owner gets an email within seconds naming the workflow, the failed step and the error, with a link to retry the run. Nothing fails silently.

## Repository structure

```
.gitignore
LICENSE
sample-data/inspections-headers.csv
screenshots/overview.png
screenshots/weekly-report.png
workflow/abattoir-inspection.json
```

## Security & privacy

- No API keys, tokens or passwords are stored here. All credentials live in n8n's encrypted credential store.
- Every placeholder to replace is marked `REPLACE` in the workflow JSON.
- AI output is validated in code before it is saved or sent. Failures go to a human instead of failing silently.
- All people, businesses and figures in samples and screenshots are fictional.

## Work with me

Need something like this for your business? I build custom n8n, Make and Zapier automations. Find me on **Upwork: Aisha I., AI Automation Specialist**.

## License

[MIT](LICENSE) © Aisha Imam
