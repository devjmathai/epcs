import React, { useEffect, useMemo, useState } from 'react';
import { Card, Button, Input } from '@epcs/ui-react';
import { listMinistries, createMinistry, deleteMinistry, updateMinistry } from '../../services/ministriesService';
import { listAgencies, createAgency, deleteAgency, updateAgency, bulkPreviewAgencies, bulkCommitAgencies } from '../../services/agenciesService';
import { useNotify } from '../../components/ui/notify';
import { useConfirm } from '../../components/ui/Confirm';
import { useGlobalError } from '../../components/ui/GlobalError';

const MinistryManagement: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ministries, setMinistries] = useState<Array<{ id: string; name: string }>>([]);
  const [agenciesByMin, setAgenciesByMin] = useState<Record<string, Array<{ id: string; name: string }>>>({});
  const [newMinName, setNewMinName] = useState('');
  const [newAgencyName, setNewAgencyName] = useState<Record<string, string>>({});
  const [editingMinId, setEditingMinId] = useState<string | null>(null);
  const [editingMinName, setEditingMinName] = useState<string>('');
  const [editingAgency, setEditingAgency] = useState<{ id: string; ministryId: string } | null>(null);
  const [editingAgencyName, setEditingAgencyName] = useState<string>('');
  const notify = useNotify();
  const confirm = useConfirm();
  const { show: showGlobalError } = useGlobalError();

  // Bulk import state per ministry
  const [importPreview, setImportPreview] = useState<Record<string, Array<{ name: string; status: 'create'|'duplicate'|'error'; errors?: string[] }>>>({});
  const [importCounts, setImportCounts] = useState<Record<string, { total: number; create: number; duplicate: number; error: number }>>({});
  const [importingMin, setImportingMin] = useState<string | null>(null);
  const [fileKeyByMin, setFileKeyByMin] = useState<Record<string, number>>({});

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const res = await listMinistries();
      const mins = res.data || [];
      setMinistries(mins);
      // fetch agencies for each ministry
      const entries: Record<string, Array<{ id: string; name: string }>> = {};
      await Promise.all(mins.map(async (m) => {
        try {
          const ag = await listAgencies(m.id);
          entries[m.id] = (ag.data || []).map((a: any) => ({ id: a.id, name: a.name }));
        } catch {
          entries[m.id] = [];
        }
      }));
      setAgenciesByMin(entries);
    } catch (e: any) {
      const msg = e?.message || 'Failed to load ministries';
      setError(msg);
      showGlobalError({ title: 'Unable to load ministries', message: msg, kind: 'error' });
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleAddMinistry = async () => {
    if (!newMinName.trim()) return;
    setLoading(true); setError(null);
    try { await createMinistry(newMinName.trim()); setNewMinName(''); await load(); notify.success('Ministry added'); }
    catch (e: any) { const m = e?.message || 'Failed to add ministry'; setError(m); notify.error(m); showGlobalError({ title: 'Add ministry failed', message: m, kind: 'error' }); }
    finally { setLoading(false); }
  };

  const handleDeleteMinistry = async (id: string) => {
    const ok = await confirm({ title: 'Delete Ministry', message: 'Delete this ministry? This cannot be undone.', confirmText: 'Delete', variant: 'danger' });
    if (!ok) return;
    setLoading(true); setError(null);
    try { await deleteMinistry(id); await load(); notify.success('Ministry deleted'); }
    catch (e: any) { const m = e?.message || 'Failed to delete ministry'; setError(m); notify.error(m); showGlobalError({ title: 'Delete ministry failed', message: m, kind: 'error' }); }
    finally { setLoading(false); }
  };

  const handleAddAgency = async (ministryId: string) => {
    const name = (newAgencyName[ministryId] || '').trim();
    if (!name) return;
    setLoading(true); setError(null);
    try {
      await createAgency(ministryId, name);
      setNewAgencyName(prev => ({ ...prev, [ministryId]: '' }));
      await load();
      notify.success('Agency added');
    } catch (e: any) {
      const m = e?.message || 'Failed to add agency'; setError(m); notify.error(m); showGlobalError({ title: 'Add agency failed', message: m, kind: 'error' });
    } finally { setLoading(false); }
  };

  const handleDeleteAgency = async (agencyId: string) => {
    const ok = await confirm({ title: 'Delete Agency', message: 'Are you sure you want to delete this agency?', confirmText: 'Delete', variant: 'danger' });
    if (!ok) return;
    setLoading(true); setError(null);
    try { await deleteAgency(agencyId); await load(); notify.success('Agency deleted'); }
    catch (e: any) { const m = e?.message || 'Failed to delete agency'; setError(m); notify.error(m); showGlobalError({ title: 'Delete agency failed', message: m, kind: 'error' }); }
    finally { setLoading(false); }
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
    const idx = { name: header.findIndex(h => h === 'name' || h === 'agency' || h === 'agency name') };
    const rows: Array<Record<string, string>> = [];
    for (let li = 1; li < lines.length; li++) {
      const cols = parseLine(lines[li]);
      const row: Record<string, string> = {};
      if (idx.name >= 0) row.name = cols[idx.name] || '';
      rows.push(row);
    }
    return rows;
  };

  const onCsvSelected = async (ministryId: string, file: File | null) => {
    if (!file) return;
    try {
      let parsed: Array<Record<string, string>> = [];
      if (file.type.includes('csv') || file.name.toLowerCase().endsWith('.csv')) parsed = await parseCsv(file);
      else { notify.error('Only CSV is supported'); return; }
      if (!parsed.length) { notify.error('No rows found in CSV'); return; }
      const names = parsed.map(r => String(r.name || '').trim()).filter(Boolean);
      if (!names.length) { notify.error('No valid names found'); return; }
      const items = names.map(n => ({ name: n, ministryId }));
      const resp = await bulkPreviewAgencies(items);
      setImportPreview(prev => ({ ...prev, [ministryId]: (resp.preview || []).map(p => ({ name: p.name, status: p.status, errors: p.errors })) }));
      setImportCounts(prev => ({ ...prev, [ministryId]: resp.counts }));
      notify.success(`Preview ready: ${(resp.counts?.total) ?? 0} row(s)`);
    } catch (e: any) {
      setImportPreview(prev => ({ ...prev, [ministryId]: [] }));
      const msg = e?.message || 'Failed to preview import';
      notify.error(msg);
      showGlobalError({ title: 'Preview failed', message: msg, kind: 'error' });
    } finally {
      setFileKeyByMin(prev => ({ ...prev, [ministryId]: Date.now() }));
    }
  };

  const downloadTemplate = () => {
    const header = ['Agency Name'];
    const sample = [['National Informatics Centre'], ['Digital India Corporation']];
    const csv = [header, ...sample].map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'agency-import-template.csv'; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <Card title="Ministry / Department Management">
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-gray-600">Create and manage ministries and agencies.</p>
        <div className="flex items-center gap-2">
          <Input placeholder="New Ministry name" value={newMinName} onChange={(e) => setNewMinName(e.target.value)} />
          <Button onClick={handleAddMinistry} disabled={loading || !newMinName.trim()}>Add Ministry</Button>
        </div>
      </div>
      {loading && <p className="text-sm text-gray-500 mb-2">Loading...</p>}
      {error && <p className="text-sm text-red-600 mb-2">{error}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {ministries.map((min) => (
          <Card key={min.id} title={
            editingMinId === min.id ? (
              <div className="flex items-center gap-2">
                <Input value={editingMinName} onChange={(e) => setEditingMinName(e.target.value)} />
                <Button size="sm" onClick={async () => {
                  if (!editingMinName.trim()) return;
                  setLoading(true); setError(null);
                  try { await updateMinistry(min.id, editingMinName.trim()); setMinistries(prev => prev.map(m => m.id === min.id ? { ...m, name: editingMinName.trim() } : m)); }
                  catch (e: any) { const m = e?.message || 'Failed to update ministry'; setError(m); showGlobalError({ title: 'Update ministry failed', message: m, kind: 'error' }); }
                  finally { setLoading(false); setEditingMinId(null); setEditingMinName(''); }
                }}>Save</Button>
                <Button size="sm" variant="secondary" onClick={() => { setEditingMinId(null); setEditingMinName(''); }}>Cancel</Button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span>{min.name}</span>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => { setEditingMinId(min.id); setEditingMinName(min.name); }}>Edit</Button>
                  <Button variant="secondary" size="sm" onClick={() => handleDeleteMinistry(min.id)} disabled={loading}>Delete</Button>
                </div>
              </div>
            )
          } className="bg-gray-50 dark:bg-gray-900/50">
            <div className="flex justify-between items-center mb-2">
              <p className="text-sm text-gray-500">Agencies</p>
          </div>
          <div className="flex items-center gap-2 mb-3">
            <Input placeholder="New Agency name" value={newAgencyName[min.id] || ''} onChange={(e) => setNewAgencyName(prev => ({ ...prev, [min.id]: e.target.value }))} />
            <Button variant="secondary" onClick={() => handleAddAgency(min.id)} disabled={loading || !(newAgencyName[min.id] || '').trim()}>Add Agency</Button>
          </div>
          <div className="mb-4 p-3 rounded-md bg-gray-50 dark:bg-gray-900/50 border dark:border-gray-700">
            <p className="text-sm font-medium mb-2">Bulk Import Agencies (CSV)</p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <input
                key={fileKeyByMin[min.id] || 0}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => onCsvSelected(min.id, e.target.files?.[0] || null)}
              />
              <Button variant="secondary" onClick={downloadTemplate}>Download CSV Template</Button>
            </div>
            {(importPreview[min.id]?.length || 0) > 0 && (
              <div className="mt-3">
                <h4 className="font-semibold mb-2">Preview ({importPreview[min.id]?.length || 0})</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-200 dark:bg-gray-700">
                      <tr>
                        <th className="p-2">Agency Name</th>
                        <th className="p-2">Status</th>
                        <th className="p-2">Errors</th>
                        <th className="p-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                      {(importPreview[min.id] || []).map((r, i) => (
                        <tr key={`${r.name}-${i}`}>
                          <td className="p-2">{r.name}</td>
                          <td className="p-2">{r.status}</td>
                          <td className="p-2 text-xs text-red-600">{(r.errors || []).join('; ')}</td>
                          <td className="p-2 text-right">
                            <button
                              type="button"
                              className="text-red-600 hover:text-red-700"
                              title="Remove row"
                              onClick={() => setImportPreview(prev => ({ ...prev, [min.id]: (prev[min.id] || []).filter((_, idx) => idx !== i) }))}
                            >Remove</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {importCounts[min.id] && (
                  <div className="mt-2 text-xs text-gray-600 dark:text-gray-300">
                    <span className="mr-3">Total: {importCounts[min.id].total}</span>
                    <span className="mr-3">New: {importCounts[min.id].create}</span>
                    <span className="mr-3">Duplicates: {importCounts[min.id].duplicate}</span>
                    <span className="mr-3">Errors: {importCounts[min.id].error}</span>
                  </div>
                )}
                <div className="flex justify-end gap-2 mt-2">
                  <Button variant="secondary" onClick={() => { setImportPreview(prev => ({ ...prev, [min.id]: [] })); setImportCounts(prev => { const { [min.id]: _omit, ...rest } = prev; return rest; }); }}>Clear</Button>
                  <Button
                    onClick={async () => {
                      const rows = importPreview[min.id] || [];
                      if (!rows.length) return;
                      setImportingMin(min.id);
                      try {
                        const items = rows.map(r => ({ name: r.name, ministryId: min.id }));
                        const resp = await bulkCommitAgencies(items);
                        notify.success(`Imported ${resp.created} agenc${resp.created === 1 ? 'y' : 'ies'} (${resp.skipped} skipped)`);
                        setImportPreview(prev => ({ ...prev, [min.id]: [] }));
                        setImportCounts(prev => { const { [min.id]: _omit, ...rest } = prev; return rest; });
                        await load();
                      } catch (e: any) {
                        showGlobalError({ title: 'Import failed', message: e?.message || 'Could not import agencies', kind: 'error' });
                      } finally {
                        setImportingMin(null);
                      }
                    }}
                    disabled={(importPreview[min.id]?.length || 0) === 0 || importingMin === min.id}
                  >{importingMin === min.id ? 'Importing…' : 'Commit Import'}</Button>
                </div>
              </div>
            )}
          </div>
          <ul className="list-disc ml-6 space-y-1">
              {(agenciesByMin[min.id] || []).map(a => (
                <li key={a.id} className="flex items-center justify-between">
                  {editingAgency && editingAgency.id === a.id ? (
                    <div className="flex items-center gap-2 w-full">
                      <Input value={editingAgencyName} onChange={(e) => setEditingAgencyName(e.target.value)} />
                      <Button size="sm" onClick={async () => {
                        if (!editingAgencyName.trim()) return;
                        setLoading(true); setError(null);
                        try { await updateAgency(a.id, editingAgencyName.trim()); setAgenciesByMin(prev => ({ ...prev, [min.id]: (prev[min.id] || []).map(x => x.id === a.id ? { ...x, name: editingAgencyName.trim() } : x) })); }
                        catch (e: any) { const m = e?.message || 'Failed to update agency'; setError(m); showGlobalError({ title: 'Update agency failed', message: m, kind: 'error' }); }
                        finally { setLoading(false); setEditingAgency(null); setEditingAgencyName(''); }
                      }}>Save</Button>
                      <Button size="sm" variant="secondary" onClick={() => { setEditingAgency(null); setEditingAgencyName(''); }}>Cancel</Button>
                    </div>
                  ) : (
                    <>
                      <span>{a.name}</span>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="secondary" onClick={() => { setEditingAgency({ id: a.id, ministryId: min.id }); setEditingAgencyName(a.name); }}>Edit</Button>
                        <Button size="sm" variant="secondary" onClick={() => handleDeleteAgency(a.id)} disabled={loading}>Delete</Button>
                      </div>
                    </>
                  )}
                </li>
              ))}
              {(agenciesByMin[min.id] || []).length === 0 && (
                <li className="text-gray-400">No agencies</li>
              )}
            </ul>
          </Card>
        ))}
        {ministries.length === 0 && !loading && (
          <Card className="bg-gray-50 dark:bg-gray-900/50"><p className="text-sm text-gray-500">No ministries yet. Add your first ministry.</p></Card>
        )}
      </div>
    </Card>
  );
};

export default MinistryManagement;
