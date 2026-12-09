# TripWise – AI Travel Planner

TripWise is a Next.js travel-planning website with email/password accounts, a
four-theme interface, an interactive travel journal, and AI-generated trip
itineraries.

## Features

- Plan a trip by destination, total group budget in INR, travel dates, traveler
  count, and travel style.
- Add optional dietary preferences, interests, and special requests.
- Generate a structured day-by-day itinerary with Gemini.
- Review estimated activity costs, a category budget breakdown, restaurants,
  attractions, transport suggestions, and practical tips.
- Browse the ten-page travel journal and switch between Meadow, Ocean, Sunset,
  and Midnight themes.
- Register, sign in, and view your profile. Trip generation requires an account.

Generated suggestions and costs are estimates, not live travel information.
Verify prices, addresses, opening hours, safety guidance, and availability
before booking. Trip generation does not save itineraries; saved trips are
outside the scope of this milestone.

## Requirements

- Node.js 22 or newer
- npm
- A MongoDB connection for registration and authentication
- A Gemini API key for itinerary generation

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Keep the existing MongoDB and Auth.js variables configured for the account
   features. Add the Gemini key to your local environment file (for example,
   `.env.local`):

   ```env
   GEMINI_API_KEY=your_gemini_api_key
   ```

   `.env.example` contains only the variable name and must not contain a real
   key. Never commit `.env`, `.env.local`, or API credentials.

3. Create a Gemini API key in
   [Google AI Studio](https://aistudio.google.com/apikey). The server uses the
   stable `gemini-3.5-flash-lite` model, which is listed as free-tier eligible
   in Google’s Gemini API pricing documentation. Free-tier availability and
   quotas are controlled by Google and can change.

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

## Generate itinerary API

`POST /api/trips/generate` accepts JSON such as:

```json
{
  "destination": "Goa, India",
  "budget": 20000,
  "travelers": 2,
  "travelStyle": "Adventure",
  "startDate": "2027-01-10",
  "endDate": "2027-01-12",
  "dietaryPreferences": "Vegetarian",
  "interests": "Beaches and local food",
  "specialRequests": ""
}
```

The dates must be valid future dates, the end date must be after the start
date, and an itinerary can contain up to 21 days. Requests are limited to 16
KB and four generations per client IP per ten minutes in one server process.
The response contains a validated `itinerary` object. Invalid input returns
HTTP 400; local or Gemini quota limits return HTTP 429; missing Gemini
configuration returns HTTP 503. Provider errors do not return a mock itinerary.

The request limiter is in-memory and is intended to reduce accidental repeat
requests in a single server process. For multi-instance production deployment,
replace it with a shared rate-limit store and configure provider-level quotas.

The Gemini API key and call are server-only. The itinerary request is not
stored by TripWise. Google’s free-tier data handling is subject to Google’s
current Gemini API terms.

## Validation

```bash
npx tsc --noEmit
npm run lint
npm run build
```

The project does not currently include a dedicated test-runner script.
