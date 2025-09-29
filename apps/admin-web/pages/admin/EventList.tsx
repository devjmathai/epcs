import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Card, Button, Input, Select } from '@epcs/ui-react';
import { Event, EventStatus } from '@epcs/types';
import { PlusCircle, Edit, Trash2, View } from 'lucide-react';
import { useEventsList, useDeleteEvent, usePublishEvent, useArchiveEvent } from '../../services/useEvents';
import { useNotify } from '../../components/ui/notify';
import { useConfirm } from '../../components/ui/Confirm';
import { useGlobalError } from '../../components/ui/GlobalError';
import { getEvent } from '../../services/eventsService';
import { getBannerPublicUrl } from '../../services/storageService';

const EventList: React.FC<{ role?: 'admin' | 'ministry' }> = ({ role = 'admin' }) => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [search, setSearch] = useState(searchParams.get('q') || '');
    const [ministry, setMinistry] = useState(searchParams.get('ministry') || '');
    const [status, setStatus] = useState(searchParams.get('status') || '');
    const [date, setDate] = useState(searchParams.get('date') || '');
    const [page, setPage] = useState<number>(Number(searchParams.get('page') || 1));
    const [pageSize, setPageSize] = useState<number>(Number(searchParams.get('pageSize') || 10));
    const [error, setError] = useState<string | null>(null);

    const mapStatus = (s: string): EventStatus => {
        switch ((s || '').toLowerCase()) {
            case 'draft': return EventStatus.Draft;
            case 'pending': return EventStatus.Pending;
            case 'approved': return EventStatus.Approved;
            case 'published': return EventStatus.Published;
            case 'ongoing': return EventStatus.Ongoing;
            case 'completed': return EventStatus.Completed;
            case 'archived': return EventStatus.Archived;
            default: return EventStatus.Draft;
        }
    };

    const { data: events = [], isFetching, isError, error: fetchError, refetch } = useEventsList({ page, pageSize, sort: 'startAt:desc' });
    const { show: showGlobalError } = useGlobalError();
    useEffect(() => {
        if (isError) {
            const msg = (fetchError as any)?.message || 'Failed to load events';
            setError(msg);
            showGlobalError({ title: 'Unable to load events', message: msg, kind: 'error', onRetry: () => { refetch(); } });
        }
    }, [isError, fetchError, showGlobalError, refetch]);

    const getStatusColor = (status: EventStatus) => {
        switch (status) {
            case EventStatus.Published: return 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300';
            case EventStatus.Ongoing: return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300';
            case EventStatus.Completed: return 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300';
            default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
        }
    };

    const filtered = useMemo(() => {
        return events.filter(e => {
            const matchesSearch = !search || e.title.toLowerCase().includes(search.toLowerCase());
            const matchesMinistry = !ministry || e.ministry === ministry;
            const matchesStatus = !status || e.status === (status as EventStatus);
            const matchesDate = !date || e.date === date;
            return matchesSearch && matchesMinistry && matchesStatus && matchesDate;
        });
    }, [events, search, ministry, status, date]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const pageStart = (currentPage - 1) * pageSize;
    const pageItems = filtered.slice(pageStart, pageStart + pageSize);

    const [bannerUrls, setBannerUrls] = useState<Record<string, string>>({});
    useEffect(() => {
        (async () => {
            for (const ev of pageItems) {
                if (bannerUrls[ev.id]) continue;
                try {
                    const data = await getEvent(ev.id);
                    const b = (data as any).banner_path as string | undefined;
                    if (b) setBannerUrls(prev => ({ ...prev, [ev.id]: getBannerPublicUrl(b) }));
                } catch {}
            }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPage, pageSize, pageItems.length]);

    useEffect(() => {
        const params: Record<string, string> = {};
        if (search) params.q = search;
        if (ministry) params.ministry = ministry;
        if (status) params.status = status;
        if (date) params.date = date;
        if (currentPage !== 1) params.page = String(currentPage);
        if (pageSize !== 10) params.pageSize = String(pageSize);
        setSearchParams(params, { replace: true });
    }, [search, ministry, status, date, currentPage, pageSize, setSearchParams]);

    const delMut = useDeleteEvent();
    const pubMut = usePublishEvent();
    const arcMut = useArchiveEvent();
    const notify = useNotify();
    const confirm = useConfirm();
    const handleDelete = async (id: string) => {
        if (role !== 'admin') return; // safeguard
        const ok = await confirm({ title: 'Delete Event', message: 'Are you sure you want to delete this event? This action cannot be undone.', confirmText: 'Delete', variant: 'danger' });
        if (ok) {
            const prev = events;
            setEvents(prev.filter(e => e.id !== id));
            try { await delMut.mutateAsync(id); notify.success('Event deleted'); } catch (e: any) { const msg = e?.message || 'Failed to delete'; notify.error(msg); showGlobalError({ title: 'Delete event failed', message: msg, kind: 'error' }); }
        }
    };

    const handlePublish = async (id: string) => {
        if (role !== 'admin' && role !== 'ministry') return;
        const prev = events;
        setEvents(prev.map(e => e.id === id ? { ...e, status: EventStatus.Published } as Event : e));
        try { await pubMut.mutateAsync(id); notify.success('Event published'); } catch (e: any) { setEvents(prev); const msg = e?.message || 'Failed to publish'; notify.error(msg); showGlobalError({ title: 'Publish event failed', message: msg, kind: 'error' }); }
    };

    const handleArchive = async (id: string) => {
        if (role !== 'admin' && role !== 'ministry') return;
        const ok = await confirm({ title: 'Archive Event', message: 'Archiving will hide this event from active lists. Continue?', confirmText: 'Archive' });
        if (!ok) return;
        const prev = events;
        setEvents(prev.map(e => e.id === id ? { ...e, status: (EventStatus as any).Archived ?? e.status } as Event : e));
        try { await arcMut.mutateAsync(id); notify.success('Event archived'); } catch (e: any) { setEvents(prev); const msg = e?.message || 'Failed to archive'; notify.error(msg); showGlobalError({ title: 'Archive event failed', message: msg, kind: 'error' }); }
    };

    return (
        <Card>
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <h2 className="text-2xl font-semibold">Event Management</h2>
                <Link to="/events/new">
                    <Button>
                        <PlusCircle className="mr-2 h-5 w-5" />
                        Add New Event
                    </Button>
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <Input placeholder="Search by title..." value={search} onChange={e => setSearch(e.target.value)} />
                <Select value={ministry} onChange={e => setMinistry(e.target.value)}>
                    <option>Filter by Ministry</option>
                    <option>IT & Electronics</option>
                    <option>Health & Family Welfare</option>
                </Select>
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
                <Select value={status} onChange={e => setStatus(e.target.value)}>
                    <option>Filter by Status</option>
                    {Object.values(EventStatus).map(s => <option key={s} value={s}>{s}</option>)}
                </Select>
            </div>

            {isFetching && <p className="mb-2 text-sm text-gray-500">Loading events...</p>}
            {error && <p className="mb-2 text-sm text-yellow-700">{error}</p>}
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th className="p-4 font-semibold">Banner</th>
                            <th className="p-4 font-semibold">Event ID</th>
                            <th className="p-4 font-semibold">Title</th>
                            <th className="p-4 font-semibold">Ministry</th>
                            <th className="p-4 font-semibold">Date</th>
                            <th className="p-4 font-semibold">Location</th>
                            <th className="p-4 font-semibold">Status</th>
                            <th className="p-4 font-semibold">Assigned Managers</th>
                            <th className="p-4 font-semibold">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                        {pageItems.map((event) => (
                            <tr key={event.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                <td className="p-4">
                                    {bannerUrls[event.id] ? (
                                        <img src={bannerUrls[event.id]} alt="Banner" className="h-10 w-16 object-cover rounded border dark:border-gray-600" />
                                    ) : (
                                        <span className="text-xs text-gray-400">—</span>
                                    )}
                                </td>
                                <td className="p-4">{event.id}</td>
                                <td className="p-4 font-medium">{event.title}</td>
                                <td className="p-4">{event.ministry}</td>
                                <td className="p-4">{event.date}</td>
                                <td className="p-4">{event.location.city}</td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(event.status)}`}>
                                        {event.status}
                                    </span>
                                </td>
                                <td className="p-4 text-center">{event.assignedManagers.length}</td>
                                <td className="p-4">
                                    <div className="flex space-x-2">
                                        <Link to={`/events/view/${event.id}`} className="p-1 text-gray-500 hover:text-blue-600" title="View">
                                            <View size={18} />
                                        </Link>
                                        <Link to={`/events/edit/${event.id}`} className="p-1 text-gray-500 hover:text-green-600" title="Edit">
                                            <Edit size={18} />
                                        </Link>
                                        {(role === 'admin' || role === 'ministry') && (
                                            <>
                                                <button onClick={() => handlePublish(event.id)} className="px-2 py-1 text-xs rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200" title="Publish">Publish</button>
                                                <button onClick={() => handleArchive(event.id)} className="px-2 py-1 text-xs rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300" title="Archive">Archive</button>
                                            </>
                                        )}
                                        {role === 'admin' && (
                                            <button onClick={() => handleDelete(event.id)} className="p-1 text-gray-500 hover:text-red-600" title="Delete">
                                                <Trash2 size={18} />
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mt-4">
                <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">Rows per page</span>
                    <Select value={String(pageSize)} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}>
                        <option value="5">5</option>
                        <option value="10">10</option>
                        <option value="20">20</option>
                    </Select>
                </div>
                <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-500">Page {currentPage} of {totalPages}</span>
                    <div className="flex gap-2">
                        <Button variant="secondary" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>Prev</Button>
                        <Button variant="secondary" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>Next</Button>
                    </div>
                </div>
            </div>
        </Card>
    );
};

export default EventList;
