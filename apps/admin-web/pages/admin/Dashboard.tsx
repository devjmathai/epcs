import React, { useMemo } from 'react';
import { StatCard, Card } from '@epcs/ui-react';
import { Calendar, CheckCircle, Users, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useEventsList } from '../../services/useEvents';


const AdminDashboard: React.FC = () => {
    const { data: events = [] } = useEventsList({ page: 1, pageSize: 100, sort: 'startAt:desc' });
    const upcomingEvents = events.filter(e => e.status === 'Published').length;
    const ongoingEvents = events.filter(e => e.status === 'Ongoing').length;
    const completedEvents = events.filter(e => e.status === 'Completed').length;

    const participationData = useMemo(() => {
        return events
            .filter(e => e.status === 'Completed')
            .map(event => ({
                name: event.title.length > 20 ? event.title.substring(0, 20) + '...' : event.title,
                "Expected": event.expectedParticipants,
                "Self Registered": event.selfRegisteredParticipants,
                "AI Headcount": event.aiCount,
            }));
    }, [events]);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Upcoming Events" value={String(upcomingEvents)} icon={<Calendar size={24} />} />
                <StatCard title="Ongoing Events" value={String(ongoingEvents)} icon={<TrendingUp size={24} />} />
                <StatCard title="Completed Events" value={String(completedEvents)} icon={<CheckCircle size={24} />} />
                <StatCard title="Total Event Managers" value="" icon={<Users size={24} />} />
            </div>

            <Card title="Event Participation Overview (Completed Events)">
                <div style={{ width: '100%', height: 400 }}>
                    <ResponsiveContainer>
                        <BarChart
                            data={participationData}
                            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'rgba(255, 255, 255, 0.8)',
                                    border: '1px solid #ccc'
                                }}
                            />
                            <Legend />
                            <Bar dataKey="Expected" fill="#8884d8" />
                            <Bar dataKey="Self Registered" fill="#82ca9d" />
                            <Bar dataKey="AI Headcount" fill="#ffc658" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card title="Recent Activity">
                    <ul>
                        <li className="py-2 border-b dark:border-gray-700">Manager 'Anjali Sharma' was assigned to 'Digital India Summit'.</li>
                        <li className="py-2 border-b dark:border-gray-700">Event 'National Health Conference' status changed to 'Ongoing'.</li>
                        <li className="py-2">Admin logged in successfully.</li>
                    </ul>
                </Card>
                 <Card title="Quick Actions">
                    <div className="flex flex-col space-y-2">
                        <a href="#/events/new" className="text-blue-600 hover:underline">Add New Event</a>
                        <a href="#/managers" className="text-blue-600 hover:underline">Assign a Manager</a>
                        <a href="#/reports" className="text-blue-600 hover:underline">View All Reports</a>
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default AdminDashboard;
