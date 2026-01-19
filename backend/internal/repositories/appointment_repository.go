package repositories

import (
	"database/sql"
	"glowmanager/internal/models"
	"time"
)

type AppointmentRepository interface {
	Create(req models.CreateAppointmentRequest, servicePrice float64) (*models.Appointment, error)
	GetByID(id int64) (*models.Appointment, error)
	GetAll() ([]models.Appointment, error)
	GetByDateRange(startDate, endDate time.Time) ([]models.Appointment, error)
	Update(id int64, req models.UpdateAppointmentRequest) (*models.Appointment, error)
	Delete(id int64) error
	HasNoShow(clientID int64) (bool, error)
	RemoveNoShow(clientID int64) error
}

type appointmentRepository struct {
	db *sql.DB
}

func NewAppointmentRepository(db *sql.DB) AppointmentRepository {
	return &appointmentRepository{db: db}
}

func (r *appointmentRepository) Create(req models.CreateAppointmentRequest, servicePrice float64) (*models.Appointment, error) {
	// Parse da data no formato YYYY-MM-DD
	// Usar time.ParseInLocation para garantir que a data seja interpretada no timezone local
	loc, err := time.LoadLocation("America/Sao_Paulo")
	if err != nil {
		loc = time.UTC
	}
	
	date, err := time.ParseInLocation("2006-01-02", req.Date, loc)
	if err != nil {
		return nil, err
	}
	
	// Garantir que a data está à meia-noite no timezone local
	date = time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, loc)
	
	now := time.Now()
	appointment := &models.Appointment{
		ClientID:      req.ClientID,
		ProfessionalID: req.ProfessionalID,
		ServiceID:     req.ServiceID,
		Date:          date,
		Hour:          req.Hour,
		Minutes:       req.Minutes,
		Duration:      req.Duration,
		Notes:         req.Notes,
		Price:         servicePrice,
		Status:        "Agendado",
		CreatedAt:     now,
		UpdatedAt:     now,
	}
	
	if r.db == nil {
		appointment.ID = time.Now().Unix()
		return appointment, nil
	}
	
	query := `INSERT INTO appointments (client_id, professional_id, service_id, date, hour, minutes, duration, notes, price, status, created_at, updated_at) 
	          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`
	
	err = r.db.QueryRow(query, req.ClientID, req.ProfessionalID, req.ServiceID, date, req.Hour, req.Minutes, req.Duration, req.Notes, servicePrice, "Agendado", now, now).Scan(&appointment.ID)
	if err != nil {
		return nil, err
	}
	
	return appointment, nil
}

func (r *appointmentRepository) GetByID(id int64) (*models.Appointment, error) {
	if r.db == nil {
		return nil, sql.ErrNoRows
	}
	
	appointment := &models.Appointment{}
	query := `SELECT a.id, a.client_id, c.name, a.professional_id, p.name, a.service_id, s.name, 
	          a.date, a.hour, a.minutes, a.duration, a.notes, a.price, a.status, a.created_at, a.updated_at
	          FROM appointments a
	          LEFT JOIN clients c ON a.client_id = c.id
	          LEFT JOIN professionals p ON a.professional_id = p.id
	          LEFT JOIN services s ON a.service_id = s.id
	          WHERE a.id = $1`
	
	var clientName, serviceName sql.NullString
	var professionalName sql.NullString
	var professionalID sql.NullInt64
	
	err := r.db.QueryRow(query, id).Scan(
		&appointment.ID, &appointment.ClientID, &clientName, &professionalID, &professionalName,
		&appointment.ServiceID, &serviceName, &appointment.Date, &appointment.Hour,
		&appointment.Minutes, &appointment.Duration, &appointment.Notes, &appointment.Price,
		&appointment.Status, &appointment.CreatedAt, &appointment.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	
	appointment.ClientName = clientName.String
	appointment.ServiceName = serviceName.String
	if professionalName.Valid {
		appointment.ProfessionalName = &professionalName.String
	}
	if professionalID.Valid {
		appointment.ProfessionalID = &professionalID.Int64
	}
	
	return appointment, nil
}

func (r *appointmentRepository) GetAll() ([]models.Appointment, error) {
	if r.db == nil {
		return []models.Appointment{}, nil
	}
	
	query := `SELECT a.id, a.client_id, c.name, a.professional_id, p.name, a.service_id, s.name, 
	          a.date, a.hour, a.minutes, a.duration, a.notes, a.price, a.status, a.created_at, a.updated_at
	          FROM appointments a
	          LEFT JOIN clients c ON a.client_id = c.id
	          LEFT JOIN professionals p ON a.professional_id = p.id
	          LEFT JOIN services s ON a.service_id = s.id
	          ORDER BY a.date, a.hour, a.minutes`
	
	rows, err := r.db.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	
	var appointments []models.Appointment
	for rows.Next() {
		var a models.Appointment
		var clientName, serviceName sql.NullString
		var professionalName sql.NullString
		var professionalID sql.NullInt64
		
		err := rows.Scan(
			&a.ID, &a.ClientID, &clientName, &professionalID, &professionalName,
			&a.ServiceID, &serviceName, &a.Date, &a.Hour, &a.Minutes, &a.Duration,
			&a.Notes, &a.Price, &a.Status, &a.CreatedAt, &a.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		
		a.ClientName = clientName.String
		a.ServiceName = serviceName.String
		if professionalName.Valid {
			a.ProfessionalName = &professionalName.String
		}
		if professionalID.Valid {
			a.ProfessionalID = &professionalID.Int64
		}
		
		appointments = append(appointments, a)
	}
	
	return appointments, nil
}

func (r *appointmentRepository) GetByDateRange(startDate, endDate time.Time) ([]models.Appointment, error) {
	if r.db == nil {
		return []models.Appointment{}, nil
	}
	
	query := `SELECT a.id, a.client_id, c.name, a.professional_id, p.name, a.service_id, s.name, 
	          a.date, a.hour, a.minutes, a.duration, a.notes, a.price, a.status, a.created_at, a.updated_at
	          FROM appointments a
	          LEFT JOIN clients c ON a.client_id = c.id
	          LEFT JOIN professionals p ON a.professional_id = p.id
	          LEFT JOIN services s ON a.service_id = s.id
	          WHERE a.date >= $1 AND a.date <= $2
	          ORDER BY a.date, a.hour, a.minutes`
	
	rows, err := r.db.Query(query, startDate, endDate)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	
	var appointments []models.Appointment
	for rows.Next() {
		var a models.Appointment
		var clientName, serviceName sql.NullString
		var professionalName sql.NullString
		var professionalID sql.NullInt64
		
		err := rows.Scan(
			&a.ID, &a.ClientID, &clientName, &professionalID, &professionalName,
			&a.ServiceID, &serviceName, &a.Date, &a.Hour, &a.Minutes, &a.Duration,
			&a.Notes, &a.Price, &a.Status, &a.CreatedAt, &a.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		
		a.ClientName = clientName.String
		a.ServiceName = serviceName.String
		if professionalName.Valid {
			a.ProfessionalName = &professionalName.String
		}
		if professionalID.Valid {
			a.ProfessionalID = &professionalID.Int64
		}
		
		appointments = append(appointments, a)
	}
	
	return appointments, nil
}

func (r *appointmentRepository) Update(id int64, req models.UpdateAppointmentRequest) (*models.Appointment, error) {
	if r.db == nil {
		return nil, sql.ErrNoRows
	}
	
	appointment, err := r.GetByID(id)
	if err != nil {
		return nil, err
	}
	
	if req.ClientID != nil {
		appointment.ClientID = *req.ClientID
	}
	if req.ProfessionalID != nil {
		appointment.ProfessionalID = req.ProfessionalID
	}
	if req.ServiceID != nil {
		appointment.ServiceID = *req.ServiceID
	}
	if req.Date != nil {
		// Parse da data no timezone local para evitar problemas de d-1
		loc, err := time.LoadLocation("America/Sao_Paulo")
		if err != nil {
			loc = time.UTC
		}
		
		date, err := time.ParseInLocation("2006-01-02", *req.Date, loc)
		if err != nil {
			return nil, err
		}
		// Garantir que a data está à meia-noite no timezone local
		date = time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, loc)
		appointment.Date = date
	}
	if req.Hour != nil {
		appointment.Hour = *req.Hour
	}
	if req.Minutes != nil {
		appointment.Minutes = *req.Minutes
	}
	if req.Duration != nil {
		appointment.Duration = *req.Duration
	}
	if req.Notes != nil {
		appointment.Notes = req.Notes
	}
	if req.Status != nil {
		appointment.Status = *req.Status
	}
	
	appointment.UpdatedAt = time.Now()
	
	query := `UPDATE appointments SET client_id = $1, professional_id = $2, service_id = $3, date = $4, 
	          hour = $5, minutes = $6, duration = $7, notes = $8, status = $9, updated_at = $10 
	          WHERE id = $11`
	
	_, err = r.db.Exec(query, appointment.ClientID, appointment.ProfessionalID, appointment.ServiceID,
		appointment.Date, appointment.Hour, appointment.Minutes, appointment.Duration,
		appointment.Notes, appointment.Status, appointment.UpdatedAt, id)
	if err != nil {
		return nil, err
	}
	
	return appointment, nil
}

func (r *appointmentRepository) Delete(id int64) error {
	if r.db == nil {
		return nil
	}
	
	query := `DELETE FROM appointments WHERE id = $1`
	_, err := r.db.Exec(query, id)
	return err
}

func (r *appointmentRepository) HasNoShow(clientID int64) (bool, error) {
	if r.db == nil {
		return false, nil
	}
	
	query := `SELECT COUNT(*) FROM appointments WHERE client_id = $1 AND status = 'NoShow'`
	var count int
	err := r.db.QueryRow(query, clientID).Scan(&count)
	if err != nil {
		return false, err
	}
	
	return count > 0, nil
}

func (r *appointmentRepository) RemoveNoShow(clientID int64) error {
	if r.db == nil {
		return nil
	}
	
	query := `UPDATE appointments SET status = 'Cancelado', updated_at = $1 WHERE client_id = $2 AND status = 'NoShow'`
	_, err := r.db.Exec(query, time.Now(), clientID)
	return err
}
