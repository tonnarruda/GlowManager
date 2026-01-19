package repositories

import (
	"database/sql"
	"glowmanager/internal/models"
	"time"
)

type DashboardRepository interface {
	GetStats(startDate, endDate time.Time) (*models.DashboardStats, error)
}

type dashboardRepository struct {
	db *sql.DB
}

func NewDashboardRepository(db *sql.DB) DashboardRepository {
	return &dashboardRepository{db: db}
}

func (r *dashboardRepository) GetStats(startDate, endDate time.Time) (*models.DashboardStats, error) {
	stats := &models.DashboardStats{
		TotalAppointments:     0,
		TotalRevenue:          0,
		AverageTicket:         0,
		TotalClients:           0,
		MostRequestedServices: []models.ServiceCount{},
		ProfessionalCommissions: []models.ProfessionalCommission{},
	}
	
	if r.db == nil {
		return stats, nil
	}
	
	query := `SELECT COUNT(*) FROM appointments WHERE date >= $1 AND date <= $2`
	err := r.db.QueryRow(query, startDate, endDate).Scan(&stats.TotalAppointments)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}
	
	// Faturamento: soma apenas de transações pagas (respeitando a baixa do serviço)
	query = `SELECT COALESCE(SUM(amount), 0) FROM transactions 
	         WHERE type = 'receita' AND status = 'pago' AND date >= $1 AND date <= $2`
	var totalRevenue sql.NullFloat64
	err = r.db.QueryRow(query, startDate, endDate).Scan(&totalRevenue)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}
	if totalRevenue.Valid {
		stats.TotalRevenue = totalRevenue.Float64
	}
	
	if stats.TotalAppointments > 0 {
		stats.AverageTicket = stats.TotalRevenue / float64(stats.TotalAppointments)
	}
	
	query = `SELECT COUNT(DISTINCT id) FROM clients`
	err = r.db.QueryRow(query).Scan(&stats.TotalClients)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}
	
	query = `SELECT s.name, COUNT(*) as count
	         FROM appointments a
	         JOIN services s ON a.service_id = s.id
	         WHERE a.date >= $1 AND a.date <= $2
	         GROUP BY s.name
	         ORDER BY count DESC
	         LIMIT 5`
	
	rows, err := r.db.Query(query, startDate, endDate)
	if err != nil && err != sql.ErrNoRows {
		// Se der erro, continuar sem serviços mais solicitados
		rows = nil
	}
	
	if rows != nil {
		defer rows.Close()
		for rows.Next() {
			var sc models.ServiceCount
			if err := rows.Scan(&sc.Service, &sc.Count); err == nil {
				stats.MostRequestedServices = append(stats.MostRequestedServices, sc)
			}
		}
	}
	
	// Calcular comissões dos profissionais baseado em transações pagas
	// Comissão padrão: 50% do valor do serviço (já que não há tabela de comissões ainda)
	// Só conta transações pagas (respeitando a baixa do serviço)
	query = `SELECT p.id, p.name, COALESCE(SUM(t.amount * 0.5), 0) as total_commission
	         FROM transactions t
	         INNER JOIN appointments a ON t.appointment_id = a.id
	         INNER JOIN professionals p ON a.professional_id = p.id
	         WHERE t.type = 'receita' AND t.status = 'pago' 
	           AND t.date >= $1 AND t.date <= $2
	           AND a.professional_id IS NOT NULL
	         GROUP BY p.id, p.name
	         HAVING COALESCE(SUM(t.amount * 0.5), 0) > 0
	         ORDER BY total_commission DESC`
	
	rows, err = r.db.Query(query, startDate, endDate)
	if err != nil && err != sql.ErrNoRows {
		// Se der erro, continuar sem comissões (não é crítico)
		rows = nil
	}
	
	if rows != nil {
		defer rows.Close()
		for rows.Next() {
			var pc models.ProfessionalCommission
			if err := rows.Scan(&pc.ProfessionalID, &pc.ProfessionalName, &pc.TotalCommission); err == nil {
				stats.ProfessionalCommissions = append(stats.ProfessionalCommissions, pc)
			}
		}
	}
	
	return stats, nil
}
