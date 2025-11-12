```markdown
# Izarseg CRM – Architecture, Data Model & Expiration Alerts Module

CRM for **Izarseg**, an insurance and health-plan brokerage, built on **Node.js** (recommended: **NestJS + TypeScript + PostgreSQL + Prisma + Redis + BullMQ + n8n + WhatsApp**).

This document describes:

- The **relational data model** for the CRM.
- The **expiration alerts module**, including how it integrates with **n8n** and **WhatsApp** (with AI agents).

---

## 1. High-Level Architecture (Context)

Although this document focuses on the **data model** and the **alerts module**, the recommended overall backend architecture is:

- **Node.js + NestJS + TypeScript**
  - Modular, layered/hexagonal architecture.
- **PostgreSQL**
  - Main relational database.
- **Prisma** (or TypeORM) as ORM.
- **Redis**
  - Caching, queues and WebSocket scaling.
- **BullMQ**
  - Background jobs and scheduled tasks.
- **n8n**
  - Orchestration of AI flows and WhatsApp messages.
- **WebSockets (Socket.IO + NestJS)**
  - Realtime notifications for operators.

---

## 2. Data Model

The data model is designed for an insurance/health-plan brokerage CRM. It is fully relational, centered around **clients, contracts, installments, documents, alerts and interactions**.

### 2.1. Users and Clients

#### `usuario` (System User)

Represents internal system users (admins, managers, operators).

- `id` (uuid)
- `nome`
- `email` (unique)
- `senha_hash`
- `ativo` (bool)
- `role` – enum:
  - `ADMIN`
  - `GESTOR`
  - `OPERADOR`

#### `cliente` (Client – Person or Company)

- `id` (uuid)
- `tipo` – enum:
  - `PF` (individual)
  - `PJ` (company)
- `nome_completo` (for PF)
- `razao_social` (for PJ)
- `documento` (CPF/CNPJ, unique)
- `data_nascimento` (nullable, mostly PF)
- `observacoes` (text)
- `criado_em`
- `atualizado_em`

#### `cliente_contato` (Client Contact)

Multiple contacts per client (email, WhatsApp, phone, etc.).

- `id`
- `cliente_id` (FK → `cliente`)
- `tipo` – enum:
  - `EMAIL`
  - `CELULAR`
  - `WHATSAPP`
  - `TELEFONE_FIXO`
- `valor` (email address, phone number, etc.)
- `principal` (bool)
- `receber_notificacoes` (bool)

#### `cliente_endereco` (Client Address)

- `id`
- `cliente_id` (FK → `cliente`)
- `tipo` – enum:
  - `RESIDENCIAL`
  - `COMERCIAL`
  - `OUTRO`
- `cep`
- `logradouro`
- `numero`
- `complemento`
- `bairro`
- `cidade`
- `uf`

---

### 2.2. Insurers, Products and Contracts

#### `seguradora` (Insurer)

- `id`
- `nome`
- `cnpj`
- `telefone`
- `email`
- `observacoes`

#### `produto` (Product – Insurance or Health Plan)

- `id`
- `tipo` – enum:
  - `SEGURO`
  - `PLANO_SAUDE`
  - `OUTRO`
- `nome` (e.g. “Auto Insurance”, “Corporate Health Plan”)
- `seguradora_id` (FK → `seguradora`)
- `codigo_interno`
- `descricao`

#### `contrato` (Contract / Policy / Plan)

Generic contract entity that covers both insurances and health plans.

- `id`
- `cliente_id` (FK → `cliente`)
- `produto_id` (FK → `produto`)
- `numero_apolice`
- `data_inicio_vigencia`
- `data_fim_vigencia`
- `dia_vencimento_padrao` (int, 1–31 – useful for monthly plans)
- `status` – enum:
  - `ATIVO`
  - `PENDENTE`
  - `CANCELADO`
  - `ENCERRADO`
- `premio_mensal` (numeric)
- `responsavel_id` (FK → `usuario` – account owner)
- `canal_venda` (enum or string)
- `criado_em`
- `atualizado_em`

---

### 2.3. Installments, Due Dates and Financials

#### `contrato_parcela` (Contract Installment)

This table is the **core for financial due dates**.

- `id`
- `contrato_id` (FK → `contrato`)
- `numero_parcela` (int)
- `data_vencimento`
- `valor`
- `situacao` – enum:
  - `ABERTA`
  - `PAGA`
  - `ATRASADA`
  - `CANCELADA`
- `data_pagamento` (nullable)
- `observacoes`

Expiration alerts will look at:

- `contrato_parcela.data_vencimento` (installments), and
- `contrato.data_fim_vigencia` (contract end/renewal).

---

### 2.4. Documents (Centralized Access)

#### `documento` (Document)

Represents files stored in S3/MinIO (policies, invoices, proposals, etc.).

- `id`
- `cliente_id` (FK → `cliente`)
- `contrato_id` (FK → `contrato`, nullable)
- `tipo` – enum:
  - `APOLICE`
  - `BOLETO`
  - `PROPOSTA`
  - `COMPROVANTE_PAGAMENTO`
  - `OUTRO`
- `nome_exibicao` (e.g. “Auto Policy 2025 – John Doe.pdf”)
- `caminho_storage` (S3/MinIO key)
- `mime_type`
- `tamanho_bytes`
- `upload_por_usuario_id` (FK → `usuario`)
- `upload_em`

The UI can list documents by **client** and/or **contract**, filtered by type.

---

### 2.5. Generic Expiration Alerts

#### `alerta` (Alert)

Generic alert table for due dates, renewals and other notifications.

- `id`
- `cliente_id` (FK → `cliente`)
- `contrato_id` (FK → `contrato`, nullable)
- `parcela_id` (FK → `contrato_parcela`, nullable)
- `tipo` – enum:
  - `VENCIMENTO_CONTRATO` (contract expiration)
  - `VENCIMENTO_PARCELA` (installment due)
  - `RENOVACAO` (renewal)
  - `DOCUMENTO_FALTANTE` (missing document)
- `canal` – enum:
  - `WHATSAPP`
  - `EMAIL`
  - `INTERNO`
- `data_referencia` (reference date: due date or renewal date)
- `data_disparo_prevista` (scheduled fire date/time)
- `status` – enum:
  - `AGENDADO`
  - `DISPARANDO`
  - `DISPARADO`
  - `ERRO`
  - `CANCELADO`
  - `RESPONDIDO`
- `tentativas` (int)
- `ultima_tentativa_em` (nullable)
- `payload_contexto` (JSON – snapshot used to generate the message)
- `criado_em`

This table **bridges** “what is going to expire” and “what will be communicated”.

---

### 2.6. WhatsApp and n8n Integration

The CRM remains the **source of truth**; n8n is used to orchestrate AI agents and the WhatsApp channel.

#### `whatsapp_conversa` (WhatsApp Conversation)

- `id`
- `cliente_id` (FK → `cliente`)
- `canal` (e.g. `WHATSAPP_IZARSEG_OFICIAL`)
- `external_conversation_id` (ID in the WhatsApp BSP/provide)
- `status` – enum:
  - `ATIVA`
  - `ENCERRADA`
- `criado_em`
- `atualizado_em`

#### `whatsapp_mensagem` (WhatsApp Message)

- `id`
- `conversa_id` (FK → `whatsapp_conversa`)
- `alerta_id` (FK → `alerta`, nullable – if originated by an alert)
- `direction` – enum:
  - `IN` (client → Izarseg)
  - `OUT` (Izarseg/AI bot → client)
- `texto`
- `data_hora`
- `external_message_id`
- `raw_payload` (JSON – everything from the BSP)
- `processado` (bool – if already classified/handled)

#### `interacao` (Interaction – Client Timeline)

Generic interaction log, used to build the client’s timeline in the UI.

- `id`
- `cliente_id` (FK → `cliente`)
- `usuario_id` (nullable; null for bot-originated events)
- `tipo` – enum:
  - `WHATSAPP`
  - `EMAIL`
  - `LIGACAO`
  - `REUNIAO`
  - `ANOTACAO`
  - etc.
- `origem` – enum:
  - `USUARIO`
  - `BOT`
  - `CLIENTE`
- `titulo`
- `descricao` (free text summary)
- `referencia_alerta_id` (FK → `alerta`, nullable)
- `criado_em`

The client detail page can display a **timeline** built from `interacao`, linking to alerts and WhatsApp messages when relevant.

---

### 2.7. Suggested Implementation Order (Data Model)

1. Create **user and client core tables**:
   - `usuario`, `cliente`, `cliente_contato`, `cliente_endereco`.
2. Create **insurance/product/contract tables**:
   - `seguradora`, `produto`, `contrato`.
3. Create **installments table**:
   - `contrato_parcela`.
4. Add **documents table**:
   - `documento`.
5. Create **alerts table**:
   - `alerta` (generic, linked to client/contract/installment).
6. Add **WhatsApp & interactions tables**:
   - `whatsapp_conversa`, `whatsapp_mensagem`, `interacao`.

---

## 3. Expiration Alerts Module (with n8n + WhatsApp + AI Agents)

The alerts module is responsible for:

- Detecting contracts and installments close to expiration.
- Creating alert records and scheduling notifications.
- Calling n8n to:
  - Generate AI-based WhatsApp messages.
  - Send/receive messages through the WhatsApp provider.
- Updating the CRM and notifying operators in real time.

### 3.1. Business Rules (Examples)

You can start with some default rules:

- **Installment due alerts** (`VENCIMENTO_PARCELA`):
  - 7 days before due date.
  - 3 days before due date.
  - On the due date.
- **Contract renewal alerts** (`RENOVACAO` / `VENCIMENTO_CONTRATO`):
  - 30 days before end date.
  - 7 days before end date.
- Default channel: **WhatsApp**, with email as fallback.

These rules may be:

- Hard-coded in config constants, or
- Stored in a `config_alerta` table (editable through an admin UI).

---

### 3.2. Alert Generation Service

Service name (example): `GenerateExpirationAlertsService`.

**Responsibilities:**

1. Run once per day (cron/recurring job).
2. Query:
   - Contracts whose `data_fim_vigencia` falls within rule windows.
   - Installments (`contrato_parcela.data_vencimento`) within rule windows.
3. For each candidate (contract or installment), check if an alert for that:
   - `tipo` (e.g. `VENCIMENTO_PARCELA`),
   - specific delta (7 days, 3 days, same day),
   - and related `contrato_id` / `parcela_id`
   already exists.
4. If not, create a record in `alerta`:
   - `status = 'AGENDADO'`
   - `data_disparo_prevista = data_vencimento - offset`
   - `payload_contexto` with a snapshot containing:
     - client name, phone,
     - contract/policy number,
     - due date, value,
     - product details, insurer, etc.

**Implementation (NestJS + BullMQ):**

- Use `@nestjs/schedule` or a **repeating BullMQ job** that runs daily and calls `GenerateExpirationAlertsService`.

---

### 3.3. Alert Dispatch Service

Service name (example): `DispatchAlertsService`.

**Flow:**

1. Select all `alerta` records where:
   - `status = 'AGENDADO'`
   - `data_disparo_prevista <= now`.
2. For each selected alert, enqueue a BullMQ job:
   - Queue name: `alerts`
   - Job name: `dispatch-alert`
   - Payload: `{ alerta_id }`
3. Worker for `dispatch-alert`:

   1. Set alert status to `DISPARANDO`.
   2. Build a payload for n8n containing:
      - `alerta_id`
      - client data (name, WhatsApp number)
      - contract/installment data (due date, value, product, insurer)
      - rule metadata (e.g. “7 days before due date”).
   3. Perform `POST` to an **n8n webhook**:
      - `POST https://your-n8n-instance/webhook/alert-expiration`
   4. Handle the response:
      - On success:
        - Update `alerta.status = 'DISPARADO'`
        - Set `ultima_tentativa_em`
        - Increment `tentativas`
      - On error (timeout, non-2xx):
        - Increment `tentativas`
        - Decide whether to:
          - retry later (e.g. exponential backoff), or
          - mark `status = 'ERRO'` after N attempts.

All of this is **asynchronous** and **fully tracked** in the database.

---

### 3.4. n8n Workflow – Outbound (Alert → WhatsApp)

Workflow for webhook `/alert-expiration`:

1. **Receive** payload from the CRM (Node backend).
2. (Optional) Fetch additional details from the CRM via API, if needed.
3. Pass the context to an **AI node** (e.g. OpenAI / LLM) to generate a friendly Portuguese message, such as:

   > “Oi, Fulano! Aqui é da Izarseg. Seu boleto do plano de saúde X, no valor de R$ Y, vence em DD/MM. Posso te enviar o boleto por aqui?”

4. Send the generated message through the **WhatsApp node** (Twilio, 360dialog, Gupshup, etc.).
5. Log the **result**:
   - Either by calling back the CRM:  
     `POST /integrations/n8n/alert-expiration/result`
   - Or by returning a JSON result directly in the webhook response.

In the CRM, when receiving this result:

- Update `alerta.status` (e.g. `DISPARADO`).
- Create a `whatsapp_mensagem` record (direction `OUT`).
- Create an `interacao` record summarizing the communication.

---

### 3.5. n8n Workflow – Inbound (Client Replies via WhatsApp)

A second workflow handles incoming WhatsApp messages:

1. Receives a webhook from the **WhatsApp provider** for **incoming messages**.
2. Match the client by phone number:
   - Call CRM: `GET /api/clientes/by-whatsapp?numero=+5511999999999`
   - CRM returns `cliente_id` (or indicates a new client to be created).
3. (Optional) Pass the message to an **AI node** for intent classification, e.g.:
   - `QUER_BOLETO`
   - `QUER_CANCELAR`
   - `QUER_FALAR_COM_ATENDENTE`
   - `DUVIDA_GERAL`
4. Call the CRM:

   `POST /integrations/n8n/whatsapp-message`

   Providing:
   - message text,
   - phone number,
   - `cliente_id`,
   - classified intent (optional),
   - alert correlation (e.g. `alerta_id` via metadata/wa template if available).

In the CRM:

- Create `whatsapp_conversa` if it doesn’t exist.
- Create a `whatsapp_mensagem` (direction `IN`).
- Create an `interacao` (origin `CLIENTE` or `BOT`).
- If there is an associated `alerta_id`, set `alerta.status = 'RESPONDIDO'`.
- Trigger **internal realtime notifications** via WebSocket:
  - e.g. “Client X replied to expiration alert for contract Y”.

---

### 3.6. WebSocket / Internal Notifications

Using **Socket.IO + NestJS**:

- Create channels for logged-in operators.
- Emit events such as:
  - `alertaCriado` (alert created)
  - `alertaAtualizado` (status changed)
  - `mensagemWhatsappRecebida` (new inbound message)

Examples of UI usage:

- Live “Today’s Alerts” panel updating in real time.
- Operator dashboard that automatically opens or highlights the client conversation when a new response is received.

---

### 3.7. Suggested Implementation Steps (Alerts Module)

1. **Create tables**:
   - `contrato_parcela`, `alerta`,
   - `whatsapp_conversa`, `whatsapp_mensagem`, `interacao`.
2. **Implement repositories** (Prisma/TypeORM) for these entities.
3. **Implement `GenerateExpirationAlertsService`** + daily job (Schedule or BullMQ).
4. **Implement `DispatchAlertsService`** + BullMQ queue/worker.
5. **Expose integration endpoints for n8n**:
   - `POST /integrations/n8n/alert-expiration/result`
   - `POST /integrations/n8n/whatsapp-message`
6. **Configure n8n workflows**:
   - `alert-expiration` (webhook → AI → WhatsApp → CRM callback).
   - `whatsapp-inbound` (BSP webhook → AI classification → CRM).
7. **Add WebSockets** in NestJS for internal operator notifications.
8. **Create frontend screens**:
   - Alerts list (filters by date, type, status, owner).
   - Client timeline (interactions + alerts + documents).
   - Realtime WhatsApp/alerts dashboard for operators.

---

## 4. Next Steps

From here, you can:

- Translate this model into a **Prisma schema** (with enums, relations and indexes).
- Implement the NestJS modules:
  - `Clientes`, `Contratos`, `Parcelas`, `Alertas`, `Documentos`, `Integracoes (n8n)`, `WhatsApp`, `Interacoes`.
- Hook up **n8n** to:
  - Use AI agents for friendly/custom messages.
  - Manage the bidirectional WhatsApp communication.

This README can serve as the **base specification** for your Izarseg CRM backend.
```
