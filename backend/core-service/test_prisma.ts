
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

// Explicitly pass URL if env var issue persists in node runtime
// But let's try standard way first.
const prisma = new PrismaClient();

async function main() {
    try {
        console.log('Connecting to database via Prisma...');
        // Create a dummy email to test write
        /*
        const email = await prisma.email.create({
          data: {
            sender: 'test@example.com',
            receiver: 'admin@forensight.ai',
            subject: 'Prisma Test',
            body: 'This is a test email from Prisma verification script.',
            rawContent: 'This is a test email from Prisma verification script.',
          },
        });
        console.log('Created test email:', email.id);
        */

        // Test read
        console.log('Reading from emails table...');
        const count = await prisma.email.count();
        console.log(`Found ${count} emails in the database.`);

        // Get one email
        const firstEmail = await prisma.email.findFirst();
        if (firstEmail) {
            console.log('First email subject:', firstEmail.subject);
        }

    } catch (error) {
        console.error('Prisma verification failed:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
