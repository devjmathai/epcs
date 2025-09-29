import React, { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { ADMIN_NAV_LINKS } from '../../constants';
import { Menu, X, User, Bell, LogOut, Settings } from 'lucide-react';
import RoleIndicator from '../RoleIndicator';
import { GlobalErrorBanner } from '../ui/GlobalError';

const AdminLayout: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [dropdownOpen, setDropdownOpen] = useState(false);

    return (
        <div className="flex h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
            <aside className={`bg-white dark:bg-gray-800 shadow-xl transition-all duration-300 ${sidebarOpen ? 'w-64' : 'w-20'}`}>
                <div className="p-4 flex items-center justify-between h-16 border-b dark:border-gray-700">
                    <span className={`font-bold text-xl text-blue-600 ${!sidebarOpen && 'hidden'}`}>EPCS Admin</span>
                    <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700">
                        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
                <nav className="mt-4">
                    {ADMIN_NAV_LINKS.map((link) => (
                        <NavLink
                            key={link.name}
                            to={link.href}
                            end={link.href === '/dashboard'}
                            className={({ isActive }) =>
                                `flex items-center px-4 py-3 mx-2 my-1 rounded-md transition-colors duration-200 ${
                                    isActive
                                        ? 'bg-blue-600 text-white'
                                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                                }`
                            }
                        >
                            {link.icon}
                            <span className={`ml-4 ${!sidebarOpen && 'hidden'}`}>{link.name}</span>
                        </NavLink>
                    ))}
                </nav>
            </aside>

            <div className="flex-1 flex flex-col overflow-hidden">
                <header className="flex justify-between items-center p-4 bg-white dark:bg-gray-800 shadow-md h-16 border-b dark:border-gray-700">
                     <h1 className="text-xl font-semibold">Welcome</h1>
                    <div className="flex items-center space-x-4">
                        <RoleIndicator />
                        <button className="relative p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                           <Bell size={20} />
                           <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full"></span>
                        </button>
                         <div className="relative">
                            <button onClick={() => setDropdownOpen(!dropdownOpen)} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                               <User size={20} />
                            </button>
                            {dropdownOpen && (
                                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-md shadow-lg py-1 z-20 border dark:border-gray-700">
                                    <Link to="/profile" onClick={() => setDropdownOpen(false)} className="flex items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">
                                        <Settings size={16} className="mr-2" />
                                        Manage Profile
                                    </Link>
                                    <button onClick={onLogout} className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">
                                        <LogOut size={16} className="mr-2" />
                                        Logout
                                    </button>
                                </div>
                            )}
                         </div>
                    </div>
                </header>
                <main className="flex-1 overflow-x-hidden overflow-y-auto p-6">
                    <GlobalErrorBanner />
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;
