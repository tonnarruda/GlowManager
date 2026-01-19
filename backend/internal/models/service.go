package models

import "time"

// Service representa um serviço oferecido
type Service struct {
	ID       int64     `json:"id" db:"id"`
	Name     string    `json:"name" db:"name"`
	Price    float64   `json:"price" db:"price"`
	Duration int       `json:"duration" db:"duration"`
	Category string    `json:"category" db:"category"`
	Status   string    `json:"status" db:"status"`
	CreatedAt time.Time `json:"createdAt" db:"created_at"`
	UpdatedAt time.Time `json:"updatedAt" db:"updated_at"`
}

// CreateServiceRequest representa a requisição para criar um serviço
type CreateServiceRequest struct {
	Name     string  `json:"name" validate:"required,min=2,max=100"`
	Price    float64 `json:"price" validate:"required,min=0"`
	Duration int     `json:"duration" validate:"required,min=1"`
	Category string  `json:"category" validate:"required,min=2,max=50"`
	Status   string  `json:"status" validate:"required,oneof=Ativo Inativo"`
}

// UpdateServiceRequest representa a requisição para atualizar um serviço
type UpdateServiceRequest struct {
	Name     *string  `json:"name,omitempty" validate:"omitempty,min=2,max=100"`
	Price    *float64 `json:"price,omitempty" validate:"omitempty,min=0"`
	Duration *int     `json:"duration,omitempty" validate:"omitempty,min=1"`
	Category *string  `json:"category,omitempty" validate:"omitempty,min=2,max=50"`
	Status   *string  `json:"status,omitempty" validate:"omitempty,oneof=Ativo Inativo"`
}
