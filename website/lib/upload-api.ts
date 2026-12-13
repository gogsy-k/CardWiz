import { getToken } from "./auth";
import { BACKEND_URL } from "./api";

export type ParsedTransaction = {
  date: string;
  merchant: string;
  amount: number;
  category: string | null;
};

export type ParseResponse = {
  parsed: ParsedTransaction[];
  count: number;
  warnings: string[];
};

// File upload — can't use authedFetch (needs multipart not JSON)
export async function uploadStatement(file: File, password?: string): Promise<ParseResponse> {
  const token = getToken();
  if (!token) throw new Error("Not signed in");

  const form = new FormData();
  form.append("statement", file);
  if (password) form.append("password", password);

  const res = await fetch(`${BACKEND_URL}/statements/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  if (res.status === 403) {
    const err = await res.json().catch(() => ({})) as { error?: string };
    if (err.error === "premium_required") throw Object.assign(new Error("premium_required"), {});
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string; detail?: string };
    // Locked PDFs: surface the code so the page can ask for the password.
    if (err.error === "password_required" || err.error === "password_incorrect") throw new Error(err.error);
    throw new Error(err.detail || err.error || `HTTP ${res.status}`);
  }
  return res.json() as Promise<ParseResponse>;
}

export async function bulkImport(data: {
  transactions: { date: string; merchant: string; amount: number; category: string; cardId?: string }[];
  cardId?: string;
}): Promise<{ created: number }> {
  const token = getToken();
  if (!token) throw new Error("Not signed in");

  const res = await fetch(`${BACKEND_URL}/transactions/bulk`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json() as Promise<{ created: number }>;
}

export type StatementPreview = {
  count: number;
  months: number;
  totalSpend: number;
  monthlySpend: number;
  cardId: string | null;
  cardName: string | null;
  cardAnnualFee: number | null;
  actualMonthly: number | null;
  actualNetYearly: number | null;
  topCards: { cardId: string; cardName: string; bank: string | null; annualFee: number; monthlyReward: number; netYearly: number }[];
  missedYearly: number | null;
  categories: {
    category: string;
    monthlySpend: number;
    bestCardId: string | null;
    bestCardName: string | null;
    bestCardBank: string | null;
    bestMonthlyReward: number;
    actualMonthlyReward: number | null;
  }[];
  premium: boolean;
};

/**
 * Free statement check: any signed-in user. Returns a summary only (no
 * transaction list). Throws Error with message password_required,
 * password_incorrect, preview_limit or no_transactions for those cases.
 */
export async function previewStatementPdf(file: File, opts: { password?: string; cardId?: string } = {}): Promise<StatementPreview> {
  const token = getToken();
  if (!token) throw new Error("Not signed in");
  const form = new FormData();
  form.append("statement", file);
  if (opts.password) form.append("password", opts.password);
  if (opts.cardId) form.append("cardId", opts.cardId);
  const res = await fetch(`${BACKEND_URL}/statements/preview`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string; detail?: string };
    if (err.error && ["password_required", "password_incorrect", "preview_limit", "no_transactions"].includes(err.error)) {
      throw new Error(err.error);
    }
    throw new Error(err.detail || err.error || `HTTP ${res.status}`);
  }
  return res.json() as Promise<StatementPreview>;
}
