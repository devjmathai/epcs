import React, { useMemo, useState } from 'react';
import MobileLayout from '../../components/layout/MobileLayout';
import { Event } from '@epcs/types';
import { Input, Select } from '@epcs/ui-react';
import { MapPin, Calendar } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { useEventsList } from '../../services/useEvents';

const EventCard: React.FC<{ event: Event }> = ({ event }) => (
    <Link to={`/event/${event.id}`} className="block bg-white dark:bg-gray-700 rounded-lg shadow-md overflow-hidden mb-4 hover:shadow-lg transition-shadow">
        <img src={`https://picsum.photos/seed/${event.id}/400/200`} alt={event.title} className="w-full h-32 object-cover" />
        <div className="p-4">
            <h3 className="font-bold text-lg text-gray-900 dark:text-white">{event.title}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">{event.ministry}</p>
            <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
                <Calendar size={14} className="mr-2" />
                <span>{event.date}</span>
                <span className="mx-2">|</span>
                <MapPin size={14} className="mr-1" />
                <span>{event.location.city}</span>
            </div>
        </div>
    </Link>
);


const DiscoverEvents: React.FC = () => {
    const { onLogout } = useOutletContext<{ onLogout: () => void }>();
    const [search, setSearch] = useState('');
    const { data: events = [] } = useEventsList({ page: 1, pageSize: 50, sort: 'startAt:desc', q: search });
    return (
        <MobileLayout title="Discover Events" showUserMenu onLogout={onLogout}>
            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                    <Input placeholder="Search events..." value={search} onChange={e => setSearch(e.target.value)} />
                    <Select>
                        <option>All Categories</option>
                        <option>Technology</option>
                        <option>Health</option>
                    </Select>
                </div>
                <div>
                    {events.map((event: any) => (
                        <EventCard key={event.id} event={event} />
                    ))}
                    {events.length === 0 && (
                        <div className="text-center py-10 text-gray-500 dark:text-gray-400">No events available.</div>
                    )}
                </div>
            </div>
        </MobileLayout>
    );
};

export default DiscoverEvents;
