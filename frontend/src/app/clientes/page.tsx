'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Plus, Search, MoreVertical, Edit, Trash2, ChevronDown, Check } from 'lucide-react';
import Modal from '@/components/Modal/Modal';
import ClientForm, { ClientData } from '@/components/ClientForm/ClientForm';
import { clientService, Client } from '@/services/clientService';
import { appointmentService } from '@/services/appointmentService';

const ClientesPage = () => {
    const [activeTab, setActiveTab] = useState<'cadastro' | 'sumidos'>('cadastro');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [editingClient, setEditingClient] = useState<Client | null>(null);
    const [deletingClient, setDeletingClient] = useState<Client | null>(null);
    const [clientes, setClientes] = useState<Client[]>([]);
    const [inactiveClients, setInactiveClients] = useState<Client[]>([]);
    const [inactiveDays, setInactiveDays] = useState<number>(60);
    const [showInactiveFilter, setShowInactiveFilter] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadingInactive, setLoadingInactive] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [clientsWithNoShow, setClientsWithNoShow] = useState<Set<number>>(new Set());
    const filterRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        loadClientes();
    }, []);

    useEffect(() => {
        // Verificar quais clientes têm NoShow
        const checkNoShowClients = async () => {
            if (clientes.length === 0) return;
            
            const noShowSet = new Set<number>();
            const promises = clientes.map(async (client) => {
                try {
                    const result = await appointmentService.checkNoShow(client.id);
                    if (result.hasNoShow) {
                        noShowSet.add(client.id);
                    }
                } catch (error) {
                    console.error(`Erro ao verificar NoShow para cliente ${client.id}:`, error);
                }
            });
            
            await Promise.all(promises);
            setClientsWithNoShow(noShowSet);
        };
        
        if (clientes.length > 0) {
            checkNoShowClients();
        }
    }, [clientes]);

    useEffect(() => {
        if (activeTab === 'sumidos') {
            loadInactiveClients();
        }
    }, [activeTab, inactiveDays]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
                setShowInactiveFilter(false);
            }
        };

        if (showInactiveFilter) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showInactiveFilter]);

    const loadClientes = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await clientService.getAll();
            setClientes(Array.isArray(data) ? data : []);
        } catch (error: unknown) {
            console.error('Erro ao carregar clientes:', error);
            // Não mostrar erro se for erro de rede (failed to fetch)
            const errorMessage = error instanceof Error ? error.message : String(error);
            if (errorMessage.includes('Failed to fetch') || errorMessage.includes('NetworkError')) {
                console.warn('Erro de rede, inicializando com lista vazia');
                setClientes([]);
            } else {
                setError('Erro ao carregar clientes. Tente novamente.');
                setClientes([]);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleAddClient = async (data: ClientData) => {
        try {
            setError(null);
            setSuccess(null);
            await clientService.create({
                name: data.name,
                phone: data.phone,
                email: data.email || undefined,
            });
            setSuccess('Cliente criado com sucesso!');
            await loadClientes();
            setIsModalOpen(false);
            setEditingClient(null);
            setTimeout(() => setSuccess(null), 3000);
        } catch (error: unknown) {
            console.error('Erro ao criar cliente:', error);
            const errorMessage = error instanceof Error ? error.message : 'Erro ao criar cliente. Verifique os dados e tente novamente.';
            setError(errorMessage);
        }
    };

    const handleEditClient = (client: Client) => {
        setEditingClient(client);
        setIsModalOpen(true);
    };

    const handleUpdateClient = async (data: ClientData) => {
        if (!editingClient) return;
        
        try {
            setError(null);
            setSuccess(null);
            await clientService.update(editingClient.id, {
                name: data.name,
                phone: data.phone,
                email: data.email || undefined,
            });
            setSuccess('Cliente atualizado com sucesso!');
            await loadClientes();
            setIsModalOpen(false);
            setEditingClient(null);
            setTimeout(() => setSuccess(null), 3000);
        } catch (error: unknown) {
            console.error('Erro ao atualizar cliente:', error);
            const errorMessage = error instanceof Error ? error.message : 'Erro ao atualizar cliente. Verifique os dados e tente novamente.';
            setError(errorMessage);
        }
    };

    const handleDeleteClick = (client: Client) => {
        setDeletingClient(client);
        setIsDeleteModalOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!deletingClient) return;
        
        try {
            setError(null);
            setSuccess(null);
            await clientService.delete(deletingClient.id);
            setSuccess('Cliente excluído com sucesso!');
            await loadClientes();
            setIsDeleteModalOpen(false);
            setDeletingClient(null);
            setTimeout(() => setSuccess(null), 3000);
        } catch (error: unknown) {
            console.error('Erro ao excluir cliente:', error);
            const errorMessage = error instanceof Error ? error.message : 'Erro ao excluir cliente. Tente novamente.';
            setError(errorMessage);
            setIsDeleteModalOpen(false);
            setDeletingClient(null);
        }
    };

    const handleModalClose = () => {
        setIsModalOpen(false);
        setEditingClient(null);
    };

    const handleRemoveNoShow = async (clientId: number) => {
        if (!confirm('Tem certeza que deseja remover o histórico de No Show deste cliente?')) {
            return;
        }
        
        try {
            setError(null);
            setSuccess(null);
            await appointmentService.removeNoShow(clientId);
            setSuccess('Histórico de No Show removido com sucesso!');
            await loadClientes();
            setTimeout(() => setSuccess(null), 3000);
        } catch (error: unknown) {
            console.error('Erro ao remover NoShow:', error);
            const errorMessage = error instanceof Error ? error.message : 'Erro ao remover histórico de No Show. Tente novamente.';
            setError(errorMessage);
        }
    };

    const loadInactiveClients = async () => {
        try {
            setLoadingInactive(true);
            const clients = await clientService.getInactive(inactiveDays);
            setInactiveClients(Array.isArray(clients) ? clients : []);
        } catch (err) {
            const error = err as Error;
            console.error('Erro ao carregar clientes inativos:', error);
            // Não mostrar erro se for erro de rede (failed to fetch)
            if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
                console.warn('Erro de rede, inicializando com lista vazia');
            }
            setInactiveClients([]);
        } finally {
            setLoadingInactive(false);
        }
    };

    const formatDate = (dateStr: string | undefined) => {
        if (!dateStr) return 'Nunca';
        const date = new Date(dateStr);
        return new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(date);
    };

    const getDaysSinceLastVisit = (lastVisit: string | undefined): number => {
        if (!lastVisit) {
            return Infinity;
        }
        const visitDate = new Date(lastVisit);
        const now = new Date();
        const diffTime = now.getTime() - visitDate.getTime();
        return Math.floor(diffTime / (1000 * 60 * 60 * 24));
    };

    const inactiveFilterOptions = [
        { label: '15 dias ou mais', days: 15 },
        { label: '30 dias ou mais', days: 30 },
        { label: '2 meses ou mais', days: 60 },
        { label: '3 meses ou mais', days: 90 },
    ];

    return (
        <div>
            <header style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '3rem'
            }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Clientes</h1>
                    <p style={{ color: 'var(--text-muted)' }}>Gerencie seu cadastro de clientes.</p>
                </div>
                {error && (
                    <div style={{
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid #ef4444',
                        borderRadius: '8px',
                        color: '#ef4444',
                        fontSize: '0.875rem',
                        marginBottom: '1rem'
                    }}>
                        {error}
                    </div>
                )}
                {success && (
                    <div style={{
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        border: '1px solid #10b981',
                        borderRadius: '8px',
                        color: '#10b981',
                        fontSize: '0.875rem',
                        marginBottom: '1rem'
                    }}>
                        {success}
                    </div>
                )}
                {activeTab === 'cadastro' && (
                    <button
                        onClick={() => {
                            setEditingClient(null);
                            setIsModalOpen(true);
                        }}
                        className="glass"
                        style={{
                            padding: '0.75rem 1.5rem',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            cursor: 'pointer',
                            backgroundColor: 'var(--primary)',
                            color: 'white',
                            border: 'none',
                            fontWeight: '600',
                            transition: 'all 0.2s'
                        }}
                    >
                        <Plus size={20} />
                        Novo Cliente
                    </button>
                )}
            </header>

            <div style={{
                display: 'flex',
                gap: '0.5rem',
                marginBottom: '2rem',
                backgroundColor: 'rgba(0, 0, 0, 0.05)',
                padding: '0.25rem',
                borderRadius: '12px',
                width: 'fit-content'
            }}>
                <button
                    onClick={() => setActiveTab('cadastro')}
                    style={{
                        padding: '0.75rem 1.5rem',
                        borderRadius: '8px',
                        border: 'none',
                        background: activeTab === 'cadastro' ? 'var(--primary)' : 'transparent',
                        color: activeTab === 'cadastro' ? 'white' : 'var(--text-muted)',
                        cursor: 'pointer',
                        fontWeight: '500',
                        transition: 'all 0.2s'
                    }}
                >
                    Cadastro
                </button>
                <button
                    onClick={() => setActiveTab('sumidos')}
                    style={{
                        padding: '0.75rem 1.5rem',
                        borderRadius: '8px',
                        border: 'none',
                        background: activeTab === 'sumidos' ? 'var(--primary)' : 'transparent',
                        color: activeTab === 'sumidos' ? 'white' : 'var(--text-muted)',
                        cursor: 'pointer',
                        fontWeight: '500',
                        transition: 'all 0.2s'
                    }}
                >
                    Clientes Sumidos
                </button>
            </div>

            {activeTab === 'cadastro' && (
                <div className="glass" style={{
                borderRadius: '24px',
                overflow: 'hidden',
                border: '1px solid var(--glass-border)'
            }}>
                <div style={{
                    padding: '1.5rem',
                    borderBottom: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        backgroundColor: 'rgba(0, 0, 0, 0.05)',
                        padding: '0.5rem 1rem',
                        borderRadius: '10px',
                        width: '300px'
                    }}>
                        <Search size={18} color="var(--text-muted)" />
                        <input
                            type="text"
                            placeholder="Buscar cliente..."
                            style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--foreground)',
                                outline: 'none',
                                fontSize: '0.875rem',
                                width: '100%'
                            }}
                        />
                    </div>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Nome</th>
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Telefone</th>
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>E-mail</th>
                            <th style={{ padding: '1.25rem 1.5rem' }}></th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                    Carregando clientes...
                                </td>
                            </tr>
                        ) : error ? (
                            <tr>
                                <td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
                                    {error}
                                </td>
                            </tr>
                        ) : clientes.length === 0 ? (
                            <tr>
                                <td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                    Nenhum cliente cadastrado. Clique em &quot;Novo Cliente&quot; para começar.
                                </td>
                            </tr>
                        ) : (
                            clientes.map((c) => (
                            <tr key={c.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                <td style={{ padding: '1.25rem 1.5rem' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <div style={{
                                                width: '32px',
                                                height: '32px',
                                                borderRadius: '8px',
                                                backgroundColor: 'var(--glass-bg)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '0.75rem',
                                                fontWeight: '600'
                                            }}>
                                                {c.name.charAt(0)}
                                            </div>
                                            <span style={{ fontWeight: '500' }}>{c.name}</span>
                                        </div>
                                        {clientsWithNoShow.has(c.id) && (
                                            <div style={{
                                                marginLeft: '2.75rem',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.25rem',
                                                padding: '0.25rem 0.75rem',
                                                borderRadius: '6px',
                                                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                                border: '1px solid rgba(239, 68, 68, 0.3)',
                                                fontSize: '0.75rem',
                                                fontWeight: '500',
                                                color: '#ef4444',
                                                width: 'fit-content'
                                            }}>
                                            <span>⚠️</span>
                                            <span>No Show</span>
                                        </div>
                                        )}
                                    </div>
                                </td>
                                <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)' }}>{c.phone}</td>
                                <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)' }}>{c.email || '-'}</td>
                                <td style={{ padding: '1.25rem 1.5rem', textAlign: 'right' }}>
                                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                        <button
                                            onClick={() => handleEditClient(c)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: 'var(--primary)',
                                                cursor: 'pointer',
                                                padding: '0.25rem',
                                                display: 'flex',
                                                alignItems: 'center',
                                                borderRadius: '4px',
                                                transition: 'background-color 0.2s'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.05)'}
                                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                            title="Editar cliente"
                                        >
                                            <Edit size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteClick(c)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: '#ef4444',
                                                cursor: 'pointer',
                                                padding: '0.25rem',
                                                display: 'flex',
                                                alignItems: 'center',
                                                borderRadius: '4px',
                                                transition: 'background-color 0.2s'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'}
                                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                            title="Excluir cliente"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
            )}

            {activeTab === 'sumidos' && (
                <div className="glass" style={{
                    borderRadius: '24px',
                    overflow: 'hidden',
                    border: '1px solid var(--glass-border)'
                }}>
                    <div style={{
                        padding: '1.5rem',
                        borderBottom: '1px solid var(--border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '600' }}>Clientes Sumidos</h3>
                        <div style={{ position: 'relative' }} ref={filterRef}>
                            <button
                                onClick={() => setShowInactiveFilter(!showInactiveFilter)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '0.5rem 1rem',
                                    borderRadius: '8px',
                                    border: '1px solid var(--border)',
                                    backgroundColor: 'transparent',
                                    color: 'var(--foreground)',
                                    cursor: 'pointer',
                                    fontSize: '0.875rem',
                                    fontWeight: '500'
                                }}
                            >
                                {inactiveFilterOptions.find(opt => opt.days === inactiveDays)?.label || '2 meses ou mais'}
                                <ChevronDown size={16} />
                            </button>
                            {showInactiveFilter && (
                                <div style={{
                                    position: 'absolute',
                                    top: '100%',
                                    right: 0,
                                    marginTop: '0.5rem',
                                    backgroundColor: 'white',
                                    borderRadius: '12px',
                                    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                                    border: '1px solid var(--border)',
                                    minWidth: '200px',
                                    zIndex: 1000,
                                    overflow: 'hidden'
                                }}>
                                    {inactiveFilterOptions.map((option) => (
                                        <button
                                            key={option.days}
                                            onClick={() => {
                                                setInactiveDays(option.days);
                                                setShowInactiveFilter(false);
                                            }}
                                            style={{
                                                width: '100%',
                                                padding: '0.75rem 1rem',
                                                border: 'none',
                                                backgroundColor: inactiveDays === option.days ? 'var(--primary)' : 'transparent',
                                                color: inactiveDays === option.days ? 'white' : 'var(--foreground)',
                                                cursor: 'pointer',
                                                fontSize: '0.875rem',
                                                textAlign: 'left',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                transition: 'background-color 0.2s'
                                            }}
                                            onMouseEnter={(e) => {
                                                if (inactiveDays !== option.days) {
                                                    e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.05)';
                                                }
                                            }}
                                            onMouseLeave={(e) => {
                                                if (inactiveDays !== option.days) {
                                                    e.currentTarget.style.backgroundColor = 'transparent';
                                                }
                                            }}
                                        >
                                            <span>{option.label}</span>
                                            {inactiveDays === option.days && <Check size={16} />}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                                <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Nome</th>
                                <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Telefone</th>
                                <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Última Visita</th>
                                <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Dias Sem Retorno</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loadingInactive ? (
                                <tr>
                                    <td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                        Carregando clientes sumidos...
                                    </td>
                                </tr>
                            ) : inactiveClients.length === 0 ? (
                                <tr>
                                    <td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                        Nenhum cliente sumido encontrado para o período selecionado.
                                    </td>
                                </tr>
                            ) : (
                                inactiveClients.map((client) => {
                                    const daysSince = getDaysSinceLastVisit(client.lastVisit);
                                    return (
                                        <tr key={client.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                            <td style={{ padding: '1.25rem 1.5rem' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                    <div style={{
                                                        width: '32px',
                                                        height: '32px',
                                                        borderRadius: '8px',
                                                        backgroundColor: 'var(--glass-bg)',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        fontSize: '0.75rem',
                                                        fontWeight: '600'
                                                    }}>
                                                        {client.name.charAt(0)}
                                                    </div>
                                                    <span style={{ fontWeight: '500' }}>{client.name}</span>
                                                </div>
                                            </td>
                                            <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)' }}>{client.phone}</td>
                                            <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)' }}>{formatDate(client.lastVisit)}</td>
                                            <td style={{ padding: '1.25rem 1.5rem', color: daysSince >= 90 ? '#991b1b' : daysSince >= 60 ? '#ef4444' : '#f59e0b', fontWeight: '600' }}>
                                                {client.lastVisit ? `${daysSince} ${daysSince === 1 ? 'dia' : 'dias'}` : 'Nunca visitou'}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal
                isOpen={isModalOpen}
                onClose={handleModalClose}
                title={editingClient ? "Editar Cliente" : "Novo Cliente"}
            >
                {editingClient && clientsWithNoShow.has(editingClient.id) && (
                    <div style={{
                        marginBottom: '1.5rem',
                        padding: '1rem',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        borderRadius: '8px'
                    }}>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '0.5rem'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span>⚠️</span>
                                <span style={{ fontWeight: '500', color: '#ef4444' }}>
                                    Cliente com histórico de &quot;No Show&quot;
                                </span>
                            </div>
                        </div>
                        <p style={{ 
                            fontSize: '0.875rem', 
                            color: 'var(--text-muted)', 
                            marginBottom: '0.75rem',
                            marginTop: '0.5rem'
                        }}>
                            Este cliente possui agendamentos marcados como &quot;No Show&quot;. Você pode remover este histórico clicando no botão abaixo.
                        </p>
                        <button
                            onClick={() => handleRemoveNoShow(editingClient.id)}
                            style={{
                                padding: '0.5rem 1rem',
                                borderRadius: '6px',
                                border: '1px solid rgba(239, 68, 68, 0.5)',
                                backgroundColor: 'transparent',
                                color: '#ef4444',
                                cursor: 'pointer',
                                fontSize: '0.875rem',
                                fontWeight: '500',
                                transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                        >
                            Remover histórico de No Show
                        </button>
                    </div>
                )}
                <ClientForm
                    onSubmit={editingClient ? handleUpdateClient : handleAddClient}
                    onCancel={handleModalClose}
                    initialData={editingClient ? {
                        name: editingClient.name,
                        phone: editingClient.phone,
                        email: editingClient.email
                    } : undefined}
                />
            </Modal>

            <Modal
                isOpen={isDeleteModalOpen}
                onClose={() => {
                    setIsDeleteModalOpen(false);
                    setDeletingClient(null);
                }}
                title="Confirmar Exclusão"
            >
                <div style={{ padding: '1rem 0' }}>
                    <p style={{ marginBottom: '1.5rem', color: 'var(--foreground)' }}>
                        Tem certeza que deseja excluir o cliente <strong>{deletingClient?.name}</strong>?
                    </p>
                    <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                        Esta ação não pode ser desfeita.
                    </p>
                    <div style={{
                        display: 'flex',
                        gap: '0.75rem',
                        justifyContent: 'flex-end'
                    }}>
                        <button
                            onClick={() => {
                                setIsDeleteModalOpen(false);
                                setDeletingClient(null);
                            }}
                            style={{
                                padding: '0.5rem 1rem',
                                borderRadius: '8px',
                                border: '1px solid var(--border)',
                                background: 'transparent',
                                color: 'var(--foreground)',
                                cursor: 'pointer',
                                fontWeight: '500'
                            }}
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={handleDeleteConfirm}
                            style={{
                                padding: '0.5rem 1rem',
                                borderRadius: '8px',
                                border: 'none',
                                background: '#ef4444',
                                color: 'white',
                                cursor: 'pointer',
                                fontWeight: '500'
                            }}
                        >
                            Excluir
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default ClientesPage;
