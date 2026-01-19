package repositories

import (
	"database/sql"
	"glowmanager/internal/models"
	"time"
)

type TransactionRepository interface {
	Create(req models.CreateTransactionRequest) (*models.Transaction, error)
	GetByID(id int64) (*models.Transaction, error)
	GetAll() ([]models.Transaction, error)
	GetByDateRange(startDate, endDate time.Time) ([]models.Transaction, error)
	Update(id int64, req models.UpdateTransactionRequest) (*models.Transaction, error)
	Delete(id int64) error
}

type transactionRepository struct {
	db *sql.DB
}

func NewTransactionRepository(db *sql.DB) TransactionRepository {
	return &transactionRepository{db: db}
}

func (r *transactionRepository) Create(req models.CreateTransactionRequest) (*models.Transaction, error) {
	// Parse da data no timezone local para evitar problemas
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
	transaction := &models.Transaction{
		Type:          req.Type,
		Description:   req.Description,
		AppointmentID: req.AppointmentID,
		Amount:        req.Amount,
		PaymentMethod: req.PaymentMethod,
		Status:        req.Status,
		Date:          date,
		CreatedAt:     now,
		UpdatedAt:     now,
	}
	
	if r.db == nil {
		transaction.ID = time.Now().Unix()
		return transaction, nil
	}
	
	query := `INSERT INTO transactions (type, description, appointment_id, amount, payment_method, status, date, created_at, updated_at) 
	          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`
	
	err = r.db.QueryRow(query, req.Type, req.Description, req.AppointmentID, req.Amount,
		req.PaymentMethod, req.Status, date, now, now).Scan(&transaction.ID)
	if err != nil {
		return nil, err
	}
	
	return transaction, nil
}

func (r *transactionRepository) GetByID(id int64) (*models.Transaction, error) {
	if r.db == nil {
		return nil, sql.ErrNoRows
	}
	
	transaction := &models.Transaction{}
	query := `SELECT id, type, description, appointment_id, amount, payment_method, status, date, created_at, updated_at 
	          FROM transactions WHERE id = $1`
	
	var appointmentID sql.NullInt64
	err := r.db.QueryRow(query, id).Scan(
		&transaction.ID, &transaction.Type, &transaction.Description, &appointmentID,
		&transaction.Amount, &transaction.PaymentMethod, &transaction.Status,
		&transaction.Date, &transaction.CreatedAt, &transaction.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	
	if appointmentID.Valid {
		transaction.AppointmentID = &appointmentID.Int64
	}
	
	return transaction, nil
}

func (r *transactionRepository) GetAll() ([]models.Transaction, error) {
	if r.db == nil {
		return []models.Transaction{}, nil
	}
	
	query := `SELECT id, type, description, appointment_id, amount, payment_method, status, date, created_at, updated_at 
	          FROM transactions ORDER BY date DESC, id DESC`
	
	rows, err := r.db.Query(query)
	if err != nil {
		return []models.Transaction{}, nil
	}
	defer rows.Close()
	
	var transactions []models.Transaction
	for rows.Next() {
		var t models.Transaction
		var appointmentID sql.NullInt64
		
		err := rows.Scan(
			&t.ID, &t.Type, &t.Description, &appointmentID, &t.Amount,
			&t.PaymentMethod, &t.Status, &t.Date, &t.CreatedAt, &t.UpdatedAt,
		)
		if err != nil {
			continue
		}
		
		if appointmentID.Valid {
			t.AppointmentID = &appointmentID.Int64
		}
		
		transactions = append(transactions, t)
	}
	
	return transactions, nil
}

func (r *transactionRepository) GetByDateRange(startDate, endDate time.Time) ([]models.Transaction, error) {
	if r.db == nil {
		return []models.Transaction{}, nil
	}
	
	query := `SELECT id, type, description, appointment_id, amount, payment_method, status, date, created_at, updated_at 
	          FROM transactions WHERE date >= $1 AND date <= $2 ORDER BY date DESC, id DESC`
	
	rows, err := r.db.Query(query, startDate, endDate)
	if err != nil {
		return []models.Transaction{}, nil
	}
	defer rows.Close()
	
	var transactions []models.Transaction
	for rows.Next() {
		var t models.Transaction
		var appointmentID sql.NullInt64
		
		err := rows.Scan(
			&t.ID, &t.Type, &t.Description, &appointmentID, &t.Amount,
			&t.PaymentMethod, &t.Status, &t.Date, &t.CreatedAt, &t.UpdatedAt,
		)
		if err != nil {
			continue
		}
		
		if appointmentID.Valid {
			t.AppointmentID = &appointmentID.Int64
		}
		
		transactions = append(transactions, t)
	}
	
	return transactions, nil
}

func (r *transactionRepository) Update(id int64, req models.UpdateTransactionRequest) (*models.Transaction, error) {
	if r.db == nil {
		return nil, sql.ErrNoRows
	}
	
	transaction, err := r.GetByID(id)
	if err != nil {
		return nil, err
	}
	
	if req.Type != nil {
		transaction.Type = *req.Type
	}
	if req.Description != nil {
		transaction.Description = *req.Description
	}
	if req.AppointmentID != nil {
		transaction.AppointmentID = req.AppointmentID
	}
	if req.Amount != nil {
		transaction.Amount = *req.Amount
	}
	if req.PaymentMethod != nil {
		transaction.PaymentMethod = *req.PaymentMethod
	}
	if req.Status != nil {
		transaction.Status = *req.Status
	}
	if req.Date != nil {
		date, err := time.Parse("2006-01-02", *req.Date)
		if err != nil {
			return nil, err
		}
		transaction.Date = date
	}
	
	transaction.UpdatedAt = time.Now()
	
	query := `UPDATE transactions SET type = $1, description = $2, appointment_id = $3, amount = $4, 
	          payment_method = $5, status = $6, date = $7, updated_at = $8 WHERE id = $9`
	
	_, err = r.db.Exec(query, transaction.Type, transaction.Description, transaction.AppointmentID,
		transaction.Amount, transaction.PaymentMethod, transaction.Status, transaction.Date,
		transaction.UpdatedAt, id)
	if err != nil {
		return nil, err
	}
	
	return transaction, nil
}

func (r *transactionRepository) Delete(id int64) error {
	if r.db == nil {
		return nil
	}
	
	query := `DELETE FROM transactions WHERE id = $1`
	_, err := r.db.Exec(query, id)
	return err
}
