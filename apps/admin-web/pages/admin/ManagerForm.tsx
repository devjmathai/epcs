import React from 'react';
import { Card, Input, Select, Button } from '@epcs/ui-react';

const ManagerForm: React.FC = () => {
  return (
    <Card title="Create / Edit Manager">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="Full Name" id="name" />
        <Input label="Email" id="email" type="email" />
        <Input label="Mobile" id="mobile" />
        <Select label="Status" id="status">
          <option>Active</option>
          <option>Inactive</option>
        </Select>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary">Cancel</Button>
        <Button>Save</Button>
      </div>
    </Card>
  );
};

export default ManagerForm;

