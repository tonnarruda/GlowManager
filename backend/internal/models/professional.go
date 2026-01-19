package models

import "time"

// Professional representa um profissional do sistema
type Professional struct {
	ID        int64     `json:"id" db:"id"`
	Name      string   `json:"name" db:"name"`
	Role      string   `json:"role" db:"role"`
	Status    string   `json:"status" db:"status"`
	Clients   int      `json:"clients" db:"-"`
	CreatedAt time.Time `json:"createdAt" db:"created_at"`
	UpdatedAt time.Time `json:"updatedAt" db:"updated_at"`
}

// CreateProfessionalRequest representa a requisição para criar um profissional
type CreateProfessionalRequest struct {
	Name   string `json:"name" validate:"required,min=2,max=100"`
	Role   string `json:"role" validate:"required,min=2,max=100"`
	Status string `json:"status" validate:"required,oneof=Ativo Férias Inativo"`
}

// UpdateProfessionalRequest representa a requisição para atualizar um profissional
type UpdateProfessionalRequest struct {
	Name   *string `json:"name,omitempty" validate:"omitempty,min=2,max=100"`
	Role   *string `json:"role,omitempty" validate:"omitempty,min=2,max=100"`
	Status *string `json:"status,omitempty" validate:"omitempty,oneof=Ativo Férias Inativo"`
}
