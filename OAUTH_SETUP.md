# Google OAuth Setup Guide - Fix "Access blocked" Error

## The Problem

The error **"Access blocked: This Apps request is invalid"** occurs when the redirect URI configured in Google Cloud Console doesn't match what Supabase is sending to Google.

## Solution

For Supabase OAuth, you need to add **Supabase's callback URL** to Google Cloud Console, NOT your app's custom scheme URL.

## Step-by-Step Fix

### Step 1: Get Your Supabase Callback URL

1. Go to [Supabase Dashboard](https://app.supabase.com/)
2. Select your project
3. Go to **Settings** > **API**
4. Copy your **Project URL** (it looks like: `https://xxxxxxxxxxxxx.supabase.co`)
5. Your callback URL is: `https://xxxxxxxxxxxxx.supabase.co/auth/v1/callback`

### Step 2: Configure Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project (or create one)
3. Navigate to **APIs & Services** > **Credentials**
4. Find your OAuth 2.0 Client ID (or create a new one)
5. Under **Authorized redirect URIs**, click **ADD URI**
6. Add exactly: `https://xxxxxxxxxxxxx.supabase.co/auth/v1/callback`
   - Replace `xxxxxxxxxxxxx` with your actual Supabase project reference ID
   - **IMPORTANT**: Use `https://` (not `http://`)
   - **IMPORTANT**: No trailing slash
   - **IMPORTANT**: Must be exactly: `/auth/v1/callback` at the end

7. Click **Save**

### Step 3: Configure OAuth Consent Screen (if not done)

1. Go to **APIs & Services** > **OAuth consent screen**
2. Fill in:
   - **User Type**: External (for testing with any Google account)
   - **App name**: Birthday Reminder (or your app name)
   - **User support email**: Your email
   - **Developer contact information**: Your email
3. Click **Save and Continue**
4. Add scopes (defaults are usually fine): `email`, `profile`, `openid`
5. Add test users (if in Testing mode): Add your Google account email
6. Complete setup

### Step 4: Configure Supabase Dashboard

1. Go to Supabase Dashboard > **Authentication** > **Providers**
2. Click on **Google**
3. Enable it
4. Enter:
   - **Client ID**: From Google Cloud Console (OAuth 2.0 Client ID)
   - **Client Secret**: From Google Cloud Console (OAuth 2.0 Client Secret)
5. Click **Save**

### Step 5: Configure Redirect URLs in Supabase

1. In Supabase Dashboard, go to **Authentication** > **URL Configuration**
2. Under **Redirect URLs**, add:
   - `rork-app://auth/callback` (for mobile apps)
   - Your web callback URL if using web: `https://yourdomain.com/auth/callback`
3. Click **Save**

## Important Notes

### Why Supabase's URL?
- When you click "Sign in with Google", your app redirects to Supabase
- Supabase then redirects to Google with **Supabase's callback URL**
- Google redirects back to **Supabase's callback URL** (`https://xxxxx.supabase.co/auth/v1/callback`)
- Supabase processes the OAuth and redirects to your app (`rork-app://auth/callback`)

### The Flow:
1. App → Supabase (with `redirectTo: rork-app://auth/callback`)
2. Supabase → Google (with `redirect_uri: https://xxxxx.supabase.co/auth/v1/callback`)
3. Google → Supabase (calls `https://xxxxx.supabase.co/auth/v1/callback`)
4. Supabase → App (redirects to `rork-app://auth/callback`)

## Common Issues

### Issue: Still getting "Access blocked"
**Check:**
- The redirect URI in Google Cloud Console matches EXACTLY: `https://xxxxx.supabase.co/auth/v1/callback`
- No typos in the Supabase project URL
- Using `https://` not `http://`
- No trailing slash
- OAuth consent screen is configured and published (or test users added)

### Issue: "redirect_uri_mismatch"
**Solution:**
- The redirect URI in Google Cloud Console must exactly match what Supabase sends
- Verify in Supabase Dashboard > Authentication > Providers > Google that credentials are correct
- Double-check the Supabase project URL in Settings > API

### Issue: "App is in development mode"
**Solution:**
- Go to Google Cloud Console > OAuth consent screen
- Add your Google account email under "Test users"
- Or publish your app (if ready for production)

### Issue: "Invalid client"
**Solution:**
- Verify Client ID and Client Secret in Supabase match Google Cloud Console
- Make sure you're using the correct OAuth 2.0 Client ID (not service account key)
- Regenerate Client Secret if needed and update in Supabase

## Testing

After configuration:
1. Try signing in with Google in your app
2. Check the browser/network console for any redirect URI errors
3. Verify the redirect URI in the error message matches what you configured

## Quick Checklist

- [ ] Supabase callback URL added to Google Cloud Console: `https://xxxxx.supabase.co/auth/v1/callback`
- [ ] OAuth consent screen configured in Google Cloud Console
- [ ] Test users added (if app is in testing mode)
- [ ] Client ID and Secret copied from Google Cloud Console
- [ ] Client ID and Secret entered in Supabase Dashboard > Authentication > Providers > Google
- [ ] Redirect URL added in Supabase: `rork-app://auth/callback`
- [ ] All URLs match exactly (no typos, correct protocol, no trailing slashes)
