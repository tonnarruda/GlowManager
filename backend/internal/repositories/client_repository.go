package repositories

import (
	"database/sql"
	"glowmanager/internal/models"
	"time"
)

// ClientRepository define a interface para operações com clientes
type ClientRepository interface {
	Create(req models.CreateClientRequest) (*models.Client, error)
	GetByID(id int64) (*models.Client, error)
	GetAll() ([]models.Client, error)
	Update(id int64, req models.UpdateClientRequest) (*models.Client, error)
	Delete(id int64) error
	UpdateLastVisit(id int64, visitDate time.Time) error
	GetInactive(days int) ([]models.Client, error)
	SyncLastVisitFromAppointments() error
}

type clientRepository struct {
	db *sql.DB
}

// NewClientRepository cria uma nova instância do repositório de clientes
func NewClientRepository(db *sql.DB) ClientRepository {
	return &clientRepository{db: db}
}

func (r *clientRepository) Create(req models.CreateClientRequest) (*models.Client, error) {
	now := time.Now()
	client := &models.Client{
		Name:      req.Name,
		Phone:     req.Phone,
		Email:     req.Email,
		CreatedAt: now,
		UpdatedAt: now,
	}
	
	if r.db == nil {
		client.ID = time.Now().Unix()
		return client, nil
	}
	
	query := `INSERT INTO clients (name, phone, email, created_at, updated_at) 
	          VALUES ($1, $2, $3, $4, $5) RETURNING id`
	
	err := r.db.QueryRow(query, req.Name, req.Phone, req.Email, now, now).Scan(&client.ID)
	if err != nil {
		return nil, err
	}
	
	return client, nil
}

func (r *clientRepository) GetByID(id int64) (*models.Client, error) {
	if r.db == nil {
		return nil, sql.ErrNoRows
	}
	
	client := &models.Client{}
	query := `SELECT id, name, phone, email, last_visit, created_at, updated_at 
	          FROM clients WHERE id = $1`
	
	err := r.db.QueryRow(query, id).Scan(
		&client.ID, &client.Name, &client.Phone, &client.Email,
		&client.LastVisit, &client.CreatedAt, &client.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	
	return client, nil
}

func (r *clientRepository) GetAll() ([]models.Client, error) {
	if r.db == nil {
		return []models.Client{}, nil
	}
	
	query := `SELECT id, name, phone, email, last_visit, created_at, updated_at 
	          FROM clients ORDER BY name`
	
	rows, err := r.db.Query(query)
	if err != nil {
		return []models.Client{}, err
	}
	defer rows.Close()
	
	clients := []models.Client{}
	for rows.Next() {
		var client models.Client
		err := rows.Scan(
			&client.ID, &client.Name, &client.Phone, &client.Email,
			&client.LastVisit, &client.CreatedAt, &client.UpdatedAt,
		)
		if err != nil {
			return []models.Client{}, err
		}
		clients = append(clients, client)
	}
	
	return clients, nil
}

func (r *clientRepository) Update(id int64, req models.UpdateClientRequest) (*models.Client, error) {
	if r.db == nil {
		return nil, sql.ErrNoRows
	}
	
	client, err := r.GetByID(id)
	if err != nil {
		return nil, err
	}
	
	if req.Name != nil {
		client.Name = *req.Name
	}
	if req.Phone != nil {
		client.Phone = *req.Phone
	}
	if req.Email != nil {
		client.Email = req.Email
	}
	
	client.UpdatedAt = time.Now()
	
	query := `UPDATE clients SET name = $1, phone = $2, email = $3, updated_at = $4 
	          WHERE id = $5`
	
	_, err = r.db.Exec(query, client.Name, client.Phone, client.Email, client.UpdatedAt, id)
	if err != nil {
		return nil, err
	}
	
	return client, nil
}

func (r *clientRepository) Delete(id int64) error {
	if r.db == nil {
		return nil
	}
	
	query := `DELETE FROM clients WHERE id = $1`
	_, err := r.db.Exec(query, id)
	return err
}

func (r *clientRepository) UpdateLastVisit(id int64, visitDate time.Time) error {
	if r.db == nil {
		return nil
	}
	
	query := `UPDATE clients SET last_visit = $1, updated_at = $2 WHERE id = $3`
	_, err := r.db.Exec(query, visitDate, time.Now(), id)
	return err
}

func (r *clientRepository) GetInactive(days int) ([]models.Client, error) {
	if r.db == nil {
		return []models.Client{}, nil
	}
	
	cutoffDate := time.Now().AddDate(0, 0, -days)
	
	// Query otimizada que considera last_visit ou a data do último agendamento quando last_visit é NULL
	query := `SELECT 
	          c.id, 
	          c.name, 
	          c.phone, 
	          c.email, 
	          COALESCE(c.last_visit, last_appointment.max_date) as last_visit,
	          c.created_at, 
	          c.updated_at 
	          FROM clients c
	          LEFT JOIN (
	            SELECT client_id, MAX(date) as max_date
	            FROM appointments
	            GROUP BY client_id
	          ) last_appointment ON c.id = last_appointment.client_id
	          WHERE (
	            COALESCE(c.last_visit, last_appointment.max_date) IS NULL 
	            OR COALESCE(c.last_visit, last_appointment.max_date) < $1
	          )
	          ORDER BY 
	            CASE 
	              WHEN COALESCE(c.last_visit, last_appointment.max_date) IS NULL THEN 0
	              ELSE 1
	            END,
	            COALESCE(c.last_visit, last_appointment.max_date) ASC NULLS FIRST,
	            c.name`
	
	rows, err := r.db.Query(query, cutoffDate)
	if err != nil {
		return []models.Client{}, err
	}
	defer rows.Close()
	
	clients := []models.Client{}
	for rows.Next() {
		var client models.Client
		var lastVisit sql.NullTime
		err := rows.Scan(
			&client.ID, &client.Name, &client.Phone, &client.Email,
			&lastVisit, &client.CreatedAt, &client.UpdatedAt,
		)
		if err != nil {
			return []models.Client{}, err
		}
		if lastVisit.Valid {
			client.LastVisit = &lastVisit.Time
		}
		clients = append(clients, client)
	}
	
	return clients, nil
}

func (r *clientRepository) SyncLastVisitFromAppointments() error {
	if r.db == nil {
		return nil
	}
	
	// Atualiza last_visit de todos os clientes com base na data do último agendamento
	query := `UPDATE clients c
	          SET last_visit = (
	            SELECT MAX(a.date) 
	            FROM appointments a 
	            WHERE a.client_id = c.id
	          ),
	          updated_at = NOW()
	          WHERE EXISTS (
	            SELECT 1 
	            FROM appointments a 
	            WHERE a.client_id = c.id
	          )`
	
	_, err := r.db.Exec(query)
	return err
}
