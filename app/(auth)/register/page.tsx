"use client";

import Link from "next/link";
import { useState, useActionState } from "react";
import { Shield, Loader2, Mail, Chrome } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { signUpWithEmail } from "@/lib/supabase/auth";
import { createSupabaseClient } from "@/lib/supabase/client";

type AuthState = {
  success: boolean;
  error?: string;
  message?: string;
};

export default function RegisterPage() {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [state, action, isPending] = useActionState<AuthState, FormData>(
    async (_prev, formData) => {
      return await signUpWithEmail(formData);
    },
    { success: false },
  );

  const handleGoogleSignUp = async () => {
    setIsGoogleLoading(true);
    try {
      const supabase = createSupabaseClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (error) throw error;
    } catch {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <Shield className="mb-2 h-10 w-10 text-primary" />
          <CardTitle className="text-xl">Join the waitlist</CardTitle>
          <p className="text-sm text-muted-foreground">
            Be the first to know when GuardianSnatch launches in your area
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Google OAuth */}
          <Button
            variant="outline"
            className="w-full"
            disabled={isGoogleLoading}
            onClick={handleGoogleSignUp}
          >
            {isGoogleLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Chrome className="mr-2 h-4 w-4" />
            )}
            Continue with Google
          </Button>

          <Separator className="my-2" />

          {/* Email/Password form */}
          <form action={action} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="full_name">Full Name</Label>
              <Input
                id="full_name"
                name="full_name"
                placeholder="Your name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="At least 6 characters"
                required
                minLength={6}
              />
              <p className="text-xs text-muted-foreground">
                Must be at least 6 characters
              </p>
            </div>

            {state.message && (
              <p className="rounded-lg bg-success-50 p-3 text-sm text-success-600 dark:bg-success-500/10 dark:text-success-500">
                <Mail className="mr-1 inline h-4 w-4" />
                {state.message}
              </p>
            )}
            {state.error && (
              <p className="text-sm text-destructive">{state.error}</p>
            )}

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Create Account
            </Button>
          </form>

          <Separator />

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
