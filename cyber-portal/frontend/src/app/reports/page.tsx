import { DashboardLayout, PageHeader } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui';

export default function ReportsPage() {
  return (
    <DashboardLayout>
      <PageHeader 
        title="Reports" 
        description="Generate and view incident reports"
      />
      <Card>
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Reports Feature</h3>
          <p className="text-gray-500">Coming soon - Advanced reporting and analytics</p>
        </div>
      </Card>
    </DashboardLayout>
  );
}