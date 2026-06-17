import csv from 'csv-parser';
import { simpleParser, ParsedMail } from 'mailparser';
import { Readable } from 'stream';

export interface ExtractedEmail {
    sender: string;
    receiver: string;
    subject: string;
    body: string;
    raw_content: string;
    sent_at: string;
}

export const processCsvStream = async (fileBuffer: Buffer): Promise<ExtractedEmail[]> => {
    const results: ExtractedEmail[] = [];
    const stream = Readable.from(fileBuffer.toString());
    const parser = stream.pipe(csv());

    for await (const row of parser) {
        try {
            // Check for 'Email Text' (Enron) or 'message' (Kaggle)
            const rawEmail = row['Email Text'] || row['message'] || row['raw_content'];

            if (rawEmail) {
                // Parse raw email
                try {
                    const parsed: ParsedMail = await simpleParser(rawEmail);

                    results.push({
                        sender: parsed.from?.text || row['sender'] || 'Unknown',
                        receiver: Array.isArray(parsed.to) ? parsed.to.map(t => t.text).join(', ') : (parsed.to?.text || row['receiver'] || 'Unknown'),
                        subject: parsed.subject || row['subject'] || 'No Subject',
                        body: parsed.text || (parsed.html as string) || row['body'] || '',
                        raw_content: rawEmail,
                        sent_at: parsed.date ? parsed.date.toISOString() : (row['date'] || new Date().toISOString())
                    });
                } catch (err) {
                    console.error('Error parsing email raw content:', err);
                    // Fallback
                    if (row['body']) {
                        results.push({
                            sender: row['sender'] || 'Unknown',
                            receiver: row['receiver'] || 'Unknown',
                            subject: row['subject'] || 'No Subject',
                            body: row['body'],
                            raw_content: rawEmail,
                            sent_at: row['date'] || new Date().toISOString()
                        });
                    }
                }
            } else if (row['body']) {
                // Standard columns
                results.push({
                    sender: row['sender'] || 'Unknown',
                    receiver: row['receiver'] || 'Unknown',
                    subject: row['subject'] || 'No Subject',
                    body: row['body'],
                    raw_content: row['body'],
                    sent_at: row['date'] || new Date().toISOString()
                });
            }
        } catch (error) {
            console.error('Error processing row:', error);
        }
    }

    return results;
};
