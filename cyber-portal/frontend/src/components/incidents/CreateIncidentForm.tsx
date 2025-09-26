'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { TextArea } from '@/components/ui/TextArea';
import { Select } from '@/components/ui/Select';
import { Alert } from '@/components/ui';
import { CreateIncidentData } from '@/types';

const incidentSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(200, 'Title must be less than 200 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters').max(2000, 'Description must be less than 2000 characters'),
  severity: z.enum(['Low', 'Medium', 'High', 'Critical']),
  category: z.enum(['Malware', 'Phishing', 'Data Breach', 'DDoS', 'Unauthorized Access', 'System Vulnerability', 'Other']),
  affectedSystems: z.string().optional(),
  impactAssessment: z.string().max(500, 'Impact assessment must be less than 500 characters').optional(),
});

type IncidentFormData = z.infer<typeof incidentSchema>;

const severityOptions = [
  { value: 'Low', label: 'Low' },
  { value: 'Medium', label: 'Medium' },
  { value: 'High', label: 'High' },
  { value: 'Critical', label: 'Critical' },
];

const categoryOptions = [
  { value: 'Malware', label: 'Malware' },
  { value: 'Phishing', label: 'Phishing' },
  { value: 'Data Breach', label: 'Data Breach' },
  { value: 'DDoS', label: 'DDoS Attack' },
  { value: 'Unauthorized Access', label: 'Unauthorized Access' },
  { value: 'System Vulnerability', label: 'System Vulnerability' },
  { value: 'Other', label: 'Other' },
];

interface CreateIncidentFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const CreateIncidentForm: React.FC<CreateIncidentFormProps> = ({ onSuccess, onCancel }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<IncidentFormData>({
    resolver: zodResolver(incidentSchema),
  });

  const onSubmit = async (data: IncidentFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const formData: CreateIncidentData = {
        ...data,
        affectedSystems: data.affectedSystems ? data.affectedSystems.split(',').map(s => s.trim()) : [],
        evidence: selectedFiles ? Array.from(selectedFiles) : undefined,
      };

      await apiClient.createIncident(formData);
      
      if (onSuccess) {
        onSuccess();
      } else {
        router.push('/incidents');
      }
      
      reset();
      setSelectedFiles(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create incident. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedFiles(e.target.files);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {error && (
        <Alert type="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <Input
            label="Incident Title"
            placeholder="Brief description of the incident"
            error={errors.title?.message}
            {...register('title')}
          />
        </div>

        <Select
          label="Severity Level"
          options={severityOptions}
          placeholder="Select severity"
          error={errors.severity?.message}
          {...register('severity')}
        />

        <Select
          label="Category"
          options={categoryOptions}
          placeholder="Select category"
          error={errors.category?.message}
          {...register('category')}
        />

        <div className="md:col-span-2">
          <TextArea
            label="Detailed Description"
            placeholder="Provide detailed information about the incident..."
            rows={6}
            error={errors.description?.message}
            {...register('description')}
          />
        </div>

        <Input
          label="Affected Systems (Optional)"
          placeholder="system1, system2, system3"
          helperText="Comma-separated list of affected systems"
          error={errors.affectedSystems?.message}
          {...register('affectedSystems')}
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Evidence Files (Optional)
          </label>
          <input
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.gif,.pdf,.txt,.doc,.docx,.zip"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          <p className="text-xs text-gray-500 mt-1">
            Max 5 files, 10MB each. Supported: images, PDFs, documents, zip files
          </p>
        </div>

        <div className="md:col-span-2">
          <TextArea
            label="Impact Assessment (Optional)"
            placeholder="Describe the potential or actual impact..."
            rows={3}
            error={errors.impactAssessment?.message}
            {...register('impactAssessment')}
          />
        </div>
      </div>

      <div className="flex justify-end space-x-3 pt-6 border-t">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          loading={isLoading}
          disabled={isLoading}
        >
          Create Incident
        </Button>
      </div>
    </form>
  );
};