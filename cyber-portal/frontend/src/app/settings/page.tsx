import { DashboardLayout, PageHeader } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui';

export default function SettingsPage() {
  return (
    <DashboardLayout>
      <PageHeader 
        title="Settings" 
        description="Manage your account and system preferences"
      />
      <Card>
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Settings</h3>
          <p className="text-gray-500">User profile and system configuration options coming soon</p>
        </div>
      </Card>
    </DashboardLayout>
  );
}