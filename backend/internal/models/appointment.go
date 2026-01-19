package models

import "time"

// Appointment representa um agendamento
type Appointment struct {
	ID           int64     `json:"id" db:"id"`
	ClientID     int64     `json:"clientId" db:"client_id"`
	ClientName   string    `json:"clientName" db:"-"`
	ProfessionalID *int64  `json:"professionalId,omitempty" db:"professional_id"`
	ProfessionalName *string `json:"professionalName,omitempty" db:"-"`
	ServiceID    int64     `json:"serviceId" db:"service_id"`
	ServiceName  string    `json:"serviceName" db:"-"`
	Date         time.Time `json:"date" db:"date"`
	Hour         int       `json:"hour" db:"hour"`
	Minutes      int       `json:"minutes" db:"minutes"`
	Duration     int       `json:"duration" db:"duration"`
	Notes        *string   `json:"notes,omitempty" db:"notes"`
	Price        float64   `json:"price" db:"price"`
	Status       string    `json:"status" db:"status"`
	CreatedAt    time.Time `json:"createdAt" db:"created_at"`
	UpdatedAt    time.Time `json:"updatedAt" db:"updated_at"`
}

// CreateAppointmentRequest representa a requisição para criar um agendamento
type CreateAppointmentRequest struct {
	ClientID      int64    `json:"clientId" validate:"required"`
	ProfessionalID *int64  `json:"professionalId,omitempty"`
	ServiceID     int64    `json:"serviceId" validate:"required"`
	Date          string   `json:"date" validate:"required"`
	Hour          int      `json:"hour" validate:"required,min=0,max=23"`
	Minutes       int      `json:"minutes" validate:"required,min=0,max=59"`
	Duration      int      `json:"duration" validate:"required,min=1"`
	Notes         *string  `json:"notes,omitempty"`
	Price         *float64 `json:"price,omitempty"` // Preço customizado (usado para pacotes)
}

// UpdateAppointmentRequest representa a requisição para atualizar um agendamento
type UpdateAppointmentRequest struct {
	ClientID      *int64  `json:"clientId,omitempty"`
	ProfessionalID *int64 `json:"professionalId,omitempty"`
	ServiceID     *int64  `json:"serviceId,omitempty"`
	Date          *string `json:"date,omitempty"`
	Hour          *int    `json:"hour,omitempty" validate:"omitempty,min=0,max=23"`
	Minutes       *int    `json:"minutes,omitempty" validate:"omitempty,min=0,max=59"`
	Duration      *int    `json:"duration,omitempty" validate:"omitempty,min=1"`
	Notes         *string `json:"notes,omitempty"`
	Status        *string `json:"status,omitempty" validate:"omitempty,oneof=Agendado Confirmado Concluído Cancelado NoShow"`
}
