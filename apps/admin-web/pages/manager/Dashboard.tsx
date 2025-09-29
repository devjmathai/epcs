import React, { useEffect, useMemo, useState } from 'react';
import MobileLayout from '../../components/layout/MobileLayout';
import { Event, EventStatus } from '@epcs/types';
import { MapPin, Calendar, Users, UploadCloud, CheckCircle, Edit, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@epcs/ui-react';
import { getEvent } from '../../services/eventsService';
import { getBannerPublicUrl } from '../../services/storageService';
import { useEventsList } from '../../services/useEvents';

const EventCard: React.FC<{ event: Event; statusFilter: 'upcoming' | 'today' | 'completed'; bannerUrl?: string }> = ({ event, statusFilter, bannerUrl }) => {
    const renderActionButton = () => {
        switch (statusFilter) {
            case 'upcoming':
                return (
                    <Link to={`/event/${event.id}/update-info`}>
                        <Button size="sm" variant="secondary" className="w-full">
                           <Edit size={14} className="mr-1" />
                           Update Info
                        </Button>
                    </Link>
                );
            case 'completed':
                return (
                    <div className="flex items-center gap-2">
                        <Link to={`/event/${event.id}/update-info`}>
                            <Button size="sm" variant="secondary">
                               <Info size={14} className="mr-1" />
                               More Info
                            </Button>
                        </Link>
                        {event.aiCount && event.aiCount > 0 ? (
                            <div className="text-right">
                                <p className="text-sm font-semibold text-gray-800 dark:text-white flex items-center justify-end">
                                    <CheckCircle size={16} className="text-green-500 mr-1" /> {event.aiCount} Counted
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    Confidence: {event.confidence ? (event.confidence * 100).toFixed(0) : 'N/A'}%
                                </p>
                            </div>
                        ) : (
                            <Link to={`/event/${event.id}/headcount`}>
                                <Button size="sm" variant="secondary">
                                    <UploadCloud size={14} className="mr-1" />
                                    Upload & Count
                                </Button>
                            </Link>
                        )}
                    </div>
                );
            case 'today':
            default:
                 return (
                    <div className="flex flex-col sm:flex-row gap-2">
                         <Link to={`/event/${event.id}/update-info`}>
                            <Button size="sm" variant="secondary" className="w-full">
                               <Edit size={14} className="mr-1" />
                               Update Info
                            </Button>
                        </Link>
                        <Link to={`/event/${event.id}/headcount`}>
                            <Button size="sm" className="w-full">AI Headcount</Button>
                        </Link>
                    </div>
                );
        }
    };

    return (
        <div className="bg-white dark:bg-gray-700 rounded-lg shadow-md p-4 mb-4">
            <div className="mb-3">
                {bannerUrl ? (
                    <img src={bannerUrl} alt="Event banner" className="w-full h-28 object-cover rounded-md border dark:border-gray-600" />
                ) : (
                    <div className="w-full h-28 bg-gray-100 dark:bg-gray-800 rounded-md border dark:border-gray-600 flex items-center justify-center text-gray-500 dark:text-gray-400 text-xs">No banner</div>
                )}
            </div>
            <h3 className="font-bold text-lg text-gray-900 dark:text-white">{event.title}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">{event.ministry}</p>
            <div className="flex items-center text-sm text-gray-600 dark:text-gray-300 mb-1">
                <Calendar size={14} className="mr-2" />
                <span>{event.date}</span>
            </div>
            <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
                <MapPin size={14} className="mr-2" />
                <span>{event.location.city}, {event.location.state}</span>
            </div>
            <div className="mt-4 flex justify-between items-center">
                 <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
                    <Users size={14} className="mr-2" />
                    <span>{event.expectedParticipants} Expected</span>
                </div>
                 {renderActionButton()}
            </div>
        </div>
    );
};

const ManagerDashboard: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    const [activeFilter, setActiveFilter] = useState<'upcoming' | 'today' | 'completed'>('today');
    const { data: assignedEvents = [] } = useEventsList({ page: 1, pageSize: 100, sort: 'startAt:desc' });
    const [bannerUrls, setBannerUrls] = useState<Record<string, string>>({});

    useEffect(() => {
        (async () => {
            // Try to fetch banners for assigned events; ignore failures.
            for (const ev of assignedEvents) {
                if (bannerUrls[ev.id]) continue;
                try {
                    const data = await getEvent(ev.id);
                    const b = (data as any).banner_path as string | undefined;
                    if (b) {
                        setBannerUrls(prev => ({ ...prev, [ev.id]: getBannerPublicUrl(b) }));
                    }
                } catch {}
            }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    
    const filteredEvents = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return assignedEvents.filter(event => {
            const eventDate = new Date(event.date);
            eventDate.setHours(0, 0, 0, 0);

            switch (activeFilter) {
                case 'today':
                    return eventDate.getTime() === today.getTime() || event.status === 'Ongoing';
                case 'completed':
                    return eventDate.getTime() < today.getTime() || event.status === 'Completed';
                case 'upcoming':
                default:
                    return eventDate.getTime() > today.getTime() && event.status !== 'Completed' && event.status !== 'Ongoing';
            }
        });
    }, [assignedEvents, activeFilter]);
    
    const FilterButton: React.FC<{ filterType: 'upcoming' | 'today' | 'completed'; label: string }> = ({ filterType, label }) => {
        const isActive = activeFilter === filterType;
        return (
            <button
                onClick={() => setActiveFilter(filterType)}
                className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors duration-200 ${
                    isActive
                        ? 'bg-blue-600 text-white shadow'
                        : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-500'
                }`}
            >
                {label}
            </button>
        );
    };

    return (
        <MobileLayout title="My Assigned Events" showUserMenu onLogout={onLogout}>
            <div className="mb-4 p-1 bg-gray-100 dark:bg-gray-700 rounded-lg flex space-x-1">
                <FilterButton filterType="upcoming" label="Upcoming" />
                <FilterButton filterType="today" label="Today" />
                <FilterButton filterType="completed" label="Completed" />
            </div>
            
            <div>
                {filteredEvents.length > 0 ? (
                    filteredEvents.map(event => (
                        <EventCard key={event.id} event={event} statusFilter={activeFilter} bannerUrl={bannerUrls[event.id]} />
                    ))
                ) : (
                    <div className="text-center py-10">
                        <p className="text-gray-500 dark:text-gray-400">No events found for this filter.</p>
                    </div>
                )}
            </div>
        </MobileLayout>
    );
};

export default ManagerDashboard;
