'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Search, MoreVertical } from 'lucide-react';
import Modal from '@/components/Modal/Modal';
import ProfessionalForm from '@/components/ProfessionalForm/ProfessionalForm';
import { professionalService, Professional } from '@/services/professionalService';

const ProfissionaisPage = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [profissionais, setProfissionais] = useState<Professional[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    useEffect(() => {
        loadProfessionals();
    }, []);

    const loadProfessionals = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await professionalService.getAll();
            setProfissionais(Array.isArray(data) ? data : []);
        } catch (error: any) {
            console.error('Erro ao carregar profissionais:', error);
            // Não mostrar erro se for erro de rede (failed to fetch)
            if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
                console.warn('Erro de rede, inicializando com lista vazia');
                setProfissionais([]);
            } else {
                setError(error.message || 'Erro ao carregar profissionais. Tente novamente.');
                setProfissionais([]);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleAddProfessional = async (data: any) => {
        try {
            setError(null);
            setSuccess(null);
            await professionalService.create({
                name: data.name,
                role: data.role,
                status: data.status || 'Ativo',
            });
            setSuccess('Profissional criado com sucesso!');
            await loadProfessionals();
            setIsModalOpen(false);
            setTimeout(() => setSuccess(null), 3000);
        } catch (error: any) {
            console.error('Erro ao criar profissional:', error);
            setError(error.message || 'Erro ao criar profissional. Verifique os dados e tente novamente.');
        }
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
                    <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Profissionais</h1>
                    <p style={{ color: 'var(--text-muted)' }}>Gerencie sua equipe e disponibilidades.</p>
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
                    Novo Profissional
                </button>
            </header>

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
                            placeholder="Buscar profissional..."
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
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Especialidade</th>
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Status</th>
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Clientes</th>
                            <th style={{ padding: '1.25rem 1.5rem' }}></th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                    Carregando profissionais...
                                </td>
                            </tr>
                        ) : error ? (
                            <tr>
                                <td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
                                    {error}
                                </td>
                            </tr>
                        ) : profissionais.length === 0 ? (
                            <tr>
                                <td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                    Nenhum profissional cadastrado. Clique em "Novo Profissional" para começar.
                                </td>
                            </tr>
                        ) : (
                            profissionais.map((p) => (
                            <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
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
                                            {p.name.charAt(0)}
                                        </div>
                                        <span style={{ fontWeight: '500' }}>{p.name}</span>
                                    </div>
                                </td>
                                <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)' }}>{p.role || '-'}</td>
                                <td style={{ padding: '1.25rem 1.5rem' }}>
                                    <span style={{
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '20px',
                                        fontSize: '0.75rem',
                                        backgroundColor: p.status === 'Ativo' ? 'rgba(16, 185, 129, 0.1)' : p.status === 'Férias' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                        color: p.status === 'Ativo' ? '#10b981' : p.status === 'Férias' ? '#f59e0b' : '#ef4444'
                                    }}>
                                        {p.status}
                                    </span>
                                </td>
                                <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)' }}>{p.clients || 0}</td>
                                <td style={{ padding: '1.25rem 1.5rem', textAlign: 'right' }}>
                                    <button style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                                        <MoreVertical size={18} />
                                    </button>
                                </td>
                            </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Novo Profissional"
            >
                <ProfessionalForm
                    onSubmit={handleAddProfessional}
                    onCancel={() => setIsModalOpen(false)}
                />
            </Modal>
        </div>
    );
};

export default ProfissionaisPage;
