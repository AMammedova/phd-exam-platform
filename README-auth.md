# NextAuth Authentication System Documentation

## Overview

This application uses **NextAuth.js** for authentication with the following features:

- **JWT Token Authentication** with automatic session management
- **Protected Routes** with automatic redirects
- **Secure Session Handling** using httpOnly cookies
- **Automatic Token Refresh** handled by NextAuth
- **Professional Error Handling**
- **Production-Ready Security**

## Configuration

The authentication system is configured to use:
- **API Base URL**: `https://speak-eval-api.wonderfuldesert-2cb728c1.westus2.azurecontainerapps.io`
- **Login Endpoint**: `/auth/user`
- **Login Credentials**: 
  - Email: `vusal@gmail.com`
  - Password: `12345`

## Architecture

### Core Components

1. **`app/api/auth/[...nextauth]/route.ts`**: NextAuth API route configuration
2. **`types/next-auth.d.ts`**: TypeScript type definitions for NextAuth
3. **`components/auth-provider.tsx`**: SessionProvider wrapper
4. **`components/login-page.tsx`**: Login page with NextAuth integration
5. **`components/protected-route.tsx`**: Route protection wrapper
6. **`components/user-menu.tsx`**: User menu with NextAuth session
7. **`components/dashboard.tsx`**: Dashboard with NextAuth integration
8. **`lib/api-client.ts`**: API client with NextAuth token handling

### Authentication Flow

1. User enters credentials on login page
2. NextAuth sends POST request to `/auth/user` via credentials provider
3. On success, NextAuth creates secure session with httpOnly cookies
4. User is redirected to dashboard
5. All subsequent requests automatically include authentication
6. Protected routes check session status
7. Sessions are automatically refreshed by NextAuth

## Usage

### Environment Variables

Create `.env.local` file:
```env
NEXTAUTH_SECRET=your-super-secret-key-change-in-production
NEXTAUTH_URL=http://localhost:3001
```

### Login Process

```typescript
import { signIn } from "next-auth/react"

const result = await signIn('credentials', {
  email,
  password,
  redirect: false,
})

if (result?.ok) {
  // Login successful
}
```

### Protected Routes

```typescript
import ProtectedRoute from '@/components/protected-route';

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  );
}
```

### Using NextAuth Session

```typescript
import { useSession, signOut } from 'next-auth/react';

export default function Component() {
  const { data: session, status } = useSession();

  if (status === 'loading') return <p>Loading...</p>
  if (!session) return <p>Please log in</p>

  return (
    <div>
      <p>Welcome, {session.user.email}</p>
      <button onClick={() => signOut()}>Logout</button>
    </div>
  );
}
```

### API Calls with Authentication

```typescript
import { apiClient } from '@/lib/api-client';

// Automatically includes authentication headers
const data = await apiClient.get('/some-endpoint');
const result = await apiClient.post('/some-endpoint', { data });
```

## Security Features

- **httpOnly Cookies**: Tokens stored in secure, httpOnly cookies
- **CSRF Protection**: Built-in CSRF protection
- **Session Management**: Automatic session refresh and cleanup
- **Secure Headers**: Security headers automatically set
- **JWT Tokens**: Secure JWT token handling
- **Production Ready**: Enterprise-level security

## NextAuth Configuration

The system is configured with:
- **Custom Credentials Provider** for your API
- **JWT Strategy** for stateless authentication
- **Session Callbacks** for token management
- **Custom Pages** for login/error handling
- **Automatic Token Refresh** every 24 hours

## Development Notes

- NextAuth automatically handles token refresh
- Sessions persist across browser refreshes
- No manual token management required
- Built-in security best practices
- TypeScript support included

## Customization

To modify the authentication system:

1. Update API endpoints in `app/api/auth/[...nextauth]/route.ts`
2. Modify user interface in `types/next-auth.d.ts`
3. Customize login form in `components/login-page.tsx`
4. Update session handling in NextAuth callbacks
5. Modify protected route behavior in `components/protected-route.tsx`

## Testing

Test the authentication system with:
- Valid credentials: `vusal@gmail.com` / `12345`
- Invalid credentials to test error handling
- Browser refresh to test session persistence
- Logout functionality to test session cleanup

## Advantages of NextAuth

- **Industry Standard**: Used by millions of applications
- **Security First**: Built-in security best practices
- **Automatic Refresh**: No manual token management
- **TypeScript Support**: Full TypeScript integration
- **Cookie Based**: Secure httpOnly cookie sessions
- **CSRF Protection**: Built-in protection against attacks 