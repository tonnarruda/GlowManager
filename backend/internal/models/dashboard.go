package models

// DashboardStats representa as estatísticas do dashboard
type DashboardStats struct {
	TotalAppointments int     `json:"totalAppointments"`
	TotalRevenue      float64 `json:"totalRevenue"`
	AverageTicket     float64 `json:"averageTicket"`
	TotalClients       int     `json:"totalClients"`
	MostRequestedServices []ServiceCount `json:"mostRequestedServices"`
	ProfessionalCommissions []ProfessionalCommission `json:"professionalCommissions"`
}

// ServiceCount representa a contagem de um serviço
type ServiceCount struct {
	Service string `json:"service"`
	Count   int    `json:"count"`
}

// ProfessionalCommission representa a comissão de um profissional
type ProfessionalCommission struct {
	ProfessionalID   int64   `json:"professionalId"`
	ProfessionalName string  `json:"professionalName"`
	TotalCommission  float64 `json:"totalCommission"`
}
