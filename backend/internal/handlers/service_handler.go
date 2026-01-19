package handlers

import (
	"encoding/json"
	"glowmanager/internal/models"
	"glowmanager/internal/repositories"
	"net/http"
	"strconv"

	"github.com/gorilla/mux"
)

type ServiceHandler struct {
	repo repositories.ServiceRepository
}

func NewServiceHandler(repo repositories.ServiceRepository) *ServiceHandler {
	return &ServiceHandler{repo: repo}
}

func (h *ServiceHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req models.CreateServiceRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondWithError(w, http.StatusBadRequest, "Erro ao decodificar requisição")
		return
	}

	if req.Name == "" || req.Price <= 0 {
		respondWithError(w, http.StatusBadRequest, "Nome e preço são obrigatórios")
		return
	}

	service, err := h.repo.Create(req)
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao criar serviço")
		return
	}

	respondWithJSON(w, http.StatusCreated, service)
}

func (h *ServiceHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	service, err := h.repo.GetByID(id)
	if err != nil {
		respondWithError(w, http.StatusNotFound, "Serviço não encontrado")
		return
	}

	respondWithJSON(w, http.StatusOK, service)
}

func (h *ServiceHandler) GetAll(w http.ResponseWriter, r *http.Request) {
	services, err := h.repo.GetAll()
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao buscar serviços")
		return
	}

	respondWithJSON(w, http.StatusOK, services)
}

func (h *ServiceHandler) Update(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	var req models.UpdateServiceRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondWithError(w, http.StatusBadRequest, "Erro ao decodificar requisição")
		return
	}

	service, err := h.repo.Update(id, req)
	if err != nil {
		respondWithError(w, http.StatusNotFound, "Serviço não encontrado")
		return
	}

	respondWithJSON(w, http.StatusOK, service)
}

func (h *ServiceHandler) Delete(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	if err := h.repo.Delete(id); err != nil {
		respondWithError(w, http.StatusNotFound, "Serviço não encontrado")
		return
	}

	respondWithJSON(w, http.StatusNoContent, nil)
}
