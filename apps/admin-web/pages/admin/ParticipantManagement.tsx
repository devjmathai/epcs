import React from 'react';
import { Card, Select, Button } from '@epcs/ui-react';
import { Participant } from '@epcs/types';

const ParticipantManagement: React.FC = () => {
  return (
    <Card title="Self-Registered Participants">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Select>
          <option>Filter by Event</option>
        </Select>
        <Select>
          <option>Filter by Category</option>
        </Select>
        <Button variant="secondary">Export</Button>
      </div>
      <p className="text-sm text-gray-500">Mocked list placeholder.</p>
    </Card>
  );
};

export default ParticipantManagement;

