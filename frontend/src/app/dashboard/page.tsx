'use client';

import React, { useState, useEffect } from 'react';
import { TrendingUp, Users, Calendar, DollarSign } from 'lucide-react';
import { dashboardService, DashboardStats } from '@/services/dashboardService';

const DashboardPage = () => {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        try {
            setLoading(true);
            setError(null);
            
            const dashboardData = await dashboardService.getStats('month');
            setStats(dashboardData);
        } catch (err) {
            const error = err as Error;
            console.error('Erro ao carregar dados do dashboard:', error);
            // Não mostrar erro se for erro de rede (failed to fetch)
            if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
                console.warn('Erro de rede, inicializando com dados vazios');
                setStats(null);
            } else {
                setError(error.message || 'Erro ao carregar dados do dashboard');
            }
        } finally {
            setLoading(false);
        }
    };


    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(price);
    };

    const dashboardStats = stats ? [
        { 
            title: 'Agendamentos do Mês', 
            value: (stats.totalAppointments ?? 0).toString(), 
            icon: <Calendar />, 
            change: null, 
            color: 'var(--accent)' 
        },
        { 
            title: 'Faturamento Total do Mês', 
            value: formatPrice(stats.totalRevenue ?? 0), 
            icon: <DollarSign />, 
            change: null, 
            color: 'var(--secondary)' 
        },
        { 
            title: 'Ticket Médio', 
            value: formatPrice(stats.averageTicket ?? 0), 
            icon: <TrendingUp />, 
            change: null, 
            color: '#10b981' 
        },
        { 
            title: 'Total de Clientes', 
            value: (stats.totalClients ?? 0).toString(), 
            icon: <Users />, 
            change: null, 
            color: 'var(--primary)' 
        },
    ] : [];

    if (loading) {
        return (
            <div>
                <header style={{ marginBottom: '3rem' }}>
                    <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>
                        Bem-vindo ao Glow manager
                    </h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
                        Aqui está o que está acontecendo no seu negócio hoje.
                    </p>
                </header>
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    Carregando dados do dashboard...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div>
                <header style={{ marginBottom: '3rem' }}>
                    <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>
                        Bem-vindo ao Glow manager
                    </h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
                        Aqui está o que está acontecendo no seu negócio hoje.
                    </p>
                </header>
                <div style={{ 
                    padding: '1.5rem', 
                    backgroundColor: 'rgba(239, 68, 68, 0.1)', 
                    border: '1px solid #ef4444', 
                    borderRadius: '8px', 
                    color: '#ef4444' 
                }}>
                    {error}
                </div>
            </div>
        );
    }

    return (
        <div>
            <header style={{ marginBottom: '3rem' }}>
                <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>
                    Bem-vindo ao Glow manager
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
                    Aqui está o que está acontecendo no seu negócio hoje.
                </p>
            </header>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '1.5rem',
                marginBottom: '3rem'
            }}>
                {dashboardStats.map((stat, index) => (
                    <div key={index} className="glass" style={{
                        padding: '1.5rem',
                        borderRadius: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem'
                    }}>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }}>
                            <div style={{
                                padding: '0.75rem',
                                borderRadius: '12px',
                                backgroundColor: 'rgba(255, 140, 66, 0.1)',
                                color: stat.color
                            }}>
                                {stat.icon}
                            </div>
                            {stat.change && (
                                <span style={{
                                    color: '#10b981',
                                    fontSize: '0.875rem',
                                    fontWeight: '600',
                                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                                    padding: '0.25rem 0.5rem',
                                    borderRadius: '6px'
                                }}>
                                    {stat.change}
                                </span>
                            )}
                        </div>
                        <div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                                {stat.title}
                            </p>
                            <h3 style={{ fontSize: '1.75rem', fontWeight: '700' }}>{stat.value}</h3>
                        </div>
                    </div>
                ))}
            </div>

            <div className="glass" style={{ padding: '2rem', borderRadius: '24px', minHeight: '300px' }}>
                <h3 style={{ marginBottom: '1.5rem' }}>Comissionamento dos Profissionais</h3>
                {stats && stats.professionalCommissions && stats.professionalCommissions.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {stats.professionalCommissions.map((commission) => (
                            <div key={commission.professionalId} style={{ 
                                display: 'flex', 
                                justifyContent: 'space-between', 
                                alignItems: 'center',
                                padding: '0.75rem',
                                borderRadius: '8px',
                                backgroundColor: 'rgba(0, 0, 0, 0.03)'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div style={{
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '50%',
                                        backgroundColor: 'var(--primary)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: 'white',
                                        fontWeight: '600',
                                        fontSize: '0.875rem'
                                    }}>
                                        {commission.professionalName.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <p style={{ fontSize: '0.875rem', fontWeight: '500' }}>{commission.professionalName}</p>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                            Comissão do mês
                                        </p>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span style={{ 
                                        color: '#10b981', 
                                        fontSize: '1rem',
                                        fontWeight: '600'
                                    }}>
                                        {formatPrice(commission.totalCommission)}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '4rem' }}>
                        <p>Nenhuma comissão registrada este mês.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DashboardPage;
