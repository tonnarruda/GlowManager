'use client';

import React, { useState, useEffect } from 'react';
import styles from './ProfessionalForm.module.css';
import { serviceService, Service } from '@/services/serviceService';

interface ProfessionalFormProps {
    onSubmit: (data: any) => void;
    onCancel: () => void;
}

const ProfessionalForm: React.FC<ProfessionalFormProps> = ({ onSubmit, onCancel }) => {
    const [activeTab, setActiveTab] = useState<'dados' | 'comissoes'>('dados');
    const [formData, setFormData] = useState({
        name: '',
        role: '',
        email: '',
        phone: '',
        status: 'Ativo'
    });

    const [services, setServices] = useState<Service[]>([]);
    const [commissions, setCommissions] = useState<{ id: number; service: string; price: string; percentage: number }[]>([]);
    const [loadingServices, setLoadingServices] = useState(false);

    useEffect(() => {
        loadServices();
    }, []);

    useEffect(() => {
        if (services.length > 0) {
            const initialCommissions = services.map(service => ({
                id: service.id,
                service: service.name,
                price: formatPrice(service.price),
                percentage: 50
            }));
            setCommissions(initialCommissions);
        }
    }, [services]);

    const loadServices = async () => {
        try {
            setLoadingServices(true);
            const data = await serviceService.getAll();
            setServices(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Erro ao carregar serviços:', error);
            setServices([]);
        } finally {
            setLoadingServices(false);
        }
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(price);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleCommissionChange = (id: number, value: string) => {
        const percentage = parseInt(value) || 0;
        setCommissions(prev => prev.map(c => c.id === id ? { ...c, percentage } : c));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit({ ...formData, commissions });
    };

    return (
        <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.tabs}>
                <button
                    type="button"
                    className={`${styles.tab} ${activeTab === 'dados' ? styles.active : ''}`}
                    onClick={() => setActiveTab('dados')}
                >
                    Dados do Profissional
                </button>
                <button
                    type="button"
                    className={`${styles.tab} ${activeTab === 'comissoes' ? styles.active : ''}`}
                    onClick={() => setActiveTab('comissoes')}
                >
                    Comissões
                </button>
            </div>

            {activeTab === 'dados' ? (
                <>
                    <div className={styles.field}>
                        <label htmlFor="name">Nome Completo</label>
                        <input
                            type="text"
                            id="name"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="Ex: Ana Silva"
                            required
                        />
                    </div>

                    <div className={styles.field}>
                        <label htmlFor="role">Especialidade / Cargo</label>
                        <input
                            type="text"
                            id="role"
                            name="role"
                            value={formData.role}
                            onChange={handleChange}
                            placeholder="Ex: Cabeleireira"
                            required
                        />
                    </div>

                    <div className={styles.row}>
                        <div className={styles.field}>
                            <label htmlFor="email">E-mail</label>
                            <input
                                type="email"
                                id="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="ana@exemplo.com"
                                required
                            />
                        </div>
                        <div className={styles.field}>
                            <label htmlFor="phone">Telefone</label>
                            <input
                                type="tel"
                                id="phone"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                placeholder="(11) 99999-9999"
                            />
                        </div>
                    </div>

                    <div className={styles.field}>
                        <label htmlFor="status">Status Inicial</label>
                        <select
                            id="status"
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                        >
                            <option value="Ativo">Ativo</option>
                            <option value="Inativo">Inativo</option>
                            <option value="Férias">Férias</option>
                        </select>
                    </div>
                </>
            ) : (
                <div className={styles.commissionList}>
                    {loadingServices ? (
                        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                            Carregando serviços...
                        </div>
                    ) : commissions.length === 0 ? (
                        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                            Nenhum serviço cadastrado. Cadastre serviços primeiro.
                        </div>
                    ) : (
                        commissions.map((c) => (
                            <div key={c.id} className={styles.commissionItem}>
                                <div className={styles.serviceInfo}>
                                    <span className={styles.serviceName}>{c.service}</span>
                                    <span className={styles.servicePrice}>{c.price}</span>
                                </div>
                                <div className={styles.commissionInput}>
                                    <input
                                        type="number"
                                        value={c.percentage}
                                        onChange={(e) => handleCommissionChange(c.id, e.target.value)}
                                        min="0"
                                        max="100"
                                    />
                                    <span>%</span>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            <div className={styles.actions}>
                <button type="button" className={styles.cancelButton} onClick={onCancel}>
                    Cancelar
                </button>
                <button type="submit" className={styles.submitButton}>
                    Salvar Profissional
                </button>
            </div>
        </form>
    );
};


export default ProfessionalForm;
