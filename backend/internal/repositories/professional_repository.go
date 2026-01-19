package repositories

import (
	"database/sql"
	"glowmanager/internal/models"
	"time"
)

type ProfessionalRepository interface {
	Create(req models.CreateProfessionalRequest) (*models.Professional, error)
	GetByID(id int64) (*models.Professional, error)
	GetAll() ([]models.Professional, error)
	Update(id int64, req models.UpdateProfessionalRequest) (*models.Professional, error)
	Delete(id int64) error
}

type professionalRepository struct {
	db *sql.DB
}

func NewProfessionalRepository(db *sql.DB) ProfessionalRepository {
	return &professionalRepository{db: db}
}

func (r *professionalRepository) Create(req models.CreateProfessionalRequest) (*models.Professional, error) {
	now := time.Now()
	professional := &models.Professional{
		Name:      req.Name,
		Role:      req.Role,
		Status:    req.Status,
		CreatedAt: now,
		UpdatedAt: now,
	}
	
	if r.db == nil {
		professional.ID = time.Now().Unix()
		return professional, nil
	}
	
	query := `INSERT INTO professionals (name, role, status, created_at, updated_at) 
	          VALUES ($1, $2, $3, $4, $5) RETURNING id`
	
	err := r.db.QueryRow(query, req.Name, req.Role, req.Status, now, now).Scan(&professional.ID)
	if err != nil {
		return nil, err
	}
	
	return professional, nil
}

func (r *professionalRepository) GetByID(id int64) (*models.Professional, error) {
	if r.db == nil {
		return nil, sql.ErrNoRows
	}
	
	professional := &models.Professional{}
	query := `SELECT id, name, role, status, created_at, updated_at 
	          FROM professionals WHERE id = $1`
	
	var role, status sql.NullString
	err := r.db.QueryRow(query, id).Scan(
		&professional.ID, &professional.Name, &role,
		&status, &professional.CreatedAt, &professional.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	
	if role.Valid {
		professional.Role = role.String
	} else {
		professional.Role = ""
	}
	if status.Valid {
		professional.Status = status.String
	} else {
		professional.Status = "Ativo"
	}
	
	return professional, nil
}

func (r *professionalRepository) GetAll() ([]models.Professional, error) {
	if r.db == nil {
		return []models.Professional{}, nil
	}
	
	query := `SELECT id, name, role, status, created_at, updated_at 
	          FROM professionals ORDER BY name`
	
	rows, err := r.db.Query(query)
	if err != nil {
		return []models.Professional{}, err
	}
	defer rows.Close()
	
	professionals := []models.Professional{}
	for rows.Next() {
		var p models.Professional
		var role, status sql.NullString
		err := rows.Scan(
			&p.ID, &p.Name, &role, &status, &p.CreatedAt, &p.UpdatedAt,
		)
		if err != nil {
			return []models.Professional{}, err
		}
		if role.Valid {
			p.Role = role.String
		} else {
			p.Role = ""
		}
		if status.Valid {
			p.Status = status.String
		} else {
			p.Status = "Ativo"
		}
		professionals = append(professionals, p)
	}
	
	return professionals, nil
}

func (r *professionalRepository) Update(id int64, req models.UpdateProfessionalRequest) (*models.Professional, error) {
	if r.db == nil {
		return nil, sql.ErrNoRows
	}
	
	professional, err := r.GetByID(id)
	if err != nil {
		return nil, err
	}
	
	if req.Name != nil {
		professional.Name = *req.Name
	}
	if req.Role != nil {
		professional.Role = *req.Role
	}
	if req.Status != nil {
		professional.Status = *req.Status
	}
	
	professional.UpdatedAt = time.Now()
	
	query := `UPDATE professionals SET name = $1, role = $2, status = $3, updated_at = $4 
	          WHERE id = $5`
	
	_, err = r.db.Exec(query, professional.Name, professional.Role, professional.Status, professional.UpdatedAt, id)
	if err != nil {
		return nil, err
	}
	
	return professional, nil
}

func (r *professionalRepository) Delete(id int64) error {
	if r.db == nil {
		return nil
	}
	
	query := `DELETE FROM professionals WHERE id = $1`
	_, err := r.db.Exec(query, id)
	return err
}
