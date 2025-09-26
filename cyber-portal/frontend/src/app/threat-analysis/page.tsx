'use client';

import React, { useState } from 'react';
import { DashboardLayout, PageHeader } from '@/components/layout/DashboardLayout';
import { Card, Alert } from '@/components/ui';
import { Button } from '@/components/ui/Button';
import { TextArea } from '@/components/ui/TextArea';
import { apiClient } from '@/lib/api';
import { AIAnalysis } from '@/types';
import { getRiskLevelColor } from '@/utils';

export default function ThreatAnalysisPage() {
  const [text, setText] = useState('');
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!text.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.analyzeText(text);
      setAnalysis(response.analysis);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <PageHeader 
        title="Threat Analysis" 
        description="AI-powered analysis of potential cyber threats"
      />
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Text Analysis">
          <div className="space-y-4">
            <TextArea
              label="Enter text to analyze"
              placeholder="Paste incident description, log entries, or any suspicious text..."
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <Button
              onClick={handleAnalyze}
              loading={loading}
              disabled={!text.trim() || loading}
              className="w-full"
            >
              Analyze Threat Level
            </Button>
          </div>
        </Card>

        <Card title="Analysis Results">
          {error && (
            <Alert type="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}
          
          {analysis ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Risk Level
                </label>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                  analysis.riskLevel === 'High' ? 'bg-red-100 text-red-800' :
                  analysis.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {analysis.riskLevel}
                </span>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Confidence Score
                </label>
                <div className="flex items-center space-x-2">
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ width: `${analysis.confidence * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-900">
                    {Math.round(analysis.confidence * 100)}%
                  </span>
                </div>
              </div>

              {analysis.keywords.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Key Threat Indicators
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {analysis.keywords.map((keyword, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Recommendations
                </label>
                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md">
                  {analysis.recommendation}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">Enter text above and click analyze to see results</p>
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}