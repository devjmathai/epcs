import React, { useEffect, useMemo, useState } from 'react';
import { Card, Input, Select, Button } from '@epcs/ui-react';
import { Download, X } from 'lucide-react';
import { Event } from '@epcs/types';
import { listEvents } from '../../services/eventsService';
import { useNotify } from '../../components/ui/notify';
import { getEventParticipantsCount, getDrilldown, getSelfRegistered, exportEventParticipantsCountCSV, exportSelfRegisteredCSV } from '../../services/reportsService';
import { listMinistries } from '../../services/ministriesService';
import { getEvent } from '../../services/eventsService';
import { getBannerPublicUrl } from '../../services/storageService';
import { useGlobalError } from '../../components/ui/GlobalError';

// Removed SelfRegisteredReport (mock-driven). Using LiveSelfRegisteredReport below.

// Legacy mock-driven components removed

// Live Self-Registered component using Edge Functions only
const LiveSelfRegisteredReport: React.FC = () => {
    const [events, setEvents] = useState<Event[]>([]);
    const [selectedEvent, setSelectedEvent] = useState<string>('');
    const [rows, setRows] = useState<Array<{ name: string|null; mobile: string|null; email: string|null; age: number|null; gender: string|null; category: string|null; registeredAt: string }>>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { show: showGlobalError } = useGlobalError();

    useEffect(() => {
        (async () => {
            try {
                const res = await listEvents({ page: 1, pageSize: 100, sort: 'startAt:desc' });
                const mapped: Event[] = (res.data || []).map((e: any) => ({
                    id: e.id,
                    title: e.title,
                    ministry: e.ministry_id || '-',
                    date: e.start_at ? String(e.start_at).slice(0, 10) : '',
                    status: 'Draft' as any,
                    assignedManagers: [],
                    location: { city: '-', state: '-' },
                    description: e.description || '',
                    expectedParticipants: e.expected_participants || 0,
                    selfRegisteredParticipants: 0,
                }));
                if (mapped.length > 0) {
                    setEvents(mapped);
                    setSelectedEvent(mapped[0].id);
                }
            } catch {
                setEvents([]);
                setSelectedEvent('');
                showGlobalError({ title: 'Events list unavailable', message: 'Unable to load events', kind: 'error' });
            }
        })();
    }, []);

    useEffect(() => {
        if (!selectedEvent) return;
        (async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await getSelfRegistered(selectedEvent, { page: 1, pageSize: 100, sort: 'registeredAt:desc' });
                setRows(res.data || []);
            } catch (e) {
                setRows([]);
                setError('Failed to load participants');
                showGlobalError({ title: 'Self-registered list unavailable', message: 'Unable to load data', kind: 'error' });
            } finally {
                setLoading(false);
            }
        })();
    }, [selectedEvent]);

    const notify = useNotify();
    const exportCsv = async () => {
        try {
            if (!selectedEvent) return;
            const csv = await exportSelfRegisteredCSV(selectedEvent);
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `self-registered-${selectedEvent}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            notify.success('CSV exported');
        } catch (e) {
            setError('Export failed');
            notify.error('Export failed');
            showGlobalError({ title: 'Export failed', message: 'Could not export self-registered CSV', kind: 'error' });
        }
    };

    return (
        <div>
            <div className="mb-6 flex items-end justify-between gap-4 flex-col sm:flex-row">
                <div className="w-full max-w-sm">
                    <Select label="Filter by Event" id="event-filter" value={selectedEvent} onChange={(e) => setSelectedEvent(e.target.value)}>
                        {events.map(event => (
                            <option key={event.id} value={event.id}>{event.title}</option>
                        ))}
                    </Select>
                </div>
                <div>
                    <Button variant="secondary" onClick={exportCsv}><Download size={16} className="mr-2" /> Export CSV</Button>
                </div>
            </div>
            {loading && <p className="mb-2 text-sm text-gray-500">Loading participants...</p>}
            {error && <p className="mb-2 text-sm text-yellow-700">{error}</p>}
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th className="p-4 font-semibold">Name</th>
                            <th className="p-4 font-semibold">Mobile</th>
                            <th className="p-4 font-semibold">Email</th>
                            <th className="p-4 font-semibold text-center">Age</th>
                            <th className="p-4 font-semibold">Gender</th>
                            <th className="p-4 font-semibold">Category</th>
                            <th className="p-4 font-semibold">Registered On</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                        {rows.map((p, idx) => (
                            <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                <td className="p-4 font-medium">{p.name}</td>
                                <td className="p-4">{p.mobile}</td>
                                <td className="p-4">{p.email}</td>
                                <td className="p-4 text-center">{p.age}</td>
                                <td className="p-4">{p.gender}</td>
                                <td className="p-4">{p.category}</td>
                                <td className="p-4">{p.registeredAt?.slice(0,10)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {rows.length === 0 && !loading && (
                    <div className="text-center py-10 text-gray-500 dark:text-gray-400">No registered participants for this event.</div>
                )}
            </div>
        </div>
    );
};

const LiveEventCountReport: React.FC = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedMinistryId, setSelectedMinistryId] = useState('');
    const [dateFilter, setDateFilter] = useState('');
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [drilldown, setDrilldown] = useState<{ eventId: string; byLocation: any[]; byAgency: any[] } | null>(null);
    const [drillTab, setDrillTab] = useState<'location' | 'agency'>('location');
    const [ministries, setMinistries] = useState<Array<{ id: string; name: string }>>([]);
    const [bannerUrls, setBannerUrls] = useState<Record<string, string>>({});
    const { show: showGlobalError } = useGlobalError();
    const notify = useNotify();

    useEffect(() => {
        (async () => {
            try {
                const res = await listMinistries();
                setMinistries(res.data || []);
            } catch {
                setMinistries([]);
            }
        })();
    }, []);

    useEffect(() => {
        (async () => {
            setLoading(true);
            setError(null);
            try {
                const filters: any = { page: 1, pageSize: 50, sort: 'date:desc' };
                if (searchTerm) filters.q = searchTerm;
                if (dateFilter) filters.dateFrom = dateFilter;
                if (selectedMinistryId) filters.ministryId = selectedMinistryId;
                const res = await getEventParticipantsCount(filters);
                let data = res.data || [];
                setRows(data);
            } catch (e) {
                setError('Failed to load report');
                showGlobalError({ title: 'Event counts unavailable', message: 'Unable to load report', kind: 'error' });
            } finally {
                setLoading(false);
            }
        })();
    }, [searchTerm, selectedMinistryId, dateFilter]);

    useEffect(() => {
        (async () => {
            for (const r of rows) {
                const id = r.eventId;
                if (!id || bannerUrls[id]) continue;
                try {
                    const data = await getEvent(id);
                    const b = (data as any).banner_path as string | undefined;
                    if (b) setBannerUrls(prev => ({ ...prev, [id]: getBannerPublicUrl(b) }));
                } catch {}
            }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [rows.length]);

    const openDrilldown = async (eventId: string) => {
        try {
            const res = await getDrilldown(eventId);
            setDrilldown({ eventId, byLocation: res.byLocation || [], byAgency: res.byAgency || [] });
            setDrillTab('location');
        } catch {
            setDrilldown(null);
            showGlobalError({ title: 'Drilldown unavailable', message: 'Failed to load breakdown by location', kind: 'error' });
        }
    };

    const exportCsv = async () => {
        try {
            const filters: any = { sort: 'date:desc' };
            if (searchTerm) filters.q = searchTerm;
            if (dateFilter) filters.dateFrom = dateFilter;
            if (selectedMinistryId) filters.ministryId = selectedMinistryId;
            const csv = await exportEventParticipantsCountCSV(filters);
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'event-participants-count.csv';
            a.click();
            URL.revokeObjectURL(url);
            notify.success('CSV exported');
        } catch (e) {
            setError('Export failed');
            notify.error('Export failed');
            showGlobalError({ title: 'Export failed', message: 'Could not export Event Participants Count', kind: 'error' });
        }
    };

    return (
        <div>
            {drilldown && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in-0 duration-200">
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 w-full max-w-4xl relative transform animate-in zoom-in-95 duration-300 max-h-[80vh] overflow-y-auto">
                        <button
                            onClick={() => setDrilldown(null)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors rounded-full p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                            aria-label="Close modal"
                        >
                            <X size={20} />
                        </button>
                        <div className="pr-8">
                            <h3 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">AI Headcount Breakdown</h3>
                            <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">Detailed participation analysis by location and agency</p>
                        </div>

                        {/* Enhanced tab navigation */}
                        <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
                            <nav className="flex space-x-8" aria-label="Breakdown tabs">
                                <button
                                    onClick={() => setDrillTab('location')}
                                    className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                                        drillTab === 'location'
                                            ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                                    }`}
                                >
                                    <span className="flex items-center gap-2">
                                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                                        </svg>
                                        By Location
                                    </span>
                                </button>
                                <button
                                    onClick={() => setDrillTab('agency')}
                                    className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                                        drillTab === 'agency'
                                            ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                                    }`}
                                >
                                    <span className="flex items-center gap-2">
                                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        By Agency
                                    </span>
                                </button>
                            </nav>
                        </div>
                        <div className="bg-gray-50/50 dark:bg-gray-900/50 rounded-lg overflow-hidden">
                            {drillTab === 'location' ? (
                                <>
                                    {drilldown.byLocation.length > 0 ? (
                                        <div className="overflow-x-auto">
                                            <table className="w-full">
                                                <thead className="bg-gray-100 dark:bg-gray-700/50">
                                                    <tr>
                                                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                                            Location
                                                        </th>
                                                        <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                                            Participants Count
                                                        </th>
                                                        <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                                            Verification Status
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                                    {drilldown.byLocation.map((r, idx) => (
                                                        <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                                            <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">
                                                                <div className="flex items-center">
                                                                    <svg className="w-4 h-4 text-gray-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                                                        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                                                                    </svg>
                                                                    {r.location}
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-3 text-sm text-right font-semibold text-blue-600 dark:text-blue-400">
                                                                {r.count.toLocaleString()}
                                                            </td>
                                                            <td className="px-4 py-3 text-center">
                                                                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                                                    (r.status || 'Verified') === 'Verified'
                                                                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                                                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                                                                }`}>
                                                                    {r.status || 'Verified'}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <div className="p-8 text-center">
                                            <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                            <p className="text-gray-600 dark:text-gray-400">No location breakdown available</p>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <>
                                    {drilldown.byAgency.length > 0 ? (
                                        <div className="overflow-x-auto">
                                            <table className="w-full">
                                                <thead className="bg-gray-100 dark:bg-gray-700/50">
                                                    <tr>
                                                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                                            Agency
                                                        </th>
                                                        <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                                            Participants Count
                                                        </th>
                                                        <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                                            Verification Status
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                                    {drilldown.byAgency.map((r, idx) => (
                                                        <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                                            <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">
                                                                <div className="flex items-center">
                                                                    <svg className="w-4 h-4 text-gray-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                                                        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                    </svg>
                                                                    {r.agency}
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-3 text-sm text-right font-semibold text-blue-600 dark:text-blue-400">
                                                                {r.count.toLocaleString()}
                                                            </td>
                                                            <td className="px-4 py-3 text-center">
                                                                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                                                    (r.status || 'Verified') === 'Verified'
                                                                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                                                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                                                                }`}>
                                                                    {r.status || 'Verified'}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <div className="p-8 text-center">
                                            <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                            <p className="text-gray-600 dark:text-gray-400">No agency breakdown available</p>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <Input placeholder="Search by event title..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                <Select value={selectedMinistryId} onChange={(e) => setSelectedMinistryId(e.target.value)}>
                    <option value="">All Ministries</option>
                    {ministries.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </Select>
                <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
            </div>
            <div className="flex justify-end mb-2">
                <Button variant="secondary" onClick={exportCsv}>Export CSV</Button>
            </div>
            {loading && <p className="mb-2 text-sm text-gray-500">Loading report...</p>}
            {error && <p className="mb-2 text-sm text-yellow-700">{error}</p>}
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th className="p-4 font-semibold">Banner</th>
                            <th className="p-4 font-semibold">Event Title</th>
                            <th className="p-4 font-semibold">Ministry</th>
                            <th className="p-4 font-semibold">Date</th>
                            <th className="p-4 font-semibold text-center">Expected</th>
                            <th className="p-4 font-semibold text-center">Self Registered</th>
                            <th className="p-4 font-semibold text-center">AI Headcount</th>
                            <th className="p-4 font-semibold text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                        {rows.map((event: any) => (
                            <tr key={event.eventId} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                <td className="p-4">
                                    {bannerUrls[event.eventId] ? (
                                        <img src={bannerUrls[event.eventId]} alt="Banner" className="h-10 w-16 object-cover rounded border dark:border-gray-600" />
                                    ) : (
                                        <span className="text-xs text-gray-400">—</span>
                                    )}
                                </td>
                                <td className="p-4 font-medium">{event.title}</td>
                                <td className="p-4">{event.ministryId || '-'}</td>
                                <td className="p-4">{event.date || ''}</td>
                                <td className="p-4 text-center">{(event.expected ?? 0).toLocaleString()}</td>
                                <td className="p-4 text-center">{(event.selfRegistered ?? 0).toLocaleString()}</td>
                                <td className="p-4 text-center font-semibold text-blue-600 dark:text-blue-400">{event.aiHeadcount?.count ?? 'N/A'}</td>
                                <td className="p-4 text-center">
                                    <Button size="sm" variant="secondary" onClick={() => openDrilldown(event.eventId)} disabled={!event.aiHeadcount}>View Details</Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const Reports: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'counts' | 'self'>('counts');
    return (
        <div className="space-y-6">
            <Card>
                <div className="flex space-x-2">
                    <Button variant={activeTab === 'counts' ? 'primary' : 'secondary'} onClick={() => setActiveTab('counts')}>Event Participants Count</Button>
                    <Button variant={activeTab === 'self' ? 'primary' : 'secondary'} onClick={() => setActiveTab('self')}>Self-Registered Participants</Button>
                </div>
            </Card>
            {activeTab === 'counts' ? <LiveEventCountReport /> : <LiveSelfRegisteredReport />}
        </div>
    );
};

export default Reports;
