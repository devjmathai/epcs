import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Input, Select, Button } from '@epcs/ui-react';
import LoadingButton from '../../components/ui/LoadingButton';
import { UploadCloud, Trash2, Download as DownloadIcon } from 'lucide-react';
import { createEvent, getEvent, updateEvent } from '../../services/eventsService';
import { listMinistries } from '../../services/ministriesService';
import { listAgencies } from '../../services/agenciesService';
import { bulkPreview, bulkCommit } from '../../services/assignmentsService';
import { useNotify } from '../../components/ui/notify';
import { uploadBanner, getBannerPublicUrl } from '../../services/storageService';
import { useToast } from '../../components/ui/Toast';
import { useGlobalError } from '../../components/ui/GlobalError';

const EventForm: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEditing = Boolean(id);
    const [selectedMinistryId, setSelectedMinistryId] = useState<string>('');
    const [selectedAgencyId, setSelectedAgencyId] = useState<string>('');
    const [ministries, setMinistries] = useState<Array<{ id: string; name: string }>>([]);
    const [agencies, setAgencies] = useState<Array<{ id: string; name: string; ministryId?: string }>>([]);
    const [fileInputKey, setFileInputKey] = useState(Date.now());
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Form fields
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [venue, setVenue] = useState('');
    const [startAtLocal, setStartAtLocal] = useState(''); // yyyy-MM-ddTHH:mm
    const [endAtLocal, setEndAtLocal] = useState('');
    const [expected, setExpected] = useState<number | ''>('');
    const notify = useNotify();

    // Bulk assignment preview state
    const [previewRows, setPreviewRows] = useState<Array<any>>([]);
    const [previewErrors, setPreviewErrors] = useState<Array<{ row: number; message: string }>>([]);
    const [committing, setCommitting] = useState(false);
    const [bannerUrl, setBannerUrl] = useState('');
    const [bannerPath, setBannerPath] = useState('');
    const [bannerUploading, setBannerUploading] = useState(false);
    const { show: showGlobalError } = useGlobalError();

    const downloadTemplate = () => {
        const header = ['Name', 'Email', 'Mobile'];
        const sample = [
            ['Anjali Sharma', 'anjali.s@gov.in', '9876543210'],
            ['Vikram Singh', 'vikram.s@gov.in', '9876543211'],
        ];
        const csv = [header, ...sample]
            .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
            .join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'manager-import-template.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    useEffect(() => {
        if (!isEditing || !id) return;
        (async () => {
            try {
                setLoading(true);
                const e = await getEvent(id);
                setTitle(e.title || '');
                setDescription(e.description || '');
                setVenue(e.venue || '');
                if (e.start_at) setStartAtLocal(String(e.start_at).slice(0,16));
                if (e.end_at) setEndAtLocal(String(e.end_at).slice(0,16));
                setExpected(e.expected_participants ?? '');
                const minId = e.ministry_id || '';
                setSelectedMinistryId(minId);
                if (minId) {
                    try {
                        const ag = await listAgencies(minId);
                        setAgencies((ag.data || []).map((a: any) => ({ id: a.id, name: a.name })));
                    } catch {
                        setAgencies([]);
                    }
                }
                // Load existing banner if present
                const bpath = (e as any).banner_path as string | undefined;
                if (bpath) {
                    setBannerPath(bpath);
                    try { setBannerUrl(getBannerPublicUrl(bpath)); } catch {}
                }
            } catch (err: any) {
                const msg = err?.message || 'Failed to load event';
                setError(msg);
                showGlobalError({ title: 'Unable to load event', message: msg, kind: 'error' });
            } finally {
                setLoading(false);
            }
        })();
    }, [isEditing, id]);

    useEffect(() => {
        // Load ministries on mount
        (async () => {
            try {
                const res = await listMinistries();
                if (res?.data?.length) setMinistries(res.data);
            } catch {}
        })();
    }, []);

    useEffect(() => {
        // Load agencies when ministry changes
        (async () => {
            if (!selectedMinistryId) {
                setAgencies([]);
                return;
            }
            try {
                const res = await listAgencies(selectedMinistryId);
                setAgencies((res.data || []).map((a: any) => ({ id: a.id, name: a.name })));
            } catch {
                setAgencies([]);
            }
        })();
    }, [selectedMinistryId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const payload: any = {
                title,
                ministryId: selectedMinistryId || null,
                description: description || null,
                venue: venue || null,
                startAt: startAtLocal ? new Date(startAtLocal).toISOString() : null,
                endAt: endAtLocal ? new Date(endAtLocal).toISOString() : null,
                expectedParticipants: expected === '' ? null : Number(expected),
                bannerPath: bannerPath || null,
            };
            if (isEditing && id) {
                await updateEvent(id, payload);
                notify.success('Event updated');
            } else {
                await createEvent(payload);
                notify.success('Event created');
            }
            navigate('/events');
        } catch (err: any) {
            const msg = err?.message || 'Failed to save event';
            setError(msg);
            notify.error(msg);
            showGlobalError({ title: 'Save failed', message: msg, kind: 'error' });
        } finally {
            setLoading(false);
        }
    };
    
    const handleAddManagersClick = () => {
        if (!selectedAgencyId) {
            const msg = 'Please select an agency before uploading a file.';
            notify.error(msg);
            showGlobalError({ title: 'Agency required', message: msg, kind: 'warning' });
            return;
        }
        document.getElementById('manager-upload')?.click();
    };
    
    const parseCsv = async (file: File): Promise<Array<Record<string, string>>> => {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
        if (lines.length === 0) return [];
        const parseLine = (line: string) => {
            const out: string[] = [];
            let cur = '';
            let inQuotes = false;
            for (let i = 0; i < line.length; i++) {
                const ch = line[i];
                if (ch === '"') {
                    if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
                    else inQuotes = !inQuotes;
                } else if (ch === ',' && !inQuotes) {
                    out.push(cur); cur = '';
                } else { cur += ch; }
            }
            out.push(cur);
            return out.map(s => s.trim());
        };
        const header = parseLine(lines[0]).map(h => h.toLowerCase());
        const idx = {
            name: header.findIndex(h => h === 'name' || h === 'full name' || h === 'fullname'),
            email: header.findIndex(h => h === 'email' || h === 'email address'),
            mobile: header.findIndex(h => h === 'mobile' || h === 'phone'),
        };
        const rows: Array<Record<string, string>> = [];
        for (let li = 1; li < lines.length; li++) {
            const cols = parseLine(lines[li]);
            const row: Record<string, string> = {};
            if (idx.name >= 0) row.name = cols[idx.name] || '';
            if (idx.email >= 0) row.email = cols[idx.email] || '';
            if (idx.mobile >= 0) row.mobile = cols[idx.mobile] || '';
            rows.push(row);
        }
        return rows;
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!selectedAgencyId) {
            show({ type: 'error', message: 'Please select an agency first' });
            return;
        }
        try {
            let parsed: Array<Record<string, string>> = [];
            if (file.type.includes('csv') || file.name.toLowerCase().endsWith('.csv')) {
                parsed = await parseCsv(file);
            } else {
                show({ type: 'error', message: 'Only CSV is supported in this preview' });
                return;
            }
            if (!parsed.length) {
                show({ type: 'error', message: 'No rows found in CSV' });
                return;
            }
            const payload = parsed.map(r => ({ ...r, agencyId: selectedAgencyId }));
            const res = await bulkPreview(payload);
            setPreviewRows(res.preview || []);
            setPreviewErrors(res.errors || []);
            if ((res.preview || []).length) show({ type: 'success', message: `Preview ready: ${res.preview.length} rows` });
            else if ((res.errors || []).length) show({ type: 'error', message: 'No valid rows. See errors below.' });
        } catch (err: any) {
            setPreviewRows([]); setPreviewErrors([]);
            show({ type: 'error', message: err?.message || 'Failed to parse or preview file' });
        } finally {
            setFileInputKey(Date.now());
            setSelectedAgencyId('');
        }
    };
    
    // agencies are loaded from backend based on selected ministry

    return (
        <Card title={isEditing ? `Edit Event (ID: ${id})` : 'Create New Event'}>
            {error && <p className="text-red-600 text-sm mb-2">{error}</p>}
            <form onSubmit={handleSubmit} className="space-y-6">
                <Card title="Event Details" className="bg-gray-50 dark:bg-gray-900/50">
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Input label="Event Title" id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
                            <Select label="Event Type" id="type" value={''} onChange={() => {}}>
                                <option>Conference</option>
                                <option>Workshop</option>
                                <option>Summit</option>
                                <option>Public Meet</option>
                            </Select>
                        </div>

                        <div>
                            <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                            <textarea id="description" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"></textarea>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Select label="Ministry/Department" id="ministry" value={selectedMinistryId} onChange={(e) => setSelectedMinistryId(e.target.value)}>
                                <option value="">Select Ministry...</option>
                                {ministries.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                            </Select>
                            <Input label="Main Venue Address/Location" id="venue" value={venue} onChange={(e) => setVenue(e.target.value)} />
                            <Input label="Start Date & Time" id="start_date" type="datetime-local" value={startAtLocal} onChange={(e) => setStartAtLocal(e.target.value)} />
                            <Input label="End Date & Time" id="end_date" type="datetime-local" value={endAtLocal} onChange={(e) => setEndAtLocal(e.target.value)} />
                        </div>
                    </div>
                </Card>

                {selectedMinistryId && (
                    <Card title="Assign Event Managers" className="bg-gray-50 dark:bg-gray-900/50">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                           <Select 
                                label="Select Agency to Add Managers" 
                                id="agency-select" 
                                value={selectedAgencyId}
                                onChange={(e) => setSelectedAgencyId(e.target.value)}
                           >
                                <option value="">Select Agency...</option>
                                {agencies.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                           </Select>
                           <div className="flex items-center gap-2 flex-wrap">
                                <input type="file" id="manager-upload" key={fileInputKey} className="hidden" accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" onChange={handleFileChange} />
                                <Button type="button" onClick={handleAddManagersClick} disabled={!selectedAgencyId} className="w-full sm:w-auto">
                                   <UploadCloud size={16} className="mr-2" />
                                   Add Managers from Excel
                               </Button>
                               <Button type="button" variant="secondary" onClick={downloadTemplate} className="w-full sm:w-auto">
                                   <DownloadIcon size={16} className="mr-2" />
                                   Download CSV Template
                               </Button>
                               <p className="text-xs text-gray-500 mt-1 w-full">Select an agency, then add the manager list.</p>
                           </div>
                        </div>
                        {(previewRows.length > 0 || previewErrors.length > 0) && (
                            <div className="mt-6">
                                {previewRows.length > 0 && (
                                    <div className="mb-4">
                                        <h4 className="font-semibold mb-2">Preview ({previewRows.length})</h4>
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-gray-200 dark:bg-gray-700">
                                                    <tr>
                                                        <th className="p-2">Name</th>
                                                        <th className="p-2">Email</th>
                                                        <th className="p-2">Mobile</th>
                                                        <th className="p-2">User Id</th>
                                                        <th className="p-2 text-right">Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                                                    {previewRows.map((r, i) => (
                                                        <tr key={`${r.user_id || r.userId || 'row'}-${i}`}>
                                                            <td className="p-2">{r.name || '-'}</td>
                                                            <td className="p-2">{r.email || '-'}</td>
                                                            <td className="p-2">{r.mobile || '-'}</td>
                                                            <td className="p-2">{r.user_id || r.userId || '-'}</td>
                                                            <td className="p-2 text-right">
                                                                <button
                                                                    type="button"
                                                                    className="text-red-600 hover:text-red-700"
                                                                    onClick={() => {
                                                                        setPreviewRows(prev => prev.filter((_, idx) => idx !== i));
                                                                        notify.info('Row removed from preview');
                                                                    }}
                                                                    title="Remove row"
                                                                >
                                                                    <Trash2 size={16} />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                                {previewErrors.length > 0 && (
                                    <div className="mb-4">
                                        <h4 className="font-semibold mb-2 text-red-600">Errors ({previewErrors.length})</h4>
                                        <ul className="list-disc ml-6 text-sm text-red-600">
                                            {previewErrors.map((e, i) => (
                                                <li key={i}>Row {e.row}: {e.message}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                <div className="flex justify-end gap-2">
                                    <Button
                                        variant="secondary"
                                        onClick={() => { setPreviewRows([]); setPreviewErrors([]); }}
                                    >Clear</Button>
                                    <LoadingButton
                                        onClick={async () => {
                                            if (!id) { notify.error('Save event before committing assignments'); return; }
                                            const userIds = previewRows.map((r: any) => r.user_id || r.userId).filter(Boolean);
                                            if (!userIds.length) { notify.error('No resolvable users to commit'); return; }
                                            setCommitting(true);
                                            try {
                                                await bulkCommit(id, userIds);
                                                notify.success(`Assigned ${userIds.length} manager(s)`);
                                                setPreviewRows([]); setPreviewErrors([]);
                                            } catch (err: any) {
                                                notify.error(err?.message || 'Commit failed');
                                            } finally { setCommitting(false); }
                                        }}
                                        disabled={previewRows.length === 0}
                                        loading={committing}
                                    >Commit Assignments</LoadingButton>
                                </div>
                            </div>
                        )}
                    </Card>
                )}

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Input label="Expected Participant Count" id="expected_count" type="number" value={expected} onChange={(e) => setExpected(e.target.value === '' ? '' : Number(e.target.value))} />
                    <div>
                        <label htmlFor="banner" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Event Banner</label>
                        <input
                            id="banner"
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                    setBannerUploading(true);
                                    const { path, publicUrl } = await uploadBanner(file);
                                    setBannerUrl(publicUrl);
                                    setBannerPath(path);
                                    notify.success('Banner uploaded');
                                } catch (err: any) {
                                    notify.error(err?.message || 'Banner upload failed');
                                } finally { setBannerUploading(false); }
                            }}
                            className="block w-full text-sm text-gray-900 dark:text-gray-100 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                        {bannerUploading && <p className="text-xs text-gray-500 mt-1">Uploading...</p>}
                        {bannerUrl && (
                            <div className="mt-3 flex items-center gap-3">
                                <img src={bannerUrl} alt="Event banner" className="h-20 rounded border dark:border-gray-700" />
                                <Button variant="secondary" onClick={() => { setBannerUrl(''); setBannerPath(''); }}>Remove</Button>
                            </div>
                        )}
                    </div>
                </div>

                 <div className="flex justify-end space-x-4 pt-4 border-t dark:border-gray-700">
                    <Button type="button" variant="secondary" onClick={() => navigate('/events')}>Cancel</Button>
                    <LoadingButton type="submit" loading={loading}>{isEditing ? 'Save Changes' : 'Create Event'}</LoadingButton>
                </div>
            </form>
        </Card>
    );
};

export default EventForm;
