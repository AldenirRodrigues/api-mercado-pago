// Teste rápido de CORS
async function testCORS() {
    try {
        const response = await fetch('http://localhost:3001/api/create-pix-payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Origin': 'https://eucontribuo.com.br'
            },
            body: JSON.stringify({
                amount: 10,
                description: 'Teste CORS',
                idempotency_key: '5901aed3-38da-45f7-a7ec-80e59845f8b1'
            })
        });
        
        console.log('Status:', response.status);
        console.log('CORS Headers:');
        console.log('- Access-Control-Allow-Origin:', response.headers.get('access-control-allow-origin'));
        console.log('- Access-Control-Allow-Credentials:', response.headers.get('access-control-allow-credentials'));
        
        const data = await response.json();
        console.log('Response:', data);
        
    } catch (error) {
        console.error('Erro:', error.message);
    }
}

testCORS();
