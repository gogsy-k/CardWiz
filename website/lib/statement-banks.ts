/*
 * Per-bank statement analyzer landing config (/statement-check/<bank>).
 * Targets high-intent searches like "HDFC credit card statement analyzer" while
 * routing directly into the live PDF check and bank card comparison.
 */

export type StatementBank = {
  slug: string;
  /** Exact `card.bank` string in the CardWiz catalog. */
  bankName: string;
  displayName: string;
  shortName: string;
  /** Explicitly tuned against real PDF layouts in backend/src/lib/pdf-parser.js. */
  parserTuned: boolean;
  /** Helpful tip from standard Indian issuer PDF emails without guessing passwords. */
  passwordNote: string;
};

export const STATEMENT_BANKS: StatementBank[] = [
  {
    slug: "hdfc",
    bankName: "HDFC",
    displayName: "HDFC Bank",
    shortName: "HDFC",
    parserTuned: true,
    passwordNote:
      "HDFC statements are usually password-protected; use the exact password format shown in your HDFC statement email body.",
  },
  {
    slug: "sbi",
    bankName: "SBI",
    displayName: "SBI Card",
    shortName: "SBI",
    parserTuned: true,
    passwordNote:
      "SBI Card statements are emailed as locked PDFs; check the statement email from SBI Card for your account-specific unlock format.",
  },
  {
    slug: "icici",
    bankName: "ICICI",
    displayName: "ICICI Bank",
    shortName: "ICICI",
    parserTuned: true,
    passwordNote:
      "ICICI Bank locks monthly card PDFs by default; check your statement email instructions if Chrome asks for the PDF password.",
  },
  {
    slug: "axis",
    bankName: "Axis",
    displayName: "Axis Bank",
    shortName: "Axis",
    parserTuned: true,
    passwordNote:
      "Axis Bank statement PDFs typically require a password listed at the top of the monthly statement email.",
  },
  {
    slug: "kotak",
    bankName: "Kotak",
    displayName: "Kotak Mahindra Bank",
    shortName: "Kotak",
    parserTuned: false,
    passwordNote:
      "Kotak credit card PDFs are usually locked; check your statement email for the exact password rule before uploading.",
  },
  {
    slug: "idfc-first",
    bankName: "IDFC FIRST",
    displayName: "IDFC FIRST Bank",
    shortName: "IDFC FIRST",
    parserTuned: false,
    passwordNote:
      "If your IDFC FIRST statement PDF asks for a password, check the monthly email from IDFC FIRST Bank — CardWiz uses it once in memory only.",
  },
  {
    slug: "indusind",
    bankName: "IndusInd",
    displayName: "IndusInd Bank",
    shortName: "IndusInd",
    parserTuned: false,
    passwordNote:
      "IndusInd card statements are often password-locked; enter the unlock password mentioned in your statement email when prompted.",
  },
  {
    slug: "amex",
    bankName: "American Express",
    displayName: "American Express India",
    shortName: "Amex",
    parserTuned: false,
    passwordNote:
      "Upload the downloaded Amex India statement PDF directly; if locked, CardWiz asks once in memory and never saves the file or password.",
  },
];

export function getStatementBank(slug: string): StatementBank | undefined {
  return STATEMENT_BANKS.find((b) => b.slug === slug);
}

export function statementBankTitle(b: StatementBank, year = 2026): string {
  const full = `${b.shortName} Credit Card Statement Analyzer (${year})`;
  if (full.length <= 50) return full;
  const shorter = `${b.shortName} Statement Analyzer (${year})`;
  return shorter.length <= 50 ? shorter : `${b.shortName} Statement Check`;
}
