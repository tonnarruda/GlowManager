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

type AppointmentHandler struct {
	appointmentRepo repositories.AppointmentRepository
	serviceRepo     repositories.ServiceRepository
	clientRepo      repositories.ClientRepository
}

func NewAppointmentHandler(appointmentRepo repositories.AppointmentRepository, serviceRepo repositories.ServiceRepository, clientRepo repositories.ClientRepository) *AppointmentHandler {
	return &AppointmentHandler{
		appointmentRepo: appointmentRepo,
		serviceRepo:     serviceRepo,
		clientRepo:      clientRepo,
	}
}

func (h *AppointmentHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req models.CreateAppointmentRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondWithError(w, http.StatusBadRequest, "Erro ao decodificar requisição")
		return
	}

	var price float64
	if req.Price != nil {
		// Se um preço customizado foi fornecido (ex: pacote), usar ele
		price = *req.Price
	} else {
		// Caso contrário, buscar o preço do serviço
		service, err := h.serviceRepo.GetByID(req.ServiceID)
		if err != nil {
			respondWithError(w, http.StatusNotFound, "Serviço não encontrado")
			return
		}
		price = service.Price
	}

	appointment, err := h.appointmentRepo.Create(req, price)
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao criar agendamento")
		return
	}

	// Atualizar last_visit do cliente com a data do agendamento
	loc, err := time.LoadLocation("America/Sao_Paulo")
	if err != nil {
		loc = time.UTC
	}
	visitDate, err := time.ParseInLocation("2006-01-02", req.Date, loc)
	if err == nil {
		visitDate = time.Date(visitDate.Year(), visitDate.Month(), visitDate.Day(), 0, 0, 0, 0, loc)
		// Usar a data do agendamento como data de visita
		h.clientRepo.UpdateLastVisit(req.ClientID, visitDate)
	}

	respondWithJSON(w, http.StatusCreated, appointment)
}

func (h *AppointmentHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	appointment, err := h.appointmentRepo.GetByID(id)
	if err != nil {
		respondWithError(w, http.StatusNotFound, "Agendamento não encontrado")
		return
	}

	respondWithJSON(w, http.StatusOK, appointment)
}

func (h *AppointmentHandler) GetAll(w http.ResponseWriter, r *http.Request) {
	startDateStr := r.URL.Query().Get("startDate")
	endDateStr := r.URL.Query().Get("endDate")

	var appointments []models.Appointment
	var err error

	if startDateStr != "" && endDateStr != "" {
		startDate, err1 := time.Parse("2006-01-02", startDateStr)
		endDate, err2 := time.Parse("2006-01-02", endDateStr)
		if err1 != nil || err2 != nil {
			respondWithError(w, http.StatusBadRequest, "Formato de data inválido. Use YYYY-MM-DD")
			return
		}
		appointments, err = h.appointmentRepo.GetByDateRange(startDate, endDate)
	} else {
		appointments, err = h.appointmentRepo.GetAll()
	}

	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao buscar agendamentos")
		return
	}

	respondWithJSON(w, http.StatusOK, appointments)
}

func (h *AppointmentHandler) Update(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	var req models.UpdateAppointmentRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondWithError(w, http.StatusBadRequest, "Erro ao decodificar requisição")
		return
	}

	appointment, err := h.appointmentRepo.Update(id, req)
	if err != nil {
		respondWithError(w, http.StatusNotFound, "Agendamento não encontrado")
		return
	}

	// Se o status foi atualizado para "Concluído", atualizar last_visit do cliente
	if req.Status != nil && *req.Status == "Concluído" {
		// Usar a data do agendamento como data de visita
		h.clientRepo.UpdateLastVisit(appointment.ClientID, appointment.Date)
	}

	respondWithJSON(w, http.StatusOK, appointment)
}

func (h *AppointmentHandler) Delete(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	if err := h.appointmentRepo.Delete(id); err != nil {
		respondWithError(w, http.StatusNotFound, "Agendamento não encontrado")
		return
	}

	respondWithJSON(w, http.StatusNoContent, nil)
}

func (h *AppointmentHandler) CheckNoShow(w http.ResponseWriter, r *http.Request) {
	clientIDStr := r.URL.Query().Get("clientId")
	if clientIDStr == "" {
		respondWithError(w, http.StatusBadRequest, "Parâmetro 'clientId' é obrigatório")
		return
	}
	
	clientID, err := strconv.ParseInt(clientIDStr, 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID do cliente inválido")
		return
	}
	
	hasNoShow, err := h.appointmentRepo.HasNoShow(clientID)
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao verificar NoShow")
		return
	}
	
	respondWithJSON(w, http.StatusOK, map[string]bool{"hasNoShow": hasNoShow})
}

func (h *AppointmentHandler) RemoveNoShow(w http.ResponseWriter, r *http.Request) {
	var req struct {
		ClientID int64 `json:"clientId"`
	}
	
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondWithError(w, http.StatusBadRequest, "Erro ao decodificar requisição")
		return
	}
	
	if req.ClientID == 0 {
		respondWithError(w, http.StatusBadRequest, "Parâmetro 'clientId' é obrigatório")
		return
	}
	
	err := h.appointmentRepo.RemoveNoShow(req.ClientID)
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao remover NoShow")
		return
	}
	
	respondWithJSON(w, http.StatusOK, map[string]string{"message": "NoShow removido com sucesso"})
}
