# Integração Backend-Frontend

## Status da Integração

### ✅ Completo
- Backend Go com todas as APIs (Clientes, Profissionais, Serviços, Agenda, Financeiro, Dashboard)
- Serviços de API no frontend
- Integração de Clientes
- Integração de Profissionais

### 🔄 Em Progresso
- Integração de Serviços
- Integração de Agenda
- Integração de Financeiro
- Integração de Dashboard

## Próximos Passos

Para completar a integração, atualize os seguintes arquivos do frontend:

1. `frontend/src/app/servicos/page.tsx` - Usar `serviceService`
2. `frontend/src/components/WeeklyCalendar/WeeklyCalendar.tsx` - Usar `appointmentService`
3. `frontend/src/app/financeiro/page.tsx` - Usar `transactionService`
4. `frontend/src/app/dashboard/page.tsx` - Usar `dashboardService`
5. `frontend/src/components/ServiceForm/ServiceForm.tsx` - Carregar serviços e profissionais da API

## Variável de Ambiente

Configure no frontend:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080/api
```

## Executar

### Backend
```bash
cd backend
go mod download
go run cmd/api/main.go
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
