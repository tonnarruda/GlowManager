package repositories

import (
	"database/sql"
	"glowmanager/internal/models"
	"time"
)

type ServiceRepository interface {
	Create(req models.CreateServiceRequest) (*models.Service, error)
	GetByID(id int64) (*models.Service, error)
	GetAll() ([]models.Service, error)
	Update(id int64, req models.UpdateServiceRequest) (*models.Service, error)
	Delete(id int64) error
}

type serviceRepository struct {
	db *sql.DB
}

func NewServiceRepository(db *sql.DB) ServiceRepository {
	return &serviceRepository{db: db}
}

func (r *serviceRepository) Create(req models.CreateServiceRequest) (*models.Service, error) {
	now := time.Now()
	service := &models.Service{
		Name:      req.Name,
		Price:     req.Price,
		Duration:  req.Duration,
		Category:  req.Category,
		Status:    req.Status,
		CreatedAt: now,
		UpdatedAt: now,
	}
	
	if r.db == nil {
		service.ID = time.Now().Unix()
		return service, nil
	}
	
	query := `INSERT INTO services (name, price, duration, category, status, created_at, updated_at) 
	          VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`
	
	if req.Status == "" {
		req.Status = "Ativo"
	}
	
	err := r.db.QueryRow(query, req.Name, req.Price, req.Duration, req.Category, req.Status, now, now).Scan(&service.ID)
	if err != nil {
		return nil, err
	}
	
	return service, nil
}

func (r *serviceRepository) GetByID(id int64) (*models.Service, error) {
	if r.db == nil {
		return nil, sql.ErrNoRows
	}
	
	service := &models.Service{}
	query := `SELECT id, name, price, COALESCE(duration, 30) as duration, 
	          COALESCE(category, '') as category, COALESCE(status, 'Ativo') as status, 
	          created_at, updated_at 
	          FROM services WHERE id = $1`
	
	err := r.db.QueryRow(query, id).Scan(
		&service.ID, &service.Name, &service.Price, &service.Duration,
		&service.Category, &service.Status, &service.CreatedAt, &service.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	
	if service.Status == "" {
		service.Status = "Ativo"
	}
	
	return service, nil
}

func (r *serviceRepository) GetAll() ([]models.Service, error) {
	if r.db == nil {
		return []models.Service{}, nil
	}
	
	query := `SELECT id, name, price, COALESCE(duration, 30) as duration, 
	          COALESCE(category, '') as category, COALESCE(status, 'Ativo') as status, 
	          created_at, updated_at 
	          FROM services ORDER BY name`
	
	rows, err := r.db.Query(query)
	if err != nil {
		return []models.Service{}, err
	}
	defer rows.Close()
	
	services := []models.Service{}
	for rows.Next() {
		var s models.Service
		err := rows.Scan(
			&s.ID, &s.Name, &s.Price, &s.Duration, &s.Category, &s.Status, &s.CreatedAt, &s.UpdatedAt,
		)
		if err != nil {
			return []models.Service{}, err
		}
		if s.Status == "" {
			s.Status = "Ativo"
		}
		services = append(services, s)
	}
	
	return services, nil
}

func (r *serviceRepository) Update(id int64, req models.UpdateServiceRequest) (*models.Service, error) {
	if r.db == nil {
		return nil, sql.ErrNoRows
	}
	
	service, err := r.GetByID(id)
	if err != nil {
		return nil, err
	}
	
	if req.Name != nil {
		service.Name = *req.Name
	}
	if req.Price != nil {
		service.Price = *req.Price
	}
	if req.Duration != nil {
		service.Duration = *req.Duration
	}
	if req.Category != nil {
		service.Category = *req.Category
	}
	if req.Status != nil {
		service.Status = *req.Status
	}
	
	service.UpdatedAt = time.Now()
	
	query := `UPDATE services SET name = $1, price = $2, duration = $3, category = $4, status = $5, updated_at = $6 
	          WHERE id = $7`
	
	_, err = r.db.Exec(query, service.Name, service.Price, service.Duration, service.Category, service.Status, service.UpdatedAt, id)
	if err != nil {
		return nil, err
	}
	
	return service, nil
}

func (r *serviceRepository) Delete(id int64) error {
	if r.db == nil {
		return nil
	}
	
	query := `DELETE FROM services WHERE id = $1`
	_, err := r.db.Exec(query, id)
	return err
}
