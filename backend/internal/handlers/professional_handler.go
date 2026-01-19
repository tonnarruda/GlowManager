package handlers

import (
	"encoding/json"
	"glowmanager/internal/models"
	"glowmanager/internal/repositories"
	"net/http"
	"strconv"

	"github.com/gorilla/mux"
)

type ProfessionalHandler struct {
	repo repositories.ProfessionalRepository
}

func NewProfessionalHandler(repo repositories.ProfessionalRepository) *ProfessionalHandler {
	return &ProfessionalHandler{repo: repo}
}

func (h *ProfessionalHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req models.CreateProfessionalRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondWithError(w, http.StatusBadRequest, "Erro ao decodificar requisição")
		return
	}

	if req.Name == "" || req.Role == "" {
		respondWithError(w, http.StatusBadRequest, "Nome e especialidade são obrigatórios")
		return
	}

	professional, err := h.repo.Create(req)
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao criar profissional")
		return
	}

	respondWithJSON(w, http.StatusCreated, professional)
}

func (h *ProfessionalHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	professional, err := h.repo.GetByID(id)
	if err != nil {
		respondWithError(w, http.StatusNotFound, "Profissional não encontrado")
		return
	}

	respondWithJSON(w, http.StatusOK, professional)
}

func (h *ProfessionalHandler) GetAll(w http.ResponseWriter, r *http.Request) {
	professionals, err := h.repo.GetAll()
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao buscar profissionais")
		return
	}

	respondWithJSON(w, http.StatusOK, professionals)
}

func (h *ProfessionalHandler) Update(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	var req models.UpdateProfessionalRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondWithError(w, http.StatusBadRequest, "Erro ao decodificar requisição")
		return
	}

	professional, err := h.repo.Update(id, req)
	if err != nil {
		respondWithError(w, http.StatusNotFound, "Profissional não encontrado")
		return
	}

	respondWithJSON(w, http.StatusOK, professional)
}

func (h *ProfessionalHandler) Delete(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	if err := h.repo.Delete(id); err != nil {
		respondWithError(w, http.StatusNotFound, "Profissional não encontrado")
		return
	}

	respondWithJSON(w, http.StatusNoContent, nil)
}
