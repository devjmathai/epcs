import React, { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import AdminLayout from './components/layout/AdminLayout';
import AdminDashboard from './pages/admin/Dashboard';
import EventList from './pages/admin/EventList';
import EventForm from './pages/admin/EventForm';
import EventView from './pages/admin/EventView'; // New
import ManagerManagement from './pages/admin/ManagerManagement';
import ManagerForm from './pages/admin/ManagerForm';
import AdminProfile from './pages/admin/Profile';
import Reports from './pages/admin/Reports';
import MinistryManagement from './pages/admin/MinistryManagement';
import UserManagement from './pages/admin/UserManagement';
import MinistryUserForm from './pages/admin/MinistryUserForm'; // New

import ManagerDashboard from './pages/manager/Dashboard';
import AIHeadcount from './pages/manager/AIHeadcount';
import ManagerProfile from './pages/manager/Profile';
import UpdateEventInfo from './pages/manager/UpdateEventInfo'; // New

import DiscoverEvents from './pages/participant/DiscoverEvents';
import EventDetails from './pages/participant/EventDetails';
import Registration from './pages/participant/Registration';
import ParticipantLayout from './components/layout/ParticipantLayout';

import RoleSelector from './pages/RoleSelector';
import AdminLogin from './pages/login/AdminLogin';
import ManagerLogin from './pages/login/ManagerLogin';
import ParticipantLogin from './pages/login/ParticipantLogin';
import MinistryLogin from './pages/login/MinistryLogin';
import InviteAccept from './pages/login/InviteAccept';
import MinistryLayout from './components/layout/MinistryLayout';
import { supabase } from './services/supabaseClient';
import { getSession, signOut } from './services/authService';
import { getMyProfile, setMyRole } from './services/profileService';
import { useGlobalError, GlobalErrorBanner } from './components/ui/GlobalError';
import { NetworkStatusIndicator } from './components/ui/NetworkStatus';

const App: React.FC = () => {
    const [userRole, setUserRole] = useState<string | null>(null);
    const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
    const [initializing, setInitializing] = useState<boolean>(true);
    const { show: showGlobalError } = useGlobalError();

    // Show startup banner if Supabase env is missing
    useEffect(() => {
        const url = (import.meta as any).env?.VITE_SUPABASE_URL as string | undefined;
        const anon = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string | undefined;
        if (!url || !anon) {
            showGlobalError({
                title: 'Supabase configuration missing',
                message: 'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set. Please configure to load live data.',
                kind: 'warning',
            });
        }
    }, []);

    useEffect(() => {
        const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'INITIAL_SESSION') {
                const authed = !!session;
                setIsAuthenticated(authed);
                (async () => {
                    const role = (session?.user?.app_metadata as any)?.app_role as string | undefined;
                    if (role) {
                        setUserRole(role);
                        localStorage.setItem('preferredRole', role);
                    } else {
                        try {
                            const prof = await getMyProfile();
                            if (prof?.role) {
                                setUserRole(prof.role);
                                localStorage.setItem('preferredRole', prof.role);
                            } else {
                                const saved = localStorage.getItem('preferredRole');
                                if (saved) setUserRole(saved);
                            }
                        } catch {
                            const saved = localStorage.getItem('preferredRole');
                            if (saved) setUserRole(saved);
                        }
                    }
                    setInitializing(false);
                })();
                return;
            }
            if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
                setIsAuthenticated(true);
                (async () => {
                    const role = (session?.user?.app_metadata as any)?.app_role as string | undefined;
                    if (role) {
                        setUserRole(role);
                        localStorage.setItem('preferredRole', role);
                    } else {
                        try {
                            const prof = await getMyProfile();
                            if (prof?.role) {
                                setUserRole(prof.role);
                                localStorage.setItem('preferredRole', prof.role);
                            }
                        } catch {}
                    }
                })();
                return;
            }
            if (event === 'SIGNED_OUT') {
                setIsAuthenticated(false);
                setUserRole(null);
                localStorage.removeItem('preferredRole');
                return;
            }
        });
        // Fallback: explicitly resolve session in case INITIAL_SESSION isn't emitted
        (async () => {
            const session = await getSession();
            if (!initializing && isAuthenticated) return; // already set
            if (session) {
                setIsAuthenticated(true);
                const role = (session?.user?.app_metadata as any)?.app_role as string | undefined;
                if (role) {
                    setUserRole(role);
                    localStorage.setItem('preferredRole', role);
                } else {
                    const saved = localStorage.getItem('preferredRole');
                    if (saved) setUserRole(saved);
                }
            }
            setInitializing(false);
        })();
        return () => {
            sub.subscription.unsubscribe();
        };
    }, []);

    const handleRoleSelect = (role: string) => {
        setUserRole(role);
        localStorage.setItem('preferredRole', role);
        if (isAuthenticated) {
            // persist in profile for future sessions
            setMyRole(role).catch(() => {});
        }
    };

    const handleLogin = () => {
        setIsAuthenticated(true);
    };

    const handleLogout = async () => {
        try { await signOut(); } catch {}
        setUserRole(null);
        setIsAuthenticated(false);
        localStorage.removeItem('preferredRole');
    };

    // Component for invite acceptance page
    const InviteAcceptPage = () => {
        const handleBack = () => {
            setUserRole('ministry');
        };

        return (
            <InviteAccept
                onBack={handleBack}
                title="Accept Ministry Invitation"
            />
        );
    };

    if (initializing) return <div style={{ padding: 24 }}>Loading...</div>;

    if (!userRole && !isAuthenticated) return <RoleSelector onSelectRole={handleRoleSelect} />;
    if (isAuthenticated && !userRole) return <RoleSelector onSelectRole={handleRoleSelect} />;

    if (!isAuthenticated) {
        if (userRole === 'admin') return <AdminLogin onLogin={handleLogin} />;
        if (userRole === 'manager') return <ManagerLogin onLogin={handleLogin} />;
        if (userRole === 'participant') return <ParticipantLogin onLogin={handleLogin} />;
        if (userRole === 'ministry') return <MinistryLogin onLogin={handleLogin} />;
        return <RoleSelector onSelectRole={handleRoleSelect} />; // Fallback
    }

    return (
        <>
            <NetworkStatusIndicator />
            <GlobalErrorBanner />
            <HashRouter>
                <Routes>
                {/* Invite acceptance route - accessible without authentication */}
                <Route path="/login/invite-accept" element={<InviteAcceptPage />} />

                {userRole === 'admin' && (
                    <Route path="/" element={<AdminLayout onLogout={handleLogout} />}>
                        <Route index element={<Navigate to="/dashboard" replace />} />
                        <Route path="dashboard" element={<AdminDashboard />} />
                        <Route path="events" element={<EventList role="admin" />} />
                        <Route path="events/new" element={<EventForm />} />
                        <Route path="events/edit/:id" element={<EventForm />} />
                        <Route path="events/view/:id" element={<EventView />} />
                        <Route path="managers" element={<ManagerManagement />} />
                        <Route path="managers/new" element={<ManagerForm />} />
                        <Route path="managers/edit/:id" element={<ManagerForm />} />
                        <Route path="ministries" element={<MinistryManagement />} />
                        <Route path="users" element={<UserManagement />} />
                        <Route path="users/new" element={<MinistryUserForm />} />
                        <Route path="users/edit/:id" element={<MinistryUserForm />} />
                        <Route path="profile" element={<AdminProfile />} />
                        <Route path="reports" element={<Reports />} />
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Route>
                )}
                {userRole === 'ministry' && (
                     <Route path="/" element={<MinistryLayout onLogout={handleLogout} />}>
                        <Route index element={<Navigate to="/dashboard" replace />} />
                        <Route path="dashboard" element={<AdminDashboard />} />
                        <Route path="events" element={<EventList role="ministry" />} />
                        <Route path="events/view/:id" element={<EventView />} />
                        <Route path="events/new" element={<EventForm />} />
                        <Route path="events/edit/:id" element={<EventForm />} />
                        <Route path="managers" element={<ManagerManagement />} />
                        <Route path="managers/new" element={<ManagerForm />} />
                        <Route path="managers/edit/:id" element={<ManagerForm />} />
                        <Route path="reports" element={<Reports />} />
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Route>
                )}
                {userRole === 'manager' && (
                    <Route path="/">
                        <Route index element={<Navigate to="/dashboard" replace />} />
                        <Route path="dashboard" element={<ManagerDashboard onLogout={handleLogout} />} />
                        <Route path="event/:id/headcount" element={<AIHeadcount onLogout={handleLogout} />} />
                        <Route path="event/:id/update-info" element={<UpdateEventInfo onLogout={handleLogout} />} />
                        <Route path="profile" element={<ManagerProfile onLogout={handleLogout} />} />
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Route>
                )}
                {userRole === 'participant' && (
                     <Route path="/" element={<ParticipantLayout onLogout={handleLogout} />}>
                        <Route index element={<Navigate to="/discover" replace />} />
                        <Route path="discover" element={<DiscoverEvents />} />
                        <Route path="event/:id" element={<EventDetails />} />
                        <Route path="event/:id/register" element={<Registration />} />
                        <Route path="*" element={<Navigate to="/discover" replace />} />
                    </Route>
                )}
                 <Route path="*" element={<div>Not Found</div>} />
                </Routes>
            </HashRouter>
        </>
    );
};

export default App;
