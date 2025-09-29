import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link, useOutletContext } from 'react-router-dom';
import MobileLayout from '../../components/layout/MobileLayout';
import { Button } from '@epcs/ui-react';
import { Calendar, MapPin, Users, Building } from 'lucide-react';
import { getEvent } from '../../services/eventsService';
import { getBannerPublicUrl } from '../../services/storageService';
import { useGlobalError } from '../../components/ui/GlobalError';

const EventDetails: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { onLogout } = useOutletContext<{ onLogout: () => void }>();
    const [event, setEvent] = useState<any | null>(null);
    const [bannerUrl, setBannerUrl] = useState('');
    const { show: showGlobalError } = useGlobalError();

    useEffect(() => {
        (async () => {
            if (!id) return;
            try {
                const e = await getEvent(id);
                setEvent(e);
                const b = (e as any).banner_path as string | undefined;
                if (b) {
                    try { setBannerUrl(getBannerPublicUrl(b)); } catch {}
                } else { setBannerUrl(''); }
            } catch {
                showGlobalError({ title: 'Event not found', message: 'Unable to fetch event details', kind: 'error' });
            }
        })();
    }, [id]);

    if (!event) {
        return (
            <MobileLayout title="Error" showBackButton onBack={() => navigate('/discover')}>
                <p>Event not found.</p>
            </MobileLayout>
        );
    }

    return (
        <MobileLayout title="Event Details" showBackButton onBack={() => navigate('/discover')} showUserMenu onLogout={onLogout}>
            <div>
                <div className="mb-4">
                    {bannerUrl ? (
                        <>
                            <img src={bannerUrl} alt="Event banner" className="w-full h-40 object-cover rounded-lg border dark:border-gray-700" />
                            <div className="mt-1 text-right">
                                <a href={bannerUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">View full size</a>
                            </div>
                        </>
                    ) : (
                        <img src={`https://picsum.photos/seed/${event.id}/400/250`} alt={event.title} className="w-full h-40 object-cover rounded-lg" />
                    )}
                </div>
                
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{event.title}</h2>
                
                <div className="my-4 space-y-2 text-gray-700 dark:text-gray-300">
                    <div className="flex items-center">
                        <Building size={16} className="mr-3" />
                        <span>Organized by: <strong>{event.ministry || event.ministry_id || '-'}</strong></span>
                    </div>
                    <div className="flex items-center">
                        <Calendar size={16} className="mr-3" />
                        <span>{event.date || (event.start_at ? String(event.start_at).slice(0,10) : '')}</span>
                    </div>
                    <div className="flex items-center">
                        <MapPin size={16} className="mr-3" />
                        <span>{event.location?.city || '-'}, {event.location?.state || '-'}</span>
                    </div>
                     <div className="flex items-center">
                        <Users size={16} className="mr-3" />
                        <span>{(event.expectedParticipants ?? event.expected_participants ?? 0)} expected attendees</span>
                    </div>
                </div>

                <div className="prose dark:prose-invert max-w-none text-gray-600 dark:text-gray-400">
                    <p>{event.description || ''}</p>
                    <p>Further details about the agenda, speakers, and schedule would be displayed here. The event aims to bring together experts and the public to foster innovation and collaboration.</p>
                </div>

                <div className="mt-8">
                     <Link to={`/event/${event.id}/register`} className="w-full">
                        <Button className="w-full" size="lg">Register / RSVP</Button>
                     </Link>
                </div>

            </div>
        </MobileLayout>
    );
};

export default EventDetails;
