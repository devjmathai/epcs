import React from 'react';
import { LayoutDashboard, Calendar, Users, BarChart2, Building, UserPlus } from 'lucide-react';
import { EventStatus, Event, EventManager, Participant, Ministry, MinistryUser, Agency } from '@epcs/types';

export const ADMIN_NAV_LINKS = [
    { name: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
    { name: 'Event Management', href: '/events', icon: <Calendar className="h-5 w-5" /> },
    { name: 'Event Managers', href: '/managers', icon: <Users className="h-5 w-5" /> },
    { name: 'Ministry/Dept & Agency Mgmt', href: '/ministries', icon: <Building className="h-5 w-5" /> },
    { name: 'Ministry/Department Users', href: '/users', icon: <UserPlus className="h-5 w-5" /> },
    { name: 'Reports & Analytics', href: '/reports', icon: <BarChart2 className="h-5 w-5" /> },
];

export const MINISTRY_NAV_LINKS = [
    { name: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
    { name: 'Event Management', href: '/events', icon: <Calendar className="h-5 w-5" /> },
    { name: 'Event Managers', href: '/managers', icon: <Users className="h-5 w-5" /> },
    { name: 'Reports & Analytics', href: '/reports', icon: <BarChart2 className="h-5 w-5" /> },
];

const getTodayDateString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const getFutureDateString = (daysAhead: number) => {
    const date = new Date();
    date.setDate(date.getDate() + daysAhead);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const getPastDateString = (daysAgo: number) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};


export const MOCK_EVENTS: Event[] = [
    { id: 'EVT001', title: 'Digital India Summit', ministry: 'IT & Electronics', date: getFutureDateString(15), status: EventStatus.Published, assignedManagers: ['MGR01'], location: { city: 'New Delhi', state: 'Delhi' }, description: 'A summit on the future of Digital India.', expectedParticipants: 500, selfRegisteredParticipants: 450, aiCount: 0, confidence: 0 },
    { id: 'EVT002', title: 'National Health Conference', ministry: 'Health & Family Welfare', date: getTodayDateString(), status: EventStatus.Ongoing, assignedManagers: ['MGR02'], location: { city: 'Mumbai', state: 'Maharashtra' }, description: 'Discussing advancements in public health.', expectedParticipants: 1200, selfRegisteredParticipants: 1100, aiCount: 1150, confidence: 0.92 },
    { id: 'EVT003', title: 'Skill Development Workshop', ministry: 'Education', date: getPastDateString(15), status: EventStatus.Completed, assignedManagers: ['MGR03'], location: { city: 'Bengaluru', state: 'Karnataka' }, description: 'Workshop for upskilling youth.', expectedParticipants: 300, selfRegisteredParticipants: 280, aiCount: 312, confidence: 0.98 },
    { id: 'EVT004', title: 'Clean Ganga Initiative Meet', ministry: 'Water Resources', date: getFutureDateString(25), status: EventStatus.Published, assignedManagers: ['MGR04'], location: { city: 'Varanasi', state: 'Uttar Pradesh' }, description: 'Planning meeting for the next phase of the initiative.', expectedParticipants: 150, selfRegisteredParticipants: 130, aiCount: 0, confidence: 0 },
    { id: 'EVT005', title: 'Startup India Conclave', ministry: 'Commerce & Industry', date: getPastDateString(30), status: EventStatus.Completed, assignedManagers: ['MGR01'], location: { city: 'Hyderabad', state: 'Telangana' }, description: 'A conclave for innovative startups.', expectedParticipants: 800, selfRegisteredParticipants: 750, aiCount: 820, confidence: 0.95 },
    { id: 'EVT006', title: 'Agricultural Tech Expo', ministry: 'Agriculture', date: getPastDateString(5), status: EventStatus.Completed, assignedManagers: ['MGR02'], location: { city: 'Chandigarh', state: 'Punjab' }, description: 'Expo on modern farming technologies.', expectedParticipants: 600, selfRegisteredParticipants: 550, aiCount: 0, confidence: 0 }, // Completed, but no AI count yet
    { id: 'EVT007', title: 'Renewable Energy Summit', ministry: 'Power', date: getFutureDateString(40), status: EventStatus.Published, assignedManagers: ['MGR04'], location: { city: 'Jaipur', state: 'Rajasthan' }, description: 'Summit on solar and wind energy.', expectedParticipants: 400, selfRegisteredParticipants: 380, aiCount: 0, confidence: 0 },
];


export const MOCK_MANAGERS: EventManager[] = [
    { id: 'MGR01', name: 'Anjali Sharma', mobile: '9876543210', email: 'anjali.s@gov.in', designation: 'Sr. Coordinator', assignedEvents: 3, status: 'Active', type: 'Contractual', location: 'New Delhi', event: 'Digital India Summit', ministry: 'IT & Electronics', agency: 'National Informatics Centre (NIC)' },
    { id: 'MGR02', name: 'Vikram Singh', mobile: '9876543211', email: 'vikram.s@gov.in', designation: 'Project Lead', assignedEvents: 5, status: 'Active', type: 'Permanent', location: 'Mumbai', event: 'National Health Conference', ministry: 'Health & Family Welfare', agency: 'National Health Authority' },
    { id: 'MGR03', name: 'Priya Verma', mobile: '9876543212', email: 'priya.v@gov.in', designation: 'Event Officer', assignedEvents: 2, status: 'Inactive', type: 'Permanent', location: 'Bengaluru', event: 'Skill Development Workshop', ministry: 'Education', agency: 'University Grants Commission (UGC)' },
    { id: 'MGR04', name: 'Rahul Desai', mobile: '9876543213', email: 'rahul.d@gov.in', designation: 'Field Manager', assignedEvents: 4, status: 'Active', type: 'Volunteer', location: 'Varanasi', event: 'Clean Ganga Initiative Meet', ministry: 'Water Resources', agency: 'National Mission for Clean Ganga' },
];

export const MOCK_PARTICIPANTS: Participant[] = [
    { id: 'P001', eventId: 'EVT001', name: 'Ravi Kumar', mobile: '9123456780', email: 'ravi.k@email.com', age: 28, gender: 'Male', category: 'Youth', registrationDate: '2024-06-20' },
    { id: 'P002', eventId: 'EVT001', name: 'Sunita Patil', mobile: '9123456781', email: 'sunita.p@email.com', age: 35, gender: 'Female', category: 'Women', registrationDate: '2024-06-21' },
    { id: 'P003', eventId: 'EVT002', name: 'Amit Singh', mobile: '9123456782', email: 'amit.s@email.com', age: 42, gender: 'Male', category: 'General', registrationDate: '2024-06-15' },
    { id: 'P004', eventId: 'EVT004', name: 'Priya Sharma', mobile: '9123456783', email: 'priya.s@email.com', age: 22, gender: 'Female', category: 'Youth', registrationDate: '2024-06-25' },
    { id: 'P005', eventId: 'EVT001', name: 'Suresh Gupta', mobile: '9123456784', email: 'suresh.g@email.com', age: 50, gender: 'Male', category: 'General', registrationDate: '2024-06-22' },
    { id: 'P006', eventId: 'EVT004', name: 'Meena Devi', mobile: '9123456785', email: 'meena.d@email.com', age: 31, gender: 'Female', category: 'SC/ST', registrationDate: '2024-06-26' },
];

export const MOCK_MINISTRIES: Ministry[] = [
    { id: 'MIN01', name: 'IT & Electronics' },
    { id: 'MIN02', name: 'Health & Family Welfare' },
    { id: 'MIN03', name: 'Education' },
    { id: 'MIN04', name: 'Water Resources' },
    { id: 'MIN05', name: 'Commerce & Industry' },
];

export const MOCK_AGENCIES: Agency[] = [
    { id: 'AGY01', name: 'National Informatics Centre (NIC)', ministryId: 'MIN01' },
    { id: 'AGY02', name: 'Digital India Corporation', ministryId: 'MIN01' },
    { id: 'AGY03', name: 'All India Institute Of Medical Sciences (AIIMS)', ministryId: 'MIN02' },
    { id: 'AGY04', name: 'National Health Authority', ministryId: 'MIN02' },
    { id: 'AGY05', name: 'University Grants Commission (UGC)', ministryId: 'MIN03' },
    { id: 'AGY06', name: 'National Mission for Clean Ganga', ministryId: 'MIN04' },
];

export const MOCK_MINISTRY_USERS: MinistryUser[] = [
    { id: 'USR01', name: 'Rajesh Kumar', email: 'rajesh.k@gov.in', ministry: 'IT & Electronics', role: 'Ministry User', status: 'Active' },
    { id: 'USR02', name: 'Deepa Iyer', email: 'deepa.i@gov.in', ministry: 'Health & Family Welfare', role: 'Ministry User', status: 'Active' },
    { id: 'USR03', name: 'Sanjay Mehta', email: 'sanjay.m@gov.in', ministry: 'Education', role: 'Ministry User', status: 'Inactive' },
];
