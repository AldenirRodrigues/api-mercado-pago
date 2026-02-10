import { spawn } from 'child_process';

// Inicia o servidor
const server = spawn('node', ['server.js'], {
    stdio: 'pipe',
    cwd: process.cwd()
});

server.stdout.on('data', (data) => {
    console.log('Servidor:', data.toString().trim());
});

server.stderr.on('data', (data) => {
    console.error('Servidor Error:', data.toString().trim());
});

// Espera o servidor iniciar
setTimeout(async () => {
    try {
        console.log('Fazendo requisição...');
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

        const result = await response.json();
        console.log('Status:', response.status);
        console.log('Response:', result);
        
        server.kill();
    } catch (error) {
        console.error('Erro no teste:', error);
        server.kill();
    }
}, 3000);
