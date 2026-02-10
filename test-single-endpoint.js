// Teste apenas do endpoint /api/test
async function testSingleEndpoint() {
    console.log('Testando apenas /api/test...');
    
    try {
        const response = await fetch('http://localhost:3001/api/test');
        console.log('Status:', response.status);
        console.log('Headers:', response.headers);
        
        const text = await response.text();
        console.log('Response (text):', text);
        
        if (response.headers.get('content-type')?.includes('application/json')) {
            const json = JSON.parse(text);
            console.log('Response (JSON):', json);
        }
        
    } catch (error) {
        console.error('Erro no teste:', error);
    }
}

testSingleEndpoint();
