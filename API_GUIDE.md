# Izarseg CRM API - User Guide

Complete API guide for the Izarseg CRM backend system.

## Table of Contents

- [Getting Started](#getting-started)
- [Authentication](#authentication)
- [API Endpoints](#api-endpoints)
  - [Auth](#auth)
  - [Usuarios (Users)](#usuarios-users)
  - [Clientes (Clients)](#clientes-clients)
  - [Seguradoras (Insurers)](#seguradoras-insurers)
  - [Produtos (Products)](#produtos-products)
  - [Contratos (Contracts)](#contratos-contracts)
  - [Alertas (Alerts)](#alertas-alerts)
  - [Documentos (Documents)](#documentos-documents)
  - [WhatsApp](#whatsapp)
  - [Integracoes (Integrations)](#integracoes-integrations)

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 6+

### Installation

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your database and Redis credentials
```

3. Run database migrations:
```bash
npm run prisma:migrate
```

4. Generate Prisma client:
```bash
npm run prisma:generate
```

5. Start the server:
```bash
# Development
npm run start:dev

# Production
npm run build
npm run start:prod
```

The API will be available at `http://localhost:3000/api`

## Authentication

The API uses JWT (JSON Web Tokens) for authentication. All endpoints except `/api/auth/*` and `/api/integracoes/n8n/*` require authentication.

### Register

```http
POST /api/auth/register
Content-Type: application/json

{
  "nome": "John Doe",
  "email": "john@example.com",
  "senha": "password123",
  "role": "OPERADOR"
}
```

Roles: `ADMIN`, `GESTOR`, `OPERADOR`

### Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "senha": "password123"
}
```

Response:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "nome": "John Doe",
    "email": "john@example.com",
    "role": "OPERADOR"
  }
}
```

### Using the Token

Include the token in all subsequent requests:

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## API Endpoints

### Usuarios (Users)

#### Create User
```http
POST /api/usuarios
Authorization: Bearer {token}
Roles: ADMIN, GESTOR

{
  "nome": "Jane Smith",
  "email": "jane@example.com",
  "senha": "password123",
  "role": "OPERADOR"
}
```

#### List Users
```http
GET /api/usuarios?role=OPERADOR&ativo=true
Authorization: Bearer {token}
Roles: ADMIN, GESTOR
```

#### Get User
```http
GET /api/usuarios/{id}
Authorization: Bearer {token}
```

#### Update User
```http
PATCH /api/usuarios/{id}
Authorization: Bearer {token}
Roles: ADMIN, GESTOR

{
  "nome": "Jane Doe",
  "ativo": false
}
```

#### Delete User
```http
DELETE /api/usuarios/{id}
Authorization: Bearer {token}
Roles: ADMIN
```

### Clientes (Clients)

#### Create Client
```http
POST /api/clientes
Authorization: Bearer {token}

{
  "tipo": "PF",
  "nomeCompleto": "Maria Silva",
  "documento": "12345678901",
  "dataNascimento": "1990-05-15",
  "contatos": [
    {
      "tipo": "WHATSAPP",
      "valor": "+5511999999999",
      "principal": true,
      "receberNotificacoes": true
    },
    {
      "tipo": "EMAIL",
      "valor": "maria@example.com",
      "principal": false,
      "receberNotificacoes": true
    }
  ],
  "enderecos": [
    {
      "tipo": "RESIDENCIAL",
      "logradouro": "Rua das Flores",
      "numero": "123",
      "bairro": "Centro",
      "cidade": "São Paulo",
      "uf": "SP",
      "cep": "01234567"
    }
  ]
}
```

For companies (PJ):
```json
{
  "tipo": "PJ",
  "razaoSocial": "Empresa XYZ Ltda",
  "documento": "12345678000190",
  "contatos": [...],
  "enderecos": [...]
}
```

#### List Clients
```http
GET /api/clientes?tipo=PF&search=maria
Authorization: Bearer {token}
```

#### Get Client by WhatsApp
```http
GET /api/clientes/by-whatsapp?numero=+5511999999999
Authorization: Bearer {token}
```

#### Get Client
```http
GET /api/clientes/{id}
Authorization: Bearer {token}
```

Returns client with contracts, documents, and interactions.

#### Update Client
```http
PATCH /api/clientes/{id}
Authorization: Bearer {token}

{
  "observacoes": "Cliente preferencial"
}
```

#### Add Contact
```http
POST /api/clientes/{id}/contatos
Authorization: Bearer {token}

{
  "tipo": "TELEFONE_FIXO",
  "valor": "1133334444",
  "receberNotificacoes": false
}
```

#### Add Address
```http
POST /api/clientes/{id}/enderecos
Authorization: Bearer {token}

{
  "tipo": "COMERCIAL",
  "logradouro": "Av. Paulista",
  "numero": "1000",
  "cidade": "São Paulo",
  "uf": "SP"
}
```

### Seguradoras (Insurers)

#### Create Insurer
```http
POST /api/seguradoras
Authorization: Bearer {token}

{
  "nome": "Seguradora ABC",
  "cnpj": "12345678000190",
  "telefone": "1133334444",
  "email": "contato@seguradora.com"
}
```

#### List Insurers
```http
GET /api/seguradoras
Authorization: Bearer {token}
```

### Produtos (Products)

#### Create Product
```http
POST /api/produtos
Authorization: Bearer {token}

{
  "tipo": "PLANO_SAUDE",
  "nome": "Plano Empresarial Premium",
  "seguradoraId": "uuid",
  "codigoInterno": "PEP-001",
  "descricao": "Plano de saúde completo para empresas"
}
```

Types: `SEGURO`, `PLANO_SAUDE`, `OUTRO`

#### List Products
```http
GET /api/produtos?tipo=PLANO_SAUDE&seguradoraId=uuid
Authorization: Bearer {token}
```

### Contratos (Contracts)

#### Create Contract
```http
POST /api/contratos
Authorization: Bearer {token}

{
  "clienteId": "uuid",
  "produtoId": "uuid",
  "numeroApolice": "APO-2024-0001",
  "dataInicioVigencia": "2024-01-01",
  "dataFimVigencia": "2024-12-31",
  "diaVencimentoPadrao": 10,
  "status": "ATIVO",
  "premioMensal": 500.00,
  "responsavelId": "uuid",
  "canalVenda": "TELEVENDAS"
}
```

Status: `ATIVO`, `PENDENTE`, `CANCELADO`, `ENCERRADO`

#### List Contracts
```http
GET /api/contratos?clienteId=uuid&status=ATIVO
Authorization: Bearer {token}
```

#### Get Contract
```http
GET /api/contratos/{id}
Authorization: Bearer {token}
```

Returns contract with client, product, installments, documents, and alerts.

#### Create Installment
```http
POST /api/contratos/{id}/parcelas
Authorization: Bearer {token}

{
  "numeroParcela": 1,
  "dataVencimento": "2024-02-10",
  "valor": 500.00,
  "situacao": "ABERTA"
}
```

Situacao: `ABERTA`, `PAGA`, `ATRASADA`, `CANCELADA`

#### List Installments
```http
GET /api/contratos/{id}/parcelas?situacao=ABERTA
Authorization: Bearer {token}
```

#### Get Expiring Installments
```http
GET /api/contratos/parcelas-vencendo?days=7
Authorization: Bearer {token}
```

Returns installments expiring in the next N days.

#### Update Installment
```http
PATCH /api/contratos/parcelas/{parcelaId}
Authorization: Bearer {token}

{
  "situacao": "PAGA",
  "dataPagamento": "2024-02-09"
}
```

### Alertas (Alerts)

#### Create Alert (Manual)
```http
POST /api/alertas
Authorization: Bearer {token}

{
  "clienteId": "uuid",
  "contratoId": "uuid",
  "parcelaId": "uuid",
  "tipo": "VENCIMENTO_PARCELA",
  "canal": "WHATSAPP",
  "dataReferencia": "2024-02-10",
  "dataDisparoPrevista": "2024-02-03",
  "status": "AGENDADO"
}
```

Types: `VENCIMENTO_CONTRATO`, `VENCIMENTO_PARCELA`, `RENOVACAO`, `DOCUMENTO_FALTANTE`
Channels: `WHATSAPP`, `EMAIL`, `INTERNO`
Status: `AGENDADO`, `DISPARANDO`, `DISPARADO`, `ERRO`, `CANCELADO`, `RESPONDIDO`

#### List Alerts
```http
GET /api/alertas?clienteId=uuid&status=AGENDADO&tipo=VENCIMENTO_PARCELA
Authorization: Bearer {token}
```

#### Trigger Alert Generation (Manual)
```http
POST /api/alertas/generate
Authorization: Bearer {token}
```

Manually triggers the alert generation job (normally runs daily at 6 AM).

#### Trigger Alert Dispatch (Manual)
```http
POST /api/alertas/dispatch
Authorization: Bearer {token}
```

Manually triggers the alert dispatch job (normally runs hourly).

### Documentos (Documents)

#### Create Document
```http
POST /api/documentos
Authorization: Bearer {token}

{
  "clienteId": "uuid",
  "contratoId": "uuid",
  "tipo": "APOLICE",
  "nomeExibicao": "Apólice 2024.pdf",
  "caminhoStorage": "s3://bucket/path/to/file.pdf",
  "mimeType": "application/pdf",
  "tamanhoBytes": 123456,
  "uploadPorUsuarioId": "uuid"
}
```

Types: `APOLICE`, `BOLETO`, `PROPOSTA`, `COMPROVANTE_PAGAMENTO`, `OUTRO`

#### List Documents
```http
GET /api/documentos?clienteId=uuid&contratoId=uuid&tipo=APOLICE
Authorization: Bearer {token}
```

### WhatsApp

#### List Conversations
```http
GET /api/whatsapp/conversas?clienteId=uuid&status=ATIVA
Authorization: Bearer {token}
```

#### Get Conversation
```http
GET /api/whatsapp/conversas/{id}
Authorization: Bearer {token}
```

Returns conversation with all messages.

#### Get Messages
```http
GET /api/whatsapp/conversas/{id}/mensagens
Authorization: Bearer {token}
```

### Integracoes (Integrations)

These endpoints are used by n8n and are **public** (no authentication required).

#### Alert Expiration Result Callback
```http
POST /api/integracoes/n8n/alert-expiration/result

{
  "alertaId": "uuid",
  "success": true,
  "messageId": "wamid.xxx",
  "conversaId": "uuid",
  "messageText": "Mensagem enviada..."
}
```

Called by n8n after dispatching a WhatsApp alert.

#### Incoming WhatsApp Message
```http
POST /api/integracoes/n8n/whatsapp-message

{
  "numero": "+5511999999999",
  "texto": "Mensagem do cliente",
  "externalMessageId": "wamid.xxx",
  "rawPayload": {...},
  "intentClassification": "QUER_BOLETO"
}
```

Called by n8n when a WhatsApp message is received.

## WebSocket (Real-time Notifications)

Connect to WebSocket for real-time notifications:

```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:3000');

socket.on('connect', () => {
  console.log('Connected to notifications');
});

socket.on('mensagemWhatsappRecebida', (data) => {
  console.log('New WhatsApp message:', data);
});

socket.on('alertaCriado', (data) => {
  console.log('New alert created:', data);
});

socket.on('alertaAtualizado', (data) => {
  console.log('Alert updated:', data);
});
```

## Background Jobs

The system runs the following automated jobs:

- **Alert Generation**: Runs daily at 6 AM (generates alerts for expiring contracts/installments)
- **Alert Dispatch**: Runs hourly (dispatches scheduled alerts to n8n)

You can manually trigger these jobs via the API:

```http
POST /api/alertas/generate
POST /api/alertas/dispatch
```

## n8n Integration

### Workflow 1: Alert Expiration (Outbound)

Webhook URL: `{N8N_URL}/webhook/alert-expiration`

1. Receives alert data from CRM
2. Uses AI to generate friendly WhatsApp message
3. Sends message via WhatsApp provider
4. Calls back to CRM with result

### Workflow 2: WhatsApp Inbound

Webhook URL: `{N8N_URL}/webhook/whatsapp-inbound`

1. Receives incoming WhatsApp message from provider
2. Classifies intent using AI
3. Calls CRM to log message and create interaction
4. Optionally sends automated response

## Error Responses

All errors follow this format:

```json
{
  "statusCode": 400,
  "message": "Error message",
  "error": "Bad Request"
}
```

Common status codes:
- `400`: Bad Request (validation error)
- `401`: Unauthorized (missing or invalid token)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `500`: Internal Server Error

## Rate Limiting

Currently no rate limiting is implemented. It's recommended to add rate limiting for production.

## Pagination

Currently, list endpoints return all results. For production, implement pagination using query parameters:

```
GET /api/clientes?page=1&limit=20
```
