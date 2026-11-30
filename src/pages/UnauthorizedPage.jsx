import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Lock } from 'lucide-react';
import { Card, CardContent, Button, Badge } from '../components/ui';
import { useAuthStore } from '../store/useAuthStore';
import { ROLE_LABELS } from '../constants/roles';

export const UnauthorizedPage = () => {
  const { user, userRole } = useAuthStore();
  const location = useLocation();

  const roleName = userRole ? ROLE_LABELS[userRole] : 'Unknown Role';

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <Card className="max-w-md w-full border border-[#FECACA] bg-white shadow-card">
        <CardContent className="p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center mx-auto shadow-xs">
            <ShieldAlert className="w-6 h-6" />
          </div>

          <div className="space-y-1">
            <Badge variant="danger" icon={Lock}>
              Access Restricted
            </Badge>
            <h1 className="text-xl font-bold text-[#132A1E]">
              Role Authorization Required
            </h1>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Your account role (<span className="font-semibold text-[#132A1E]">{roleName}</span>) does
              not have permission to access the requested module:
            </p>
            <p className="text-xs font-mono bg-slate-100 p-2 rounded-lg text-slate-700 mt-2">
              {location.pathname}
            </p>
          </div>

          <p className="text-[11px] text-[#64748B]">
            If you require access to this department, contact your District Nutrition Administrator.
          </p>

          <div className="pt-2">
            <Link to="/overview">
              <Button variant="primary" size="md" icon={ArrowLeft} fullWidth>
                Return to My Role Dashboard
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UnauthorizedPage;
