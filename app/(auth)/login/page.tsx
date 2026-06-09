"use client";

import Link from "next/link";
import { useState, useActionState, startTransition } from "react";
import { useRouter } from "next/navigation";
import { Shield, Mail, Loader2, Chrome } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { signInWithEmail, signInWithMagicLink } from "@/lib/supabase/auth";
import { createSupabaseClient } from "@/lib/supabase/client";

type AuthState = {
  success: boolean;
  error?: string;
  message?: string;
};

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [passwordState, passwordAction, isPasswordPending] = useActionState<AuthState, FormData>(
    async (_prev, formData) => {
      const result = await signInWithEmail(formData);
      if (result.success) {
        router.push("/dashboard");
      }
      return result as AuthState;
    },
    { success: false },
  );

  const [magicState, magicAction, isMagicPending] = useActionState<AuthState, FormData>(
    async (_prev, formData) => {
      const result = await signInWithMagicLink(formData);
      return result as AuthState;
    },
    { success: false },
  );

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    try {
      // Use browser client for OAuth redirect (server actions can't do window redirects)
      const supabase = createSupabaseClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (error) throw error;
    } catch (error) {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <Shield className="mb-2 h-10 w-10 text-primary" />
          <CardTitle className="text-xl">Welcome back</CardTitle>
          <p className="text-sm text-muted-foreground">
            Sign in to your GuardianSnatch account
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Google OAuth */}
          <Button
            variant="outline"
            className="w-full"
            disabled={isGoogleLoading}
            onClick={handleGoogleLogin}
          >
            {isGoogleLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Chrome className="mr-2 h-4 w-4" />
            )}
            Continue with Google
          </Button>

          <Separator className="my-2" />

          {/* Toggle mode */}
          <div className="flex gap-1 rounded-lg bg-muted p-1 text-sm">
            <button
              type="button"
              className={`flex-1 rounded-md px-3 py-1.5 transition-colors ${
                mode === "password"
                  ? "bg-background font-medium shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setMode("password")}
            >
              Password
            </button>
            <button
              type="button"
              className={`flex-1 rounded-md px-3 py-1.5 transition-colors ${
                mode === "magic"
                  ? "bg-background font-medium shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setMode("magic")}
            >
              Magic Link
            </button>
          </div>

          {/* Email/Password form */}
          {mode === "password" && (
            <form action={passwordAction} className="space-y-4">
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
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-primary hover:underline"
                  >
                    Forgot?
                  </Link>
                </div>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                />
              </div>

              {passwordState.error && (
                <p className="text-sm text-destructive">
                  {passwordState.error}
                </p>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={isPasswordPending}
              >
                {isPasswordPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Sign In
              </Button>
            </form>
          )}

          {/* Magic Link form */}
          {mode === "magic" && (
            <form action={magicAction} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="magic-email">Email</Label>
                <Input
                  id="magic-email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                />
              </div>

              {magicState.message && (
                <p className="text-sm text-success-600 dark:text-success-500">
                  <Mail className="mr-1 inline h-4 w-4" />
                  {magicState.message}
                </p>
              )}
              {magicState.error && (
                <p className="text-sm text-destructive">
                  {magicState.error}
                </p>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={isMagicPending}
              >
                {isMagicPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="mr-2 h-4 w-4" />
                )}
                Send Magic Link
              </Button>
            </form>
          )}

          <Separator />

          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="text-primary hover:underline">
              Sign up
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
