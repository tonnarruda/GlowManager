package handlers

import (
	"encoding/json"
	"glowmanager/internal/models"
	"glowmanager/internal/repositories"
	"net/http"
	"strconv"

	"github.com/gorilla/mux"
)

type ClientHandler struct {
	repo repositories.ClientRepository
}

func NewClientHandler(repo repositories.ClientRepository) *ClientHandler {
	return &ClientHandler{repo: repo}
}

func (h *ClientHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req models.CreateClientRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondWithError(w, http.StatusBadRequest, "Erro ao decodificar requisição")
		return
	}

	if req.Name == "" || req.Phone == "" {
		respondWithError(w, http.StatusBadRequest, "Nome e telefone são obrigatórios")
		return
	}

	client, err := h.repo.Create(req)
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao criar cliente")
		return
	}

	respondWithJSON(w, http.StatusCreated, client)
}

func (h *ClientHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	client, err := h.repo.GetByID(id)
	if err != nil {
		respondWithError(w, http.StatusNotFound, "Cliente não encontrado")
		return
	}

	respondWithJSON(w, http.StatusOK, client)
}

func (h *ClientHandler) GetAll(w http.ResponseWriter, r *http.Request) {
	clients, err := h.repo.GetAll()
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao buscar clientes")
		return
	}

	if clients == nil {
		clients = []models.Client{}
	}

	respondWithJSON(w, http.StatusOK, clients)
}

func (h *ClientHandler) Update(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	var req models.UpdateClientRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondWithError(w, http.StatusBadRequest, "Erro ao decodificar requisição")
		return
	}

	client, err := h.repo.Update(id, req)
	if err != nil {
		respondWithError(w, http.StatusNotFound, "Cliente não encontrado")
		return
	}

	respondWithJSON(w, http.StatusOK, client)
}

func (h *ClientHandler) Delete(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseInt(vars["id"], 10, 64)
	if err != nil {
		respondWithError(w, http.StatusBadRequest, "ID inválido")
		return
	}

	if err := h.repo.Delete(id); err != nil {
		respondWithError(w, http.StatusNotFound, "Cliente não encontrado")
		return
	}

	respondWithJSON(w, http.StatusNoContent, nil)
}

func (h *ClientHandler) GetInactive(w http.ResponseWriter, r *http.Request) {
	daysStr := r.URL.Query().Get("days")
	if daysStr == "" {
		respondWithError(w, http.StatusBadRequest, "Parâmetro 'days' é obrigatório")
		return
	}
	
	days, err := strconv.Atoi(daysStr)
	if err != nil || days < 0 {
		respondWithError(w, http.StatusBadRequest, "Parâmetro 'days' deve ser um número positivo")
		return
	}
	
	clients, err := h.repo.GetInactive(days)
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao buscar clientes inativos")
		return
	}
	
	if clients == nil {
		clients = []models.Client{}
	}
	
	respondWithJSON(w, http.StatusOK, clients)
}

func (h *ClientHandler) SyncLastVisit(w http.ResponseWriter, r *http.Request) {
	err := h.repo.SyncLastVisitFromAppointments()
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao sincronizar última visita: "+err.Error())
		return
	}
	
	respondWithJSON(w, http.StatusOK, map[string]string{"message": "Última visita sincronizada com sucesso"})
}

func respondWithJSON(w http.ResponseWriter, code int, payload interface{}) {
	response, _ := json.Marshal(payload)
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.WriteHeader(code)
	w.Write(response)
}

func respondWithError(w http.ResponseWriter, code int, message string) {
	respondWithJSON(w, code, map[string]string{"error": message})
}
