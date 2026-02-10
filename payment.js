// Teste do endpoint principal de pagamento
async function testPayment() {
    console.log('Testando /api/create-pix-payment...');
    
    try {
        const response = await fetch('http://localhost:3001/api/create-pix-payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: 10.50,
                description: 'Doação teste',
                idempotency_key: '5901aed3-38da-45f7-a7ec-80e59845f8b1'
            })
        });
        
        console.log('Status:', response.status);
        const data = await response.json();
        console.log('Response:', JSON.stringify(data, null, 2));
        
        if (response.ok) {
            console.log('✅ Pagamento criado com sucesso!');
            console.log('📝 Payment ID:', data.id);
            console.log('🔗 QR Code:', data.point_of_interaction?.transaction_data?.qr_code ? 'Presente' : 'Ausente');
            console.log('📋 Copy&Paste:', data.point_of_interaction?.transaction_data?.copy_paste ? 'Presente' : 'Ausente');
        }
        
    } catch (error) {
        console.error('Erro no teste:', error);
    }
}

testPayment();
