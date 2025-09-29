import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, KeyRound, LogOut } from 'lucide-react';
import RoleIndicator from '../RoleIndicator';
import { GlobalErrorBanner } from '../ui/GlobalError';

const UserMenu: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const navigate = useNavigate();

    return (
        <div className="relative">
            <button onClick={() => setMenuOpen(!menuOpen)}>
                <User className="text-white h-6 w-6" />
            </button>
            {menuOpen && (
                 <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-md shadow-lg py-1 z-50 border dark:border-gray-700">
                    <Link to="/profile" onClick={() => setMenuOpen(false)} className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">
                        <User size={16} className="mr-2" /> Manage Profile
                    </Link>
                    <Link to="/profile" onClick={() => setMenuOpen(false)} className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">
                        <KeyRound size={16} className="mr-2" /> Change Password
                    </Link>
                    <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                    <button onClick={onLogout} className="flex items-center w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700">
                        <LogOut size={16} className="mr-2" /> Logout
                    </button>
                </div>
            )}
        </div>
    );
};


interface MobileLayoutProps {
    children: React.ReactNode;
    title: string;
    showBackButton?: boolean;
    onBack?: () => void;
    showUserMenu?: boolean;
    onLogout?: () => void;
}

const MobileLayout: React.FC<MobileLayoutProps> = ({ children, title, showBackButton, onBack, showUserMenu = false, onLogout }) => {
    return (
        <div className="min-h-screen bg-gray-200 dark:bg-gray-900 flex items-center justify-center p-4">
            <div className="w-full max-w-sm h-[800px] bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col border-4 border-gray-900 dark:border-gray-600">
                <header className="flex-shrink-0 bg-blue-600 text-white p-4 flex items-center justify-between shadow-md h-16">
                    <div className="w-8">
                    {showBackButton && (
                        <button onClick={onBack} className="text-white">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                    )}
                    </div>
                    <h1 className="text-lg font-semibold truncate">{title}</h1>
                    <div className="w-8 flex justify-end">
                       {showUserMenu && onLogout && <UserMenu onLogout={onLogout} />}
                    </div>
                </header>
                <div className="bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 px-4 py-1 text-xs">
                    <RoleIndicator />
                </div>
                
                <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900 p-4">
                    <GlobalErrorBanner />
                    {children}
                </main>
            </div>
        </div>
    );
};

export default MobileLayout;
