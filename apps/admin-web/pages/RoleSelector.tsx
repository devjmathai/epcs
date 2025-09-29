import React from 'react';
import { Link } from 'react-router-dom';
import { Card, Button } from '@epcs/ui-react';

const RoleSelector: React.FC<{ onSelectRole: (role: string) => void }> = ({ onSelectRole }) => {
    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <Card title="Select Your Role">
                    <div className="grid grid-cols-1 gap-4">
                        <Button onClick={() => onSelectRole('admin')}>Admin Portal</Button>
                        <Button onClick={() => onSelectRole('ministry')}>Ministry / Department</Button>
                        <Button onClick={() => onSelectRole('manager')}>Event Manager</Button>
                        <Button onClick={() => onSelectRole('participant')}>Participant</Button>
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default RoleSelector;
