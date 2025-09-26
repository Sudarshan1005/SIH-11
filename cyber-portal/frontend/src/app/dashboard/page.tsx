import { DashboardLayout, PageHeader } from '@/components/layout/DashboardLayout';
import { DashboardOverview } from '@/components/dashboard/DashboardOverview';

export default function DashboardPage() {
  return (
    <DashboardLayout>
      <PageHeader 
        title="Dashboard" 
        description="Overview of cyber incidents and system status"
      />
      <DashboardOverview />
    </DashboardLayout>
  );
}