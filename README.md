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

## Deployments

- Frontend: https://mishiao.github.io/meeting-summarizer/
- Backend: https://script.google.com/macros/s/AKfycby7ZhxDS2dDAceaWMxq3yemd9kzHlbWA0R6mNGl4v201AvvGNNDyeTxfi2q9D2ZAA7t/exec
- Apps Script editor: https://script.google.com/d/1vkv6cHb8OfXjuxfeylHJOR5RdYGCMzHIYDidIFLTzG3Sn41M4YEkudu2/edit
