"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Smartphone,
  Bike,
  AlertTriangle,
  Eye,
  Loader2,
  CheckCircle2,
  ChevronDown,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { LondonMap } from "@/components/map/LondonMap";
import { createSupabaseClient } from "@/lib/supabase/client";
import { createReport } from "@/actions/report";
import { cn } from "@/lib/utils";
import type { ReportCategory } from "@/types/supabase";

const CATEGORIES: {
  value: ReportCategory;
  label: string;
  icon: typeof Smartphone;
  description: string;
  color: string;
}[] = [
  {
    value: "phone_snatch",
    label: "Phone Snatch",
    icon: Smartphone,
    description: "Phone/device stolen from hand or pocket",
    color: "border-red-500/30 bg-red-500/5",
  },
  {
    value: "bike_theft",
    label: "Bike Theft",
    icon: Bike,
    description: "Bicycle stolen (locked or unlocked)",
    color: "border-amber-500/30 bg-amber-500/5",
  },
  {
    value: "ebike_theft",
    label: "E-Bike Theft",
    icon: Bike,
    description: "Electric bike/scooter stolen",
    color: "border-orange-500/30 bg-orange-500/5",
  },
  {
    value: "attempted",
    label: "Attempted Theft",
    icon: AlertTriangle,
    description: "Someone tried but failed",
    color: "border-purple-500/30 bg-purple-500/5",
  },
  {
    value: "suspicious",
    label: "Suspicious Activity",
    icon: Eye,
    description: "Saw something that didn't feel right",
    color: "border-indigo-500/30 bg-indigo-500/5",
  },
];

type ReportStep = "category" | "map" | "details" | "success";

export default function ReportPage() {
  const router = useRouter();
  const [step, setStep] = useState<ReportStep>("category");
  const [category, setCategory] = useState<ReportCategory | null>(null);
  const [pinPosition, setPinPosition] = useState<[number, number] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handlePinChange = useCallback((lat: number, lng: number) => {
    setPinPosition([lat, lng]);
  }, []);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be less than 5MB");
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!category || !pinPosition) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const form = e.currentTarget;
      const formData = new FormData(form);

      // Upload image if provided (client-side)
      let imageUrls: string[] = [];
      if (imageFile) {
        const supabase = createSupabaseClient();
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `${crypto.randomUUID()}.${fileExt}`;
        const filePath = `reports/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("report-images")
          .upload(filePath, imageFile);

        if (!uploadError) {
          const { data: urlData } = supabase.storage
            .from("report-images")
            .getPublicUrl(filePath);
          imageUrls = [urlData.publicUrl];
        } else {
          console.error("Upload error:", uploadError);
        }
      }

      // Submit via server action (with rate limiting)
      const result = await createReport({
        category,
        description: formData.get("description") as string,
        latitude: pinPosition[0],
        longitude: pinPosition[1],
        occurred_at: formData.get("occurred_at") as string,
        device_type: formData.get("device_type") as string | null,
        police_report_id: formData.get("police_report_id") as string | null,
        image_urls: imageUrls,
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      setStep("success");
      setTimeout(() => router.push("/dashboard"), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit report");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success screen
  if (step === "success") {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <Card className="max-w-sm border-success-500/30">
          <CardContent className="flex flex-col items-center py-12 text-center">
            <CheckCircle2 className="h-16 w-16 text-success-500" />
            <h2 className="mt-4 text-xl font-semibold">Report Submitted!</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Thank you for helping keep London safe.
              <br />
              Your report is now visible on the live map.
            </p>
            <Button
              className="mt-6"
              variant="outline"
              onClick={() => router.push("/dashboard")}
            >
              Back to Map
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Left: Form */}
      <div className="w-full overflow-y-auto border-r border-border/40 lg:w-[420px]">
        <div className="p-4 sm:p-6">
          {/* Step indicator */}
          <div className="mb-6 flex items-center gap-2">
            {(["category", "map", "details"] as const).map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
                    step === s
                      ? "bg-primary text-primary-foreground"
                      : ["category", "map", "details"].indexOf(step) >= i
                        ? "bg-primary/20 text-primary"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {i + 1}
                </div>
                <span
                  className={cn(
                    "hidden text-xs font-medium sm:inline",
                    step === s
                      ? "text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {s === "category"
                    ? "Type"
                    : s === "map"
                      ? "Location"
                      : "Details"}
                </span>
                {i < 2 && (
                  <ChevronDown className="-rotate-90 h-3 w-3 text-muted-foreground/50" />
                )}
              </div>
            ))}
          </div>

          {/* Step 1: Category */}
          {step === "category" && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">What happened?</h2>
                <p className="text-sm text-muted-foreground">
                  Select the type of incident to report
                </p>
              </div>

              <div className="space-y-2">
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = category === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => {
                        setCategory(cat.value);
                        setStep("map");
                      }}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-all",
                        isSelected
                          ? `${cat.color} border-primary`
                          : "border-border hover:border-muted-foreground/30",
                      )}
                    >
                      <Icon
                        className={cn(
                          "mt-0.5 h-5 w-5 shrink-0",
                          isSelected ? "text-primary" : "text-muted-foreground",
                        )}
                      />
                      <div>
                        <div className="text-sm font-medium">{cat.label}</div>
                        <div className="text-xs text-muted-foreground">
                          {cat.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 2: Map Pin */}
          {step === "map" && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">Pin the location</h2>
                <p className="text-sm text-muted-foreground">
                  Click on the map or drag the pin to set the exact location
                </p>
              </div>

              <div className="flex flex-col gap-3">
                {pinPosition ? (
                  <div className="rounded-lg border border-success-500/30 bg-success-50/50 p-3 text-sm dark:bg-success-500/10">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-success-500" />
                      <span className="font-medium text-success-600 dark:text-success-500">
                        Location set
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {pinPosition[0].toFixed(4)}, {pinPosition[1].toFixed(4)}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
                    <p className="text-muted-foreground">
                      Click anywhere on the map to place the pin
                    </p>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    onClick={() => setStep("category")}
                  >
                    Back
                  </Button>
                  <Button
                    className="flex-1"
                    disabled={!pinPosition}
                    onClick={() => setStep("details")}
                  >
                    Continue
                    <ChevronDown className="ml-2 h-4 w-4 -rotate-90" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Details Form */}
          {step === "details" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">Details</h2>
                <p className="text-sm text-muted-foreground">
                  Help others understand what happened
                </p>
              </div>

              {/* Location summary */}
              {pinPosition && (
                <div className="flex items-center gap-2 rounded-lg border border-success-500/30 bg-success-50/50 p-2 text-xs dark:bg-success-500/10">
                  <MapPin className="h-3 w-3 text-success-500" />
                  <span className="text-success-600 dark:text-success-500">
                    Location locked
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("map");
                    }}
                    className="ml-auto text-primary hover:underline"
                  >
                    Change
                  </button>
                </div>
              )}

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">What happened?</Label>
                <textarea
                  id="description"
                  name="description"
                  required
                  minLength={10}
                  rows={4}
                  placeholder="Describe what happened... (e.g., 'Phone snatched outside Oxford Circus station, suspect ran towards...')"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <p className="text-xs text-muted-foreground">
                  Minimum 10 characters. Be as detailed as possible.
                </p>
              </div>

              {/* When */}
              <div className="space-y-2">
                <Label htmlFor="occurred_at">When did this happen?</Label>
                <Input
                  id="occurred_at"
                  name="occurred_at"
                  type="datetime-local"
                  defaultValue={new Date().toISOString().slice(0, 16)}
                />
              </div>

              {/* Device / Vehicle details */}
              <div className="space-y-2">
                <Label htmlFor="device_type">
                  {category === "bike_theft" || category === "ebike_theft"
                    ? "Bike details (brand, model, colour)"
                    : "Device (optional)"}
                </Label>
                <Input
                  id="device_type"
                  name="device_type"
                  placeholder={
                    category === "bike_theft" || category === "ebike_theft"
                      ? "e.g., Specialized Turbo Vado, black"
                      : "e.g., iPhone 15 Pro, Samsung Galaxy S24"
                  }
                />
              </div>

              {/* Photo upload */}
              <div className="space-y-2">
                <Label>Photo (optional)</Label>
                <div className="flex items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border px-4 py-3 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground">
                    <Upload className="h-4 w-4" />
                    Upload image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageSelect}
                    />
                  </label>
                  {imagePreview && (
                    <div className="relative h-16 w-16 overflow-hidden rounded-lg">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setImageFile(null);
                          setImagePreview(null);
                        }}
                        className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] text-destructive-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Max 5MB. Helps verify the incident.
                </p>
              </div>

              {/* Police report */}
              <div className="space-y-2">
                <Label htmlFor="police_report_id">
                  Police report # (optional)
                </Label>
                <Input
                  id="police_report_id"
                  name="police_report_id"
                  placeholder="e.g., CAD 12345 or crime reference"
                />
              </div>

              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}

              <Separator />

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStep("map")}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      Submit Report
                      <ChevronDown className="ml-2 h-4 w-4 -rotate-90" />
                    </>
                  )}
                </Button>
              </div>

              <p className="text-center text-xs text-muted-foreground">
                Your report will be anonymized on the public map (±100m accuracy)
              </p>
            </form>
          )}
        </div>
      </div>

      {/* Right: Map */}
      <div className="hidden flex-1 lg:block">
        <LondonMap
          reports={[]}
          hotspots={[]}
          watchZones={[]}
          reportingMode
          pinPosition={pinPosition}
          onPinPositionChange={handlePinChange}
          height="100%"
        />
      </div>
    </div>
  );
}
