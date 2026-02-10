import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

console.log('Variáveis de ambiente carregadas:');
console.log('MERCADO_PAGO_ACCESS_TOKEN:', process.env.MERCADO_PAGO_ACCESS_TOKEN ? 'CONFIGURADO' : 'NÃO CONFIGURADO');
console.log('MERCADO_PAGO_CLIENT_ID:', process.env.MERCADO_PAGO_CLIENT_ID);
console.log('MERCADO_PAGO_CLIENT_SECRET:', process.env.MERCADO_PAGO_CLIENT_SECRET ? 'CONFIGURADO' : 'NÃO CONFIGURADO');
console.log('FRONTEND_URL:', process.env.FRONTEND_URL);
