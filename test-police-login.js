// Using built-in fetch (Node.js 18+)

async function testPoliceLogin() {
    try {
        const response = await fetch('http://localhost:3000/api/police/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                badgeNumber: 'POL001',
                password: 'police'
            })
        });

        const data = await response.json();
        
        if (response.ok) {
            console.log('✅ Police login successful!');
            console.log('Response:', data);
        } else {
            console.log('❌ Police login failed!');
            console.log('Error:', data);
        }
    } catch (error) {
        console.log('❌ Network error:', error.message);
    }
}

testPoliceLogin();
