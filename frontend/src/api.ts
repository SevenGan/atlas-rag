import type { Source, Stats } from "./types";

const parseError = async (response: Response) => {
  try {
    const payload = await response.json();
    return payload.detail ?? "Request failed";
  } catch {
    return "Request failed";
  }
};

export async function getStats(): Promise<Stats> {
  const response = await fetch("/api/stats");
  if (!response.ok) throw new Error(await parseError(response));
  return response.json();
}

export async function getHealth() {
  const response = await fetch("/api/health");
  if (!response.ok) throw new Error(await parseError(response));
  return response.json();
}

export async function loadDemo() {
  const response = await fetch("/api/demo", { method: "POST" });
  if (!response.ok) throw new Error(await parseError(response));
  return response.json();
}

export async function uploadFiles(files: File[]) {
  const form = new FormData();
  files.forEach((file) => form.append("files", file));
  const response = await fetch("/api/documents", { method: "POST", body: form });
  if (!response.ok) throw new Error(await parseError(response));
  return response.json();
}

export async function clearKnowledge() {
  const response = await fetch("/api/knowledge", { method: "DELETE" });
  if (!response.ok) throw new Error(await parseError(response));
  return response.json();
}

export async function streamChat(
  question: string,
  onToken: (token: string) => void,
  onSources: (sources: Source[]) => void,
) {
  const response = await fetch("/api/chat/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  if (!response.ok) throw new Error(await parseError(response));
  if (!response.body) throw new Error("Streaming is not supported by this browser");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      const event = JSON.parse(line);
      if (event.event === "token") onToken(event.text);
      if (event.event === "sources") onSources(event.items);
    }
    if (done) break;
  }
}

