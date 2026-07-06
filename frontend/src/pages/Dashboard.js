import { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, GraduationCap, BookOpen, TrendingUp } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function Dashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState({
    total_students: 0,
    total_teachers: 0,
    total_classes: 0,
    attendance_rate: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/dashboard/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStats(response.data);
    } catch (error) {
      toast.error("Failed to fetch dashboard stats");
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: "Total Students",
      value: stats.total_students,
      icon: Users,
      color: "text-blue-500",
    },
    {
      title: "Total Teachers",
      value: stats.total_teachers,
      icon: GraduationCap,
      color: "text-green-500",
    },
    {
      title: "Total Classes",
      value: stats.total_classes,
      icon: BookOpen,
      color: "text-purple-500",
    },
    {
      title: "Attendance Rate",
      value: `${stats.attendance_rate}%`,
      icon: TrendingUp,
      color: "text-orange-500",
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-slate-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="dashboard">
      <div>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 font-heading">
          Dashboard
        </h1>
        <p className="text-slate-600 mt-2">Overview of your school management system</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <Card
              key={index}
              data-testid={`stat-card-${card.title.toLowerCase().replace(/\s+/g, '-')}`}
              className="border-slate-200 shadow-sm hover:shadow-md transition-shadow"
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-500">
                  {card.title}
                </CardTitle>
                <Icon className={`h-5 w-5 ${card.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-heading text-slate-900">{card.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-slate-900">
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <a
              href="/students"
              className="block p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <p className="font-medium text-slate-900">Manage Students</p>
              <p className="text-sm text-slate-500">Add, edit, or remove students</p>
            </a>
            <a
              href="/attendance"
              className="block p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <p className="font-medium text-slate-900">Mark Attendance</p>
              <p className="text-sm text-slate-500">Record daily attendance</p>
            </a>
            <a
              href="/grades"
              className="block p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <p className="font-medium text-slate-900">Manage Grades</p>
              <p className="text-sm text-slate-500">Enter and update student grades</p>
            </a>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-slate-900">
              System Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Student-Teacher Ratio</span>
                <span className="font-semibold text-slate-900">
                  {stats.total_teachers > 0
                    ? (stats.total_students / stats.total_teachers).toFixed(1)
                    : 0}
                  :1
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Average Class Size</span>
                <span className="font-semibold text-slate-900">
                  {stats.total_classes > 0
                    ? Math.round(stats.total_students / stats.total_classes)
                    : 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">System Status</span>
                <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                  Active
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}