package handlers

import (
	"encoding/json"
	"glowmanager/internal/models"
	"glowmanager/internal/repositories"
	"net/http"
	"strconv"
	"time"

	"github.com/gorilla/mux"
)

type TransactionHandler struct {
	repo repositories.TransactionRepository
}

func NewTransactionHandler(repo repositories.TransactionRepository) *TransactionHandler {
	return &TransactionHandler{repo: repo}
}

func (h *TransactionHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req models.CreateTransactionRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondWithError(w, http.StatusBadRequest, "Erro ao decodificar requisição")
		return
	}

	// Validação manual dos campos obrigatórios
	if req.Type == "" {
		respondWithError(w, http.StatusBadRequest, "Tipo é obrigatório")
		return
	}
	if req.Type != "receita" && req.Type != "despesa" {
		respondWithError(w, http.StatusBadRequest, "Tipo deve ser 'receita' ou 'despesa'")
		return
	}
	if req.Description == "" {
		respondWithError(w, http.StatusBadRequest, "Descrição é obrigatória")
		return
	}
	if req.Amount <= 0 {
		respondWithError(w, http.StatusBadRequest, "Valor deve ser maior que zero")
		return
	}
	if req.PaymentMethod == "" {
		respondWithError(w, http.StatusBadRequest, "Forma de pagamento é obrigatória")
		return
	}
	validPaymentMethods := map[string]bool{
		"Dinheiro":       true,
		"Cartão":         true,
		"PIX":            true,
		"Transferência":  true,
	}
	if !validPaymentMethods[req.PaymentMethod] {
		respondWithError(w, http.StatusBadRequest, "Forma de pagamento inválida. Use: Dinheiro, Cartão, PIX ou Transferência")
		return
	}
	if req.Status == "" {
		respondWithError(w, http.StatusBadRequest, "Status é obrigatório")
		return
	}
	if req.Status != "pago" && req.Status != "pendente" && req.Status != "cancelado" {
		respondWithError(w, http.StatusBadRequest, "Status deve ser 'pago', 'pendente' ou 'cancelado'")
		return
	}
	if req.Date == "" {
		respondWithError(w, http.StatusBadRequest, "Data é obrigatória")
		return
	}

	transaction, err := h.repo.Create(req)
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao criar transação: "+err.Error())
		return
	}

	respondWithJSON(w, http.StatusCreated, transaction)
}

func (h *TransactionHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	transaction, err := h.repo.GetByID(id)
	if err != nil {
		respondWithError(w, http.StatusNotFound, "Transação não encontrada")
		return
	}

	respondWithJSON(w, http.StatusOK, transaction)
}

func (h *TransactionHandler) GetAll(w http.ResponseWriter, r *http.Request) {
	startDateStr := r.URL.Query().Get("startDate")
	endDateStr := r.URL.Query().Get("endDate")

	var transactions []models.Transaction
	var err error

	if startDateStr != "" && endDateStr != "" {
		startDate, err1 := time.Parse("2006-01-02", startDateStr)
		endDate, err2 := time.Parse("2006-01-02", endDateStr)
		if err1 != nil || err2 != nil {
			respondWithError(w, http.StatusBadRequest, "Formato de data inválido. Use YYYY-MM-DD")
			return
		}
		transactions, err = h.repo.GetByDateRange(startDate, endDate)
	} else {
		transactions, err = h.repo.GetAll()
	}

	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao buscar transações")
		return
	}

	respondWithJSON(w, http.StatusOK, transactions)
}

func (h *TransactionHandler) Update(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	var req models.UpdateTransactionRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondWithError(w, http.StatusBadRequest, "Erro ao decodificar requisição")
		return
	}

	transaction, err := h.repo.Update(id, req)
	if err != nil {
		respondWithError(w, http.StatusNotFound, "Transação não encontrada")
		return
	}

	respondWithJSON(w, http.StatusOK, transaction)
}

func (h *TransactionHandler) Delete(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	if err := h.repo.Delete(id); err != nil {
		respondWithError(w, http.StatusNotFound, "Transação não encontrada")
		return
	}

	respondWithJSON(w, http.StatusNoContent, nil)
}
