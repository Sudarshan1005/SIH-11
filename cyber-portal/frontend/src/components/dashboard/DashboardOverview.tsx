'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { DashboardStats } from '@/types';
import { Card, Badge, LoadingSpinner, Alert } from '@/components/ui';
import { formatRelativeTime } from '@/utils';
import Link from 'next/link';

export const DashboardOverview: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await apiClient.getDashboardStats();
        setStats(data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert type="error" title="Error loading dashboard">
        {error}
      </Alert>
    );
  }

  if (!stats) {
    return null;
  }

  const StatCard: React.FC<{
    title: string;
    value: number;
    description: string;
    color: string;
  }> = ({ title, value, description, color }) => (
    <Card className="p-6">
      <div className="flex items-center">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className={`text-2xl font-bold ${color}`}>{value}</p>
          <p className="text-xs text-gray-500">{description}</p>
        </div>
      </div>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Incidents"
          value={stats.summary.total}
          description="All time"
          color="text-blue-600"
        />
        <StatCard
          title="Open Incidents"
          value={stats.summary.open}
          description="Requires attention"
          color="text-orange-600"
        />
        <StatCard
          title="High Priority"
          value={stats.summary.highSeverity}
          description="Critical & High severity"
          color="text-red-600"
        />
        <StatCard
          title="Resolved"
          value={stats.summary.resolved}
          description="Successfully closed"
          color="text-green-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Incidents */}
        <Card title="Recent Incidents" className="h-fit">
          {stats.recentIncidents.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No incidents reported yet</p>
          ) : (
            <div className="space-y-4">
              {stats.recentIncidents.map((incident) => (
                <div key={incident._id} className="border-b border-gray-100 pb-4 last:border-b-0">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/incidents/${incident._id}`}
                        className="text-sm font-medium text-gray-900 hover:text-blue-600 truncate block"
                      >
                        {incident.title}
                      </Link>
                      <p className="text-xs text-gray-500 mt-1">
                        Reported by {incident.reportedBy.firstName} {incident.reportedBy.lastName}
                      </p>
                      <p className="text-xs text-gray-400">
                        {formatRelativeTime(incident.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end space-y-1 ml-4">
                      <Badge
                        variant={incident.severity === 'Critical' || incident.severity === 'High' ? 'danger' : 
                                incident.severity === 'Medium' ? 'warning' : 'success'}
                        size="sm"
                      >
                        {incident.severity}
                      </Badge>
                      <Badge
                        variant={incident.status === 'Open' ? 'info' : 
                                incident.status === 'In Progress' ? 'warning' : 'success'}
                        size="sm"
                      >
                        {incident.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
              <div className="pt-4">
                <Link
                  href="/incidents"
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  View all incidents →
                </Link>
              </div>
            </div>
          )}
        </Card>

        {/* Quick Stats Charts */}
        <div className="space-y-6">
          {/* Status Distribution */}
          <Card title="Status Distribution">
            <div className="space-y-3">
              {stats.charts.status.map((item) => (
                <div key={item._id} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{item._id}</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${(item.count / stats.summary.total) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-900 w-8">
                      {item.count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Severity Distribution */}
          <Card title="Severity Distribution">
            <div className="space-y-3">
              {stats.charts.severity.map((item) => {
                const colorMap: { [key: string]: string } = {
                  Critical: 'bg-red-600',
                  High: 'bg-orange-600',
                  Medium: 'bg-yellow-600',
                  Low: 'bg-green-600',
                };
                return (
                  <div key={item._id} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">{item._id}</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-24 bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${colorMap[item._id] || 'bg-gray-600'}`}
                          style={{
                            width: `${(item.count / stats.summary.total) * 100}%`,
                          }}
                        />
                      </div>
                      <span className="text-sm font-medium text-gray-900 w-8">
                        {item.count}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};