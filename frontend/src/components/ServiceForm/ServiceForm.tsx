'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Plus, Search } from 'lucide-react';
import styles from './ServiceForm.module.css';
import { clientService, Client } from '@/services/clientService';
import { serviceService, Service } from '@/services/serviceService';
import { professionalService, Professional } from '@/services/professionalService';
import { appointmentService } from '@/services/appointmentService';
import Modal from '@/components/Modal/Modal';
import ClientForm, { ClientData } from '@/components/ClientForm/ClientForm';

interface ServiceFormProps {
    onSubmit: (data: ServiceData) => void;
    onCancel: () => void;
    initialDate?: Date;
    initialHour?: number;
    initialMinutes?: number;
    initialData?: {
        name?: string;
        price?: number;
        duration?: number;
        category?: string;
        status?: string;
    };
    initialAppointmentData?: {
        client?: string;
        clientId?: string;
        professional?: string;
        professionalId?: string;
        service?: string;
        serviceType?: 'service' | 'package';
        packageId?: string;
        duration?: number;
        notes?: string;
    };
}

export interface ServiceData {
    id?: string;
    title?: string;
    client?: string;
    clientId?: string;
    professional?: string;
    professionalId?: string;
    service: string;
    serviceType?: 'service' | 'package';
    packageId?: string;
    serviceIds?: string[];
    date?: Date;
    hour?: number;
    minutes?: number;
    duration: number;
    notes?: string;
    name?: string;
    price?: number;
    category?: string;
    status?: string;
}

const ServiceForm: React.FC<ServiceFormProps> = ({
    onSubmit,
    onCancel,
    initialDate,
    initialHour = 11,
    initialMinutes = 0,
    initialData,
    initialAppointmentData,
}) => {
    const isScheduleForm = initialDate !== undefined;
    
    const [formData, setFormData] = useState({
        name: initialData?.name || '',
        service: initialAppointmentData?.service || '',
        serviceType: (initialAppointmentData?.serviceType || 'service') as 'service' | 'package',
        packageId: initialAppointmentData?.packageId || '',
        client: initialAppointmentData?.client || '',
        clientId: initialAppointmentData?.clientId || '',
        professional: initialAppointmentData?.professional || '',
        professionalId: initialAppointmentData?.professionalId || '',
        category: initialData?.category || '',
        price: initialData?.price?.toString() || '',
        duration: initialAppointmentData?.duration || initialData?.duration || (isScheduleForm ? 60 : 30),
        hour: initialHour,
        minutes: initialMinutes,
        notes: initialAppointmentData?.notes || '',
        status: initialData?.status || 'Ativo',
    });

    interface Package {
        id: number;
        name: string;
        services: number[];
        discount: number;
        finalPrice: number;
        status: string;
    }

    const [clients, setClients] = useState<Client[]>([]);
    const [services, setServices] = useState<Service[]>([]);
    const [packages, setPackages] = useState<Package[]>([]);
    const [professionals, setProfessionals] = useState<Professional[]>([]);
    const [clientSearch, setClientSearch] = useState('');
    const [filteredClients, setFilteredClients] = useState<Client[]>([]);
    const [showClientDropdown, setShowClientDropdown] = useState(false);
    const [isClientModalOpen, setIsClientModalOpen] = useState(false);
    const [loadingClients, setLoadingClients] = useState(false);
    const [loadingServices, setLoadingServices] = useState(false);
    const [loadingProfessionals, setLoadingProfessionals] = useState(false);
    const [showNoShowModal, setShowNoShowModal] = useState(false);
    const [noShowInfo, setNoShowInfo] = useState<{ servicePrice: number; preAgendamentoPrice: number; clientName: string } | null>(null);
    const [pendingSubmit, setPendingSubmit] = useState(false);
    const [clientHasNoShow, setClientHasNoShow] = useState(false);
    const clientInputRef = useRef<HTMLInputElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        console.log('ServiceForm recebeu:', { initialHour, initialMinutes });
        if (initialHour !== undefined) {
            setFormData(prev => ({ ...prev, hour: initialHour }));
        }
        if (initialMinutes !== undefined) {
            setFormData(prev => ({ ...prev, minutes: initialMinutes }));
        }
    }, [initialHour, initialMinutes]);

    useEffect(() => {
        if (isScheduleForm) {
            loadClients();
            loadServices();
            loadProfessionals();
            loadPackages();
            // Resetar estado do modal de NoShow quando o formulário é aberto
            setShowNoShowModal(false);
            setNoShowInfo(null);
        }
    }, [isScheduleForm]);

    useEffect(() => {
        if (initialAppointmentData) {
            setFormData(prev => ({
                ...prev,
                client: initialAppointmentData.client || '',
                clientId: initialAppointmentData.clientId || '',
                professional: initialAppointmentData.professional || '',
                professionalId: initialAppointmentData.professionalId || '',
                service: initialAppointmentData.service || '',
                serviceType: initialAppointmentData.serviceType || 'service',
                packageId: initialAppointmentData.packageId || '',
                duration: initialAppointmentData.duration || prev.duration,
                notes: initialAppointmentData.notes || '',
            }));
            if (initialAppointmentData.client) {
                setClientSearch(initialAppointmentData.client);
            }
        } else {
            // Se não há dados iniciais, resetar tudo (novo agendamento)
            setFormData(prev => ({
                ...prev,
                client: '',
                clientId: '',
                professional: '',
                professionalId: '',
                service: '',
                serviceType: 'service',
                packageId: '',
                notes: '',
            }));
            setClientSearch('');
            setShowNoShowModal(false);
            setNoShowInfo(null);
            setClientHasNoShow(false);
        }
    }, [initialAppointmentData]);

    // Recalcular preço do pré-agendamento quando serviço/pacote mudar e o modal estiver aberto
    useEffect(() => {
        if (showNoShowModal && noShowInfo && formData.clientId) {
            let servicePrice = 0;
            
            if (formData.serviceType === 'package' && formData.packageId) {
                const selectedPackage = packages.find(p => p.id.toString() === formData.packageId);
                if (selectedPackage) {
                    servicePrice = selectedPackage.finalPrice;
                }
            } else if (formData.serviceType === 'service' && formData.service) {
                const selectedService = services.find(s => s.id.toString() === formData.service);
                if (selectedService) {
                    servicePrice = selectedService.price;
                }
            }
            
            if (noShowInfo.servicePrice !== servicePrice) {
                setNoShowInfo({
                    ...noShowInfo,
                    servicePrice: servicePrice,
                    preAgendamentoPrice: servicePrice / 2
                });
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData.service, formData.packageId, formData.serviceType, showNoShowModal, packages, services]);

    const loadPackages = () => {
        try {
            const stored = localStorage.getItem('packages');
            if (stored) {
                const parsed = JSON.parse(stored);
                setPackages(Array.isArray(parsed) ? parsed : []);
            }
        } catch (error) {
            console.error('Erro ao carregar pacotes:', error);
            setPackages([]);
        }
    };

    useEffect(() => {
        if (clientSearch.trim() === '') {
            setFilteredClients([]);
            setShowClientDropdown(false);
        } else {
            const filtered = clients.filter(c =>
                c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
                c.phone.includes(clientSearch)
            );
            setFilteredClients(filtered);
            setShowClientDropdown(filtered.length > 0);
        }
    }, [clientSearch, clients]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node) &&
                clientInputRef.current &&
                !clientInputRef.current.contains(event.target as Node)
            ) {
                setShowClientDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const loadClients = async () => {
        try {
            setLoadingClients(true);
            const data = await clientService.getAll();
            setClients(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Erro ao carregar clientes:', error);
            setClients([]);
        } finally {
            setLoadingClients(false);
        }
    };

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

    const loadProfessionals = async () => {
        try {
            setLoadingProfessionals(true);
            const data = await professionalService.getAll();
            setProfessionals(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Erro ao carregar profissionais:', error);
            setProfessionals([]);
        } finally {
            setLoadingProfessionals(false);
        }
    };

    const checkAndShowNoShowModal = async (clientId: number, clientName: string) => {
        try {
            const result = await appointmentService.checkNoShow(clientId);
            if (result.hasNoShow) {
                setClientHasNoShow(true);
                // Calcular preço do pré-agendamento baseado no serviço/pacote selecionado
                let servicePrice = 0;
                
                if (formData.serviceType === 'package' && formData.packageId) {
                    const selectedPackage = packages.find(p => p.id.toString() === formData.packageId);
                    if (selectedPackage) {
                        servicePrice = selectedPackage.finalPrice;
                    }
                } else if (formData.serviceType === 'service' && formData.service) {
                    const selectedService = services.find(s => s.id.toString() === formData.service);
                    if (selectedService) {
                        servicePrice = selectedService.price;
                    }
                }
                
                // Sempre mostrar o modal se o cliente tem NoShow, mesmo sem serviço selecionado
                setNoShowInfo({
                    servicePrice: servicePrice,
                    preAgendamentoPrice: servicePrice / 2,
                    clientName: clientName
                });
                setShowNoShowModal(true);
            } else {
                setClientHasNoShow(false);
                // Se não tem NoShow, garantir que o modal está fechado
                setShowNoShowModal(false);
                setNoShowInfo(null);
            }
        } catch (error) {
            console.error('Erro ao verificar NoShow:', error);
            setClientHasNoShow(false);
        }
    };

    const handleClientSelect = async (client: Client) => {
        setFormData(prev => ({
            ...prev,
            client: client.name,
            clientId: client.id.toString(),
        }));
        setClientSearch(client.name);
        setShowClientDropdown(false);

        // Verificar se o cliente tem NoShow e mostrar modal
        await checkAndShowNoShowModal(client.id, client.name);
    };

    const handleClientSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setClientSearch(value);
        setFormData(prev => ({
            ...prev,
            client: value,
            clientId: '',
        }));
        // Fechar modal de NoShow quando o cliente é desmarcado
        setShowNoShowModal(false);
        setNoShowInfo(null);
        setClientHasNoShow(false);
    };

    const handleCreateClient = async (data: ClientData) => {
        try {
            const newClient = await clientService.create({
                name: data.name,
                phone: data.phone,
                email: data.email || undefined,
            });
            await loadClients();
            handleClientSelect(newClient);
            setIsClientModalOpen(false);
        } catch (error) {
            console.error('Erro ao criar cliente:', error);
        }
    };

    useEffect(() => {
        if (initialData) {
            setFormData(prev => ({
                ...prev,
                name: initialData.name || '',
                category: initialData.category || '',
                price: initialData.price?.toString() || '',
                duration: initialData.duration || prev.duration,
                status: initialData.status || 'Ativo',
            }));
        } else if (!isScheduleForm) {
            setFormData(prev => ({
                ...prev,
                name: '',
                category: '',
                price: '',
                duration: 30,
                status: 'Ativo',
            }));
        }
    }, [initialData, isScheduleForm]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        // Converter duration para número
        if (name === 'duration') {
            setFormData(prev => ({ ...prev, [name]: parseInt(value) || prev.duration }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const numValue = parseFloat(value) || 0;
        setFormData(prev => ({ ...prev, [name]: numValue }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (isScheduleForm) {
            if (!initialDate) return;

            const hourValue = typeof formData.hour === 'number' ? formData.hour : parseInt(String(formData.hour), 10);
            const minutesValue = typeof formData.minutes === 'number' ? formData.minutes : parseInt(String(formData.minutes), 10);
            
            console.log('ServiceForm enviando:', { 
                formDataHour: formData.hour, 
                formDataMinutes: formData.minutes,
                hourValue, 
                minutesValue 
            });
            
            if (!formData.clientId && !formData.client.trim()) {
                alert('Por favor, selecione ou crie um cliente');
                return;
            }

            if (formData.serviceType === 'service' && !formData.service) {
                alert('Por favor, selecione um serviço');
                return;
            }

            if (formData.serviceType === 'package' && !formData.packageId) {
                alert('Por favor, selecione um pacote');
                return;
            }

            const selectedProfessional = professionals.find(p => p.id.toString() === formData.professionalId);
            let title = '';
            // Garantir que duration seja um número
            let totalDuration = typeof formData.duration === 'number' ? formData.duration : parseInt(String(formData.duration)) || 60;
            let serviceIds: string[] = [];
            let servicePrice = 0;

            if (formData.serviceType === 'package') {
                const selectedPackage = packages.find(p => p.id.toString() === formData.packageId);
                if (selectedPackage) {
                    title = selectedPackage.name;
                    servicePrice = selectedPackage.finalPrice;
                    const packageServices = services.filter(s => selectedPackage.services.includes(s.id));
                    // Para pacote, usar a duração selecionada pelo usuário (já calculada)
                    // Se não tiver duração selecionada, calcular a partir dos serviços
                    if (!totalDuration || totalDuration === 60) {
                        totalDuration = packageServices.reduce((sum, s) => sum + s.duration, 0);
                    }
                    serviceIds = packageServices.map(s => s.id.toString());
                }
            } else {
                const selectedService = services.find(s => s.id.toString() === formData.service);
                if (selectedService) {
                    title = selectedService.name;
                    servicePrice = selectedService.price;
                    // Usar a duração selecionada pelo usuário (já está em totalDuration)
                    serviceIds = [selectedService.id.toString()];
                }
            }

            // Se o modal de NoShow estiver aberto, não permitir submit até fechar
            if (showNoShowModal) {
                return;
            }
            
            console.log('Duração final a ser salva:', totalDuration, 'Tipo:', typeof totalDuration);

            // SOLUÇÃO DEFINITIVA: Criar data usando construtor local com valores diretos
            // Isso garante que a data está no timezone local sem conversões
            const year = initialDate.getFullYear();
            const month = initialDate.getMonth(); // 0-11
            const day = initialDate.getDate();
            // Criar data no timezone local (construtor local não faz conversão de timezone)
            const localDate = new Date(year, month, day, 12, 0, 0, 0); // Usar meio-dia para evitar problemas
            
            const serviceData: ServiceData = {
                id: Date.now().toString(),
                title: title,
                client: formData.client,
                clientId: formData.clientId,
                professional: selectedProfessional?.name || formData.professional,
                professionalId: formData.professionalId,
                service: formData.serviceType === 'package' ? formData.packageId : formData.service,
                serviceType: formData.serviceType,
                packageId: formData.serviceType === 'package' ? formData.packageId : undefined,
                serviceIds: serviceIds,
                date: localDate,
                hour: hourValue,
                minutes: minutesValue,
                duration: totalDuration,
                notes: formData.notes,
            };

            // Fechar modal de NoShow após submeter
            setShowNoShowModal(false);
            setNoShowInfo(null);
            setClientHasNoShow(false);
            
            onSubmit(serviceData);
        } else {
            const serviceData: ServiceData = {
                name: formData.name,
                service: formData.name,
                price: parseFloat(formData.price.toString()),
                duration: formData.duration,
                category: formData.category,
                status: formData.status,
            };

            onSubmit(serviceData);
        }
    };


    const categories = [
        'Cabelo',
        'Unhas',
        'Estética',
        'Maquiagem',
        'Massagem',
    ];

    if (isScheduleForm) {
        return (
            <>
                <form className={styles.form} onSubmit={handleSubmit}>
                    <div className={styles.field} style={{ position: 'relative' }}>
                        <label htmlFor="client">Cliente</label>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                            <div style={{ flex: 1, position: 'relative' }}>
                                <input
                                    ref={clientInputRef}
                                    type="text"
                                    id="client"
                                    name="client"
                                    value={clientSearch}
                                    onChange={handleClientSearchChange}
                                    onFocus={() => {
                                        if (filteredClients.length > 0) {
                                            setShowClientDropdown(true);
                                        }
                                    }}
                                    placeholder="Buscar cliente..."
                                    required
                                    style={{ width: '100%' }}
                                />
                                {formData.clientId && clientHasNoShow && (
                                    <div style={{
                                        marginTop: '0.5rem',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '0.25rem',
                                        padding: '0.5rem 0.75rem',
                                        borderRadius: '6px',
                                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                        border: '1px solid rgba(239, 68, 68, 0.3)',
                                        fontSize: '0.75rem',
                                        fontWeight: '500',
                                        color: '#ef4444',
                                        width: 'fit-content'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                            <span>⚠️</span>
                                            <span>Cliente com histórico de &quot;No Show&quot;</span>
                                        </div>
                                        <div style={{ marginLeft: '1.25rem' }}>
                                            <span>Cobrar 50% do valor do serviço para agendar novamente</span>
                                        </div>
                                    </div>
                                )}
                                {showClientDropdown && filteredClients.length > 0 && (
                                    <div
                                        ref={dropdownRef}
                                        style={{
                                            position: 'absolute',
                                            top: '100%',
                                            left: 0,
                                            right: 0,
                                            backgroundColor: 'white',
                                            border: '1px solid var(--border)',
                                            borderRadius: '8px',
                                            marginTop: '4px',
                                            maxHeight: '200px',
                                            overflowY: 'auto',
                                            zIndex: 1000,
                                            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                                        }}
                                    >
                                        {filteredClients.map((client) => (
                                            <div
                                                key={client.id}
                                                onClick={() => handleClientSelect(client)}
                                                style={{
                                                    padding: '0.75rem 1rem',
                                                    cursor: 'pointer',
                                                    borderBottom: '1px solid var(--border)',
                                                    transition: 'background-color 0.2s'
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.05)';
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.backgroundColor = 'transparent';
                                                }}
                                            >
                                                <div style={{ fontWeight: '500' }}>{client.name}</div>
                                                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                                                    {client.phone}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsClientModalOpen(true)}
                                style={{
                                    padding: '0.5rem 1rem',
                                    borderRadius: '8px',
                                    border: '1px solid var(--primary)',
                                    background: 'transparent',
                                    color: 'var(--primary)',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    whiteSpace: 'nowrap',
                                    fontWeight: '500',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = 'var(--primary)';
                                    e.currentTarget.style.color = 'white';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = 'transparent';
                                    e.currentTarget.style.color = 'var(--primary)';
                                }}
                            >
                                <Plus size={16} />
                                Novo
                            </button>
                        </div>
                        {loadingClients && (
                            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                                Carregando clientes...
                            </div>
                        )}
                    </div>

                <div className={styles.field}>
                    <label htmlFor="professional">Profissional</label>
                    {loadingProfessionals ? (
                        <div style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>
                            Carregando profissionais...
                        </div>
                    ) : (
                        <select
                            id="professional"
                            name="professionalId"
                            value={formData.professionalId}
                            onChange={(e) => {
                                const selected = professionals.find(p => p.id.toString() === e.target.value);
                                setFormData(prev => ({
                                    ...prev,
                                    professionalId: e.target.value,
                                    professional: selected?.name || '',
                                }));
                            }}
                            required
                        >
                            <option value="">Selecione um profissional</option>
                            {professionals.map((prof) => (
                                <option key={prof.id} value={prof.id.toString()}>
                                    {prof.name} {prof.role ? `- ${prof.role}` : ''}
                                </option>
                            ))}
                        </select>
                    )}
                </div>

                <div className={styles.field}>
                    <label>Tipo</label>
                    <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.5rem' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                            <input
                                type="radio"
                                name="serviceType"
                                value="service"
                                checked={formData.serviceType === 'service'}
                                onChange={(e) => {
                                    setFormData(prev => ({
                                        ...prev,
                                        serviceType: e.target.value as 'service' | 'package',
                                        service: '',
                                        packageId: '',
                                        duration: prev.duration,
                                    }));
                                }}
                            />
                            <span>Serviço</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                            <input
                                type="radio"
                                name="serviceType"
                                value="package"
                                checked={formData.serviceType === 'package'}
                                onChange={(e) => {
                                    setFormData(prev => ({
                                        ...prev,
                                        serviceType: e.target.value as 'service' | 'package',
                                        service: '',
                                        packageId: '',
                                        duration: prev.duration,
                                    }));
                                }}
                            />
                            <span>Pacote</span>
                        </label>
                    </div>
                </div>

                {formData.serviceType === 'service' && (
                    <div className={styles.field}>
                        <label htmlFor="service">Serviço</label>
                        {loadingServices ? (
                            <div style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>
                                Carregando serviços...
                            </div>
                        ) : (
                            <select
                                id="service"
                                name="service"
                                value={formData.service}
                                onChange={(e) => {
                                    const selected = services.find(s => s.id.toString() === e.target.value);
                                    setFormData(prev => ({
                                        ...prev,
                                        service: e.target.value,
                                        // Não sobrescrever a duração - manter a que o usuário selecionou
                                        // duration: selected?.duration || prev.duration,
                                    }));
                                }}
                                required
                            >
                                <option value="">Selecione um serviço</option>
                                {services.filter(s => s.status === 'Ativo').map((service) => (
                                    <option key={service.id} value={service.id.toString()}>
                                        {service.name} - {new Intl.NumberFormat('pt-BR', {
                                            style: 'currency',
                                            currency: 'BRL'
                                        }).format(service.price)}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                )}

                {formData.serviceType === 'package' && (
                    <div className={styles.field}>
                        <label htmlFor="package">Pacote</label>
                        {packages.length === 0 ? (
                            <div style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>
                                Nenhum pacote cadastrado. Cadastre pacotes na página de Serviços.
                            </div>
                        ) : (
                            <select
                                id="package"
                                name="packageId"
                                value={formData.packageId}
                                onChange={(e) => {
                                    const selected = packages.find(p => p.id.toString() === e.target.value);
                                    if (selected) {
                                        const packageServices = services.filter(s => selected.services.includes(s.id));
                                        const totalDuration = packageServices.reduce((sum, s) => sum + s.duration, 0);
                                        setFormData(prev => ({
                                            ...prev,
                                            packageId: e.target.value,
                                            // Para pacote, atualizar a duração apenas se o usuário ainda não alterou manualmente
                                            // Se já tiver uma duração customizada, manter
                                            duration: prev.duration || totalDuration,
                                        }));
                                    }
                                }}
                                required
                            >
                                <option value="">Selecione um pacote</option>
                                {packages.filter(p => p.status === 'Ativo').map((pkg) => {
                                    const packageServices = services.filter(s => pkg.services.includes(s.id));
                                    const servicesNames = packageServices.map(s => s.name).join(', ');
                                    return (
                                        <option key={pkg.id} value={pkg.id.toString()}>
                                            {pkg.name} - {new Intl.NumberFormat('pt-BR', {
                                                style: 'currency',
                                                currency: 'BRL'
                                            }).format(pkg.finalPrice)} {servicesNames ? `(${servicesNames})` : ''}
                                        </option>
                                    );
                                })}
                            </select>
                        )}
                    </div>
                )}

                <div className={styles.row}>
                    <div className={styles.field}>
                        <label htmlFor="hour">Hora</label>
                        <input
                            type="number"
                            id="hour"
                            name="hour"
                            value={formData.hour}
                            onChange={handleNumberChange}
                            min="0"
                            max="23"
                            required
                        />
                    </div>
                    <div className={styles.field}>
                        <label htmlFor="minutes">Minutos</label>
                        <select
                            id="minutes"
                            name="minutes"
                            value={formData.minutes}
                            onChange={handleChange}
                            required
                        >
                            <option value="0">00</option>
                            <option value="15">15</option>
                            <option value="30">30</option>
                            <option value="45">45</option>
                        </select>
                    </div>
                    <div className={styles.field}>
                        <label htmlFor="duration">Duração (min)</label>
                        <select
                            id="duration"
                            name="duration"
                            value={formData.duration}
                            onChange={handleChange}
                            required
                        >
                            <option value="30">30 min</option>
                            <option value="60">1 hora</option>
                            <option value="90">1h 30min</option>
                            <option value="120">2 horas</option>
                            <option value="180">3 horas</option>
                        </select>
                    </div>
                </div>

                <div className={styles.field}>
                    <label htmlFor="notes">Observações</label>
                    <textarea
                        id="notes"
                        name="notes"
                        value={formData.notes}
                        onChange={handleChange}
                        placeholder="Observações adicionais..."
                        rows={3}
                    />
                </div>

                <div className={styles.actions}>
                    <button type="button" className={styles.cancelButton} onClick={onCancel}>
                        Cancelar
                    </button>
                    <button type="submit" className={styles.submitButton}>
                        Agendar Serviço
                    </button>
                </div>
            </form>

            <Modal
                isOpen={isClientModalOpen}
                onClose={() => setIsClientModalOpen(false)}
                title="Novo Cliente"
            >
                <ClientForm
                    onSubmit={handleCreateClient}
                    onCancel={() => setIsClientModalOpen(false)}
                />
            </Modal>
        </>
    );
}

    return (
        <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.field}>
                <label htmlFor="name">Nome do Serviço</label>
                <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Ex: Corte Feminino"
                    required
                />
            </div>

            <div className={styles.row}>
                <div className={styles.field}>
                    <label htmlFor="category">Categoria</label>
                    <select
                        id="category"
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        required
                    >
                        <option value="">Selecione uma categoria</option>
                        {categories.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </select>
                </div>
                <div className={styles.field}>
                    <label htmlFor="price">Preço (R$)</label>
                    <input
                        type="number"
                        id="price"
                        name="price"
                        value={formData.price}
                        onChange={handleNumberChange}
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        required
                    />
                </div>
            </div>

            <div className={styles.row}>
                <div className={styles.field}>
                    <label htmlFor="duration">Duração (minutos)</label>
                    <input
                        type="number"
                        id="duration"
                        name="duration"
                        value={formData.duration}
                        onChange={handleNumberChange}
                        min="15"
                        step="15"
                        required
                    />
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
            </div>

            <div className={styles.actions}>
                <button type="button" className={styles.cancelButton} onClick={onCancel}>
                    Cancelar
                </button>
                <button type="submit" className={styles.submitButton}>
                    {initialData ? 'Atualizar Serviço' : 'Salvar Serviço'}
                </button>
            </div>
        </form>
    );
};

export default ServiceForm;
