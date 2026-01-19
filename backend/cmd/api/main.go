package main

import (
	"database/sql"
	"glowmanager/internal/database"
	"glowmanager/internal/handlers"
	"glowmanager/internal/repositories"
	"log"
	"net/http"
	"os"

	"github.com/gorilla/mux"
)

func main() {
	var db *sql.DB
	var err error

	dbHost := os.Getenv("DB_HOST")
	if dbHost == "" {
		dbHost = "localhost"
	}

	dbPort := 5432
	if port := os.Getenv("DB_PORT"); port != "" {
		dbPort = 5432
	}

	dbUser := os.Getenv("DB_USER")
	if dbUser == "" {
		dbUser = "postgres"
	}

	dbPassword := os.Getenv("DB_PASSWORD")
	if dbPassword == "" {
		dbPassword = "postgres"
	}

	dbName := os.Getenv("DB_NAME")
	if dbName == "" {
		dbName = "glowmanager"
	}

	cfg := database.Config{
		Host:     dbHost,
		Port:     dbPort,
		User:     dbUser,
		Password: dbPassword,
		DBName:   dbName,
		SSLMode:  "disable",
	}

	db, err = database.Connect(cfg)
	if err != nil {
		log.Printf("Aviso: não foi possível conectar ao banco de dados: %v. Continuando sem banco.", err)
		db = nil
	}

	clientRepo := repositories.NewClientRepository(db)
	professionalRepo := repositories.NewProfessionalRepository(db)
	serviceRepo := repositories.NewServiceRepository(db)
	appointmentRepo := repositories.NewAppointmentRepository(db)
	transactionRepo := repositories.NewTransactionRepository(db)
	dashboardRepo := repositories.NewDashboardRepository(db)

	clientHandler := handlers.NewClientHandler(clientRepo)
	professionalHandler := handlers.NewProfessionalHandler(professionalRepo)
	serviceHandler := handlers.NewServiceHandler(serviceRepo)
	appointmentHandler := handlers.NewAppointmentHandler(appointmentRepo, serviceRepo, clientRepo)
	transactionHandler := handlers.NewTransactionHandler(transactionRepo)
	dashboardHandler := handlers.NewDashboardHandler(dashboardRepo)

	router := mux.NewRouter()

	// Clientes
	router.HandleFunc("/api/clients", clientHandler.Create).Methods("POST", "OPTIONS")
	router.HandleFunc("/api/clients", clientHandler.GetAll).Methods("GET", "OPTIONS")
	router.HandleFunc("/api/clients/inactive", clientHandler.GetInactive).Methods("GET", "OPTIONS")
	router.HandleFunc("/api/clients/sync-last-visit", clientHandler.SyncLastVisit).Methods("POST", "OPTIONS")
	router.HandleFunc("/api/clients/{id}", clientHandler.GetByID).Methods("GET", "OPTIONS")
	router.HandleFunc("/api/clients/{id}", clientHandler.Update).Methods("PUT", "OPTIONS")
	router.HandleFunc("/api/clients/{id}", clientHandler.Delete).Methods("DELETE", "OPTIONS")

	// Profissionais
	router.HandleFunc("/api/professionals", professionalHandler.Create).Methods("POST", "OPTIONS")
	router.HandleFunc("/api/professionals", professionalHandler.GetAll).Methods("GET", "OPTIONS")
	router.HandleFunc("/api/professionals/{id}", professionalHandler.GetByID).Methods("GET", "OPTIONS")
	router.HandleFunc("/api/professionals/{id}", professionalHandler.Update).Methods("PUT", "OPTIONS")
	router.HandleFunc("/api/professionals/{id}", professionalHandler.Delete).Methods("DELETE", "OPTIONS")

	// Serviços
	router.HandleFunc("/api/services", serviceHandler.Create).Methods("POST", "OPTIONS")
	router.HandleFunc("/api/services", serviceHandler.GetAll).Methods("GET", "OPTIONS")
	router.HandleFunc("/api/services/{id}", serviceHandler.GetByID).Methods("GET", "OPTIONS")
	router.HandleFunc("/api/services/{id}", serviceHandler.Update).Methods("PUT", "OPTIONS")
	router.HandleFunc("/api/services/{id}", serviceHandler.Delete).Methods("DELETE", "OPTIONS")

	// Agendamentos - Rotas específicas primeiro
	router.HandleFunc("/api/appointments/check-noshow", appointmentHandler.CheckNoShow).Methods("GET", "OPTIONS")
	router.HandleFunc("/api/appointments/remove-noshow", appointmentHandler.RemoveNoShow).Methods("POST", "OPTIONS")
	// Rotas genéricas depois
	router.HandleFunc("/api/appointments", appointmentHandler.Create).Methods("POST", "OPTIONS")
	router.HandleFunc("/api/appointments", appointmentHandler.GetAll).Methods("GET", "OPTIONS")
	router.HandleFunc("/api/appointments/{id}", appointmentHandler.GetByID).Methods("GET", "OPTIONS")
	router.HandleFunc("/api/appointments/{id}", appointmentHandler.Update).Methods("PUT", "OPTIONS")
	router.HandleFunc("/api/appointments/{id}", appointmentHandler.Delete).Methods("DELETE", "OPTIONS")

	// Transações
	router.HandleFunc("/api/transactions", transactionHandler.Create).Methods("POST", "OPTIONS")
	router.HandleFunc("/api/transactions", transactionHandler.GetAll).Methods("GET", "OPTIONS")
	router.HandleFunc("/api/transactions/{id}", transactionHandler.GetByID).Methods("GET", "OPTIONS")
	router.HandleFunc("/api/transactions/{id}", transactionHandler.Update).Methods("PUT", "OPTIONS")
	router.HandleFunc("/api/transactions/{id}", transactionHandler.Delete).Methods("DELETE", "OPTIONS")

	// Dashboard
	router.HandleFunc("/api/dashboard/stats", dashboardHandler.GetStats).Methods("GET", "OPTIONS")

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Servidor iniciado na porta %s", port)
	log.Fatal(http.ListenAndServe(":"+port, corsMiddleware(router)))
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}
