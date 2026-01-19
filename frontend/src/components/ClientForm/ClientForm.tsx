'use client';

import React, { useState } from 'react';
import styles from './ClientForm.module.css';

interface ClientFormProps {
    onSubmit: (data: ClientData) => void;
    onCancel: () => void;
    initialData?: ClientData;
}

export interface ClientData {
    name: string;
    phone: string;
    email?: string;
}

const ClientForm: React.FC<ClientFormProps> = ({
    onSubmit,
    onCancel,
    initialData,
}) => {
    const [formData, setFormData] = useState({
        name: initialData?.name || '',
        phone: initialData?.phone || '',
        email: initialData?.email || '',
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    React.useEffect(() => {
        if (initialData) {
            setFormData({
                name: initialData.name || '',
                phone: initialData.phone || '',
                email: initialData.email || '',
            });
        } else {
            setFormData({
                name: '',
                phone: '',
                email: '',
            });
        }
    }, [initialData]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (isSubmitting) return;

        setIsSubmitting(true);
        
        const clientData: ClientData = {
            name: formData.name.trim(),
            phone: formData.phone.trim(),
            email: formData.email.trim() || undefined,
        };

        try {
            await onSubmit(clientData);
            setFormData({ name: '', phone: '', email: '' });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.field}>
                <label htmlFor="name">Nome</label>
                <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Nome completo do cliente"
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
                    required
                />
            </div>

            <div className={styles.field}>
                <label htmlFor="email">E-mail</label>
                <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="cliente@exemplo.com"
                />
            </div>

            <div className={styles.actions}>
                <button type="button" className={styles.cancelButton} onClick={onCancel} disabled={isSubmitting}>
                    Cancelar
                </button>
                <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
                    {isSubmitting ? 'Salvando...' : initialData ? 'Atualizar Cliente' : 'Salvar Cliente'}
                </button>
            </div>
        </form>
    );
};

export default ClientForm;
