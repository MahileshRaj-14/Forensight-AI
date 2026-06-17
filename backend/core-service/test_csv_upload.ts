import fs from 'fs';
import FormData from 'form-data';
import axios from 'axios';
import path from 'path';

const testUpload = async () => {
    try {
        const testFilePath = path.join(__dirname, 'test_sample.csv');
        // Create a dummy CSV if not exists or use existing
        if (!fs.existsSync(testFilePath)) {
            const csvContent = `Email Text,Email Type\n"Subject: Test Email\\n\\nThis is a test body.",Safe Email`;
            fs.writeFileSync(testFilePath, csvContent);
        }

        const form = new FormData();
        form.append('file', fs.createReadStream(testFilePath));

        const response = await axios.post('http://localhost:4000/api/emails/upload-csv', form, {
            headers: {
                ...form.getHeaders()
            }
        });

        console.log('Upload Success:', response.data);
    } catch (error) {
        if (axios.isAxiosError(error)) {
            console.error('Upload Failed:', error.response?.data || error.message);
        } else {
            console.error('Error:', error);
        }
    }
};

testUpload();
