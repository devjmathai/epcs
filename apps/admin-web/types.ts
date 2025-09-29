export enum EventStatus {
    Draft = 'Draft',
    Pending = 'Pending',
    Approved = 'Approved',
    Published = 'Published',
    Ongoing = 'Ongoing',
    Completed = 'Completed',
    Archived = 'Archived',
}

export interface Event {
    id: string;
    title: string;
    ministry: string;
    date: string;
    status: EventStatus;
    assignedManagers: string[];
    location: {
        city: string;
        state: string;
    };
    description: string;
    expectedParticipants: number;
    selfRegisteredParticipants: number;
    aiCount?: number;
    confidence?: number;
}

export interface EventManager {
    id: string;
    name: string;
    mobile: string;
    email: string;
    designation: string;
    assignedEvents: number;
    status: 'Active' | 'Inactive';
    type: string;
    location: string;
    event: string;
    ministry: string;
    agency: string;
}

export interface HeadcountResult {
    count: number;
    confidence: number;
    imagePreview: string;
}

export interface Participant {
    id: string;
    eventId: string;
    name: string;
    mobile: string;
    email: string;
    age: number;
    gender: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
    category: 'General' | 'SC/ST' | 'Youth' | 'Women';
    registrationDate: string;
}

export interface Ministry {
    id: string;
    name: string;
}

export interface Agency {
    id: string;
    name: string;
    ministryId: string;
}

export interface MinistryUser {
    id: string;
    name: string;
    email: string;
    ministry: string;
    role: 'Ministry User';
    status: 'Active' | 'Inactive';
}

