'use client';

import React, { useState, useEffect } from 'react';
import styles from './PackageForm.module.css';

interface Service {
    id: number;
    name: string;
    price: number;
    duration: number;
    category: string;
}

interface PackageFormProps {
    onSubmit: (data: PackageData) => void;
    onCancel: () => void;
    availableServices: Service[];
}

export interface PackageData {
    id?: number;
    name: string;
    services: number[];
    discount: number;
    finalPrice: number;
    status: string;
}

const PackageForm: React.FC<PackageFormProps> = ({
    onSubmit,
    onCancel,
    availableServices,
}) => {
    const [formData, setFormData] = useState({
        name: '',
        selectedServices: [] as number[],
        discount: 0,
        status: 'Ativo',
    });

    const selectedServicesData = availableServices.filter(s => 
        formData.selectedServices.includes(s.id)
    );

    const totalPrice = selectedServicesData.reduce((sum, service) => sum + service.price, 0);
    const discountAmount = (totalPrice * formData.discount) / 100;
    const finalPrice = totalPrice - discountAmount;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const numValue = parseFloat(value) || 0;
        setFormData(prev => ({ ...prev, [name]: numValue }));
    };


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        if (formData.selectedServices.length === 0) {
            alert('Selecione pelo menos um serviço');
            return;
        }

        const packageData: PackageData = {
            name: formData.name,
            services: formData.selectedServices,
            discount: formData.discount,
            finalPrice: finalPrice,
            status: formData.status,
        };

        onSubmit(packageData);
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(price);
    };

    return (
        <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.field}>
                <label htmlFor="name">Nome do Pacote</label>
                <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Ex: Combo Masculino"
                    required
                />
            </div>

            <div className={styles.field}>
                <label htmlFor="services">Serviços Incluídos</label>
                <select
                    id="services"
                    name="services"
                    multiple
                    size={6}
                    value={formData.selectedServices.map(String)}
                    onChange={(e) => {
                        const selected = Array.from(e.target.selectedOptions, option => parseInt(option.value));
                        setFormData(prev => ({ ...prev, selectedServices: selected }));
                    }}
                    className={styles.servicesSelect}
                    required
                >
                    {availableServices.map((service) => (
                        <option key={service.id} value={service.id.toString()}>
                            {service.name} - {formatPrice(service.price)}
                        </option>
                    ))}
                </select>
                <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                    Mantenha Ctrl (ou Cmd no Mac) pressionado para selecionar múltiplos serviços
                </small>
            </div>

            <div className={styles.priceSummary}>
                <div className={styles.priceRow}>
                    <span>Subtotal:</span>
                    <span>{formatPrice(totalPrice)}</span>
                </div>
                <div className={styles.priceRow}>
                    <label htmlFor="discount">Desconto (%):</label>
                    <input
                        type="number"
                        id="discount"
                        name="discount"
                        value={formData.discount}
                        onChange={handleNumberChange}
                        min="0"
                        max="100"
                        step="0.1"
                        className={styles.discountInput}
                    />
                </div>
                {formData.discount > 0 && (
                    <div className={styles.priceRow}>
                        <span>Valor do Desconto:</span>
                        <span style={{ color: '#10b981' }}>-{formatPrice(discountAmount)}</span>
                    </div>
                )}
                <div className={`${styles.priceRow} ${styles.finalPrice}`}>
                    <span>Preço Final:</span>
                    <span>{formatPrice(finalPrice)}</span>
                </div>
            </div>

            <div className={styles.field}>
                <label htmlFor="status">Status</label>
                <select
                    id="status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    required
                >
                    <option value="Ativo">Ativo</option>
                    <option value="Inativo">Inativo</option>
                </select>
            </div>

            <div className={styles.actions}>
                <button type="button" className={styles.cancelButton} onClick={onCancel}>
                    Cancelar
                </button>
                <button type="submit" className={styles.submitButton}>
                    Salvar Pacote
                </button>
            </div>
        </form>
    );
};

export default PackageForm;
