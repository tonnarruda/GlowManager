# GlowManager

Sistema completo de gestão para salões de beleza.

## Estrutura

- **Backend**: Go (Golang) com PostgreSQL
- **Frontend**: Next.js com TypeScript

## Pré-requisitos

- Docker e Docker Compose
- Go 1.21+
- Node.js 18+

## Como executar

### 1. Subir o banco de dados

```bash
docker-compose up -d
```

Isso irá:
- Criar um container PostgreSQL na porta 5432
- Executar as migrations automaticamente
- Criar o banco `glowmanager`

### 2. Backend

```bash
cd backend
go mod download
go build -o bin/api cmd/api/main.go
PORT=8081 DB_HOST=localhost DB_USER=postgres DB_PASSWORD=postgres DB_NAME=glowmanager ./bin/api
```

Ou usando variáveis de ambiente:

```bash
export DB_HOST=localhost
export DB_USER=postgres
export DB_PASSWORD=postgres
export DB_NAME=glowmanager
export PORT=8081
./bin/api
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

O frontend estará disponível em `http://localhost:3001` (ou outra porta se 3001 estiver ocupada).

## Configuração

### Variáveis de Ambiente - Backend

- `DB_HOST`: Host do PostgreSQL (padrão: localhost)
- `DB_PORT`: Porta do PostgreSQL (padrão: 5432)
- `DB_USER`: Usuário do banco (padrão: postgres)
- `DB_PASSWORD`: Senha do banco (padrão: postgres)
- `DB_NAME`: Nome do banco (padrão: glowmanager)
- `PORT`: Porta do servidor HTTP (padrão: 8080)

### Variáveis de Ambiente - Frontend

Crie um arquivo `.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:8081/api
```

## APIs Disponíveis

### Clientes
- `GET /api/clients` - Listar todos
- `GET /api/clients/{id}` - Buscar por ID
- `POST /api/clients` - Criar
- `PUT /api/clients/{id}` - Atualizar
- `DELETE /api/clients/{id}` - Deletar

### Profissionais
- `GET /api/professionals` - Listar todos
- `GET /api/professionals/{id}` - Buscar por ID
- `POST /api/professionals` - Criar
- `PUT /api/professionals/{id}` - Atualizar
- `DELETE /api/professionals/{id}` - Deletar

### Serviços
- `GET /api/services` - Listar todos
- `GET /api/services/{id}` - Buscar por ID
- `POST /api/services` - Criar
- `PUT /api/services/{id}` - Atualizar
- `DELETE /api/services/{id}` - Deletar

### Agendamentos
- `GET /api/appointments?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD` - Listar todos ou por período
- `GET /api/appointments/{id}` - Buscar por ID
- `POST /api/appointments` - Criar
- `PUT /api/appointments/{id}` - Atualizar
- `DELETE /api/appointments/{id}` - Deletar

### Transações
- `GET /api/transactions?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD` - Listar todos ou por período
- `GET /api/transactions/{id}` - Buscar por ID
- `POST /api/transactions` - Criar
- `PUT /api/transactions/{id}` - Atualizar
- `DELETE /api/transactions/{id}` - Deletar

### Dashboard
- `GET /api/dashboard/stats?period=month|quarter|year` - Estatísticas

## Banco de Dados

O banco de dados está configurado no Docker. Para acessar diretamente:

```bash
docker exec -it glowmanager-db psql -U postgres -d glowmanager
```

## Parar os serviços

```bash
docker-compose down
```

Para remover também os volumes (dados):

```bash
docker-compose down -v
```
