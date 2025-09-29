import React, { useState, useCallback, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MobileLayout from '../../components/layout/MobileLayout';
import { Button } from '@epcs/ui-react';
import LoadingButton from '../../components/ui/LoadingButton';
import { HeadcountResult } from '@epcs/types';
import { getHeadcountFromImage } from '../../services/geminiService';
import { getEvent } from '../../services/eventsService';
import { getBannerPublicUrl } from '../../services/storageService';
import { UploadCloud, CheckCircle, BarChart2 } from 'lucide-react';
import { useGlobalError } from '../../components/ui/GlobalError';

const AIHeadcount: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    const { id: eventId } = useParams();
    const navigate = useNavigate();
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [results, setResults] = useState<HeadcountResult[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { show: showGlobalError } = useGlobalError();
    const [bannerUrl, setBannerUrl] = useState('');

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

    useEffect(() => {
        return () => {
            results.forEach(r => URL.revokeObjectURL(r.imagePreview));
        };
    }, [results]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            setSelectedFiles(Array.from(event.target.files));
        }
    };

    const fileToBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve((reader.result as string).split(',')[1]);
            reader.onerror = error => reject(error);
        });
    };

    const handleProcessImages = useCallback(async () => {
        if (selectedFiles.length === 0) return;
        
        setIsProcessing(true);
        setError(null);
        
        const newResults: HeadcountResult[] = [];
        for (const file of selectedFiles) {
            try {
                const base64Image = await fileToBase64(file);
                const result = await getHeadcountFromImage(base64Image, file.type);
                newResults.push({
                    ...result,
                    imagePreview: URL.createObjectURL(file)
                });
            } catch (err: any) {
                const msg = 'An error occurred while processing an image.';
                setError(msg);
                showGlobalError({ title: 'AI headcount failed', message: err?.message || msg, kind: 'error' });
                break; 
            }
        }
        
        setResults(prev => [...prev, ...newResults]);
        setSelectedFiles([]);
        setIsProcessing(false);
    }, [selectedFiles]);

    return (
        <MobileLayout 
            title={`AI Headcount: Event ${eventId}`} 
            showBackButton 
            onBack={() => navigate('/dashboard')}
            showUserMenu
            onLogout={onLogout}
        >
            <div className="space-y-6">
                {bannerUrl && (
                    <img src={bannerUrl} alt="Event banner" className="w-full h-28 object-cover rounded-md border dark:border-gray-700" />
                )}
                <div>
                    <label htmlFor="image-upload" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Upload Crowd Images (Multiple Angles)</label>
                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 dark:border-gray-600 border-dashed rounded-md">
                        <div className="space-y-1 text-center">
                            <UploadCloud className="mx-auto h-12 w-12 text-gray-400" />
                            <div className="flex text-sm text-gray-600 dark:text-gray-400">
                                <label htmlFor="image-upload" className="relative cursor-pointer bg-white dark:bg-gray-800 rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none">
                                    <span>Upload files</span>
                                    <input id="image-upload" name="image-upload" type="file" className="sr-only" multiple onChange={handleFileChange} accept="image/*" />
                                </label>
                                <p className="pl-1">or drag and drop</p>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-500">PNG, JPG, GIF up to 10MB</p>
                        </div>
                    </div>
                     {selectedFiles.length > 0 && <p className="text-sm mt-2 text-gray-600 dark:text-gray-400">{selectedFiles.length} file(s) selected.</p>}
                </div>
                
                <LoadingButton onClick={handleProcessImages} loading={isProcessing} disabled={selectedFiles.length === 0} className="w-full">
                    {isProcessing ? 'Counting Participants...' : 'Count Participants'}
                </LoadingButton>

                {error && <p className="text-red-500 text-center">{error}</p>}
                
                {results.length > 0 && (
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Processing Results</h3>
                        {results.map((result, index) => (
                            <div key={index} className="flex items-center p-3 bg-white dark:bg-gray-700 rounded-lg shadow">
                                <img src={result.imagePreview} alt="Crowd preview" className="w-16 h-16 object-cover rounded-md mr-4" />
                                <div className="flex-1">
                                    <p className="font-bold text-xl text-gray-900 dark:text-white">{result.count} People</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Confidence: {(result.confidence * 100).toFixed(1)}%</p>
                                </div>
                                <CheckCircle className="h-8 w-8 text-green-500" />
                            </div>
                        ))}
                         <div className="p-4 bg-blue-50 dark:bg-blue-900/50 rounded-lg text-center">
                             <BarChart2 className="mx-auto h-8 w-8 text-blue-600 dark:text-blue-300" />
                            <p className="mt-2 text-lg font-bold text-blue-800 dark:text-blue-200">
                                Total Count: {results.reduce((acc, r) => acc + r.count, 0)}
                            </p>
                            <p className="text-sm text-blue-600 dark:text-blue-400">Across {results.length} image(s)</p>
                        </div>
                    </div>
                )}
            </div>
        </MobileLayout>
    );
};

export default AIHeadcount;
