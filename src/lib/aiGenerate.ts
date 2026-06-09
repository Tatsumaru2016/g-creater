/** OpenAI Images API (user-provided API key, client-side). */

export type AiImageSize = "256x256" | "512x512";

export async function generateOpenAiImage(
  apiKey: string,
  prompt: string,
  size: AiImageSize = "256x256",
): Promise<Blob> {
  const key = apiKey.trim();
  if (!key) throw new Error("errors.aiApiKeyMissing");
  const text = prompt.trim();
  if (!text) throw new Error("errors.aiPromptEmpty");

  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "dall-e-2",
      prompt: text,
      n: 1,
      size,
      response_format: "b64_json",
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      errText ? `errors.aiGenerateFailed:${res.status}` : "errors.aiGenerateFailed",
    );
  }

  const json = (await res.json()) as {
    data?: { b64_json?: string }[];
  };
  const b64 = json.data?.[0]?.b64_json;
  if (!b64) throw new Error("errors.aiGenerateEmpty");

  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: "image/png" });
}
