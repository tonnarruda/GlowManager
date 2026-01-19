'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Calendar, Filter, CheckCircle } from 'lucide-react';
import { appointmentService, Appointment } from '@/services/appointmentService';
import { transactionService, Transaction } from '@/services/transactionService';
import Modal from '@/components/Modal/Modal';

interface FinancialTransaction {
    id: string;
    date: Date;
    type: 'receita' | 'despesa';
    description: string;
    service?: string;
    client?: string;
    professional?: string;
    amount: number;
    paymentMethod: string;
    status: 'pago' | 'pendente' | 'cancelado';
    appointmentId?: number;
}

interface Package {
    id?: number;
    name: string;
    services: number[];
    discount: number;
    finalPrice: number;
    status: string;
}

const FinanceiroPage = () => {
    const [filterPeriod, setFilterPeriod] = useState<'mes' | 'trimestre' | 'ano' | 'todos'>('mes');
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
    const [paymentMethod, setPaymentMethod] = useState<string>('Dinheiro');
    const [processingPayment, setProcessingPayment] = useState(false);

    useEffect(() => {
        loadFinancialData();
    }, [filterPeriod]);

    const loadFinancialData = async () => {
        try {
            setLoading(true);
            setError(null);

            const now = new Date();
            let startDate: Date;
            let endDate: Date = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

            switch (filterPeriod) {
                case 'mes':
                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                    break;
                case 'trimestre':
                    const quarter = Math.floor(now.getMonth() / 3);
                    startDate = new Date(now.getFullYear(), quarter * 3, 1);
                    endDate = new Date(now.getFullYear(), quarter * 3 + 3, 0, 23, 59, 59);
                    break;
                case 'ano':
                    startDate = new Date(now.getFullYear(), 0, 1);
                    endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
                    break;
                default:
                    startDate = new Date(2000, 0, 1);
                    endDate = new Date(2100, 11, 31, 23, 59, 59);
            }

            const formatDate = (d: Date) => {
                const year = d.getFullYear();
                const month = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };

            const [appointmentsData, transactionsData] = await Promise.all([
                appointmentService.getAll(formatDate(startDate), formatDate(endDate)).catch(err => {
                    console.error('Erro ao buscar agendamentos:', err);
                    return [];
                }),
                transactionService.getAll(formatDate(startDate), formatDate(endDate)).catch(err => {
                    console.error('Erro ao buscar transações:', err);
                    return [];
                })
            ]);

            const appointmentsArray = Array.isArray(appointmentsData) ? appointmentsData : [];
            const transactionsArray = Array.isArray(transactionsData) ? transactionsData : [];
            
            console.log('Agendamentos carregados:', appointmentsArray.length);
            console.log('Transações carregadas:', transactionsArray.length);
            console.log('Agendamentos:', appointmentsArray);
            
            setAppointments(appointmentsArray);
            setTransactions(transactionsArray);
        } catch (error: unknown) {
            console.error('Erro ao carregar dados financeiros:', error);
            // Não mostrar erro se for erro de rede (failed to fetch)
            const errorMessage = error instanceof Error ? error.message : String(error);
            if (errorMessage.includes('Failed to fetch') || errorMessage.includes('NetworkError')) {
                console.warn('Erro de rede, inicializando com dados vazios');
                setAppointments([]);
                setTransactions([]);
            } else {
                setError(error instanceof Error ? error.message : 'Erro ao carregar dados financeiros');
            }
        } finally {
            setLoading(false);
        }
    };

    const handlePaymentClick = (appointment: Appointment) => {
        setSelectedAppointment(appointment);
        setPaymentMethod('Dinheiro');
        setIsPaymentModalOpen(true);
    };

    const handleProcessPayment = async () => {
        if (!selectedAppointment) return;

        try {
            setProcessingPayment(true);

            const formatDate = (dateStr: string) => {
                const dateParts = dateStr.split('T')[0].split('-');
                if (dateParts.length === 3) {
                    return `${dateParts[0]}-${dateParts[1]}-${dateParts[2]}`;
                }
                const date = new Date(dateStr);
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };

            // Verificar se é um pacote (verifica se há [PACOTE: ...] nas observações)
            let transactionDescription = selectedAppointment.serviceName;
            let transactionAmount = selectedAppointment.price;
            
            if (selectedAppointment.notes && selectedAppointment.notes.includes('[PACOTE:')) {
                const packageMatch = selectedAppointment.notes.match(/\[PACOTE: ([^\]]+)\]/);
                if (packageMatch) {
                    transactionDescription = packageMatch[1]; // Usar nome do pacote
                    
                    // Buscar preço correto do pacote
                    try {
                        const packageName = packageMatch[1];
                        const stored = localStorage.getItem('packages');
                        if (stored) {
                            const packages = JSON.parse(stored) as Package[];
                            const foundPackage = packages.find((p: Package) => p.name === packageName);
                            if (foundPackage && foundPackage.finalPrice) {
                                transactionAmount = foundPackage.finalPrice;
                            }
                        }
                    } catch (error) {
                        console.error('Erro ao buscar preço do pacote:', error);
                    }
                }
            }

            await Promise.all([
                appointmentService.update(selectedAppointment.id, { status: 'Concluído' }),
                transactionService.create({
                    type: 'receita',
                    description: transactionDescription,
                    appointmentId: selectedAppointment.id,
                    amount: transactionAmount,
                    paymentMethod: paymentMethod,
                    status: 'pago',
                    date: formatDate(selectedAppointment.date)
                })
            ]);

            setIsPaymentModalOpen(false);
            setSelectedAppointment(null);
            await loadFinancialData();
        } catch (error: unknown) {
            console.error('Erro ao processar pagamento:', error);
            const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
            alert('Erro ao processar pagamento: ' + errorMessage);
        } finally {
            setProcessingPayment(false);
        }
    };

    const handleNoShow = async (appointment: Appointment) => {
        if (!confirm(`Tem certeza que deseja marcar o agendamento de ${appointment.clientName} como "No Show"?`)) {
            return;
        }

        try {
            await appointmentService.update(appointment.id, { status: 'NoShow' });
            await loadFinancialData();
        } catch (error: unknown) {
            console.error('Erro ao marcar como no show:', error);
            const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
            alert('Erro ao marcar como no show: ' + errorMessage);
        }
    };

    const getPackagePrice = (appointment: Appointment | undefined): number | null => {
        if (!appointment?.notes || !appointment.notes.includes('[PACOTE:')) {
            return null;
        }
        
        try {
            const packageMatch = appointment.notes.match(/\[PACOTE: ([^\]]+)\]/);
            if (!packageMatch) return null;
            
            const packageName = packageMatch[1];
            const stored = localStorage.getItem('packages');
            if (stored) {
                const packages = JSON.parse(stored) as Package[];
                const foundPackage = packages.find((p: Package) => p.name === packageName);
                if (foundPackage && foundPackage.finalPrice) {
                    return foundPackage.finalPrice;
                }
            }
        } catch (error) {
            console.error('Erro ao buscar preço do pacote:', error);
        }
        
        return null;
    };

    const allTransactions = useMemo(() => {
        const financialTransactions: FinancialTransaction[] = [];

        // Primeiro, adicionar todas as transações existentes
        if (transactions && Array.isArray(transactions) && transactions.length > 0) {
            transactions.forEach(t => {
            const appointment = appointments.find(a => a.id === t.appointmentId);
            const dateStr = t.date;
            const dateParts = dateStr.split('T')[0].split('-');
            const transactionDate = new Date(
                parseInt(dateParts[0]),
                parseInt(dateParts[1]) - 1,
                parseInt(dateParts[2]),
                12, 0, 0, 0
            );
            
            // Se a transação já tem a descrição correta (pode ser pacote), usar ela
            // Caso contrário, verificar se o agendamento é um pacote
            let displayDescription = t.description;
            let displayService = appointment?.serviceName;
            let transactionAmount = t.amount;
            
            if (appointment?.notes && appointment.notes.includes('[PACOTE:')) {
                const packageMatch = appointment.notes.match(/\[PACOTE: ([^\]]+)\]/);
                if (packageMatch) {
                    displayDescription = packageMatch[1];
                    displayService = packageMatch[1]; // Mostrar nome do pacote como serviço
                    
                    // Buscar preço correto do pacote
                    const packagePrice = getPackagePrice(appointment);
                    if (packagePrice !== null) {
                        transactionAmount = packagePrice;
                    }
                }
            }
            
            financialTransactions.push({
                id: `t-${t.id}`,
                date: transactionDate,
                type: t.type,
                description: displayDescription,
                service: displayService,
                client: appointment?.clientName,
                professional: appointment?.professionalName,
                amount: transactionAmount,
                paymentMethod: t.paymentMethod,
                status: t.status,
                appointmentId: t.appointmentId
            });
            });
        }

        // Depois, adicionar agendamentos que não têm transação (para dar baixa)
        // Mostrar todos os agendamentos que não têm transação, independente do status
        if (appointments && Array.isArray(appointments) && appointments.length > 0) {
            console.log('Total de agendamentos:', appointments.length);
            
            appointments.forEach(a => {
                // Verificar se já existe uma transação para este agendamento
                const hasTransaction = transactions && Array.isArray(transactions) 
                    ? transactions.some(t => t.appointmentId === a.id)
                    : false;
                    
                // Se não tem transação, adicionar à lista (mesmo que esteja Concluído, pode não ter transação ainda)
                if (!hasTransaction) {
                    const status = (a.status || '').trim();
                    // Só não mostrar se estiver Cancelado ou NoShow
                    if (status !== 'Cancelado' && status !== 'NoShow') {
                    let dateStr: string;
                    if (typeof a.date === 'string') {
                        dateStr = a.date;
                    } else if (a.date && typeof a.date === 'object' && 'toISOString' in a.date) {
                        dateStr = (a.date as Date).toISOString();
                    } else {
                        dateStr = String(a.date);
                    }
                    const dateParts = dateStr.split('T')[0].split('-');
                    const appointmentDate = new Date(
                        parseInt(dateParts[0]),
                        parseInt(dateParts[1]) - 1,
                        parseInt(dateParts[2]),
                        12, 0, 0, 0
                    );
                    
                    // Verificar se é um pacote
                    let displayDescription = a.serviceName;
                    let displayService = a.serviceName;
                    let appointmentAmount = a.price;
                    
                    if (a.notes && a.notes.includes('[PACOTE:')) {
                        const packageMatch = a.notes.match(/\[PACOTE: ([^\]]+)\]/);
                        if (packageMatch) {
                            displayDescription = packageMatch[1];
                            displayService = packageMatch[1];
                            
                            // Buscar preço correto do pacote
                            const packagePrice = getPackagePrice(a);
                            if (packagePrice !== null) {
                                appointmentAmount = packagePrice;
                            }
                        }
                    }
                    
                        financialTransactions.push({
                            id: `a-${a.id}`,
                            date: appointmentDate,
                            type: 'receita',
                            description: displayDescription,
                            service: displayService,
                            client: a.clientName,
                            professional: a.professionalName,
                            amount: appointmentAmount,
                            paymentMethod: '-',
                            status: status === 'Concluído' ? 'pendente' : 'pendente', // Sempre pendente se não tem transação
                            appointmentId: a.id
                        });
                    }
                }
            });
        }

        console.log('Total de transações financeiras:', financialTransactions.length);
        
        return financialTransactions.sort((a, b) => {
            const dateA = a.date.getTime();
            const dateB = b.date.getTime();
            return dateB - dateA;
        });
    }, [appointments, transactions]);

    const financialSummary = useMemo(() => {
        const receitas = allTransactions
            .filter(t => t.type === 'receita' && t.status === 'pago')
            .reduce((sum, t) => sum + t.amount, 0);

        const despesas = allTransactions
            .filter(t => t.type === 'despesa' && t.status === 'pago')
            .reduce((sum, t) => sum + t.amount, 0);

        const receitasPendentes = allTransactions
            .filter(t => t.type === 'receita' && t.status === 'pendente')
            .reduce((sum, t) => sum + t.amount, 0);

        const lucro = receitas - despesas;

        return {
            receitas,
            despesas,
            receitasPendentes,
            lucro,
            totalTransacoes: allTransactions.length,
        };
    }, [allTransactions]);

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(price);
    };

    const formatDate = (date: Date) => {
        return new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(new Date(date));
    };

    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'pago':
                return '#10b981';
            case 'pendente':
                return '#f59e0b';
            case 'cancelado':
                return '#ef4444';
            case 'noshow':
                return '#991b1b';
            default:
                return 'var(--text-muted)';
        }
    };

    const getStatusBg = (status: string) => {
        switch (status.toLowerCase()) {
            case 'pago':
                return 'rgba(16, 185, 129, 0.1)';
            case 'pendente':
                return 'rgba(245, 158, 11, 0.1)';
            case 'cancelado':
                return 'rgba(239, 68, 68, 0.1)';
            case 'noshow':
                return 'rgba(153, 27, 27, 0.1)';
            default:
                return 'rgba(0, 0, 0, 0.05)';
        }
    };

    if (loading) {
        return (
            <div>
                <header style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '3rem'
                }}>
                    <div>
                        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Financeiro</h1>
                        <p style={{ color: 'var(--text-muted)' }}>Gerencie receitas, despesas e lucros do seu negócio.</p>
                    </div>
                </header>
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    Carregando dados financeiros...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div>
                <header style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '3rem'
                }}>
                    <div>
                        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Financeiro</h1>
                        <p style={{ color: 'var(--text-muted)' }}>Gerencie receitas, despesas e lucros do seu negócio.</p>
                    </div>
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
            <header style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '3rem'
            }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Financeiro</h1>
                    <p style={{ color: 'var(--text-muted)' }}>Gerencie receitas, despesas e lucros do seu negócio.</p>
                </div>
            </header>

            <div style={{
                display: 'flex',
                gap: '0.5rem',
                marginBottom: '2rem',
                alignItems: 'center'
            }}>
                <Filter size={18} color="var(--text-muted)" />
                <select
                    value={filterPeriod}
                    onChange={(e) => setFilterPeriod(e.target.value as 'mes' | 'trimestre' | 'ano' | 'todos')}
                    style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border)',
                        backgroundColor: '#ffffff',
                        color: 'var(--foreground)',
                        fontSize: '0.875rem',
                        cursor: 'pointer'
                    }}
                >
                    <option value="mes">Este Mês</option>
                    <option value="trimestre">Este Trimestre</option>
                    <option value="ano">Este Ano</option>
                    <option value="todos">Todos</option>
                </select>
            </div>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '1.5rem',
                marginBottom: '3rem'
            }}>
                <div className="glass" style={{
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
                            backgroundColor: 'rgba(16, 185, 129, 0.1)',
                            color: '#10b981'
                        }}>
                            <DollarSign size={24} />
                        </div>
                    </div>
                    <div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                            Receitas
                        </p>
                        <h3 style={{ fontSize: '1.75rem', fontWeight: '700', color: '#10b981' }}>
                            {formatPrice(financialSummary.receitas)}
                        </h3>
                    </div>
                </div>

                <div className="glass" style={{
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
                            backgroundColor: 'rgba(239, 68, 68, 0.1)',
                            color: '#ef4444'
                        }}>
                            <TrendingDown size={24} />
                        </div>
                    </div>
                    <div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                            Despesas
                        </p>
                        <h3 style={{ fontSize: '1.75rem', fontWeight: '700', color: '#ef4444' }}>
                            {formatPrice(financialSummary.despesas)}
                        </h3>
                    </div>
                </div>

                <div className="glass" style={{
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
                            color: 'var(--primary)'
                        }}>
                            <TrendingUp size={24} />
                        </div>
                    </div>
                    <div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                            Lucro
                        </p>
                        <h3 style={{ 
                            fontSize: '1.75rem', 
                            fontWeight: '700',
                            color: financialSummary.lucro >= 0 ? '#10b981' : '#ef4444'
                        }}>
                            {formatPrice(financialSummary.lucro)}
                        </h3>
                    </div>
                </div>

                <div className="glass" style={{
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
                            backgroundColor: 'rgba(245, 158, 11, 0.1)',
                            color: '#f59e0b'
                        }}>
                            <Calendar size={24} />
                        </div>
                    </div>
                    <div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                            Pendentes
                        </p>
                        <h3 style={{ fontSize: '1.75rem', fontWeight: '700', color: '#f59e0b' }}>
                            {formatPrice(financialSummary.receitasPendentes)}
                        </h3>
                    </div>
                </div>
            </div>

            <div className="glass" style={{
                borderRadius: '24px',
                overflow: 'hidden',
                border: '1px solid var(--glass-border)'
            }}>
                <div style={{
                    padding: '1.5rem',
                    borderBottom: '1px solid var(--border)'
                }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: '600' }}>Transações</h3>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Data</th>
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Tipo</th>
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Descrição</th>
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Cliente/Profissional</th>
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Forma de Pagamento</th>
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem' }}>Status</th>
                            <th style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.875rem', textAlign: 'right' }}>Valor</th>
                        </tr>
                    </thead>
                    <tbody>
                        {allTransactions.length === 0 ? (
                            <tr>
                                <td colSpan={7} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                    Nenhuma transação encontrada no período selecionado.
                                </td>
                            </tr>
                        ) : (
                            allTransactions.map((t) => (
                                <tr key={t.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                    <td style={{ padding: '1.25rem 1.5rem' }}>
                                        <span style={{ fontSize: '0.875rem' }}>{formatDate(t.date)}</span>
                                    </td>
                                    <td style={{ padding: '1.25rem 1.5rem' }}>
                                        <span style={{
                                            padding: '0.25rem 0.75rem',
                                            borderRadius: '20px',
                                            fontSize: '0.75rem',
                                            backgroundColor: t.type === 'receita' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                            color: t.type === 'receita' ? '#10b981' : '#ef4444',
                                            fontWeight: '600',
                                            textTransform: 'capitalize'
                                        }}>
                                            {t.type}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1.25rem 1.5rem', fontWeight: '500' }}>
                                        {t.description}
                                    </td>
                                    <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                                        {t.client || t.professional || '-'}
                                    </td>
                                    <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                                        {t.paymentMethod}
                                    </td>
                                    <td style={{ padding: '1.25rem 1.5rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                            <span style={{
                                                padding: '0.25rem 0.75rem',
                                                borderRadius: '20px',
                                                fontSize: '0.75rem',
                                                backgroundColor: getStatusBg(t.status),
                                                color: getStatusColor(t.status),
                                                fontWeight: '600',
                                                textTransform: 'capitalize'
                                            }}>
                                                {t.status}
                                            </span>
                                            {t.status === 'pendente' && t.type === 'receita' && t.appointmentId && (
                                                <>
                                                    <button
                                                        onClick={() => {
                                                            const apt = appointments.find(a => a.id === t.appointmentId);
                                                            if (apt) handlePaymentClick(apt);
                                                        }}
                                                        style={{
                                                            padding: '0.25rem 0.75rem',
                                                            borderRadius: '6px',
                                                            fontSize: '0.75rem',
                                                            backgroundColor: 'var(--primary)',
                                                            color: 'white',
                                                            border: 'none',
                                                            cursor: 'pointer',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '0.25rem',
                                                            fontWeight: '500'
                                                        }}
                                                        title="Dar baixa"
                                                    >
                                                        <CheckCircle size={14} />
                                                        Dar Baixa
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            const apt = appointments.find(a => a.id === t.appointmentId);
                                                            if (apt) handleNoShow(apt);
                                                        }}
                                                        style={{
                                                            padding: '0.25rem 0.75rem',
                                                            borderRadius: '6px',
                                                            fontSize: '0.75rem',
                                                            backgroundColor: '#ef4444',
                                                            color: 'white',
                                                            border: 'none',
                                                            cursor: 'pointer',
                                                            fontWeight: '500'
                                                        }}
                                                        title="Marcar como No Show"
                                                    >
                                                        No Show
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                    <td style={{ 
                                        padding: '1.25rem 1.5rem', 
                                        textAlign: 'right',
                                        fontWeight: '600',
                                        color: t.type === 'receita' ? '#10b981' : '#ef4444'
                                    }}>
                                        {t.type === 'receita' ? '+' : '-'}{formatPrice(t.amount)}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <Modal
                isOpen={isPaymentModalOpen}
                onClose={() => {
                    setIsPaymentModalOpen(false);
                    setSelectedAppointment(null);
                }}
                title="Dar Baixa no Serviço"
            >
                        {selectedAppointment && (() => {
                            const isPackage = selectedAppointment.notes && selectedAppointment.notes.includes('[PACOTE:');
                            let displayName = selectedAppointment.serviceName;
                            let displayPrice = selectedAppointment.price;
                            
                            if (isPackage && selectedAppointment.notes) {
                                const packageMatch = selectedAppointment.notes.match(/\[PACOTE: ([^\]]+)\]/);
                                if (packageMatch) {
                                    displayName = packageMatch[1];
                                    
                                    // Buscar preço correto do pacote
                                    try {
                                        const packageName = packageMatch[1];
                                        const stored = localStorage.getItem('packages');
                                        if (stored) {
                                            const packages = JSON.parse(stored) as Package[];
                                            const foundPackage = packages.find((p: Package) => p.name === packageName);
                                            if (foundPackage && foundPackage.finalPrice) {
                                                displayPrice = foundPackage.finalPrice;
                                            }
                                        }
                                    } catch (error) {
                                        console.error('Erro ao buscar preço do pacote:', error);
                                    }
                                }
                            }
                            
                            return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                    <div>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                                            {isPackage ? 'Pacote' : 'Serviço'}
                                        </p>
                                        <p style={{ fontWeight: '500' }}>{displayName}</p>
                                        {isPackage && (
                                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                                                Pacote de Serviços
                                            </p>
                                        )}
                                    </div>
                        <div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                                Cliente
                            </p>
                            <p style={{ fontWeight: '500' }}>{selectedAppointment.clientName}</p>
                        </div>
                        <div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                                Valor
                            </p>
                            <p style={{ fontWeight: '600', fontSize: '1.25rem', color: '#10b981' }}>
                                {formatPrice(displayPrice)}
                            </p>
                        </div>
                        <div>
                            <label style={{ 
                                display: 'block', 
                                color: 'var(--text-muted)', 
                                fontSize: '0.875rem', 
                                marginBottom: '0.5rem' 
                            }}>
                                Forma de Pagamento
                            </label>
                            <select
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.75rem',
                                    borderRadius: '8px',
                                    border: '1px solid var(--border)',
                                    backgroundColor: '#ffffff',
                                    color: 'var(--foreground)',
                                    fontSize: '0.875rem',
                                    cursor: 'pointer'
                                }}
                            >
                                <option value="Dinheiro">Dinheiro</option>
                                <option value="Cartão">Cartão</option>
                                <option value="PIX">PIX</option>
                                <option value="Transferência">Transferência</option>
                            </select>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                            <button
                                onClick={() => {
                                    setIsPaymentModalOpen(false);
                                    setSelectedAppointment(null);
                                }}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    borderRadius: '8px',
                                    border: '1px solid var(--border)',
                                    backgroundColor: 'transparent',
                                    color: 'var(--foreground)',
                                    cursor: 'pointer',
                                    fontSize: '0.875rem',
                                    fontWeight: '500'
                                }}
                                disabled={processingPayment}
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleProcessPayment}
                                disabled={processingPayment}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    borderRadius: '8px',
                                    border: 'none',
                                    backgroundColor: 'var(--primary)',
                                    color: 'white',
                                    cursor: processingPayment ? 'not-allowed' : 'pointer',
                                    fontSize: '0.875rem',
                                    fontWeight: '500',
                                    opacity: processingPayment ? 0.6 : 1
                                }}
                            >
                                {processingPayment ? 'Processando...' : 'Confirmar Pagamento'}
                            </button>
                        </div>
                                </div>
                            );
                        })()}
            </Modal>
        </div>
    );
};

export default FinanceiroPage;
