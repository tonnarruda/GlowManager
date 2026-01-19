'use client';

import React from 'react';
import WeeklyCalendar from '@/components/WeeklyCalendar/WeeklyCalendar';

const AgendaPage = () => {
    return (
        <div style={{ height: '100vh', overflow: 'hidden' }}>
            <WeeklyCalendar />
        </div>
    );
};

export default AgendaPage;
