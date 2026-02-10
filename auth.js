const testAuth = async () => {
    try {
        const response = await fetch('http://localhost:3001/api/create-pix-payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: 10,
                description: 'Teste de autenticação',
                idempotency_key: '5901aed3-38da-45f7-a7ec-80e59845f8b1'
            })
        });

        console.log('Status:', response.status);
        console.log('Response:', await response.json());
    } catch (error) {
        console.error('Erro:', error);
    }
};

testAuth();
