import React from 'react';
import { Card, Button } from '@epcs/ui-react';

const LocationManagement: React.FC = () => {
  return (
    <Card title="Locations (State/District/Block)">
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-gray-600">Manage hierarchical locations for reporting drill-down.</p>
        <Button>Add Location</Button>
      </div>
      <p className="text-sm text-gray-500">Mocked list placeholder.</p>
    </Card>
  );
};

export default LocationManagement;

