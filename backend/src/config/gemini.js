// The key is read from the backend environment only. It is never sent to the browser.
export function geminiConfig() {
  const key = process.env.GEMINI_API_KEY;
  return key ? { key, model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' } : null;
}