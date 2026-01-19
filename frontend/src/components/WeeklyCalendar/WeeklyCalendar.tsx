'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, User, Plus, Edit, Trash2, X, MoreVertical, Clock, User as UserIcon, Briefcase } from 'lucide-react';
import Modal from '@/components/Modal/Modal';
import ServiceForm, { ServiceData } from '@/components/ServiceForm/ServiceForm';
import { appointmentService, Appointment } from '@/services/appointmentService';
import { serviceService } from '@/services/serviceService';
import styles from './WeeklyCalendar.module.css';

const WeeklyCalendar = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [events, setEvents] = useState<ServiceData[]>([]);
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<ServiceData | null>(null);
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
    const [editingEvent, setEditingEvent] = useState<ServiceData | null>(null);
    const [loadingAppointment, setLoadingAppointment] = useState(false);
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [selectedHour, setSelectedHour] = useState<number>(8);
    const [selectedMinutes, setSelectedMinutes] = useState<number>(0);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const timeColumnRef = useRef<HTMLDivElement>(null);

    const getWeekDates = (date: Date) => {
        const startOfWeek = new Date(date);
        const day = startOfWeek.getDay();
        const diff = startOfWeek.getDate() - day;
        startOfWeek.setDate(diff);
        startOfWeek.setHours(0, 0, 0, 0); // Garantir hora local

        const dates = [];
        for (let i = 0; i < 7; i++) {
            const current = new Date(startOfWeek);
            current.setDate(startOfWeek.getDate() + i);
            current.setHours(0, 0, 0, 0); // Garantir hora local
            dates.push(current);
        }
        return dates;
    };

    const weekDates = getWeekDates(currentDate);

    const formatDateRange = () => {
        const first = weekDates[0];
        const last = weekDates[6];
        const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        if (first.getMonth() === last.getMonth()) {
            return `${first.getDate()}-${last.getDate()} de ${months[last.getMonth()]} de ${last.getFullYear()}`;
        }
        return `${first.getDate()} ${months[first.getMonth()]} - ${last.getDate()} ${months[last.getMonth()]} de ${last.getFullYear()}`;
    };

    const navigateDate = (direction: 'prev' | 'next') => {
        const newDate = new Date(currentDate);
        newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
        setCurrentDate(newDate);
    };

    const goToToday = () => {
        setCurrentDate(new Date());
    };

    const getDayName = (date: Date) => {
        const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
        return days[date.getDay()];
    };

    const hours = Array.from({ length: 24 }, (_, i) => i);

    const isToday = (date: Date) => {
        const today = new Date();
        return (
            date.getDate() === today.getDate() &&
            date.getMonth() === today.getMonth() &&
            date.getFullYear() === today.getFullYear()
        );
    };

    const handleCellClick = (e: React.MouseEvent<HTMLDivElement>, date: Date, hour: number) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const clickY = e.clientY - rect.top;
        const minutesInHour = Math.min(Math.max(0, Math.floor((clickY / 60) * 60)), 59);
        const roundedMinutes = Math.floor(minutesInHour / 15) * 15;
        
        console.log('Clique capturado:', { hour, minutes: roundedMinutes, clickY, date });
        
        // Criar nova data usando construtor local para evitar problemas de timezone
        const year = date.getFullYear();
        const month = date.getMonth();
        const day = date.getDate();
        const localDate = new Date(year, month, day, 0, 0, 0, 0);
        
        console.log('Data criada:', { original: date, year, month, day, localDate });
        
        setSelectedDate(localDate);
        setSelectedHour(hour);
        setSelectedMinutes(roundedMinutes);
        setIsModalOpen(true);
    };

    const handleServiceSubmit = async (serviceData: ServiceData) => {
        try {
            const hourValue = typeof serviceData.hour === 'number' ? serviceData.hour : parseInt(String(serviceData.hour), 10);
            const minutesValue = typeof serviceData.minutes === 'number' ? serviceData.minutes : parseInt(String(serviceData.minutes), 10);
            
            if (!serviceData.clientId) {
                alert('Por favor, selecione um cliente');
                return;
            }

            // SOLUÇÃO DEFINITIVA: Usar os valores diretos da data sem conversões
            const date = serviceData.date || selectedDate!;
            
            // Extrair valores diretamente da data (já está no timezone local)
            const year = date.getFullYear();
            const month = date.getMonth() + 1; // getMonth() retorna 0-11, precisamos 1-12
            const day = date.getDate();
            
            // Formatar data diretamente sem criar novos objetos Date
            const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            
            // Log para debug (pode remover depois)
            console.log('Data formatada para envio:', dateStr, '| Data original:', date.toLocaleDateString('pt-BR'));
            
            if (editingEvent && editingEvent.id) {
                // Atualizar agendamento existente
                const appointmentId = parseInt(editingEvent.id);
                
                // Se for pacote, pegar o primeiro serviço do pacote
                let serviceId = parseInt(serviceData.service);
                if (serviceData.serviceType === 'package' && serviceData.serviceIds && serviceData.serviceIds.length > 0) {
                    serviceId = parseInt(serviceData.serviceIds[0]);
                }
                
                await appointmentService.update(appointmentId, {
                    clientId: parseInt(serviceData.clientId),
                    professionalId: serviceData.professionalId ? parseInt(serviceData.professionalId) : undefined,
                    serviceId: serviceId,
                    date: dateStr,
                    hour: hourValue,
                    minutes: minutesValue,
                    duration: serviceData.duration,
                    notes: serviceData.notes || undefined,
                });
                
                await loadAppointments();
            } else {
                // Criar novo agendamento
                let serviceIdToUse: number;
                let notesToSave = serviceData.notes || '';
                
                let packagePrice: number | undefined = undefined;
                
                if (serviceData.serviceType === 'package' && serviceData.serviceIds && serviceData.serviceIds.length > 0) {
                    // Se for pacote, criar apenas 1 agendamento representando o pacote
                    // Usar o primeiro serviço do pacote como referência
                    serviceIdToUse = parseInt(serviceData.serviceIds[0]);
                    
                    // Buscar informações do pacote do localStorage
                    try {
                        const stored = localStorage.getItem('packages');
                        if (stored) {
                            const packages = JSON.parse(stored);
                            const selectedPackage = packages.find((p: any) => p.id.toString() === serviceData.packageId);
                            
                            if (selectedPackage) {
                                // Buscar nomes dos serviços do pacote
                                const packageServiceIds = selectedPackage.services.map((id: number) => id.toString());
                                const allServices = await serviceService.getAll();
                                const packageServices = allServices.filter(s => packageServiceIds.includes(s.id.toString()));
                                const serviceNames = packageServices.map(s => s.name).join(', ');
                                
                                // Adicionar informações do pacote nas observações
                                const packageInfo = `[PACOTE: ${selectedPackage.name}]\nServiços incluídos: ${serviceNames}`;
                                notesToSave = notesToSave ? `${packageInfo}\n\n${notesToSave}` : packageInfo;
                                
                                // Usar o preço final do pacote
                                packagePrice = selectedPackage.finalPrice;
                            }
                        }
                    } catch (error) {
                        console.error('Erro ao buscar informações do pacote:', error);
                    }
                } else {
                    // Serviço único
                    serviceIdToUse = parseInt(serviceData.service);
                }
                
                if (isNaN(serviceIdToUse) || serviceIdToUse === 0) {
                    alert('Erro: ID do serviço inválido');
                    return;
                }
                
                await appointmentService.create({
                    clientId: parseInt(serviceData.clientId),
                    professionalId: serviceData.professionalId ? parseInt(serviceData.professionalId) : undefined,
                    serviceId: serviceIdToUse,
                    date: dateStr,
                    hour: hourValue,
                    minutes: minutesValue,
                    duration: serviceData.duration,
                    notes: notesToSave || undefined,
                    price: packagePrice, // Enviar preço do pacote se for pacote
                });
                
                await loadAppointments();
            }
            
            setIsModalOpen(false);
            setEditingEvent(null);
            setSelectedDate(null);
        } catch (error) {
            console.error('Erro ao salvar agendamento:', error);
            alert('Erro ao salvar agendamento. Tente novamente.');
        }
    };

    const handleModalClose = () => {
        setIsModalOpen(false);
        setEditingEvent(null);
        setSelectedDate(null);
        // Forçar remontagem do ServiceForm para resetar estado interno
        setSelectedHour(11);
        setSelectedMinutes(0);
    };

    const handleEventClick = async (e: React.MouseEvent<HTMLDivElement>, event: ServiceData) => {
        e.stopPropagation();
        setSelectedEvent(event);
        setIsDetailsModalOpen(true);
        setLoadingAppointment(true);
        
        // Buscar detalhes completos do agendamento
        if (event.id) {
            try {
                const appointment = await appointmentService.getById(parseInt(event.id));
                setSelectedAppointment(appointment);
            } catch (error) {
                console.error('Erro ao carregar detalhes do agendamento:', error);
            } finally {
                setLoadingAppointment(false);
            }
        }
    };

    const handleEditClick = () => {
        if (selectedEvent) {
            setEditingEvent(selectedEvent);
            const eventDate = selectedEvent.date ? new Date(selectedEvent.date) : new Date();
            setSelectedDate(eventDate);
            setSelectedHour(selectedEvent.hour || 8);
            setSelectedMinutes(selectedEvent.minutes || 0);
            setIsDetailsModalOpen(false);
            setIsModalOpen(true);
        }
    };

    const handleDeleteClick = async () => {
        if (selectedEvent && selectedEvent.id) {
            if (confirm('Tem certeza que deseja excluir este agendamento?')) {
                try {
                    await appointmentService.delete(parseInt(selectedEvent.id));
                    await loadAppointments();
                    setIsDetailsModalOpen(false);
                    setSelectedEvent(null);
                    setSelectedAppointment(null);
                } catch (error) {
                    console.error('Erro ao excluir agendamento:', error);
                    alert('Erro ao excluir agendamento. Tente novamente.');
                }
            }
        }
    };

    const handleDetailsModalClose = () => {
        setIsDetailsModalOpen(false);
        setSelectedEvent(null);
        setSelectedAppointment(null);
    };

    const formatDateTime = (appointment: Appointment | null, event: ServiceData | null) => {
        if (!appointment && !event) return '';
        
        // SOLUÇÃO DEFINITIVA: Criar data no timezone local a partir da string
        let date: Date;
        if (appointment?.date) {
            // Parse da data string (formato: "2026-01-19T00:00:00Z" ou "2026-01-19")
            const dateStr = appointment.date.split('T')[0]; // Pega apenas "2026-01-19"
            const [year, month, day] = dateStr.split('-').map(Number);
            date = new Date(year, month - 1, day, 12, 0, 0, 0); // Usar meio-dia para evitar problemas
        } else if (event?.date) {
            date = event.date;
        } else {
            date = new Date();
        }
        
        const hour = appointment?.hour ?? event?.hour ?? 0;
        const minutes = appointment?.minutes ?? event?.minutes ?? 0;
        const duration = appointment?.duration ?? event?.duration ?? 60;
        
        const startTime = `${hour.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
        const endMinutes = (hour * 60 + minutes + duration) % (24 * 60);
        const endHour = Math.floor(endMinutes / 60);
        const endMin = endMinutes % 60;
        const endTime = `${endHour.toString().padStart(2, '0')}:${endMin.toString().padStart(2, '0')}`;
        
        const days = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
        const months = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
        
        const dayName = days[date.getDay()];
        const day = date.getDate();
        const month = months[date.getMonth()];
        const year = date.getFullYear();
        
        return `${dayName}, ${day} de ${month} de ${year} • ${startTime} – ${endTime}`;
    };

    const getEventsForDay = (date: Date) => {
        return events.filter(event => {
            if (!event.date) return false;
            // Comparar diretamente os valores da data sem criar novos objetos Date
            const eventDate = event.date;
            return (
                eventDate.getDate() === date.getDate() &&
                eventDate.getMonth() === date.getMonth() &&
                eventDate.getFullYear() === date.getFullYear()
            );
        });
    };

    const getEventPosition = (event: ServiceData) => {
        if (event.hour === undefined || event.hour === null || event.minutes === undefined || event.minutes === null) {
            return { top: 0, height: 60 };
        }
        const totalMinutes = event.hour * 60 + event.minutes;
        const top = totalMinutes;
        const height = event.duration || 60;
        return { top, height };
    };

    // Detectar eventos conflitantes e calcular posições lado a lado
    const getEventLayout = (events: ServiceData[]): Map<string, { left: number; width: number }> => {
        const layouts = new Map<string, { left: number; width: number }>();
        if (events.length === 0) return layouts;

        // Ordenar eventos por horário de início
        const sortedEvents = [...events].sort((a, b) => {
            const aStart = (a.hour || 0) * 60 + (a.minutes || 0);
            const bStart = (b.hour || 0) * 60 + (b.minutes || 0);
            return aStart - bStart;
        });

        // Agrupar eventos conflitantes
        const groups: ServiceData[][] = [];
        const processed = new Set<string>();

        sortedEvents.forEach((event) => {
            if (processed.has(event.id || '')) return;

            const eventStart = (event.hour || 0) * 60 + (event.minutes || 0);
            const eventEnd = eventStart + (event.duration || 60);

            // Encontrar todos os eventos que se sobrepõem com este
            const conflicting: ServiceData[] = [event];
            processed.add(event.id || '');

            sortedEvents.forEach((otherEvent) => {
                if (processed.has(otherEvent.id || '')) return;
                if (event.id === otherEvent.id) return;

                const otherStart = (otherEvent.hour || 0) * 60 + (otherEvent.minutes || 0);
                const otherEnd = otherStart + (otherEvent.duration || 60);

                // Verificar se há sobreposição
                if (
                    (otherStart < eventEnd && otherEnd > eventStart) ||
                    (eventStart < otherEnd && eventEnd > otherStart)
                ) {
                    conflicting.push(otherEvent);
                    processed.add(otherEvent.id || '');
                }
            });

            if (conflicting.length > 0) {
                groups.push(conflicting);
            }
        });

        // Calcular layout para cada grupo
        groups.forEach((group) => {
            const groupSize = group.length;
            // Calcular largura considerando margens (4px de cada lado = 8px total por evento)
            // Usar 98% do espaço total para deixar margens
            const availableWidth = 98;
            const widthPercent = availableWidth / groupSize;
            const spacing = (100 - availableWidth) / (groupSize + 1);

            group.forEach((event, index) => {
                layouts.set(event.id || '', {
                    left: spacing + (index * (widthPercent + spacing)),
                    width: widthPercent,
                });
            });
        });

        return layouts;
    };

    const formatHour = (hour: number) => {
        return hour.toString().padStart(2, '0') + ':00';
    };

    useEffect(() => {
        if (scrollContainerRef.current) {
            const scrollTo8AM = 8 * 60;
            scrollContainerRef.current.scrollTop = scrollTo8AM;
        }
    }, [currentDate]);

    useEffect(() => {
        loadAppointments();
    }, [currentDate]);

    const loadAppointments = async () => {
        try {
            const startDate = new Date(weekDates[0]);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(weekDates[6]);
            endDate.setHours(23, 59, 59, 999);
            
            // Formatar datas no timezone local
            const formatDateLocal = (date: Date) => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };
            
            const data = await appointmentService.getAll(
                formatDateLocal(startDate),
                formatDateLocal(endDate)
            );
            setAppointments(Array.isArray(data) ? data : []);
            
            // Converter appointments para ServiceData para exibição
            // SOLUÇÃO DEFINITIVA: Criar data no timezone local a partir da string
            const convertedEvents: ServiceData[] = data.map((apt: Appointment) => {
                // Parse da data string (formato: "2026-01-19T00:00:00Z" ou "2026-01-19")
                // Extrair apenas a parte da data (YYYY-MM-DD) para evitar problemas de timezone
                const dateStr = apt.date.split('T')[0]; // Pega apenas "2026-01-19"
                const [year, month, day] = dateStr.split('-').map(Number);
                
                // Criar data no timezone local usando construtor local
                const localDate = new Date(year, month - 1, day, 12, 0, 0, 0); // Usar meio-dia para evitar problemas
                
                // Verificar se é um pacote (verifica se há [PACOTE: ...] nas observações)
                let title = apt.serviceName;
                let isPackage = false;
                let packageName = '';
                let packageId = '';
                
                if (apt.notes && apt.notes.includes('[PACOTE:')) {
                    isPackage = true;
                    const packageMatch = apt.notes.match(/\[PACOTE: ([^\]]+)\]/);
                    if (packageMatch) {
                        packageName = packageMatch[1];
                        title = packageName; // Usar nome do pacote como título
                        
                        // Buscar o ID do pacote no localStorage pelo nome
                        try {
                            const stored = localStorage.getItem('packages');
                            if (stored) {
                                const packages = JSON.parse(stored);
                                const foundPackage = packages.find((p: any) => p.name === packageName);
                                if (foundPackage) {
                                    packageId = foundPackage.id.toString();
                                }
                            }
                        } catch (error) {
                            console.error('Erro ao buscar pacote no localStorage:', error);
                        }
                    }
                }
                
                return {
                    id: apt.id.toString(),
                    title: title,
                    client: apt.clientName,
                    clientId: apt.clientId.toString(),
                    professional: apt.professionalName || '',
                    professionalId: apt.professionalId?.toString(),
                    service: apt.serviceId.toString(),
                    serviceType: isPackage ? 'package' : 'service',
                    packageId: packageId,
                    date: localDate,
                    hour: apt.hour,
                    minutes: apt.minutes,
                    duration: apt.duration,
                    notes: apt.notes || '',
                };
            });
            setEvents(convertedEvents);
        } catch (error: any) {
            console.error('Erro ao carregar agendamentos:', error);
            // Não mostrar erro se for erro de rede (failed to fetch), apenas inicializar com lista vazia
            if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
                console.warn('Erro de rede, inicializando com lista vazia');
                setEvents([]);
            }
        }
    };

    const handleTimeColumnScroll = (e: React.UIEvent<HTMLDivElement>) => {
        if (scrollContainerRef.current && timeColumnRef.current) {
            scrollContainerRef.current.scrollTop = e.currentTarget.scrollTop;
        }
    };

    const handleDaysScroll = (e: React.UIEvent<HTMLDivElement>) => {
        if (timeColumnRef.current) {
            timeColumnRef.current.scrollTop = e.currentTarget.scrollTop;
        }
    };

    return (
        <div className={styles.container}>
            <Modal
                isOpen={isModalOpen}
                onClose={handleModalClose}
                title={editingEvent ? "Editar Agendamento" : "Agendar Serviço"}
            >
                <ServiceForm
                    key={`service-form-${isModalOpen ? 'open' : 'closed'}-${selectedDate?.getTime() || Date.now()}-${editingEvent?.id || 'new'}`}
                    onSubmit={handleServiceSubmit}
                    onCancel={handleModalClose}
                    initialDate={selectedDate || undefined}
                    initialHour={selectedHour}
                    initialMinutes={selectedMinutes}
                    initialAppointmentData={editingEvent ? {
                        client: editingEvent.client || '',
                        clientId: editingEvent.clientId || '',
                        professional: editingEvent.professional || '',
                        professionalId: editingEvent.professionalId || '',
                        service: editingEvent.service || '',
                        serviceType: editingEvent.serviceType || 'service',
                        packageId: editingEvent.packageId || '',
                        duration: editingEvent.duration,
                        notes: editingEvent.notes || '',
                    } : undefined}
                />
            </Modal>

            <Modal
                isOpen={isDetailsModalOpen}
                onClose={handleDetailsModalClose}
                title=""
            >
                {loadingAppointment ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        Carregando detalhes...
                    </div>
                ) : (
                    <div style={{
                        backgroundColor: 'var(--background)',
                        color: 'var(--foreground)',
                        borderRadius: '8px',
                        padding: '0',
                        minWidth: '500px',
                        maxWidth: '600px'
                    }}>
                        {/* Header com botões de ação */}
                        <div style={{
                            display: 'flex',
                            justifyContent: 'flex-end',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '1rem 1.5rem',
                            borderBottom: '1px solid var(--border)'
                        }}>
                            <button
                                onClick={handleEditClick}
                                style={{
                                    padding: '0.5rem',
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    borderRadius: '50%',
                                    color: 'var(--foreground)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'background-color 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--glass-bg)'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                title="Editar"
                            >
                                <Edit size={20} />
                            </button>
                            <button
                                onClick={handleDeleteClick}
                                style={{
                                    padding: '0.5rem',
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    borderRadius: '50%',
                                    color: '#ef4444',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'background-color 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                title="Excluir"
                            >
                                <Trash2 size={20} />
                            </button>
                            <button
                                onClick={handleDetailsModalClose}
                                style={{
                                    padding: '0.5rem',
                                    background: 'var(--primary)',
                                    border: 'none',
                                    cursor: 'pointer',
                                    borderRadius: '50%',
                                    color: 'white',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: '32px',
                                    height: '32px',
                                    transition: 'background-color 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--primary-hover)'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--primary)'}
                                title="Fechar"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Conteúdo do agendamento */}
                        <div style={{ padding: '1.5rem' }}>
                            {/* Título do serviço */}
                            <div style={{ marginBottom: '1rem' }}>
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.75rem',
                                    marginBottom: '0.5rem'
                                }}>
                                    <div style={{
                                        width: '12px',
                                        height: '12px',
                                        borderRadius: '3px',
                                        backgroundColor: 'var(--primary)',
                                        flexShrink: 0
                                    }}></div>
                                    <h2 style={{
                                        fontSize: '1.5rem',
                                        fontWeight: '400',
                                        margin: 0,
                                        color: 'var(--foreground)'
                                    }}>
                                        {(() => {
                                            // Verificar se é pacote nas observações
                                            const notes = selectedAppointment?.notes || selectedEvent?.notes || '';
                                            if (notes.includes('[PACOTE:')) {
                                                const packageMatch = notes.match(/\[PACOTE: ([^\]]+)\]/);
                                                if (packageMatch) {
                                                    return packageMatch[1];
                                                }
                                            }
                                            return selectedAppointment?.serviceName || selectedEvent?.title || 'Agendamento';
                                        })()}
                                    </h2>
                                    {(() => {
                                        const notes = selectedAppointment?.notes || selectedEvent?.notes || '';
                                        if (notes.includes('[PACOTE:')) {
                                            return (
                                                <div style={{
                                                    fontSize: '0.75rem',
                                                    color: 'var(--text-muted)',
                                                    marginTop: '0.25rem',
                                                    padding: '0.25rem 0.5rem',
                                                    backgroundColor: 'var(--glass-bg)',
                                                    borderRadius: '4px',
                                                    display: 'inline-block'
                                                }}>
                                                    Pacote de Serviços
                                                </div>
                                            );
                                        }
                                        return null;
                                    })()}
                                </div>
                            </div>

                            {/* Data e hora */}
                            <div style={{
                                marginBottom: '1.5rem',
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: '1rem'
                            }}>
                                <Clock size={20} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--text-muted)' }} />
                                <div>
                                    <div style={{
                                        fontSize: '0.875rem',
                                        color: 'var(--foreground)',
                                        lineHeight: '1.5'
                                    }}>
                                        {formatDateTime(selectedAppointment, selectedEvent)}
                                    </div>
                                </div>
                            </div>

                            {/* Cliente */}
                            {(selectedAppointment?.clientName || selectedEvent?.client) && (
                                <div style={{
                                    marginBottom: '1.5rem',
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: '1rem'
                                }}>
                                    <UserIcon size={20} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--text-muted)' }} />
                                    <div>
                                        <div style={{
                                            fontSize: '0.75rem',
                                            color: 'var(--text-muted)',
                                            marginBottom: '0.25rem'
                                        }}>
                                            Cliente
                                        </div>
                                        <div style={{
                                            fontSize: '0.875rem',
                                            color: 'var(--foreground)'
                                        }}>
                                            {selectedAppointment?.clientName || selectedEvent?.client}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Profissional */}
                            {(selectedAppointment?.professionalName || selectedEvent?.professional) && (
                                <div style={{
                                    marginBottom: '1.5rem',
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: '1rem'
                                }}>
                                    <Briefcase size={20} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--text-muted)' }} />
                                    <div>
                                        <div style={{
                                            fontSize: '0.75rem',
                                            color: 'var(--text-muted)',
                                            marginBottom: '0.25rem'
                                        }}>
                                            Profissional
                                        </div>
                                        <div style={{
                                            fontSize: '0.875rem',
                                            color: 'var(--foreground)'
                                        }}>
                                            {selectedAppointment?.professionalName || selectedEvent?.professional || 'Não definido'}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Serviços do Pacote */}
                            {(() => {
                                const notes = selectedAppointment?.notes || selectedEvent?.notes || '';
                                if (notes.includes('[PACOTE:')) {
                                    const servicesMatch = notes.match(/Serviços incluídos: ([^\n]+)/);
                                    if (servicesMatch) {
                                        const servicesList = servicesMatch[1].split(', ');
                                        return (
                                            <div style={{
                                                marginTop: '1.5rem',
                                                paddingTop: '1.5rem',
                                                borderTop: '1px solid var(--border)'
                                            }}>
                                                <div style={{
                                                    fontSize: '0.75rem',
                                                    color: 'var(--text-muted)',
                                                    marginBottom: '0.5rem'
                                                }}>
                                                    Serviços do Pacote
                                                </div>
                                                <div style={{
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    gap: '0.5rem'
                                                }}>
                                                    {servicesList.map((service, index) => (
                                                        <div key={index} style={{
                                                            fontSize: '0.875rem',
                                                            color: 'var(--foreground)',
                                                            padding: '0.5rem',
                                                            backgroundColor: 'var(--glass-bg)',
                                                            borderRadius: '4px'
                                                        }}>
                                                            • {service}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    }
                                }
                                return null;
                            })()}

                            {/* Observações */}
                            {(() => {
                                const notes = selectedAppointment?.notes || selectedEvent?.notes || '';
                                // Remover informações do pacote das observações para exibir apenas as observações do usuário
                                const cleanNotes = notes.replace(/\[PACOTE: [^\]]+\]\nServiços incluídos: [^\n]+\n\n?/g, '').trim();
                                
                                if (cleanNotes) {
                                    return (
                                        <div style={{
                                            marginTop: '1.5rem',
                                            paddingTop: '1.5rem',
                                            borderTop: '1px solid var(--border)'
                                        }}>
                                            <div style={{
                                                fontSize: '0.75rem',
                                                color: 'var(--text-muted)',
                                                marginBottom: '0.5rem'
                                            }}>
                                                Observações
                                            </div>
                                            <div style={{
                                                fontSize: '0.875rem',
                                                color: 'var(--foreground)',
                                                whiteSpace: 'pre-wrap',
                                                lineHeight: '1.5'
                                            }}>
                                                {cleanNotes}
                                            </div>
                                        </div>
                                    );
                                }
                                return null;
                            })()}
                        </div>
                    </div>
                )}
            </Modal>
            
            <div className={styles.header}>
                <div className={styles.headerLeft}>
                    <button className={styles.todayButton} onClick={goToToday}>
                        Hoje
                    </button>
                </div>
                <div className={styles.headerRight}>
                    <div className={styles.dateNavigation}>
                        <button
                            className={styles.navButton}
                            onClick={() => navigateDate('prev')}
                            aria-label="Semana anterior"
                        >
                            <ChevronLeft size={20} />
                        </button>
                        <span className={styles.dateRange}>{formatDateRange()}</span>
                        <button
                            className={styles.navButton}
                            onClick={() => navigateDate('next')}
                            aria-label="Próxima semana"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>
                    <button
                        className={styles.createButton}
                        onClick={() => {
                            setSelectedDate(new Date());
                            setSelectedHour(new Date().getHours());
                            setSelectedMinutes(0);
                            setIsModalOpen(true);
                        }}
                    >
                        <Plus size={18} />
                        Criar
                    </button>
                    <div className={styles.userIcon}>
                        <User size={20} />
                    </div>
                </div>
            </div>

            <div className={styles.calendarWrapper}>
                <div className={styles.timeColumnWrapper}>
                    <div className={styles.timeColumnHeader}></div>
                    <div 
                        ref={timeColumnRef}
                        className={styles.timeColumn}
                        onScroll={handleTimeColumnScroll}
                    >
                        {hours.map((hour) => (
                            <div key={hour} className={styles.timeSlot}>
                                <div className={styles.hourLabel}>{formatHour(hour)}</div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className={styles.daysWrapper}>
                    <div className={styles.daysHeader}>
                        {weekDates.map((date, index) => (
                            <div
                                key={index}
                                className={`${styles.dayHeader} ${isToday(date) ? styles.today : ''}`}
                            >
                                <div className={styles.dayName}>{getDayName(date)}</div>
                                <div className={styles.dayNumber}>{date.getDate()}</div>
                            </div>
                        ))}
                    </div>

                    <div 
                        ref={scrollContainerRef}
                        className={styles.daysGrid}
                        onScroll={handleDaysScroll}
                    >
                        {weekDates.map((date, dayIndex) => (
                            <div
                                key={dayIndex}
                                className={`${styles.dayColumn} ${isToday(date) ? styles.todayColumn : ''}`}
                            >
                                <div className={styles.eventsContainer}>
                                    {(() => {
                                        const dayEvents = getEventsForDay(date);
                                        const layouts = getEventLayout(dayEvents);
                                        
                                        return dayEvents.map((event) => {
                                            const { top, height } = getEventPosition(event);
                                            const layout = layouts.get(event.id || '');
                                            
                                            return (
                                                <div
                                                    key={event.id}
                                                    className={styles.event}
                                                    style={{
                                                        top: `${top}px`,
                                                        height: `${height}px`,
                                                        left: layout ? `${layout.left}%` : '4px',
                                                        right: layout ? 'auto' : '4px',
                                                        width: layout ? `${layout.width}%` : 'auto',
                                                    }}
                                                    onClick={(e) => handleEventClick(e, event)}
                                                >
                                                    <div className={styles.eventContent}>
                                                        <span className={styles.eventTime}>
                                                            {event.hour !== undefined && event.minutes !== undefined 
                                                                ? `${event.hour.toString().padStart(2, '0')}:${event.minutes.toString().padStart(2, '0')}`
                                                                : ''}
                                                        </span>
                                                        <span className={styles.eventTitle}>{event.client || event.service}</span>
                                                        {event.service && (
                                                            <span className={styles.eventService}>{event.service}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        });
                                    })()}
                                </div>
                                {hours.map((hour) => (
                                    <div
                                        key={hour}
                                        className={styles.hourRow}
                                        onClick={(e) => handleCellClick(e, date, hour)}
                                    >
                                        <div className={styles.hourLine}></div>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default WeeklyCalendar;
