import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function AccessDenied({
  pageName = 'this page',
  fallbackPath = null,
  fallbackLabel = 'Open an available page',
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-xl border-red-100 shadow-sm">
        <CardHeader className="space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <CardTitle>No Access To {pageName}</CardTitle>
            <p className="mt-2 text-sm text-gray-600">
              The active role does not currently have permission to open this area.
              You can switch roles from the header or update a custom role in Manage Roles.
            </p>
          </div>
        </CardHeader>
        {fallbackPath && (
          <CardContent>
            <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
              <Link to={fallbackPath}>{fallbackLabel}</Link>
            </Button>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
