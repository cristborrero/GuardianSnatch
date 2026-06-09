"use client";

import { useState, useEffect } from "react";
import { History, Clock, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ReportPDFButton } from "@/components/reports/report-pdf-button";
import { createSupabaseClient } from "@/lib/supabase/client";
import type { ReportRow } from "@/types/supabase";

export default function MyReportsPage() {
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      const supabase = createSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      const { data } = await supabase
        .from("reports")
        .select("*")
        .eq("user_id", user.id)
        .order("reported_at", { ascending: false })
        .limit(50);

      setReports((data ?? []) as unknown as ReportRow[]);
      setLoading(false);
    };
    fetchReports();
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex items-center gap-3">
        <History className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-bold">My Reports</h1>
          <p className="text-sm text-muted-foreground">
            All incidents you&apos;ve reported
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : reports.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <History className="h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-sm text-muted-foreground">
              No reports yet
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <Card key={report.id} className="transition-colors hover:bg-muted/30">
              <CardContent className="flex items-start gap-4 p-4">
                <Badge
                  variant={
                    report.category === "phone_snatch"
                      ? "destructive"
                      : "secondary"
                  }
                  className="mt-0.5 shrink-0"
                >
                  {report.category.replace("_", " ")}
                </Badge>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm">{report.description}</p>
                  <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(report.reported_at).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] capitalize"
                    >
                      {report.status}
                    </Badge>
                    <ReportPDFButton report={report} variant="icon" />
                  </div>
                </div>
                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
