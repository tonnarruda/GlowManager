# GlowManager Backend

Backend em Go para o sistema GlowManager.

## Estrutura

```
backend/
├── cmd/
│   └── api/
│       └── main.go          # Ponto de entrada da aplicação
├── internal/
│   ├── models/              # Modelos de dados
│   ├── handlers/            # Handlers HTTP
│   ├── repositories/         # Camada de acesso a dados
│   └── database/            # Configuração do banco de dados
└── go.mod                   # Dependências
```

## Configuração

### Variáveis de Ambiente

- `DB_HOST`: Host do PostgreSQL (padrão: localhost)
- `DB_PORT`: Porta do PostgreSQL (padrão: 5432)
- `DB_USER`: Usuário do banco (padrão: postgres)
- `DB_PASSWORD`: Senha do banco (padrão: postgres)
- `DB_NAME`: Nome do banco (padrão: glowmanager)
- `PORT`: Porta do servidor HTTP (padrão: 8080)

### Banco de Dados

Execute o script de migração:

```bash
psql -U postgres -d glowmanager -f internal/database/migrations.sql
```

## Executar

```bash
cd backend
go mod download
go run cmd/api/main.go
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
