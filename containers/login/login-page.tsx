"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { signIn, getSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { BookOpen, Mic, Users, Loader2, AlertCircle } from "lucide-react"
import Link from "next/link"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const router = useRouter()

  // Check if user is already authenticated
  useEffect(() => {
    const checkAuth = async () => {
      const session = await getSession()
      console.log(session, "session")
      if (session) {
        router.push("/dashboard")
      }
    }
    // Add a small delay to ensure NextAuth has initialized
    const timer = setTimeout(checkAuth, 100)
    return () => clearTimeout(timer)
  }, [router])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })
      console.log(result, "result")
      if (result?.error) {
        setError('Invalid credentials. Please try again.')
      } else if (result?.ok) {
        router.push("/dashboard")
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-center">
        {/* Left side - Illustration and welcome */}
        <div className="hidden lg:flex flex-col items-center justify-center space-y-8 p-8">
          <div className="text-center space-y-6">
            <div className="flex items-center justify-center space-x-4 mb-8">
              <div className="p-4 bg-soft-blue rounded-full">
                <BookOpen className="h-8 w-8 text-calm-blue" />
              </div>
              <div className="p-4 bg-pastel-green rounded-full">
                <Mic className="h-8 w-8 text-sage-green" />
              </div>
              <div className="p-4 bg-warm-beige rounded-full">
                <Users className="h-8 w-8 text-amber-600" />
              </div>
            </div>
            <h1 className="text-4xl font-bold text-slate-800 leading-tight">
              PhD English Speaking
              <br />
              <span className="text-calm-blue">Exam Preparation</span>
            </h1>
            <p className="text-lg text-slate-600 max-w-md">
              Practice your English oral skills in a calm, focused environment designed for academic success.
            </p>
          </div>
        </div>

        {/* Right side - Login form */}
        <div className="flex items-center justify-center">
          <Card className="w-full max-w-md soft-shadow border-0 bg-white/80 backdrop-blur-sm">
            <CardHeader className="text-center space-y-2 pb-8">
              <CardTitle className="text-2xl font-semibold text-slate-800">Welcome Back</CardTitle>
              <CardDescription className="text-slate-600">Sign in to continue your speaking practice</CardDescription>
            </CardHeader>
            <CardContent>
              {error && (
                <Alert className="mb-6 border-red-200 bg-red-50">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <AlertDescription className="text-red-700">
                    {error}
                  </AlertDescription>
                </Alert>
              )}
              
              <form onSubmit={handleLogin} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium text-slate-700">
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your.email@university.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-12 bg-none rounded-xl border-slate-200 focus:border-calm-blue focus:ring-calm-blue/20 gentle-transition"
                    required
                    disabled={isSubmitting}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium text-slate-700">
                    Password
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 rounded-xl border-slate-200 focus:border-calm-blue focus:ring-calm-blue/20 gentle-transition"
                    required
                    disabled={isSubmitting}
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full h-12 rounded-xl bg-calm-blue hover:bg-calm-blue/90 text-white font-medium gentle-transition disabled:opacity-50"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing In...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </Button>
              </form>

              <div className="mt-8 text-center">
                <p className="text-sm text-slate-600">
                  {"Don't have an account? "}
                  <Link
                    href="/register"
                    className="text-calm-blue hover:text-calm-blue/80 font-medium gentle-transition"
                  >
                    Create Account
                  </Link>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}