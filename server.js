import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const app = express();
const PORT = process.env.PORT || 3001;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
app.use(cors({
    origin: process.env.FRONTEND_URL || 'https://eucontribuo.com.br',
    credentials: true
}));
app.use(express.json());

// Log de todas as requisições
app.use((req, res, next) => {
    console.log(`📥 ${req.method} ${req.path} - ${new Date().toISOString()}`);
    console.log('Headers:', req.headers);
    console.log('Body:', req.body);
    next();
});

// Configurações do Mercado Pago e OAuth
const MERCADO_PAGO_ACCESS_TOKEN = process.env.MERCADO_PAGO_ACCESS_TOKEN;
console.log('🔑 MERCADO_PAGO_ACCESS_TOKEN:', MERCADO_PAGO_ACCESS_TOKEN ? `${MERCADO_PAGO_ACCESS_TOKEN.substring(0, 20)}...` : 'UNDEFINED');
const MP_API_URL = 'https://api.mercadopago.com/v1/payments';
const MP_OAUTH_TOKEN_URL = 'https://api.mercadopago.com/oauth/token';

// Função para gerar chave de idempotência única
function generateIdempotencyKey() {
    return randomUUID();
}

// Helper para form-urlencoded
function toFormUrlEncoded(obj) {
    return Object.keys(obj)
        .map(k => encodeURIComponent(k) + '=' + encodeURIComponent(obj[k]))
        .join('&');
}

// Endpoint de teste simples
app.get('/api/test', (req, res) => {
    console.log('🧪 Test endpoint called');
    res.json({ message: 'Server is working!', timestamp: new Date().toISOString() });
});

// ✅ Endpoint para criar pagamento PIX
app.post('/api/create-pix-payment', async (req, res) => {
    try {
        // Debug
        console.log('🔍 Debug - MERCADO_PAGO_ACCESS_TOKEN no endpoint:', process.env.MERCADO_PAGO_ACCESS_TOKEN ? 'DEFINIDO' : 'UNDEFINED');
        
        // Validação
        if (!process.env.MERCADO_PAGO_ACCESS_TOKEN) {
            return res.status(500).json({
                error: 'Access Token não configurado no servidor',
                message: 'Configure MERCADO_PAGO_ACCESS_TOKEN nas variáveis de ambiente'
            });
        }

        const { amount, description } = req.body;

        if (!amount || amount <= 0) {
            return res.status(400).json({
                error: 'Valor inválido',
                message: 'O valor deve ser maior que zero'
            });
        }

        const idempotencyKey = generateIdempotencyKey();
        console.log(`📡 Criando pagamento PIX: R$ ${amount} - ${description}`);
        console.log(`🔑 Chave de idempotência: ${idempotencyKey}`);

        // Requisição ao Mercado Pago
        const response = await fetch(MP_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}`,
                'X-Idempotency-Key': idempotencyKey,
            },
            body: JSON.stringify({
                transaction_amount: amount,
                description: description,
                payment_method_id: 'pix',
                payer: {
                    email: 'payer@example.com',
                },
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('❌ Erro Mercado Pago:', data);
            return res.status(response.status).json({
                error: data.message || 'Erro ao criar pagamento',
                details: data
            });
        }

        console.log(`✅ Pagamento criado: ${data.id}`);
        res.json(data);

    } catch (error) {
        console.error('🚨 Erro no servidor:', error);
        res.status(500).json({
            error: 'Erro no servidor',
            message: error.message
        });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    console.log('📡 [HEALTH] Requisição recebida');
    res.json({ 
        status: 'OK', 
        timestamp: new Date(),
        message: 'Backend está respondendo corretamente'
    });
});

// ✅ Endpoint para testar conexão with Mercado Pago
app.get('/api/test-pix', async (req, res) => {
    try {
        console.log('🧪 [TEST-PIX] Recebido requisição de teste');
        
        if (!process.env.MERCADO_PAGO_ACCESS_TOKEN) {
            console.error('🚨 [TEST-PIX] Access Token não configurado');
            return res.status(500).json({
                status: 'error',
                message: 'Access Token não configurado no servidor',
                hint: 'Configure MERCADO_PAGO_ACCESS_TOKEN no arquivo .env ou nas variáveis de ambiente'
            });
        }

        // Testa fazendo uma requisição de teste (valor pequeno)
        const testAmount = 0.01; // R$ 0.01
        const testPayload = {
            transaction_amount: testAmount,
            description: 'Teste de conexão PIX',
            payment_method_id: 'pix',
            payer: {
                email: 'test@example.com',
            },
        };

        const testIdempotencyKey = generateIdempotencyKey();
        console.log('🧪 [TEST-PIX] Enviando requisição para Mercado Pago...');
        console.log(`🔑 Chave de idempotência: ${testIdempotencyKey}`);

        const response = await fetch(MP_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}`,
                'X-Idempotency-Key': testIdempotencyKey,
            },
            body: JSON.stringify(testPayload),
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('❌ [TEST-PIX] Erro na resposta:', response.status, data);
            return res.status(response.status).json({
                status: 'error',
                statusCode: response.status,
                message: data.message || data.error || 'Erro ao conectar com Mercado Pago',
                details: data
            });
        }

        console.log('✅ [TEST-PIX] Sucesso! Payment ID:', data.id);
        res.json({
            status: 'success',
            message: 'Conexão com Mercado Pago funcionando corretamente!',
            paymentId: data.id,
            paymentStatus: data.status,
            qrCode: data.point_of_interaction?.transaction_data?.qr_code ? 'presente' : 'ausente',
            timestamp: new Date()
        });

    } catch (error) {
        console.error('🚨 [TEST-PIX] Erro ao testar PIX:', error);
        res.status(500).json({
            status: 'error',
            message: 'Erro ao conectar com Mercado Pago',
            error: error.message
        });
    }
});

// -------- OAuth: redirect para Mercado Pago (connect URL)
// GET /auth/mercadopago -> redireciona o usuário para a página de autorização
app.get('/auth/mercadopago', (req, res) => {
    const clientId = process.env.MERCADO_PAGO_CLIENT_ID || process.env.VITE_MERCADO_PAGO_CLIENT_ID;
    const redirectUri = process.env.MERCADO_PAGO_REDIRECT_URI || process.env.VITE_MERCADO_PAGO_REDIRECT_URI;
    const state = req.query.state || '';

    if (!clientId || !redirectUri) {
        return res.status(500).send('MERCADO_PAGO_CLIENT_ID ou REDIRECT_URI não configurados no servidor');
    }

    const authUrl = `https://auth.mercadopago.com/authorization?client_id=${encodeURIComponent(clientId)}&response_type=code&platform_id=mp&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(state)}`;
    res.redirect(authUrl);
});

// -------- OAuth callback
// GET /auth/mercadopago/callback?code=...&state=...
// Faz a troca do code por access_token no backend (server-side)
app.get('/auth/mercadopago/callback', async (req, res) => {
    try {
        const { code, state } = req.query;
        const clientId = process.env.MERCADO_PAGO_CLIENT_ID || process.env.VITE_MERCADO_PAGO_CLIENT_ID;
        const clientSecret = process.env.MERCADO_PAGO_CLIENT_SECRET || process.env.VITE_MERCADO_PAGO_CLIENT_SECRET;
        const redirectUri = process.env.MERCADO_PAGO_REDIRECT_URI || process.env.VITE_MERCADO_PAGO_REDIRECT_URI;

        if (!code) return res.status(400).send('Missing code');
        if (!clientId || !clientSecret || !redirectUri) return res.status(500).send('OAuth credentials not configured on server');

        // Monta o body urlencoded
        const body = toFormUrlEncoded({
            client_secret: clientSecret,
            grant_type: 'authorization_code',
            redirect_uri: redirectUri,
            code: code,
            client_id: clientId
        });

        const tokenResp = await fetch(MP_OAUTH_TOKEN_URL, {
            method: 'POST',
            headers: {
                'accept': 'application/json',
                'content-type': 'application/x-www-form-urlencoded'
            },
            body
        });

        const tokenData = await tokenResp.json();

        if (!tokenResp.ok) {
            console.error('❌ Erro ao trocar code por token:', tokenData);
            return res.status(tokenResp.status).json(tokenData);
        }

        // tokenData contém: access_token, refresh_token, expires_in, user_id, scope...
        console.log('✅ OAuth tokens:', tokenData);

        // Se configurado, salvamos automaticamente os tokens em .env.local (Atenção: inseguros em prod)
        // Para habilitar, defina AUTO_SAVE_TOKENS=true no ambiente do servidor
        if (process.env.AUTO_SAVE_TOKENS === 'true') {
            try {
                const envPath = path.resolve(process.cwd(), '.env.local');
                let envContent = '';
                try { envContent = fs.readFileSync(envPath, { encoding: 'utf8' }); } catch (e) { envContent = ''; }

                function upsert(key, value) {
                    const re = new RegExp(`^${key}=.*$`, 'm');
                    const line = `${key}=${value}`;
                    if (re.test(envContent)) {
                        envContent = envContent.replace(re, line);
                    } else {
                        if (envContent && !envContent.endsWith('\n')) envContent += '\n';
                        envContent += line + '\n';
                    }
                }

                upsert('VITE_MERCADO_PAGO_ACCESS_TOKEN', tokenData.access_token);
                if (tokenData.refresh_token) upsert('MERCADO_PAGO_REFRESH_TOKEN', tokenData.refresh_token);

                fs.writeFileSync(envPath, envContent, { encoding: 'utf8' });
                console.log('🔐 Tokens salvos em .env.local (VITE_MERCADO_PAGO_ACCESS_TOKEN)');
            } catch (writeErr) {
                console.error('Erro ao salvar tokens em .env.local:', writeErr);
            }
        }

        // Retornamos os tokens ao cliente para uso imediato
        return res.json({
            message: 'Tokens obtidos com sucesso.',
            tokens: tokenData,
            state
        });

    } catch (error) {
        console.error('🚨 Erro no callback OAuth:', error);
        res.status(500).json({ error: error.message });
    }
});

// ✅ Endpoint para verificar status de pagamento PIX
app.get('/api/check-pix-payment/:paymentId', async (req, res) => {
    try {
        const { paymentId } = req.params;

        if (!process.env.MERCADO_PAGO_ACCESS_TOKEN) {
            return res.status(500).json({
                error: 'Access Token não configurado no servidor',
                message: 'Configure MERCADO_PAGO_ACCESS_TOKEN nas variáveis de ambiente'
            });
        }

        console.log(`🔍 Verificando status do pagamento: ${paymentId}`);

        // Requisição para obter status do pagamento
        const response = await fetch(`${MP_API_URL}/${paymentId}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}`,
            },
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('❌ Erro ao verificar pagamento:', data);
            return res.status(response.status).json({
                error: data.message || 'Erro ao verificar pagamento',
                details: data
            });
        }

        console.log(`📊 Status do pagamento ${paymentId}: ${data.status}`);

        // Retorna informações úteis
        res.json({
            id: data.id,
            status: data.status,
            status_detail: data.status_detail,
            amount: data.transaction_amount,
            description: data.description,
            date_created: data.date_created,
            date_approved: data.date_approved,
            payment_method: data.payment_method?.id,
            isApproved: data.status === 'approved',
            isPending: data.status === 'pending',
            isRejected: data.status === 'rejected',
        });

    } catch (error) {
        console.error('🚨 Erro ao verificar PIX:', error);
        res.status(500).json({
            error: 'Erro no servidor',
            message: error.message
        });
    }
});

// ✅ Webhook para receber notificações de pagamento do Mercado Pago
app.post('/api/webhook/mercadopago', express.json({ type: '*/*' }), async (req, res) => {
    try {
        const { action, data } = req.body;
        
        console.log('🔔 Webhook recebido do Mercado Pago');
        console.log('Tipo de ação:', action);
        console.log('ID do recurso:', data?.id);

        if (action === 'payment.created' || action === 'payment.updated') {
            const paymentId = data?.id;
            console.log(`💳 Pagamento atualizado: ${paymentId}`);

            const response = await fetch(`${MP_API_URL}/${paymentId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}`,
                },
            });

            const paymentData = await response.json();

            if (paymentData.status === 'approved') {
                console.log(`✅ PAGAMENTO APROVADO! ID: ${paymentId}`);
                console.log(`   Valor: R$ ${paymentData.transaction_amount}`);
                console.log(`   Descrição: ${paymentData.description}`);
            } else if (paymentData.status === 'pending') {
                console.log(`⏳ Pagamento pendente: ${paymentId}`);
            } else if (paymentData.status === 'rejected') {
                console.log(`❌ Pagamento recusado: ${paymentId}`);
            }
        }

        res.status(200).json({ received: true });

    } catch (error) {
        console.error('🚨 Erro ao processar webhook:', error);
        res.status(500).json({ error: error.message });
    }
});

// -------- Refresh token endpoint (exemplo)
app.post('/auth/mercadopago/refresh', async (req, res) => {
    try {
        const { refresh_token } = req.body;
        const clientId = process.env.MERCADO_PAGO_CLIENT_ID || process.env.VITE_MERCADO_PAGO_CLIENT_ID;
        const clientSecret = process.env.MERCADO_PAGO_CLIENT_SECRET || process.env.VITE_MERCADO_PAGO_CLIENT_SECRET;

        if (!refresh_token || !clientId || !clientSecret) return res.status(400).json({ error: 'Missing params' });

        const body = toFormUrlEncoded({
            client_secret: clientSecret,
            refresh_token,
            grant_type: 'refresh_token',
            client_id: clientId
        });

        const tokenResp = await fetch(MP_OAUTH_TOKEN_URL, {
            method: 'POST',
            headers: {
                'accept': 'application/json',
                'content-type': 'application/x-www-form-urlencoded'
            },
            body
        });

        const tokenData = await tokenResp.json();
        if (!tokenResp.ok) return res.status(tokenResp.status).json(tokenData);
        res.json(tokenData);

    } catch (error) {
        console.error('🚨 Erro ao refresh token:', error);
        res.status(500).json({ error: error.message });
    }
});

// Inicia o servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
    console.log('📝 Endpoint: POST /api/create-pix-payment');
    console.log('🔐 OAuth endpoints:');
    console.log('   GET /auth/mercadopago -> redireciona para Mercado Pago (connect)');
    console.log('   GET /auth/mercadopago/callback -> troca code por tokens');
});
