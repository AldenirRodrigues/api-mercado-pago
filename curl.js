import { spawn } from 'child_process';

// Inicia o servidor
const server = spawn('node', ['server.js'], {
    stdio: 'pipe',
    cwd: process.cwd()
});

server.stdout.on('data', (data) => {
    console.log('Servidor:', data.toString().trim());
});

// Espera o servidor iniciar
setTimeout(() => {
    console.log('Testando com curl...');
    const curl = spawn('curl', [
        '-X', 'POST',
        'http://localhost:3001/api/create-pix-payment',
        '-H', 'Content-Type: application/json',
        '-d', '{"amount":10,"description":"Teste","idempotency_key":"5901aed3-38da-45f7-a7ec-80e59845f8b1"}'
    ], {
        stdio: 'pipe',
        cwd: process.cwd()
    });

    curl.stdout.on('data', (data) => {
        console.log('Curl Response:', data.toString().trim());
    });

    curl.stderr.on('data', (data) => {
        console.error('Curl Error:', data.toString().trim());
    });

    curl.on('close', (code) => {
        console.log(`Curl process exited with code ${code}`);
        server.kill();
    });
}, 3000);
