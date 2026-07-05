const GEMINI_MODELS = [
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.0-flash'
];

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'meeting-summarizer',
    message: 'POST meeting text to this Web App endpoint.'
  });
}

function doPost(event) {
  try {
    const payload = parsePayload_(event);
    const transcript = String(payload.transcript || '').trim();
    const language = String(payload.language || '繁體中文').trim();
    const style = String(payload.style || 'executive').trim();

    if (!transcript) {
      return jsonResponse({ ok: false, error: '請貼上會議逐字稿或筆記。' }, 400);
    }

    if (transcript.length > 60000) {
      return jsonResponse({ ok: false, error: '內容太長，請分段摘要。' }, 413);
    }

    const apiKey = getGeminiKey_();
    if (!apiKey) {
      return jsonResponse({
        ok: false,
        error: '找不到 Gemini API key。請到 Apps Script Project Settings > Script Properties 新增 GEMINI_KEY。'
      }, 500);
    }

    const prompt = buildPrompt_(transcript, language, style);
    const result = callGemini_(apiKey, prompt);

    return jsonResponse({
      ok: true,
      summary: result,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    return jsonResponse({
      ok: false,
      error: error && error.message ? error.message : String(error)
    }, 500);
  }
}

function getGeminiKey_() {
  const properties = PropertiesService.getScriptProperties();
  const names = ['GEMINI_KEY', 'GEMINI_API_KEY', 'GOOGLE_API_KEY', 'API_KEY'];

  for (const name of names) {
    const value = properties.getProperty(name);
    if (value && value.trim()) return value.trim();
  }

  return '';
}

function parsePayload_(event) {
  if (!event || !event.postData || !event.postData.contents) return {};
  const raw = event.postData.contents;

  try {
    return JSON.parse(raw);
  } catch (error) {
    return { transcript: raw };
  }
}

function buildPrompt_(transcript, language, style) {
  const tone = style === 'detailed'
    ? '保留較多脈絡與討論理由，適合會後回顧。'
    : style === 'action'
      ? '聚焦行動項目、負責人、期限與風險。'
      : '簡潔、可直接給主管或團隊閱讀。';

  return [
    '你是專業會議紀錄整理助手。',
    `請用${language}輸出。`,
    tone,
    '',
    '請依照以下格式整理：',
    '## 會議重點',
    '- 3 到 7 點重點',
    '',
    '## 決議',
    '- 若沒有明確決議，寫「未明確提及」',
    '',
    '## 行動項目',
    '| 任務 | 負責人 | 期限 | 備註 |',
    '| --- | --- | --- | --- |',
    '',
    '## 風險與待確認',
    '- 列出阻礙、依賴、待補資訊',
    '',
    '## 一句話摘要',
    '- 用一句話總結本次會議',
    '',
    '會議內容：',
    transcript
  ].join('\n');
}

function callGemini_(apiKey, prompt) {
  const errors = [];

  for (const model of GEMINI_MODELS) {
    try {
      return callGeminiModel_(apiKey, prompt, model);
    } catch (error) {
      errors.push(`${model}: ${error.message || String(error)}`);
    }
  }

  throw new Error(`Gemini API 錯誤：所有免費優先模型都無法使用。${errors.join(' | ')}`);
}

function callGeminiModel_(apiKey, prompt, model) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    payload: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }]
        }
      ],
      generationConfig: {
        temperature: 0.2,
        topP: 0.9,
        maxOutputTokens: 4096
      }
    })
  });

  const status = response.getResponseCode();
  const body = response.getContentText();
  let data;

  try {
    data = JSON.parse(body);
  } catch (error) {
    throw new Error(`Gemini 回傳無法解析的內容，HTTP ${status}`);
  }

  if (status < 200 || status >= 300) {
    const message = data.error && data.error.message ? data.error.message : body;
    throw new Error(`Gemini API 錯誤：${message}`);
  }

  const text = data.candidates
    && data.candidates[0]
    && data.candidates[0].content
    && data.candidates[0].content.parts
    && data.candidates[0].content.parts.map(part => part.text || '').join('').trim();

  if (!text) {
    throw new Error('Gemini 沒有回傳摘要內容。');
  }

  return text;
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
