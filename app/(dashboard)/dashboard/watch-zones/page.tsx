"use client";

import { Shield, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function WatchZonesPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Watch Zones</h1>
            <p className="text-sm text-muted-foreground">
              Areas you want to monitor for theft alerts
            </p>
          </div>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Zone
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <Shield className="h-12 w-12 text-muted-foreground/50" />
          <p className="mt-4 font-medium">No watch zones yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add your home, work, or bike parking spot to get alerts.
          </p>
          <Button variant="outline" className="mt-4">
            <Plus className="mr-2 h-4 w-4" />
            Add your first zone
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
