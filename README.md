# Meeting Summarizer

GitHub Pages frontend plus Google Apps Script backend for Gemini-powered meeting summaries.

## Key Safety

Do not put `GEMINI_KEY` in this repo or in `index.html`.

Store it in Apps Script:

1. Open the Apps Script project.
2. Go to Project Settings.
3. Under Script Properties, add `GEMINI_KEY`.
4. Paste your Gemini API key as the value.

The frontend only calls the deployed Apps Script Web App URL.
