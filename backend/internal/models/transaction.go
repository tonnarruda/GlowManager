package models

import "time"

// Transaction representa uma transação financeira
type Transaction struct {
	ID            int64     `json:"id" db:"id"`
	Type          string    `json:"type" db:"type"`
	Description   string    `json:"description" db:"description"`
	AppointmentID *int64    `json:"appointmentId,omitempty" db:"appointment_id"`
	Amount        float64   `json:"amount" db:"amount"`
	PaymentMethod string    `json:"paymentMethod" db:"payment_method"`
	Status        string    `json:"status" db:"status"`
	Date          time.Time `json:"date" db:"date"`
	CreatedAt     time.Time `json:"createdAt" db:"created_at"`
	UpdatedAt     time.Time `json:"updatedAt" db:"updated_at"`
}

// CreateTransactionRequest representa a requisição para criar uma transação
type CreateTransactionRequest struct {
	Type          string   `json:"type" validate:"required,oneof=receita despesa"`
	Description   string   `json:"description" validate:"required,min=2,max=200"`
	AppointmentID *int64   `json:"appointmentId,omitempty"`
	Amount        float64  `json:"amount" validate:"required"`
	PaymentMethod string   `json:"paymentMethod" validate:"required,oneof=Dinheiro Cartão PIX Transferência"`
	Status        string   `json:"status" validate:"required,oneof=pago pendente cancelado"`
	Date          string   `json:"date" validate:"required"`
}

// UpdateTransactionRequest representa a requisição para atualizar uma transação
type UpdateTransactionRequest struct {
	Type          *string  `json:"type,omitempty" validate:"omitempty,oneof=receita despesa"`
	Description   *string  `json:"description,omitempty" validate:"omitempty,min=2,max=200"`
	AppointmentID *int64   `json:"appointmentId,omitempty"`
	Amount        *float64 `json:"amount,omitempty" validate:"omitempty"`
	PaymentMethod *string  `json:"paymentMethod,omitempty" validate:"omitempty,oneof=Dinheiro Cartão PIX Transferência"`
	Status        *string  `json:"status,omitempty" validate:"omitempty,oneof=pago pendente cancelado"`
	Date          *string  `json:"date,omitempty"`
}
