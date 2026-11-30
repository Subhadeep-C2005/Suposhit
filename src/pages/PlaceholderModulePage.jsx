import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Clock,
  Layers,
  ArrowLeft,
  Lock,
  UserCheck,
  Building,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, Badge, Button } from '../components/ui';
import { useAuthStore } from '../store/useAuthStore';
import { ROLE_LABELS, ROLES } from '../constants/roles';

export const PlaceholderModulePage = ({ title, moduleCode, allowedRoles = [] }) => {
  const { user, userRole } = useAuthStore();
  const location = useLocation();

  const roleName = userRole ? ROLE_LABELS[userRole] : 'Authorized User';

  return (
    <div className="space-y-6 max-w-4xl mx-auto py-2">
      {/* Top Breadcrumb & Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#E8EEE6]">
        <div className="flex items-center gap-2">
          <Link
            to="/overview"
            className="text-xs font-semibold text-[#167D52] hover:text-[#126642] flex items-center gap-1 p-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Overview</span>
          </Link>
          <span className="text-slate-300">/</span>
          <span className="text-xs font-medium text-[#64748B]">{title}</span>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="primary" icon={ShieldCheck} dot>
            Role Permitted: {roleName}
          </Badge>
        </div>
      </div>

      {/* Main Module Card */}
      <Card className="border border-[#E8EEE6] bg-white shadow-card">
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#167D52] bg-[#EAF6F0] px-2.5 py-1 rounded-md font-semibold border border-[#9DD2BC]/40">
              Module: {moduleCode || location.pathname.replace('/', '').toUpperCase()}
            </span>
            <Badge variant="neutral" icon={Clock}>
              Scheduled: Phase 4+
            </Badge>
          </div>
          <CardTitle as="h1" className="text-xl sm:text-2xl font-bold text-[#132A1E]">
            {title}
          </CardTitle>
          <CardDescription>
            This module has been registered in the role-based navigation system and protected with access guards.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Active Session Verification Box */}
          <div className="p-4 rounded-xl bg-[#F9FAF7] border border-[#E8EEE6] space-y-3">
            <h4 className="text-xs font-semibold text-[#132A1E] flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#167D52]" />
              Active Authenticated Session
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-[#64748B] block text-[11px]">Logged in as:</span>
                <span className="font-semibold text-[#132A1E]">{user?.name || 'Authorized Staff'}</span>
              </div>
              <div>
                <span className="text-[#64748B] block text-[11px]">Designation:</span>
                <span className="font-semibold text-[#132A1E]">{user?.designation || roleName}</span>
              </div>
              <div>
                <span className="text-[#64748B] block text-[11px]">Assigned Facility / Center:</span>
                <span className="font-semibold text-[#132A1E]">{user?.facility || 'Default Unit'}</span>
              </div>
            </div>
          </div>

          {/* Architecture Readiness Box */}
          <div className="p-4 rounded-xl bg-white border border-[#E8EEE6] text-xs space-y-2">
            <h4 className="font-semibold text-[#132A1E] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#167D52]" />
              Phase 3B Verification Points
            </h4>
            <ul className="space-y-1.5 text-[#64748B] list-disc list-inside">
              <li>
                <strong className="text-[#334A3E]">Role-specific route isolation:</strong> Only accounts with role{' '}
                <span className="text-[#167D52] font-semibold">{roleName}</span> are authorized to view this path.
              </li>
              <li>
                <strong className="text-[#334A3E]">Navigation integration:</strong> Link is surfaced automatically in the Sidebar and Mobile Bottom Bar.
              </li>
              <li>
                <strong className="text-[#334A3E]">Protected Guard:</strong> Session restoration and authentication token validated.
              </li>
            </ul>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-[11px] text-[#64748B]">
            Route: <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">{location.pathname}</code>
          </span>
          <Link to="/overview">
            <Button variant="secondary" size="sm">
              Return to Role Overview
            </Button>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
};

export default PlaceholderModulePage;
