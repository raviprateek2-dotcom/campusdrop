const BLOCKED_TERMS = [
  "doxx",
  "kill yourself",
  "slur_placeholder",
  "defamation_attack",
  "harass",
];

export interface ModerationResult {
  allowed: boolean;
  reason?: string;
  sanitizedText: string;
}

export function moderateUgcText(input: string): ModerationResult {
  const trimmed = input.trim();
  if (trimmed.length < 6) {
    return { allowed: false, reason: "Memory must be at least 6 characters", sanitizedText: trimmed };
  }
  if (trimmed.length > 400) {
    return { allowed: false, reason: "Memory exceeds 400 character limit", sanitizedText: trimmed };
  }

  // Reject PII (emails, phone numbers) in public memory walls
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)) {
    return { allowed: false, reason: "Emails are not permitted in public memories (DPDP)", sanitizedText: trimmed };
  }
  if (/\+?\d[\d\s-]{8,14}\d/.test(trimmed)) {
    return { allowed: false, reason: "Phone numbers are not permitted in public memories (DPDP)", sanitizedText: trimmed };
  }

  const lower = trimmed.toLowerCase();
  for (const term of BLOCKED_TERMS) {
    if (lower.includes(term)) {
      return { allowed: false, reason: "Blocked by pre-publish harassment/defamation filter", sanitizedText: trimmed };
    }
  }

  return { allowed: true, sanitizedText: trimmed };
}
