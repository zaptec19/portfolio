import type { Dictionary } from "@/dictionaries";

const ENDPOINT = "https://api.web3forms.com/submit";

/**
 * Sends the contact form through Web3Forms. It has to run in the browser: their free plan
 * rejects server requests. The access key is public by design and can only email its owner.
 */
export async function sendContactMessage(formData: FormData, dict: Dictionary["contact"]): Promise<boolean> {
  if (!dict.web3formsKey) return false;

  const name = String(formData.get("name") ?? "").trim() || dict.anonymous;

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: dict.web3formsKey,
        subject: dict.emailSubject.replace("{name}", () => name),
        from_name: dict.emailFromName,
        name,
        email: formData.get("email"),
        message: formData.get("message"),
        // Hidden checkbox that only bots tick
        botcheck: formData.get("botcheck") !== null,
      }),
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json();
    return response.ok && result.success === true;
  } catch {
    return false;
  }
}
