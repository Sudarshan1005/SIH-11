'use client';

import React, { useState } from 'react';
import { DashboardLayout, PageHeader } from '@/components/layout/DashboardLayout';
import { CreateIncidentForm } from '@/components/incidents/CreateIncidentForm';
import { Button } from '@/components/ui/Button';
import { Modal, Card } from '@/components/ui';
import { PlusIcon } from '@heroicons/react/24/outline';

export default function IncidentsPage() {
  const [showCreateForm, setShowCreateForm] = useState(false);

  const handleCreateSuccess = () => {
    setShowCreateForm(false);
    // TODO: Refresh incidents list
  };

  return (
    <DashboardLayout>
      <PageHeader 
        title="Incidents" 
        description="Manage and track cyber security incidents"
        actions={
          <Button
            onClick={() => setShowCreateForm(true)}
            className="flex items-center"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Report Incident
          </Button>
        }
      />

      {/* Incident List will go here */}
      <Card>
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No incidents reported yet</h3>
          <p className="text-gray-500 mb-4">Get started by reporting your first incident</p>
          <Button
            onClick={() => setShowCreateForm(true)}
            className="flex items-center mx-auto"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Report Incident
          </Button>
        </div>
      </Card>

      {/* Create Incident Modal */}
      <Modal
        isOpen={showCreateForm}
        onClose={() => setShowCreateForm(false)}
        title="Report New Incident"
        size="lg"
      >
        <CreateIncidentForm
          onSuccess={handleCreateSuccess}
          onCancel={() => setShowCreateForm(false)}
        />
      </Modal>
    </DashboardLayout>
  );
}