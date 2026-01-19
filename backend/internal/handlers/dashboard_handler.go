package handlers

import (
	"glowmanager/internal/repositories"
	"net/http"
	"time"
)

type DashboardHandler struct {
	repo repositories.DashboardRepository
}

func NewDashboardHandler(repo repositories.DashboardRepository) *DashboardHandler {
	return &DashboardHandler{repo: repo}
}

func (h *DashboardHandler) GetStats(w http.ResponseWriter, r *http.Request) {
	period := r.URL.Query().Get("period")
	if period == "" {
		period = "month"
	}

	now := time.Now()
	var startDate, endDate time.Time

	switch period {
	case "month":
		startDate = time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, now.Location())
		endDate = startDate.AddDate(0, 1, 0).Add(-time.Second)
	case "quarter":
		quarter := (now.Month() - 1) / 3
		startDate = time.Date(now.Year(), quarter*3+1, 1, 0, 0, 0, 0, now.Location())
		endDate = startDate.AddDate(0, 3, 0).Add(-time.Second)
	case "year":
		startDate = time.Date(now.Year(), 1, 1, 0, 0, 0, 0, now.Location())
		endDate = time.Date(now.Year(), 12, 31, 23, 59, 59, 0, now.Location())
	default:
		startDate = time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, now.Location())
		endDate = startDate.AddDate(0, 1, 0).Add(-time.Second)
	}

	stats, err := h.repo.GetStats(startDate, endDate)
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, "Erro ao buscar estatísticas: "+err.Error())
		return
	}

	respondWithJSON(w, http.StatusOK, stats)
}
