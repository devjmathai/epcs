import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, Button, Input, Select } from '@epcs/ui-react';
import LoadingButton from '../../components/ui/LoadingButton';
import { ChevronLeft, Calendar, MapPin, Users, Building, UserCheck, Phone, Mail, Link as LinkIcon, Edit } from 'lucide-react';
import { getEvent } from '../../services/eventsService';
import { listAssignments, assignManager, unassignManager } from '../../services/assignmentsService';
import { getUserRoleFromJWT } from '../../services/authService';
import { usePublishEvent, useArchiveEvent } from '../../services/useEvents';
import { useNotify } from '../../components/ui/notify';
import { useConfirm } from '../../components/ui/Confirm';
import { useGlobalError } from '../../components/ui/GlobalError';
import { getBannerPublicUrl } from '../../services/storageService';
import { getUserAdmin, AdminUserInfo } from '../../services/usersAdminService';

const InfoItem: React.FC<{ icon: React.ReactNode; label: string; value: string | number }> = ({ icon, label, value }) => (
    <div className="flex items-start">
        <div className="flex-shrink-0 w-8 text-gray-500 dark:text-gray-400">{icon}</div>
        <div>
            <p className="font-semibold text-gray-800 dark:text-gray-200">{label}</p>
            <p className="text-gray-600 dark:text-gray-300">{value}</p>
        </div>
    </div>
);

const EventView: React.FC = () => {
    const { id } = useParams();
    const [event, setEvent] = useState<any | null>(null);
    const [assignments, setAssignments] = useState<Array<{ user_id: string; role: string }>>([]);
    const [error, setError] = useState<string | null>(null);
    const [assignUserId, setAssignUserId] = useState('');
    const [assignRole, setAssignRole] = useState('manager');
    const [saving, setSaving] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [archiving, setArchiving] = useState(false);
    const [bannerUrl, setBannerUrl] = useState('');
    const pubMut = usePublishEvent();
    const arcMut = useArchiveEvent();
    const notify = useNotify();
    const confirm = useConfirm();
    const [canEdit, setCanEdit] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [userInfo, setUserInfo] = useState<Record<string, AdminUserInfo>>({});
    const { show: showGlobalError } = useGlobalError();

    useEffect(() => {
        if (!id) return;
        (async () => {
            try {
                const e = await getEvent(id);
                setEvent(e);
                const bpath = (e as any).banner_path as string | undefined;
                if (bpath) {
                    try { setBannerUrl(getBannerPublicUrl(bpath)); } catch {}
                } else { setBannerUrl(''); }
            } catch (e: any) {
                const msg = e?.message || 'Failed to load event';
                setError(msg);
                showGlobalError({ title: 'Unable to load event', message: msg, kind: 'error' });
            }
            try {
                const res = await listAssignments(id, { page: 1, pageSize: 100 });
                setAssignments(res.data || []);
            } catch {
                setAssignments([]);
            }
            try {
                const { role } = await getUserRoleFromJWT();
                const admin = role === 'admin';
                setIsAdmin(admin);
                setCanEdit(admin || role === 'ministry');
            } catch {}
        })();
    }, [id]);

    useEffect(() => {
        // Fetch user details for assignments (admin-only endpoint)
        (async () => {
            if (!isAdmin) return;
            const ids = assignments.map(a => a.user_id).filter(Boolean);
            for (const uid of ids) {
                if (userInfo[uid]) continue;
                try {
                    const info = await getUserAdmin(uid);
                    setUserInfo(prev => ({ ...prev, [uid]: info }));
                } catch {}
            }
        })();
    }, [isAdmin, assignments]);

    if (!event) {
        return (
            <Card title="Error">
                <p>{error || 'Event not found.'}</p>
                <Link to="/events">
                    <Button variant="secondary" className="mt-4">Back to List</Button>
                </Link>
            </Card>
        );
    }

    const fmt = (iso?: string | null) => (iso ? String(iso).replace('T', ' ').slice(0, 16) : '');

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <Link to="/events" className="flex items-center text-blue-600 hover:underline">
                    <ChevronLeft size={20} className="mr-1" />
                    Back to Event List
                </Link>
                <div className="flex gap-2">
                    <Link to={`/events/edit/${event.id}`}>
                        <Button>
                            <Edit size={16} className="mr-2" />
                            Edit Event
                        </Button>
                    </Link>
                    {canEdit && (
                        <>
                            <LoadingButton
                                variant="secondary"
                                onClick={async () => {
                                    if (!id) return;
                                    setPublishing(true);
                                    try { await pubMut.mutateAsync(id); notify.success('Event published'); } catch (e: any) { const msg = e?.message || 'Failed to publish'; notify.error(msg); showGlobalError({ title: 'Publish event failed', message: msg, kind: 'error' }); } finally { setPublishing(false); }
                                }}
                                loading={publishing}
                            >
                                Publish
                            </LoadingButton>
                            <LoadingButton
                                variant="secondary"
                                onClick={async () => {
                                    if (!id) return;
                                    const ok = await confirm({ title: 'Archive Event', message: 'Archiving will hide this event from active lists. Continue?', confirmText: 'Archive' });
                                    if (!ok) return;
                                    setArchiving(true);
                                    try { await arcMut.mutateAsync(id); notify.success('Event archived'); } catch (e: any) { const msg = e?.message || 'Failed to archive'; notify.error(msg); showGlobalError({ title: 'Archive event failed', message: msg, kind: 'error' }); } finally { setArchiving(false); }
                                }}
                                loading={archiving}
                            >
                                Archive
                            </LoadingButton>
                        </>
                    )}
                </div>
            </div>

            <Card>
                <div className="border-b pb-4 mb-4 dark:border-gray-700">
                    <h2 className="text-3xl font-bold">{event.title}</h2>
                    <p className="text-lg text-gray-500 dark:text-gray-400">{event.ministry_id || '-'}</p>
                </div>
                <div className="mb-4">
                    {bannerUrl ? (
                        <>
                            <img src={bannerUrl} alt="Event banner" className="w-full max-h-56 object-cover rounded-md border dark:border-gray-700" />
                            <div className="mt-1 text-right">
                                <a href={bannerUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">View full size</a>
                            </div>
                        </>
                    ) : (
                        <div className="w-full h-40 bg-gray-100 dark:bg-gray-800 rounded-md border dark:border-gray-700 flex items-center justify-center text-gray-500 dark:text-gray-400 text-sm">
                            No banner uploaded
                        </div>
                    )}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <InfoItem icon={<Calendar size={24} />} label="Start Date" value={fmt(event.start_at)} />
                    <InfoItem icon={<Calendar size={24} />} label="End Date" value={fmt(event.end_at)} />
                    <InfoItem icon={<MapPin size={24} />} label="Venue" value={event.venue || '-'} />
                    <InfoItem icon={<Users size={24} />} label="Expected Participants" value={String(event.expected_participants ?? 0)} />
                    <InfoItem icon={<Building size={24} />} label="Ministry" value={event.ministry_id || '-'} />
                    <div className="md:col-span-2">
                        <InfoItem icon={<UserCheck size={24} />} label="Description" value={event.description || ''} />
                    </div>
                </div>
            </Card>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <Card title="Manager Details">
                    <div className="space-y-4">
                        <div>
                            <h4 className="font-semibold text-gray-700 dark:text-gray-300">Technical Manager</h4>
                            <p className="flex items-center mt-1"><Phone size={14} className="mr-2" /> 9876543210</p>
                            <p className="flex items-center mt-1"><Mail size={14} className="mr-2" /> tech.manager@gov.in</p>
                        </div>
                         <div>
                            <h4 className="font-semibold text-gray-700 dark:text-gray-300">Administrator Manager</h4>
                            <p className="flex items-center mt-1"><Phone size={14} className="mr-2" /> 9123456789</p>
                             <p className="flex items-center mt-1"><Mail size={14} className="mr-2" /> admin.manager@gov.in</p>
                        </div>
                    </div>
                 </Card>
                 <Card title="VC Details">
                     <p className="flex items-center mt-1"><UserCheck size={14} className="mr-2" /> Coordinator: Priya Singh</p>
                     <p className="flex items-center mt-1"><Phone size={14} className="mr-2" /> 9988776655</p>
                     <p className="flex items-center mt-1"><LinkIcon size={14} className="mr-2" /> <a href="#" className="text-blue-500">https://meeting.gov.in/1234</a></p>
                 </Card>
            </div>

            <Card title="Assigned Event Managers">
                 <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="p-3 font-semibold">User ID</th>
                                {isAdmin && <th className="p-3 font-semibold">Name</th>}
                                {isAdmin && <th className="p-3 font-semibold">Email</th>}
                                <th className="p-3 font-semibold">Role</th>
                                {canEdit && <th className="p-3 font-semibold text-right">Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {assignments.map((a) => (
                                <tr key={a.user_id} className="border-b dark:border-gray-600">
                                    <td className="p-3">{a.user_id}</td>
                                    {isAdmin && (
                                      <td className="p-3">{userInfo[a.user_id]?.profile?.full_name || '-'}</td>
                                    )}
                                    {isAdmin && (
                                      <td className="p-3">{userInfo[a.user_id]?.email || '-'}</td>
                                    )}
                                    <td className="p-3">{a.role}</td>
                                    {canEdit && (
                                        <td className="p-3 text-right">
                                            <Button
                                                size="sm"
                                                variant="secondary"
                                                onClick={async () => {
                                                    if (!id) return;
                                                    const ok = await confirm({ title: 'Unassign Manager', message: 'Remove this manager from the event?', confirmText: 'Unassign', variant: 'danger' });
                                                    if (!ok) return;
                                                    setSaving(true);
                                                    try {
                                                        await unassignManager(id, a.user_id);
                                                        setAssignments(prev => prev.filter(x => x.user_id !== a.user_id));
                                                        notify.success('Manager unassigned');
                                                    } catch (e: any) {
                                                        const msg = e?.message || 'Failed to unassign';
                                                        setError(msg);
                                                        notify.error(msg);
                                                        showGlobalError({ title: 'Unassign failed', message: msg, kind: 'error' });
                                                    } finally {
                                                        setSaving(false);
                                                    }
                                                }}
                                                disabled={saving}
                                            >
                                                Unassign
                                            </Button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                            {assignments.length === 0 && (
                                <tr><td className="p-3" colSpan={canEdit ? 3 : 2}>No managers assigned.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {canEdit && (
                <Card title="Assign a Manager">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                        <Input label="User ID" id="assign-user" value={assignUserId} onChange={(e) => setAssignUserId(e.target.value)} placeholder="auth.users UUID" />
                        <Select label="Role" id="assign-role" value={assignRole} onChange={(e) => setAssignRole(e.target.value)}>
                            <option value="manager">manager</option>
                        </Select>
                        <Button
                            onClick={async () => {
                                if (!id || !assignUserId) return;
                                setSaving(true);
                                setError(null);
                                try {
                                    await assignManager(id, assignUserId, assignRole);
                                    setAssignments(prev => {
                                        if (prev.some(p => p.user_id === assignUserId)) return prev;
                                        return [...prev, { user_id: assignUserId, role: assignRole }];
                                    });
                                    setAssignUserId('');
                                } catch (e: any) {
                                    setError(e?.message || 'Failed to assign');
                                } finally {
                                    setSaving(false);
                                }
                            }}
                            disabled={saving || !assignUserId}
                        >
                            Assign
                        </Button>
                    </div>
                    {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
                </Card>
            )}
        </div>
    );
};

export default EventView;
