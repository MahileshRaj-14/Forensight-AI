async function testHistory() {
    try {
        const response = await fetch('http://localhost:4000/api/emails/history');
        if (response.ok) {
            const data = await response.json();
            console.log('✅ History API Status:', response.status);
            console.log('✅ History Data:', JSON.stringify(data, null, 2));
        } else {
            const error = await response.text();
            console.error('❌ History API Failed:', response.status, error);
        }
    } catch (error) {
        console.error('❌ Fetch Error:', error.message);
    }
}

testHistory();
