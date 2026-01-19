package repositories

import (
	"glowmanager/internal/models"
	"testing"
	"time"
)

func TestClientRepository_Create(t *testing.T) {
	repo := NewClientRepository(nil)
	
	req := models.CreateClientRequest{
		Name:  "Maria Silva",
		Phone: "(11) 99999-9999",
		Email: stringPtr("maria@exemplo.com"),
	}
	
	client, err := repo.Create(req)
	if err != nil {
		t.Fatalf("Erro ao criar cliente: %v", err)
	}
	
	if client.Name != req.Name {
		t.Errorf("Nome esperado %s, obtido %s", req.Name, client.Name)
	}
	
	if client.Phone != req.Phone {
		t.Errorf("Telefone esperado %s, obtido %s", req.Phone, client.Phone)
	}
	
	if client.ID == 0 {
		t.Error("ID do cliente não foi gerado")
	}
}

func TestClientRepository_GetByID(t *testing.T) {
	repo := NewClientRepository(nil)
	
	req := models.CreateClientRequest{
		Name:  "João Santos",
		Phone: "(11) 88888-8888",
	}
	
	created, _ := repo.Create(req)
	
	client, err := repo.GetByID(created.ID)
	if err != nil {
		t.Fatalf("Erro ao buscar cliente: %v", err)
	}
	
	if client.ID != created.ID {
		t.Errorf("ID esperado %d, obtido %d", created.ID, client.ID)
	}
	
	if client.Name != req.Name {
		t.Errorf("Nome esperado %s, obtido %s", req.Name, client.Name)
	}
}

func TestClientRepository_GetAll(t *testing.T) {
	repo := NewClientRepository(nil)
	
	req1 := models.CreateClientRequest{Name: "Cliente 1", Phone: "(11) 11111-1111"}
	req2 := models.CreateClientRequest{Name: "Cliente 2", Phone: "(11) 22222-2222"}
	
	repo.Create(req1)
	repo.Create(req2)
	
	clients, err := repo.GetAll()
	if err != nil {
		t.Fatalf("Erro ao buscar clientes: %v", err)
	}
	
	if len(clients) < 2 {
		t.Errorf("Esperado pelo menos 2 clientes, obtido %d", len(clients))
	}
}

func TestClientRepository_Update(t *testing.T) {
	repo := NewClientRepository(nil)
	
	req := models.CreateClientRequest{
		Name:  "Ana Costa",
		Phone: "(11) 77777-7777",
	}
	
	created, _ := repo.Create(req)
	
	newName := "Ana Costa Silva"
	updateReq := models.UpdateClientRequest{
		Name: &newName,
	}
	
	updated, err := repo.Update(created.ID, updateReq)
	if err != nil {
		t.Fatalf("Erro ao atualizar cliente: %v", err)
	}
	
	if updated.Name != newName {
		t.Errorf("Nome esperado %s, obtido %s", newName, updated.Name)
	}
}

func TestClientRepository_Delete(t *testing.T) {
	repo := NewClientRepository(nil)
	
	req := models.CreateClientRequest{
		Name:  "Pedro Oliveira",
		Phone: "(11) 66666-6666",
	}
	
	created, _ := repo.Create(req)
	
	err := repo.Delete(created.ID)
	if err != nil {
		t.Fatalf("Erro ao deletar cliente: %v", err)
	}
	
	_, err = repo.GetByID(created.ID)
	if err == nil {
		t.Error("Cliente deveria ter sido deletado")
	}
}

func TestClientRepository_UpdateLastVisit(t *testing.T) {
	repo := NewClientRepository(nil)
	
	req := models.CreateClientRequest{
		Name:  "Carla Mendes",
		Phone: "(11) 55555-5555",
	}
	
	created, _ := repo.Create(req)
	
	now := time.Now()
	err := repo.UpdateLastVisit(created.ID, now)
	if err != nil {
		t.Fatalf("Erro ao atualizar última visita: %v", err)
	}
	
	client, _ := repo.GetByID(created.ID)
	if client.LastVisit == nil {
		t.Error("LastVisit não foi atualizado")
	}
}

func stringPtr(s string) *string {
	return &s
}
