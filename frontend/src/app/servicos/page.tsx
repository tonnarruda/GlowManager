'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Search, MoreVertical, Edit, Trash2 } from 'lucide-react';
import Modal from '@/components/Modal/Modal';
import ServiceForm from '@/components/ServiceForm/ServiceForm';
import PackageForm, { PackageData } from '@/components/PackageForm/PackageForm';
import { serviceService, Service } from '@/services/serviceService';

interface Package {
    id: number;
    name: string;
    services: number[];
    discount: number;
    finalPrice: number;
    status: string;
}

const ServicosPage = () => {
    const [activeTab, setActiveTab] = useState<'servicos' | 'pacotes'>('servicos');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [deletingService, setDeletingService] = useState<Service | null>(null);
    const [servicos, setServicos] = useState<Service[]>([]);
    const [pacotes, setPacotes] = useState<Package[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    useEffect(() => {
        loadServices();
    }, []);

    const loadServices = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await serviceService.getAll();
            setServicos(Array.isArray(data) ? data : []);
        } catch (error: any) {
            console.error('Erro ao carregar serviços:', error);
            // Não mostrar erro se for erro de rede (failed to fetch)
            if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
                console.warn('Erro de rede, inicializando com lista vazia');
                setServicos([]);
            } else {
                setError(error.message || 'Erro ao carregar serviços. Tente novamente.');
                setServicos([]);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleAddService = async (data: any) => {
        try {
            setError(null);
            setSuccess(null);
            await serviceService.create({
                name: data.name,
                price: data.price,
                duration: data.duration,
                category: data.category,
                status: data.status || 'Ativo',
            });
            setSuccess('Serviço criado com sucesso!');
            await loadServices();
            setIsModalOpen(false);
            setEditingService(null);
            setTimeout(() => setSuccess(null), 3000);
        } catch (error: any) {
            console.error('Erro ao criar serviço:', error);
            setError(error.message || 'Erro ao criar serviço. Verifique os dados e tente novamente.');
        }
    };

    const handleEditService = (service: Service) => {
        setEditingService(service);
        setIsModalOpen(true);
    };

    const handleUpdateService = async (data: any) => {
        if (!editingService) return;
        
        try {
            setError(null);
            setSuccess(null);
            await serviceService.update(editingService.id, {
                name: data.name,
                price: data.price,
                duration: data.duration,
                category: data.category,
                status: data.status || 'Ativo',
            });
            setSuccess('Serviço atualizado com sucesso!');
            await loadServices();
            setIsModalOpen(false);
            setEditingService(null);
            setTimeout(() => setSuccess(null), 3000);
        } catch (error: any) {
            console.error('Erro ao atualizar serviço:', error);
            setError(error.message || 'Erro ao atualizar serviço. Verifique os dados e tente novamente.');
        }
    };

    const handleDeleteClick = (service: Service) => {
        setDeletingService(service);
        setIsDeleteModalOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!deletingService) return;
        
        try {
            setError(null);
            setSuccess(null);
            await serviceService.delete(deletingService.id);
            setSuccess('Serviço excluído com sucesso!');
            await loadServices();
            setIsDeleteModalOpen(false);
            setDeletingService(null);
            setTimeout(() => setSuccess(null), 3000);
        } catch (error: any) {
            console.error('Erro ao excluir serviço:', error);
            setError(error.message || 'Erro ao excluir serviço. Tente novamente.');
            setIsDeleteModalOpen(false);
            setDeletingService(null);
        }
    };

    const handleModalClose = () => {
        setIsModalOpen(false);
        setEditingService(null);
    };

    const handleAddPackage = (data: PackageData) => {
        const newPackage: Package = {
            id: pacotes.length + 1,
            name: data.name,
            services: data.services,
            discount: data.discount,
            finalPrice: data.finalPrice,
            status: data.status || 'Ativo'
        };
        const updatedPackages = [...pacotes, newPackage];
        setPacotes(updatedPackages);
        try {
            localStorage.setItem('packages', JSON.stringify(updatedPackages));
        } catch (error) {
            console.error('Erro ao salvar pacotes no localStorage:', error);
        }
        setIsModalOpen(false);
    };

    useEffect(() => {
        try {
            const stored = localStorage.getItem('packages');
            if (stored) {
                const parsed = JSON.parse(stored);
                setPacotes(Array.isArray(parsed) ? parsed : []);
            }
        } catch (error) {
            console.error('Erro ao carregar pacotes do localStorage:', error);
        }
    }, []);

    const getPackageServices = (packageServices: number[]) => {
        return servicos
            .filter(s => packageServices.includes(s.id))
            .map(s => s.name)
            .join(', ');
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(price);
    };

    const formatDuration = (minutes: number) => {
        if (minutes < 60) {
            return `${minutes} min`;
        }
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return mins > 0 ? `${hours}h ${mins}min` : `${hours}h`;
    };

    return (
        <div>
            <header style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '3rem'
            }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Serviços</h1>
                    <p style={{ color: 'var(--text-muted)' }}>Gerencie os serviços e pacotes oferecidos.</p>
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
                {activeTab === 'servicos' && (
                    <button
                        onClick={() => {
                            setEditingService(null);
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
                        Novo Serviço
                    </button>
                )}
                {activeTab === 'pacotes' && (
                    <button
                        onClick={() => setIsModalOpen(true)}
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
                        Novo Pacote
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
                    onClick={() => setActiveTab('servicos')}
                    style={{
                        padding: '0.75rem 1.5rem',
                        borderRadius: '8px',
                        border: 'none',
                        background: activeTab === 'servicos' ? 'var(--primary)' : 'transparent',
                        color: activeTab === 'servicos' ? 'white' : 'var(--text-muted)',
                        cursor: 'pointer',
                        fontWeight: '500',
                        transition: 'all 0.2s'
                    }}
                >
                    Serviços
                </button>
                <button
                    onClick={() => setActiveTab('pacotes')}
                    style={{
                        padding: '0.75rem 1.5rem',
                        borderRadius: '8px',
                        border: 'none',
                        background: activeTab === 'pacotes' ? 'var(--primary)' : 'transparent',
                        color: activeTab === 'pacotes' ? 'white' : 'var(--text-muted)',
                        cursor: 'pointer',
                        fontWeight: '500',
                        transition: 'all 0.2s'
                    }}
                >
                    Pacotes
                </button>
            </div>

            {activeTab === 'servicos' && (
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
                                placeholder="Buscar serviço..."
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
                                <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Categoria</th>
                                <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Preço</th>
                                <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Duração</th>
                                <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Status</th>
                                <th style={{ padding: '1.25rem 1.5rem' }}></th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                        Carregando serviços...
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
                                        {error}
                                    </td>
                                </tr>
                            ) : servicos.length === 0 ? (
                                <tr>
                                    <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                        Nenhum serviço cadastrado. Clique em "Novo Serviço" para começar.
                                    </td>
                                </tr>
                            ) : (
                                servicos.map((s) => (
                                    <tr key={s.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                        <td style={{ padding: '1.25rem 1.5rem' }}>
                                            <span style={{ fontWeight: '500' }}>{s.name}</span>
                                        </td>
                                        <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)' }}>{s.category || '-'}</td>
                                        <td style={{ padding: '1.25rem 1.5rem', fontWeight: '600' }}>{formatPrice(s.price)}</td>
                                        <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)' }}>{formatDuration(s.duration)}</td>
                                        <td style={{ padding: '1.25rem 1.5rem' }}>
                                            <span style={{
                                                padding: '0.25rem 0.75rem',
                                                borderRadius: '20px',
                                                fontSize: '0.75rem',
                                                backgroundColor: s.status === 'Ativo' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                                color: s.status === 'Ativo' ? '#10b981' : '#ef4444'
                                            }}>
                                                {s.status}
                                            </span>
                                        </td>
                                        <td style={{ padding: '1.25rem 1.5rem', textAlign: 'right' }}>
                                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                                <button
                                                    onClick={() => handleEditService(s)}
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
                                                    title="Editar serviço"
                                                >
                                                    <Edit size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteClick(s)}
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
                                                    title="Excluir serviço"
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

            {activeTab === 'pacotes' && (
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
                                placeholder="Buscar pacote..."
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
                                <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Serviços</th>
                                <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Desconto</th>
                                <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Preço Final</th>
                                <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Status</th>
                                <th style={{ padding: '1.25rem 1.5rem' }}></th>
                            </tr>
                        </thead>
                        <tbody>
                            {pacotes.map((p) => (
                                <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                    <td style={{ padding: '1.25rem 1.5rem' }}>
                                        <span style={{ fontWeight: '500' }}>{p.name}</span>
                                    </td>
                                    <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                                        {getPackageServices(p.services)}
                                    </td>
                                    <td style={{ padding: '1.25rem 1.5rem', color: '#10b981', fontWeight: '600' }}>
                                        {p.discount}%
                                    </td>
                                    <td style={{ padding: '1.25rem 1.5rem', fontWeight: '600' }}>{formatPrice(p.finalPrice)}</td>
                                    <td style={{ padding: '1.25rem 1.5rem' }}>
                                        <span style={{
                                            padding: '0.25rem 0.75rem',
                                            borderRadius: '20px',
                                            fontSize: '0.75rem',
                                            backgroundColor: p.status === 'Ativo' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                            color: p.status === 'Ativo' ? '#10b981' : '#ef4444'
                                        }}>
                                            {p.status}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1.25rem 1.5rem', textAlign: 'right' }}>
                                        <button style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                                            <MoreVertical size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal
                isOpen={isModalOpen}
                onClose={handleModalClose}
                title={activeTab === 'servicos' ? (editingService ? 'Editar Serviço' : 'Novo Serviço') : 'Novo Pacote'}
            >
                {activeTab === 'servicos' ? (
                    <ServiceForm
                        onSubmit={editingService ? handleUpdateService : handleAddService}
                        onCancel={handleModalClose}
                        initialData={editingService ? {
                            name: editingService.name,
                            price: editingService.price,
                            duration: editingService.duration,
                            category: editingService.category,
                            status: editingService.status
                        } : undefined}
                    />
                ) : (
                    <PackageForm
                        onSubmit={handleAddPackage}
                        onCancel={() => setIsModalOpen(false)}
                        availableServices={servicos}
                    />
                )}
            </Modal>

            <Modal
                isOpen={isDeleteModalOpen}
                onClose={() => {
                    setIsDeleteModalOpen(false);
                    setDeletingService(null);
                }}
                title="Confirmar Exclusão"
            >
                <div style={{ padding: '1rem 0' }}>
                    <p style={{ marginBottom: '1.5rem', color: 'var(--foreground)' }}>
                        Tem certeza que deseja excluir o serviço <strong>{deletingService?.name}</strong>?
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
                                setDeletingService(null);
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

export default ServicosPage;
