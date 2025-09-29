import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import MobileLayout from '../../components/layout/MobileLayout';
import { Button, Input } from '@epcs/ui-react';
import { getEvent } from '../../services/eventsService';
import { getBannerPublicUrl } from '../../services/storageService';
import { uploadEventMedia, registerMediaAsset } from '../../services/storageService';
import LoadingButton from '../../components/ui/LoadingButton';
import { useNotify } from '../../components/ui/notify';
import { useGlobalError } from '../../components/ui/GlobalError';

const UpdateEventInfo: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    const navigate = useNavigate();
    const { id: eventId } = useParams();
    const [bannerUrl, setBannerUrl] = useState('');
    const [fileKey, setFileKey] = useState<number>(Date.now());
    const [uploading, setUploading] = useState(false);
    const [assets, setAssets] = useState<Array<{ id?: string; path: string; url?: string }>>([]);
    const notify = useNotify();
    const { show: showGlobalError } = useGlobalError();

    useEffect(() => {
        (async () => {
            if (!eventId) return;
            try {
                const e = await getEvent(eventId);
                const b = (e as any).banner_path as string | undefined;
                if (b) setBannerUrl(getBannerPublicUrl(b));
            } catch {}
        })();
    }, [eventId]);
    return (
        <MobileLayout title="Update Event Info" showBackButton onBack={() => navigate('/dashboard')} showUserMenu onLogout={onLogout}>
            <div className="space-y-4">
                {bannerUrl && (
                    <img src={bannerUrl} alt="Event banner" className="w-full h-28 object-cover rounded-md border dark:border-gray-700" />
                )}
                <Input label="Notes" id="notes" placeholder="Enter field observations..." />
                <div className="p-3 rounded-md bg-gray-50 dark:bg-gray-900/50 border dark:border-gray-700">
                  <p className="text-sm font-medium mb-2">Upload Field Photo(s)</p>
                  <input
                    key={fileKey}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      if (!files.length || !eventId) return;
                      setUploading(true);
                      try {
                        for (const f of files) {
                          const { path } = await uploadEventMedia(eventId, f);
                          const reg = await registerMediaAsset({ eventId, storagePath: path, mimeType: f.type });
                          setAssets(prev => [...prev, { id: reg.id, path }]);
                        }
                        notify.success(`Uploaded ${files.length} file(s)`);
                      } catch (e: any) {
                        const msg = e?.message || 'Upload failed';
                        notify.error(msg);
                        showGlobalError({ title: 'Media upload failed', message: msg, kind: 'error' });
                      } finally {
                        setUploading(false);
                        setFileKey(Date.now());
                      }
                    }}
                  />
                  <div className="mt-3 space-y-2">
                    {assets.map((a, i) => (
                      <div key={`${a.id || a.path}-${i}`} className="text-xs text-gray-600 dark:text-gray-300">{a.path}</div>
                    ))}
                    {assets.length === 0 && <p className="text-xs text-gray-500">No media uploaded yet.</p>}
                  </div>
                  <div className="mt-2 text-right">
                    <LoadingButton loading={uploading} disabled={uploading} variant="secondary">Save Notes</LoadingButton>
                  </div>
                </div>
                <Button className="w-full">Submit Update</Button>
            </div>
        </MobileLayout>
    );
};

export default UpdateEventInfo;
