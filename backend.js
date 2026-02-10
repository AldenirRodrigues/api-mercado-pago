#!/usr/bin/env node
// Script de teste simples para validar o backend

const testBackend = async () => {
    try {
        console.log('🧪 Testando backend em http://localhost:3001/api/health...\n');
        
        const response = await fetch('http://localhost:3001/api/health');
        const data = await response.json();
        
        console.log('✅ Backend respondeu com sucesso!');
        console.log('Status:', response.status);
        console.log('Response:', data);
        console.log('\n🎉 Backend está funcionando corretamente!');
        
    } catch (error) {
        console.error('❌ Erro ao conectar com backend:');
        console.error(error.message);
        process.exit(1);
    }
};

testBackend();
