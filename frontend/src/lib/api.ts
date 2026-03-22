const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function createScenario(prompt: string): Promise<{ id: string; status: string }> {
  const res = await fetch(`${API_URL}/api/scenarios`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });
  return res.json();
}

export async function getScenario(id: string) {
  const res = await fetch(`${API_URL}/api/scenarios/${id}`);
  return res.json();
}

export async function listScenarios() {
  const res = await fetch(`${API_URL}/api/scenarios`);
  return res.json();
}

export async function getRunEvents(runId: string, fromStep = 0) {
  const res = await fetch(`${API_URL}/api/runs/${runId}/events?from_step=${fromStep}`);
  return res.json();
}

export async function sendChatMessage(runId: string, message: string) {
  const res = await fetch(`${API_URL}/api/runs/${runId}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  return res.json();
}

export async function getLLMSettings() {
  const res = await fetch(`${API_URL}/api/settings/llm`);
  return res.json();
}
