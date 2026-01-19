'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, Sparkles, Calendar, Scissors, UserCircle, Wallet } from 'lucide-react';
import styles from './Sidebar.module.css';

const Sidebar = () => {
    const pathname = usePathname();

    const menuItems = [
        {
            title: 'Dashboard',
            path: '/dashboard',
            icon: <LayoutDashboard size={20} />,
        },
        {
            title: 'Agenda',
            path: '/agenda',
            icon: <Calendar size={20} />,
        },
        {
            title: 'Clientes',
            path: '/clientes',
            icon: <UserCircle size={20} />,
        },
        {
            title: 'Serviços',
            path: '/servicos',
            icon: <Scissors size={20} />,
        },
        {
            title: 'Profissionais',
            path: '/profissionais',
            icon: <Users size={20} />,
        },
        {
            title: 'Financeiro',
            path: '/financeiro',
            icon: <Wallet size={20} />,
        },
    ];

    return (
        <aside className={styles.sidebar}>
            <div className={styles.logo}>
                <Sparkles className={styles.logoIcon} />
                <span className="gradient-text">GlowManager</span>
            </div>

            <nav className={styles.nav}>
                {menuItems.map((item) => (
                    <Link
                        key={item.path}
                        href={item.path}
                        className={`${styles.navItem} ${pathname === item.path ? styles.active : ''
                            }`}
                    >
                        <span className={styles.icon}>{item.icon}</span>
                        <span className={styles.title}>{item.title}</span>
                    </Link>
                ))}
            </nav>
        </aside>
    );
};

export default Sidebar;
