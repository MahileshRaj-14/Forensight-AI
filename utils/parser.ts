export const parseEmailHeaders = (rawText: string) => {
  const subjectMatch = rawText.match(/^Subject:\s*(.+)$/m);
  const fromMatch = rawText.match(/^From:\s*(.+)$/m);
  const toMatch = rawText.match(/^To:\s*(.+)$/m);

  // Basic body extraction: identify double newline separating headers from body
  // This is a naive parser for demonstration; real forensic parsers are more complex.
  const parts = rawText.split(/\n\s*\n/);
  const body = parts.length > 1 ? parts.slice(1).join("\n\n") : rawText;

  return {
    subject: subjectMatch ? subjectMatch[1].trim() : "No Subject",
    sender: fromMatch ? fromMatch[1].trim() : "Unknown Sender",
    recipient: toMatch ? toMatch[1].trim() : "Unknown Recipient",
    body: body.trim(),
    raw: rawText
  };
};

export const generateId = () => {
  return Math.random().toString(36).substr(2, 9);
};